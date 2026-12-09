import pygame
import sys
import json
import csv
import random
from pathlib import Path

# --- КОНСТАНТЫ ---
SCREEN_WIDTH = 800
SCREEN_HEIGHT = 600
FPS = 60

# Цвета (RGB)
BLACK = (20, 20, 20)
WHITE = (255, 255, 255)
BLUE = (40, 140, 255)
YELLOW = (255, 220, 0)
RED = (230, 50, 50)
GREEN = (50, 200, 50)

# Пути к файлам через pathlib (ЛР 2)
BASE_DIR = Path(__file__).resolve().parent
BEATMAP_FILE = BASE_DIR / "beatmap.json"
CSV_FILE = BASE_DIR / "scores.csv"

def load_beatmap():
    """Загрузка нот из JSON (ЛР 2) с обработкой ошибок"""
    try:
        if BEATMAP_FILE.exists():
            with open(BEATMAP_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
    except (json.JSONDecodeError, OSError):
        print("Ошибка чтения beatmap.json, используются значения по умолчанию.")
    
    # Значения по умолчанию, если файла нет или он поврежден
    default_data = {"bpm": 120, "notes": [1.0, 2.0, 3.5, 5.0, 6.5, 8.0]}
    try:
        with open(BEATMAP_FILE, "w", encoding="utf-8") as f:
            json.dump(default_data, f, ensure_ascii=False, indent=2)
    except OSError:
        pass
    return default_data

def save_score(name: str, score: int, max_combo: int):
    """Сохранение результатов в CSV (ЛР 2)"""
    try:
        file_exists = CSV_FILE.exists() and CSV_FILE.stat().st_size > 0
        with open(CSV_FILE, "a", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            if not file_exists:
                writer.writerow(["Имя", "Очки", "Макс. Комбо"])
            writer.writerow([name, score, max_combo])
    except OSError as e:
        print(f"Ошибка записи CSV: {e}")

def main():
    # Инициализация Pygame (ЛР 1)
    pygame.init()
    pygame.font.init()
    screen = pygame.display.set_mode((SCREEN_WIDTH, SCREEN_HEIGHT))
    pygame.display.set_caption("Ритм-Автомат (Beat Clicker) - Вариант 4")
    clock = pygame.time.Clock()

    # Загрузка уровня (ЛР 2)
    beatmap = load_beatmap()
    note_times = beatmap.get("notes", [])
   
    # Игровые переменные
    misses = 0
    score = 0
    combo = 0
    max_combo = 0
    paused = False
    game_over = False
    score_saved = защит_флаг = False  # Флаг, чтобы сохранить результат один раз

    active_notes = []
    start_time = pygame.time.get_ticks()
    pause_start_ticks = 0
    note_index = 0

    font = pygame.font.SysFont(None, 28)
    big_font = pygame.font.SysFont(None, 48)

    running = True
    while running:
        current_ticks = pygame.time.get_ticks()

        # 1. Обработка событий (ЛР 1)
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            
            elif event.type == pygame.KEYDOWN:
                if event.key == pygame.K_SPACE:  # Пауза по пробелу
                    paused = not paused
                    if paused:
                        pause_start_ticks = current_ticks
                    else:
                        # Сдвигаем время старта на время простоя на паузе
                        start_time += (current_ticks - pause_start_ticks)

                if event.key == pygame.K_r:      # Рестарт по клавише R
                    misses = 0
                    score = 0
                    combo = 0
                    max_combo = 0
                    active_notes.clear()
                    note_index = 0
                    game_over = False
                    paused = False
                    score_saved = False
                    start_time = pygame.time.get_ticks()
            
            elif event.type == pygame.MOUSEBUTTONDOWN and not game_over and not paused:
                # Обработка клика мыши по нотам (ЛР 1)
                mouse_pos = pygame.mouse.get_pos()
                hit_success = False

                for note in active_notes[:]:
                    # Вычисляем расстояние от клика до центра мишени
                    dist = ((note["x"] - mouse_pos[0])**2 + (note["y"] - mouse_pos[1])**2)**0.5
                    if dist <= 30:  # Радиус самой ноты
                        delta = abs(note["ring_radius"] - 30)
                        if delta < 15:  # Успешное попадание в ритм
                            score += 100 * (1 + combo // 5)
                            combo += 1                                  
                            max_combo = max(max_combo, combo)
                            hit_success = True
                        else:  # Кликнул по ноте, но не вовремя (мимо ритма)
                            combo = 0
                        active_notes.remove(note)
                        break
                
                # Если кликнули в пустоту, но на экране были ноты — сбрасываем комбо
                if not hit_success and active_notes:
                    combo = 0

        # Вычисление игрового времени (если не на паузе)
        if not paused and not game_over:
            current_time = (current_ticks - start_time) / 1000.0

            # 2. Спавн нот по таймингам из файла (ЛР 2)
            if note_index < len(note_times):
                if current_time >= note_times[note_index]:
                    active_notes.append({
                        "x": random.randint(120, SCREEN_WIDTH - 120),
                        "y": random.randint(120, SCREEN_HEIGHT - 120),
                        "spawn_time": current_time,
                        "ring_radius": 100 # начальный радиус внешнего кольца
                    })
                    note_index += 1
            # Проверка окончания трека (победа)
            elif not active_notes and note_index >= len(note_times):
                game_over = True

            # 3. Логика сужения колец и промахов (ЛР 1)
            for note in active_notes[:]:
                elapsed = current_time - note["spawn_time"]
                progress = elapsed / 1.0  # 1 секунда на сжатие кольца
                note["ring_radius"] = max(30, int(100 - 70 * progress))
                
                # Если кольцо пережало мишень (промах)
                if progress > 1.2:
                    active_notes.remove(note)
                    combo = 0
                    misses += 1  
                    
                    if misses >= 2:  # 2 промаха — Game Over
                        game_over = True
                        active_notes.clear() 

        # Сохранение результата в CSV при завершении игры
        if game_over and not score_saved:
            save_score("Polina", score, max_combo)
            score_saved = True

        # 4. Отрисовка графики (ЛР 1)
        screen.fill(BLACK)

        # Рисуем активные ноты и сужающиеся кольца
        for note in active_notes:
            pygame.draw.circle(screen, BLUE, (note["x"], note["y"]), 30)
            pygame.draw.circle(screen, YELLOW, (note["x"], note["y"]), note["ring_radius"], 3)

        # Вывод HUD (Счет, Комбо, Промахи)
        score_text = font.render(f"Score: {score}  |  Combo: {combo} (Max: {max_combo})", True, WHITE)
        screen.blit(score_text, (20, 20))

        # Предупреждение о промахе
        if misses == 1 and not game_over:
            warn_text = font.render("ВНИМАНИЕ: 1 промах! Следующий — Game Over!", True, RED)
            screen.blit(warn_text, (SCREEN_WIDTH // 2 - 210, 60))

        # Экран Паузы
        if paused:
            pause_surf = pygame.Surface((SCREEN_WIDTH, SCREEN_HEIGHT), pygame.SRCALPHA)
            pause_surf.fill((0, 0, 0, 150))
            screen.blit(pause_surf, (0, 0))
            
            p_text = big_font.render("ПАУЗА", True, YELLOW)
            sub_text = font.render("Нажмите SPACE для продолжения | R для рестарта", True, WHITE)
            screen.blit(p_text, (SCREEN_WIDTH // 2 - p_text.get_width() // 2, SCREEN_HEIGHT // 2 - 40))
            screen.blit(sub_text, (SCREEN_WIDTH // 2 - sub_text.get_width() // 2, SCREEN_HEIGHT // 2 + 10))

        # Экран Game Over / Победы
        if game_over:
            over_surf = pygame.Surface((SCREEN_WIDTH, SCREEN_HEIGHT), pygame.SRCALPHA)
            over_surf.fill((0, 0, 0, 180))
            screen.blit(over_surf, (0, 0))

            if misses >= 2:
                end_title = big_font.render("GAME OVER", True, RED)
                end_desc = font.render("Вы промахнулись 2 раза. Результат сохранен в CSV.", True, WHITE)
            else:
                end_title = big_font.render("ТРЕК ПРОЙДЕН!", True, GREEN)
                end_desc = font.render(f"Итоговый счет: {score} | Макс. комбо: {max_combo}", True, WHITE)

            restart_hint = font.render("Нажмите клавишу [ R ], чтобы сыграть снова", True, YELLOW)

            screen.blit(end_title, (SCREEN_WIDTH // 2 - end_title.get_width() // 2, SCREEN_HEIGHT // 2 - 50))
            screen.blit(end_desc, (SCREEN_WIDTH // 2 - end_desc.get_width() // 2, SCREEN_HEIGHT // 2 + 5))
            screen.blit(restart_hint, (SCREEN_WIDTH // 2 - restart_hint.get_width() // 2, SCREEN_HEIGHT // 2 + 50))

        pygame.display.flip()
        clock.tick(FPS)

    pygame.quit()
    sys.exit()

if __name__ == "__main__":
    main()