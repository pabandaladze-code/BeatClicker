import { BeatEngine } from './beat_engine.js';
import { BeatTrack } from './track.js';

export class Game {
    constructor(engine = new BeatEngine()) {
        this.engine = engine;
        this.events = [];
    }

    loadTrack(text) { // вызывает BeatTrack.fromJSON и стартует движок с нотами
        const track = BeatTrack.fromJSON(text); 
        this.engine.bpm = track.bpm;
        this.engine.start(track.notes);
        return track;
    }

    tick(dt, input = null) { // сдвигает время через this.engine.update(dt)
        if (input && input.type === 'click') { //) вызывает this.engine.clickAt(input.x, input.y) и записывает событие в this.events.push(...)
            this.engine.update(dt);
            const res = this.engine.clickAt(input.x, input.y);
            this.events.push({ t: this.engine.clock, ...res }); //за счёт этого набираются попадания (2 хита), промахи (0 промахов) и комбо (combo=2)
            if (this.engine.isFinished()) this.engine.finish();
            return res;
        }
        this.engine.update(dt);
        if (this.engine.isFinished()) this.engine.finish(); //в tick проверяет, закончился ли трек/сессия, и переводит движок в финальное состояние — это даёт Game: state=GameOver.
        return null;
    }

    runScenario(steps) {  // принимает массив шагов вида { dt: число, click?: { type: 'click', x: число, y: число } }, вызывает this.tick для каждого шага и возвращает this.engine.stats()
        for (const step of steps) {
            this.tick(step.dt, step.click ?? null);
        }
        return this.engine.stats();
    }
}