import json
from pathlib import Path
from config import SESSION_DIR

def _path(user_id: int) -> Path:
    return SESSION_DIR / f"{user_id}.json"

def create_new_session() -> dict:
    return {
        "state": "MENU",
        "name": "Polina",
        "subscribed": False,
        "screen_message_id": None,
        "screen_chat_id": None,
    }

def load_session(user_id: int) -> dict:
    path = _path(user_id)
    if not path.exists():
        return create_new_session()
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, OSError):
        return create_new_session()

def save_session(user_id: int, data: dict) -> None:
    with open(_path(user_id), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def all_sessions() -> list[tuple[int, dict]]:
    result = []
    for path in SESSION_DIR.glob("*.json"):
        try:
            user_id = int(path.stem)
            with open(path, "r", encoding="utf-8") as f:
                result.append((user_id, json.load(f)))
        except (ValueError, json.JSONDecodeError, OSError):
            continue
    return result