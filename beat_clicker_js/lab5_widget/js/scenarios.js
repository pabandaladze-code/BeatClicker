export function createScenarios(widget) {
    return {
        spawnNote() {
            if (widget.engine) {
                // Генерируем случайные координаты в пределах холста (с отступами)
                const randomX = Math.floor(Math.random() * 700) + 50; // от 50 до 750
                const randomY = Math.floor(Math.random() * 500) + 50; // от 50 до 550

                widget.engine.addNote(randomX, randomY);
                console.log(`Сценарий: Нота добавлена в (${randomX}, ${randomY})`);
            }
        },
        resetGame() {
            if (widget.engine) {
                widget.engine.start(); // Сбрасывает очки
                widget.engine.notes = []; // Очищает старые ноты
                widget.engine.misses = 0; // Сбрасывает промахи
                widget.spawnTimer = 0; // Сбрасывает таймер
                console.log("Сценарий: Рестарт");
            }
        }
    };
}
