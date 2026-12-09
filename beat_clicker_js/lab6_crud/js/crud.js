const STORAGE_KEY = 'beat_tracks';
const tableBody = document.querySelector('#tracksTable tbody');
const filterSlider = document.querySelector('#filterBpm');
const filterVal = document.querySelector('#filterVal');
const form = document.querySelector('#trackForm');

// --- 1. Загрузка и сохранение (LocalStorage) ---
function loadTracks() {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
}

function saveTracks(tracks) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks));
}

// --- 2. XSS-защита ---
function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// --- 3. Отрисовка таблицы (Read) ---
function renderTable(tracks) {
    tableBody.innerHTML = tracks.map(track => `
        <tr data-id="${track.id}">
            <td>${escapeHtml(track.name)}</td>
            <td>${track.bpm}</td>
            <td>${track.notesCount}</td>
            <td>
                <button class="btn-edit" data-id="${track.id}">✎</button>
                <button class="btn-delete" data-id="${track.id}">✕</button>
            </td>
        </tr>
    `).join('');
}

// --- 4. Валидация ---
function validateForm(name, bpm, notesCount) {
    let isValid = true;

    document.querySelector('#error-name').textContent = '';
    document.querySelector('#error-bpm').textContent = '';
    document.querySelector('#error-notesCount').textContent = '';

    if (!name.trim()) {
        document.querySelector('#error-name').textContent = 'Название обязательно';
        isValid = false;
    }
    if (!Number.isInteger(+bpm) || +bpm <= 0) {
        document.querySelector('#error-bpm').textContent = 'BPM должен быть целым числом > 0';
        isValid = false;
    }
    if (!Number.isInteger(+notesCount) || +notesCount < 0) {
        document.querySelector('#error-notesCount').textContent = 'Количество нот не может быть отрицательным';
        isValid = false;
    }
    return isValid;
}

// --- 5. Create (Добавление) ---
form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.querySelector('#name').value;
    const bpm = document.querySelector('#bpm').value;
    const notesCount = document.querySelector('#notesCount').value;

    if (!validateForm(name, bpm, notesCount)) return;

    const tracks = loadTracks();
    tracks.push({
        id: crypto.randomUUID(),
        name: name.trim(),
        bpm: Number(bpm),
        notesCount: Number(notesCount)
    });

    saveTracks(tracks);
    form.reset();
    applyFilter(); // Обновляем таблицу с учетом фильтра
});

// --- 6. Делегирование событий (Update / Delete) ---
tableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const id = btn.dataset.id;
    const tracks = loadTracks();

    if (btn.classList.contains('btn-delete')) {
        // Delete
        if (confirm('Удалить этот трек?')) {
            const newTracks = tracks.filter(t => t.id !== id);
            saveTracks(newTracks);
            applyFilter();
        }
    }
    else if (btn.classList.contains('btn-edit')) {
        // Update (Инлайн-редактирование)
        const track = tracks.find(t => t.id === id);
        const tr = btn.closest('tr');

        tr.innerHTML = `
            <td><input name="edit-name" value="${escapeHtml(track.name)}" required></td>
            <td><input name="edit-bpm" type="number" value="${track.bpm}" min="1" required></td>
            <td><input name="edit-notes" type="number" value="${track.notesCount}" min="0" required></td>
            <td>
                <button class="btn-save" data-id="${id}">✓</button>
                <button class="btn-cancel" data-id="${id}">✕</button>
            </td>
        `;
    }
    else if (btn.classList.contains('btn-save')) {
        // Сохранение после редактирования
        const tr = btn.closest('tr');
        const newName = tr.querySelector('input[name="edit-name"]').value;
        const newBpm = tr.querySelector('input[name="edit-bpm"]').value;
        const newNotes = tr.querySelector('input[name="edit-notes"]').value;

        // Простая валидация для инлайна (можно вынести в общую функцию)
        if (!newName.trim() || !Number.isInteger(+newBpm) || +newBpm <= 0) {
            alert('Проверьте правильность ввода!');
            return;
        }

        const index = tracks.findIndex(t => t.id === id);
        tracks[index] = { ...tracks[index], name: newName.trim(), bpm: +newBpm, notesCount: +newNotes };

        saveTracks(tracks);
        applyFilter();
    }
    else if (btn.classList.contains('btn-cancel')) {
        // Отмена редактирования
        applyFilter();
    }
});

// --- 7. Фильтрация (Read) ---
filterSlider.addEventListener('input', () => {
    filterVal.textContent = filterSlider.value;
    applyFilter();
});

function applyFilter() {
    const maxBpm = +filterSlider.value;
    const tracks = loadTracks();
    // Фильтруем: BPM меньше или равен ползунку
    const filtered = tracks.filter(t => t.bpm <= maxBpm);
    renderTable(filtered);
}

// Инициализация при загрузке страницы
applyFilter();
