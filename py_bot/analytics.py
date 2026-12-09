import csv
import json
import io
from dataclasses import dataclass
from config import BEATMAP_PATH, CSV_FILE

@dataclass
class Record:
    name: str
    score: int
    max_combo: int

def load_beatmap() -> dict:
    if not BEATMAP_PATH.exists():
        return {"title": "Unknown", "bpm": 0, "notes": 0}
    try:
        with open(BEATMAP_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"title": "Unknown", "bpm": 0, "notes": 0}

def parse_scores_text(text: str) -> tuple[list[Record], list[str]]:
    records, errors = [], []
    reader = csv.reader(io.StringIO(text))
    rows = [row for row in reader if any(cell.strip() for cell in row)]
    if not rows:
        return [], ["Файл пустой"]

    for line_no, row in enumerate(rows[1:], start=2):
        if len(row) != 3:
            errors.append(f"Строка {line_no}: ожидается 3 поля (Имя, Очки, Комбо)")
            continue
        name, score, combo = (c.strip() for c in row)
        try:
            rec = Record(name, int(score), int(combo))
            if rec.score < 0 or rec.max_combo < 0:
                raise ValueError
            records.append(rec)
        except ValueError:
            errors.append(f"Строка {line_no}: нечисловые или отрицательные значения")
    return records, errors

def load_records_from_file() -> list[Record]:
    if not CSV_FILE.exists():
        return []
    with open(CSV_FILE, "r", encoding="utf-8-sig") as f:
        text = f.read()
    records, _ = parse_scores_text(text)
    return records

def append_records(new_records: list[Record]) -> int:
    file_exists = CSV_FILE.exists() and CSV_FILE.stat().st_size > 0
    with open(CSV_FILE, "a", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        if not file_exists:
            writer.writerow(["Имя", "Очки", "Макс. Комбо"])
        for r in new_records:
            writer.writerow([r.name, r.score, r.max_combo])
    return len(new_records)

def get_leaderboard(records: list[Record]) -> str:
    if not records:
        return "Пока нет рекордов."
    top = sorted(records, key=lambda r: r.score, reverse=True)[:10]
    lines = ["<b> Таблица лидеров</b>\n<pre>"]
    lines.append(f"{'#':<2} {'Имя':<15} {'Очки':>7} {'Комбо':>6}")
    for i, r in enumerate(top, 1):
        lines.append(f"{i:<2} {r.name[:15]:<15} {r.score:>7} {r.max_combo:>6}")
    lines.append("</pre>")
    return "\n".join(lines)

def get_user_stats(records: list[Record], name: str) -> str:
    mine = [r for r in records if r.name == name]
    if not mine:
        return f"Игрок <b>{name}</b> не найден в базе."
    best = max(mine, key=lambda r: r.score)
    avg_combo = sum(r.max_combo for r in mine) / len(mine)
    return (
        f"<b> Статистика: {name}</b>\n\n"
        f"Игр сыграно: {len(mine)}\n"
        f"Лучший счет: {best.score}\n"
        f"Среднее комбо: {avg_combo:.1f}"
    )

def check_achievements(records: list[Record], name: str) -> list[str]:
    mine = [r for r in records if r.name == name]
    ach = []
    if any(r.score >= 1000 for r in mine): ach.append(" Новичок (1000+ очков)")
    if any(r.score >= 5000 for r in mine): ach.append(" Профи (5000+ очков)")
    if any(r.score >= 10000 for r in mine): ach.append(" Мастер (10000+ очков)")
    if any(r.max_combo >= 50 for r in mine): ach.append(" Комбо 50+")
    if not ach: ach.append("Пока нет достижений. Играйте!")
    return ach

def format_achievements(ach: list[str]) -> str:
    return "<b> Достижения</b>\n\n" + "\n".join(ach)