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

        // Доступ из консоли браузера
        window.BeatWidget = { widget: this, scenarios: this.scenarios };

        // Привязка кнопок
        document.querySelectorAll('[data-scenario]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.scenarios[btn.dataset.scenario]();
            });
        });

        this.engine.start();
        requestAnimationFrame(this.loop.bind(this));
        canvas.addEventListener('mousedown', (e) => this.handleClick(e));
    }

    handleClick(e) {
        const rect = canvas.getBoundingClientRect();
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
        // Вызываем update из твоего ядра ЛР 4
        if (this.engine.update) {
            this.engine.update(FRAME_MS);
        }
        this.updateHUD();
    }

    updateHUD() {
        document.getElementById('score').textContent = this.engine.score || 0;
        document.getElementById('combo').textContent = this.engine.combo || 0;

        let hits = this.engine.hits || 0;
        let misses = this.engine.misses || 0;
        let total = hits + misses;
        let acc = total === 0 ? 100 : Math.round((hits / total) * 100);
        document.getElementById('accuracy').textContent = acc + '%';
        document.getElementById('state').textContent = this.engine.state || 'PLAYING';
    }

    render() {
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Рисуем ноты (из твоего ядра)
        if (this.engine.notes) {
            for (const note of this.engine.notes) {
                ctx.beginPath();
                ctx.arc(note.x, note.y, 30, 0, Math.PI * 2);
                ctx.fillStyle = note.status === 'hit' ? '#1EC850' : (note.status === 'miss' ? '#FF0000' : '#288CFF');
                ctx.fill();
            }
        }
    }
}

new GameWidget();