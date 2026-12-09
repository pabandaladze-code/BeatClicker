import { GameWidget } from '../../lab5_widget/js/widget.js';
import { updateHud } from './hud.js';

const canvas = document.getElementById('game');
if (canvas) {
    // Запускаем игру
    const gameInstance = new GameWidget();

    // Связываем игру с HUD
    setInterval(() => {
        const score = gameInstance.engine.score || 0;
        const hits = gameInstance.engine.hits || 0;
        const misses = gameInstance.engine.misses || 0;
        const acc = (hits + misses) > 0 ? (hits / (hits + misses) * 100) : 100;

        updateHud(score, acc);
    }, 500);
}