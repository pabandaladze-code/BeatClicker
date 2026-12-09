import asyncio
import io
import logging
import sys
import json
import csv
import os
from pathlib import Path
from dotenv import load_dotenv

from aiogram import Bot, Dispatcher, F
from aiogram.filters import Command, StateFilter
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.fsm.storage.memory import MemoryStorage
from aiogram.types import Message, CallbackQuery, InlineKeyboardMarkup, InlineKeyboardButton
from aiogram.exceptions import TelegramBadRequest

# --- 1. НАСТРОЙКИ ---
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")
BOT_TOKEN = os.getenv("BOT_TOKEN")

if not BOT_TOKEN:
    print("ОШИБКА: Не найден BOT_TOKEN в файле .env!")
    sys.exit(1)

SESSION_DIR = BASE_DIR / "sessions"
SESSION_DIR.mkdir(exist_ok=True)
CSV_FILE = BASE_DIR / "scores.csv"
LOG_FILE = BASE_DIR / "bot_flight.log"

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
    handlers=[logging.FileHandler(LOG_FILE, encoding="utf-8"), logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger(__name__)

# --- 2. СЕССИИ ---
def load_session(user_id: int) -> dict:
    path = SESSION_DIR / f"{user_id}.json"
    if not path.exists():
        return {"name": "Polina", "subscribed": False, "screen_message_id": None, "screen_chat_id": None}
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"name": "Polina", "subscribed": False, "screen_message_id": None, "screen_chat_id": None}

def save_session(user_id: int, data: dict):
    with open(SESSION_DIR / f"{user_id}.json", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def all_sessions():
    res = []
    for p in SESSION_DIR.glob("*.json"):
        try:
            res.append((int(p.stem), json.loads(p.read_text("utf-8"))))
        except Exception:
            pass
    return res

# --- 3. АНАЛИТИКА ---
def load_records():
    if not CSV_FILE.exists(): 
        return []
    records = []
    try:
        with open(CSV_FILE, "r", encoding="utf-8-sig") as f:
            reader = csv.reader(f)
            next(reader, None) 
            for row in reader:
                if len(row) >= 3:
                    records.append({"name": row[0], "score": int(row[1]), "combo": int(row[2])})
    except Exception as e:
        logger.error(f"Ошибка чтения CSV: {e}")
    return records

def get_leaderboard(records):
    if not records: 
        return "Пока нет рекордов."
    top = sorted(records, key=lambda x: x["score"], reverse=True)[:10]
    lines = ["🏆 <b>Таблица лидеров</b>\n<pre>"]
    for i, r in enumerate(top, 1):
        lines.append(f"{i:<2} {r['name'][:15]:<15} {r['score']:>7} {r['combo']:>6}")
    lines.append("</pre>")
    return "\n".join(lines)

def get_stats(records, name):
    mine = [r for r in records if r["name"] == name]
    if not mine: 
        return f"Игрок <b>{name}</b> не найден."
    best = max(mine, key=lambda x: x["score"])
    avg_c = sum(r["combo"] for r in mine) / len(mine)
    return f"📊 <b>Статистика: {name}</b>\n\n🎮 Игр сыграно: {len(mine)}\n🥇 Рекорд: {best['score']}\n🔥 Ср. комбо: {avg_c:.1f}"

# --- 4. КЛАВИАТУРЫ ---
def main_kb(sub):
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="🏆 Топ", callback_data="top"), InlineKeyboardButton(text="📊 Статы", callback_data="stats")],
        [InlineKeyboardButton(text="🏅 Ачивки", callback_data="ach"), InlineKeyboardButton(text="📥 Загрузить CSV", callback_data="upload")],
        [InlineKeyboardButton(text="🔕 Отписаться" if sub else "🔔 Подписаться", callback_data="sub")]
    ])
def back_kb():
    return InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="⬅️ Меню", callback_data="menu")]])

# --- 5. БОТ ---
bot = Bot(token=BOT_TOKEN)
dp = Dispatcher(storage=MemoryStorage())

class St(StatesGroup): 
    MENU = State()
    UPLOAD = State()

async def show_screen(chat_id, user_id, text, kb):
    sess = load_session(user_id)
    if sess.get("screen_message_id") and sess.get("screen_chat_id") == chat_id:
        try:
            await bot.edit_message_text(text=text, chat_id=chat_id, message_id=sess["screen_message_id"], reply_markup=kb, parse_mode="HTML")
            return
        except TelegramBadRequest: 
            pass
        except Exception: 
            pass
    msg = await bot.send_message(chat_id, text, reply_markup=kb, parse_mode="HTML")
    sess["screen_message_id"] = msg.message_id
    sess["screen_chat_id"] = chat_id
    save_session(user_id, sess)

@dp.message(Command("start"))
async def cmd_start(msg: Message, state: FSMContext):
    await state.set_state(St.MENU)
    sess = load_session(msg.from_user.id)
    text = f"🎵 Добро пожаловать в бот игры <b>Beat Clicker</b>!\n\n👤 Текущий игрок: <b>{sess['name']}</b>\nВыберите действие ниже:"
    await show_screen(msg.chat.id, msg.from_user.id, text, main_kb(sess["subscribed"]))

@dp.callback_query(F.data == "menu")
async def cb_menu(cb: CallbackQuery, state: FSMContext):
    await state.set_state(St.MENU)
    sess = load_session(cb.from_user.id)
    text = f"🎮 <b>Главное меню</b>\n\n👤 Игрок: <b>{sess['name']}</b>"
    await show_screen(cb.message.chat.id, cb.from_user.id, text, main_kb(sess["subscribed"]))
    await cb.answer()

@dp.callback_query(F.data == "top")
async def cb_top(cb: CallbackQuery):
    await show_screen(cb.message.chat.id, cb.from_user.id, get_leaderboard(load_records()), back_kb())
    await cb.answer()

@dp.callback_query(F.data == "stats")
async def cb_stats(cb: CallbackQuery):
    sess = load_session(cb.from_user.id)
    await show_screen(cb.message.chat.id, cb.from_user.id, get_stats(load_records(), sess["name"]), back_kb())
    await cb.answer()

@dp.callback_query(F.data == "ach")
async def cb_ach(cb: CallbackQuery):
    sess = load_session(cb.from_user.id)
    records = load_records()
    mine = [r for r in records if r["name"] == sess["name"]]
    ach = []
    if any(r["score"] >= 500 for r in mine): 
        ach.append("🥉 Новичок (500+)")
    if any(r["score"] >= 1000 for r in mine): 
        ach.append("🥈 Профи (1000+)")
    if any(r["combo"] >= 10 for r in mine): 
        ach.append("🔥 Комбо 10+")
    if not ach: 
        ach.append("Пока нет достижений. Играйте больше!")
    
    text = f"🏅 <b>Достижения: {sess['name']}</b>\n\n" + "\n".join(ach)
    await show_screen(cb.message.chat.id, cb.from_user.id, text, back_kb())
    await cb.answer()

@dp.callback_query(F.data == "sub")
async def cb_sub(cb: CallbackQuery):
    sess = load_session(cb.from_user.id)
    sess["subscribed"] = not sess["subscribed"]
    save_session(cb.from_user.id, sess)
    await cb.answer("Подписка обновлена!", show_alert=True)
    
    text = f"🎮 <b>Главное меню</b>\n\n👤 Игрок: <b>{sess['name']}</b>"
    await show_screen(cb.message.chat.id, cb.from_user.id, text, main_kb(sess["subscribed"]))

@dp.callback_query(F.data == "upload")
async def cb_upload_prompt(cb: CallbackQuery, state: FSMContext):
    await state.set_state(St.UPLOAD)
    text = "📥 Пришлите файл <code>scores.csv</code> с результатами для добавления в базу."
    await show_screen(cb.message.chat.id, cb.from_user.id, text, back_kb())
    await cb.answer()

@dp.message(StateFilter(St.UPLOAD), F.document)
async def handle_document_upload(msg: Message, state: FSMContext):
    buffer = io.BytesIO()
    await bot.download(msg.document, destination=buffer)
    try:
        text_data = buffer.getvalue().decode("utf-8-sig")
    except UnicodeDecodeError:
        text_data = buffer.getvalue().decode("cp1251", errors="ignore")
        
    reader = csv.reader(io.StringIO(text_data))
    added = 0
    for row in reader:
        if len(row) >= 3:
            try:
                if row[0] == "Имя" or row[0] == "name":
                    continue
                with open(CSV_FILE, "a", encoding="utf-8", newline="") as f:
                    writer = csv.writer(f)
                    writer.writerow([row[0], int(row[1]), int(row[2])])
                added += 1
            except Exception:
                pass
                
    await state.set_state(St.MENU)
    sess = load_session(msg.from_user.id)
    
    if added > 0:
        for sub_id, sub_data in all_sessions():
            if sub_data.get("subscribed") and sub_id != msg.from_user.id:
                try:
                    await bot.send_message(sub_id, f"🔔 В базу загружены новые результаты: {added} шт.")
                except Exception:
                    pass

    await show_screen(msg.chat.id, msg.from_user.id, f"✅ Загружено записей: <b>{added}</b>", main_kb(sess["subscribed"]))

async def main():
    print("=========================================")
    print("БОТ ЗАПУЩЕН! ОЖИДАНИЕ СООБЩЕНИЙ...")
    print("=========================================")
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())