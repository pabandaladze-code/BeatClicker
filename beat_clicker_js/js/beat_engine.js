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
        while (this.nextNoteIndex < this.notes.length) {
            const n = this.notes[this.nextNoteIndex];
            if (this.clock - n.time > this._limitWindow()) {
                this._registerMiss();
                this.nextNoteIndex++;
            } else break;
        }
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
        for (let i = 0; i < this.notes.length; i++) {
            const note = this.notes[i];
            if (note.status !== 'hit' && note.status !== 'miss') {
                const dist = Math.hypot(note.x - x, note.y - y);
                if (dist < 40) { // Если кликнули близко
                    note.status = 'hit';
                    this.score += 100;
                    this.combo++;
                    return;
                }
            }
        }
        this.combo = 0; // Промах
    }

    //  метод для кнопки сценария
    addNote(x, y) {
        this.notes.push({ x: x, y: y, status: 'active', time: this.clock });
    }
}