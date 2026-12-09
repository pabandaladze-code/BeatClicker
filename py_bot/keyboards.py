from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton

def main_menu_keyboard(is_subscribed: bool) -> InlineKeyboardMarkup:
    sub_btn = InlineKeyboardButton(
        text=" Отписаться" if is_subscribed else " Подписаться", 
        callback_data="unsubscribe" if is_subscribed else "subscribe"
    )
    return InlineKeyboardMarkup(inline_keyboard=[
        [
            InlineKeyboardButton(text=" Топ", callback_data="top"),
            InlineKeyboardButton(text=" Статистика", callback_data="stats")
        ],
        [
            InlineKeyboardButton(text=" Ачивки", callback_data="achievements"),
            InlineKeyboardButton(text=" Загрузить CSV", callback_data="upload_prompt")
        ],
        [sub_btn]
    ])

def back_to_menu_keyboard() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="⬅️ Назад в меню", callback_data="menu")]
    ])