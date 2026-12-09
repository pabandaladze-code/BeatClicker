const STORAGE_KEY = 'beat_tracks';
const hotbarContainer = document.getElementById('hotbar');

function renderHotbar() {
    const raw = localStorage.getItem(STORAGE_KEY);
    let items = [];
    try { items = raw ? JSON.parse(raw) : []; } catch (e) { items = []; }

    if (items.length === 0) {
        hotbarContainer.innerHTML = '<div style="color: #777;">Нет треков. Добавьте их в Инвентаре.</div>';
        return;
    }

    hotbarContainer.innerHTML = items.map(item => `
        <div class="hotbar-card" data-id="${item.id}">
            <div style="color: var(--accent); font-weight: bold;">${item.name}</div>
            <div style="font-size: 12px; color: #aaa;">BPM: ${item.bpm} | Нот: ${item.notesCount}</div>
        </div>
    `).join('');

    // Выбор карточки
    const cards = hotbarContainer.querySelectorAll('.hotbar-card');
    cards.forEach(card => {
        card.addEventListener('click', () => {
            cards.forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            console.log("Выбран трек ID:", card.dataset.id);
        });
    });
}

// Обновляем хотбар каждые 2 секунды (на случай если пользователь добавил трек в другой вкладке)
// setInterval(renderHotbar, 2000);
renderHotbar();