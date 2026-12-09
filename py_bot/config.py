import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("BOT_TOKEN")
if not BOT_TOKEN:
    raise RuntimeError("BOT_TOKEN не найден в .env")

BASE_DIR = Path(__file__).resolve().parent
SESSION_DIR = BASE_DIR / "sessions"
SESSION_DIR.mkdir(exist_ok=True)

BEATMAP_PATH = BASE_DIR / "beatmap.json"
CSV_FILE = BASE_DIR / "scores.csv"
LOG_FILE = BASE_DIR / "bot_flight.log"