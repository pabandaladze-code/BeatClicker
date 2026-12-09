import { STATE, DEFAULT_BPM, BASE_RADIUS } from './constants.js';
import { beatInterval, isHit, scoreForHit, comboMultiplier, accuracy } from './calc.js';

export class BeatEngine {
    constructor(bpm = DEFAULT_BPM) {
        this.bpm = bpm;
        this.clock = 0;
        this.state = STATE.IDLE;
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.hits = 0;
        this.misses = 0;
        this.notes = [];
        this.nextNoteIndex = 0;
    }

    start(notes = []) {
        this.notes = notes.slice().sort((a, b) => a.time - b.time);
        this.state = STATE.PLAYING;
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.hits = 0;
        this.misses = 0;
        this.nextNoteIndex = 0;
        this.clock = 0;
    }

    update(dt) {
        if (this.state !== STATE.PLAYING) return;
        this.clock += dt;

        // Логика ядра: проверяем, не просрочились ли ноты
        // while (this.nextNoteIndex < this.notes.length) {
        //     const n = this.notes[this.nextNoteIndex];
        //     if (this.clock - n.time > this._limitWindow()) {
        //         this._registerMiss();
        //         this.nextNoteIndex++;
        //     } else break;
        // }
    }

    _limitWindow() { return beatInterval(this.bpm) * 0.15; }

    clickAt(cx, cy) {
        if (this.state !== STATE.PLAYING) return { type: 'inactive' };
        if (this.nextNoteIndex >= this.notes.length) return { type: 'none' };

        const note = this.notes[this.nextNoteIndex];
        const dx = Math.abs(cx - note.x);
        const delta = this.clock - note.time;

        if (dx > BASE_RADIUS / 2) {
            return { type: 'miss_click' };
        }
        if (isHit(delta, this.bpm)) {
            const points = scoreForHit(delta, this.combo, this.bpm);
            this.combo++;
            this.maxCombo = Math.max(this.maxCombo, this.combo);
            this.score += points;
            this.hits++;
            this.nextNoteIndex++;
            return {
                type: 'hit', delta, points,
                accuracy: accuracy(delta, this.bpm),
                multiplier: comboMultiplier(this.combo - 1),
            };
        }
        this._registerMiss();
        this.nextNoteIndex++;
        return { type: 'miss', delta };
    }

    _registerMiss() {
        this.combo = 0;
        this.misses++;

        // Если промахов 10 — игра заканчивается
        if (this.misses >= 10) {
            this.state = "GAME_OVER";
            console.log("Игра окончена! Слишком много промахов.");
        }
    }

    isFinished() {
        return this.state === STATE.PLAYING && this.nextNoteIndex >= this.notes.length;
    }

    finish() {
        if (this.state === STATE.PLAYING) this.state = STATE.GAME_OVER;
    }

    stats() {
        return {
            score: this.score,
            combo: this.combo,
            maxCombo: this.maxCombo,
            hits: this.hits,
            misses: this.misses,
            accuracy: this.hits + this.misses > 0 ? this.hits / (this.hits + this.misses) : 0,
            multiplier: comboMultiplier(this.combo),
        };
    }

    //  ЛР 5
    handleClick(x, y) {
        if (this.state !== STATE.PLAYING) return;

        // Ищем ближайшую активную ноту, по которой кликнули
        for (let i = 0; i < this.notes.length; i++) {
            const note = this.notes[i];
            if (note.status === 'active') {
                const dist = Math.hypot(note.x - x, note.y - y);
                if (dist < 40) { // Если попали в радиус ноты
                    note.status = 'hit';
                    this.score += 100;
                    this.combo++;
                    this.hits++;
                    this.maxCombo = Math.max(this.maxCombo, this.combo);

                    // --- ДОБАВЛЯЕМ УСЛОВИЕ ПОБЕДЫ ---
                    if (this.score >= 3000) {
                        this.state = "WIN";
                        console.log("Победа! Вы набрали 3000 очков.");
                    }

                    if (i === this.nextNoteIndex) {
                        this.nextNoteIndex++;
                    }
                    return; // Выходим, так как попали
                }
            }
        }

        // Если никуда не попали — промах
        this.combo = 0;
        this.misses++;
        if (this.misses >= 10) {
            this.state = "GAME_OVER";
            console.log("Игра окончена! Слишком много промахов.");
        }
    }

    //  метод для кнопки сценария
    addNote(x, y) {
        this.notes.push({ x: x, y: y, status: 'active', time: this.clock });
    }

    cleanupMissedNotes() {
        if (this.state !== STATE.PLAYING) return;

        // Проходим по всем нотам. Если нота висит дольше 3 секунд — это промах.
        for (let i = this.notes.length - 1; i >= 0; i--) {
            const note = this.notes[i];
            if (note.status === 'active' && (this.clock - note.time) > 3000) {
                note.status = 'miss';
                this.misses++;
                this.combo = 0;

                if (this.misses >= 10) {
                    this.state = "GAME_OVER";
                    console.log("Игра окончена! Слишком много промахов.");
                }
            }
        }
    }
}