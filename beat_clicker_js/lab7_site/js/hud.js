// Эта функция будет вызываться из игры
export function updateHud(score, accuracy) {
    document.getElementById('hud-score').textContent = score;
    document.getElementById('hud-acc').textContent = Math.round(accuracy) + '%';

    // Меняем полоску прогресса в зависимости от счета (для примера: до 3000 очков)
    const fill = document.getElementById('meter-fill');
    let percent = Math.min((score / 3000) * 100, 100);
    fill.style.width = percent + '%';

    if (percent < 33) fill.style.background = '#ff3131'; // Красный
    else if (percent < 66) fill.style.background = '#ffcc00'; // Желтый
    else fill.style.background = '#00ff41'; // Зеленый
}