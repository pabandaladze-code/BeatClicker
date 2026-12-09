import { BeatEngine } from './beat_engine.js';
import { createScenarios } from './scenarios.js';
// ВАЖНО: Проверь путь! Если beat_engine.js лежит в корне папки, то путь такой:


const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const FRAME_MS = 1000 / 60;
let lastTime = performance.now();
let accumulator = 0;

class GameWidget {
    constructor() {
        this.engine = new BeatEngine();
        this.scenarios = createScenarios(this);
        this.spawnTimer = 0;
        this.effects = [];

        // Доступ из консоли браузера
        window.BeatWidget = { widget: this, scenarios: this.scenarios };

        // Привязка кнопок
        document.querySelectorAll('[data-scenario]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.scenarios[btn.dataset.scenario]();
            });
        });

        // Обработка пробела для рестарта
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                if (this.engine.state === "GAME_OVER" || this.engine.state == "WIN") {
                    this.scenarios.resetGame();
                }
            }
        });

        this.engine.start();
        requestAnimationFrame(this.loop.bind(this));
        canvas.addEventListener('mousedown', (e) => this.handleClick(e));
    }

    handleClick(e) {
        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;
        // Добавляем эффект клика
        this.effects.push({ x: clickX, y: clickY, radius: 5, alpha: 1.0 });
        // Передаем клик в ядро (метод handleClick нужно будет дописать в beat_engine.js)
        if (this.engine.handleClick) {
            this.engine.handleClick(e.clientX - rect.left, e.clientY - rect.top);
        }
    }

    loop(now) {
        const deltaMs = Math.min(now - lastTime, 100);
        lastTime = now;
        accumulator += deltaMs;

        while (accumulator >= FRAME_MS) {
            this.step();
            accumulator -= FRAME_MS;
        }
        this.render();
        requestAnimationFrame(this.loop.bind(this));
    }

    step() {
        if (this.engine.state === "GAME_OVER" || this.engine.state === "WIN") {
            this.updateHUD();
            return;
        }

        if (this.engine.update) {
            this.engine.update(FRAME_MS);
        }

        // Добавляем проверку на просроченные ноты
        if (this.engine.cleanupMissedNotes) {
            this.engine.cleanupMissedNotes();
        }
        // Спавн нот с проверкой на наложение
        this.spawnTimer += FRAME_MS;
        if (this.spawnTimer > 1000) {
            let randomX, randomY;
            let isOverlapping = true;
            let attempts = 0;

            // Пытаемся найти свободное место (максимум 10 попыток)
            while (isOverlapping && attempts < 10) {
                randomX = Math.floor(Math.random() * 700) + 50;
                randomY = Math.floor(Math.random() * 500) + 50;
                isOverlapping = false;

                for (const note of this.engine.notes) {
                    if (note.status === 'active' && Math.hypot(note.x - randomX, note.y - randomY) < 50) {
                        isOverlapping = true;
                        break;
                    }
                }
                attempts++;
            }

            if (!isOverlapping) {
                this.engine.addNote(randomX, randomY);
            }
            this.spawnTimer = 0;
        }

        // Обновление эффектов
        for (let i = this.effects.length - 1; i >= 0; i--) {
            let ef = this.effects[i];
            ef.radius += 3;
            ef.alpha -= 0.05;
            if (ef.alpha <= 0) {
                this.effects.splice(i, 1);
            }
        }

        this.updateHUD();
    }

    updateHUD() {
        // document.getElementById('score').textContent = this.engine.score || 0;
        // document.getElementById('combo').textContent = this.engine.combo || 0;

        // let hits = this.engine.hits || 0;
        // let misses = this.engine.misses || 0;
        // let total = hits + misses;
        // let acc = total === 0 ? 100 : Math.round((hits / total) * 100);
        // document.getElementById('accuracy').textContent = acc + '%';
        // document.getElementById('state').textContent = this.engine.state || 'PLAYING';
    }

    render() {
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Рисуем ТОЛЬКО активные ноты (те, которые еще не нажаты)
        if (this.engine.notes) {
            for (const note of this.engine.notes) {
                if (note.status === 'active') {
                    ctx.beginPath();
                    ctx.arc(note.x, note.y, 30, 0, Math.PI * 2);
                    ctx.fillStyle = '#288CFF'; // Синий цвет
                    ctx.fill();
                }
            }
        }

        // Отрисовка эффектов кликов
        for (const ef of this.effects) {
            ctx.beginPath();
            ctx.arc(ef.x, ef.y, ef.radius, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 255, 255, ${ef.alpha})`;
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        // Экран Game Over
        if (this.engine.state === "GAME_OVER") {
            ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = "#ffffff";
            ctx.font = "40px Arial";
            ctx.textAlign = "center";
            ctx.fillText("ИГРА ОКОНЧЕНА", canvas.width / 2, canvas.height / 2 - 20);

            ctx.font = "24px Arial";
            ctx.fillText(`Ваш счёт: ${this.engine.score}`, canvas.width / 2, canvas.height / 2 + 30);

            ctx.fillStyle = "#ff0055";
            ctx.font = "18px Arial";
            ctx.fillText("Нажмите 'Рестарт' или пробел", canvas.width / 2, canvas.height / 2 + 80);
        }
        // --- ДОБАВЛЯЕМ ЭКРАН ПОБЕДЫ ---
        if (this.engine.state === "WIN") {
            ctx.fillStyle = "rgba(0, 50, 0, 0.8)"; // Темно-зеленый фон
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = "#1EC850"; // Ярко-зеленый текст
            ctx.font = "40px Arial";
            ctx.textAlign = "center";
            ctx.fillText("ПОБЕДА!", canvas.width / 2, canvas.height / 2 - 20);
            ctx.fillStyle = "#ffffff";
            ctx.font = "24px Arial";
            ctx.fillText(`Вы набрали: ${this.engine.score} очков`, canvas.width / 2, canvas.height / 2 + 30);
            ctx.fillStyle = "#ff0055";
            ctx.font = "18px Arial";
            ctx.fillText("Нажмите 'Рестарт' или пробел, чтобы сыграть ещё", canvas.width / 2, canvas.height / 2 + 80);
        }
    }

}

// Экспортируем класс, чтобы его можно было использовать на сайте
export { GameWidget };
