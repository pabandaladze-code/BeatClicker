import { BeatEngine } from './beat_engine.js';
import { BeatTrack } from './track.js';

export class Game {
    constructor(engine = new BeatEngine()) {
        this.engine = engine;
        this.events = [];
    }

    loadTrack(text) {
        const track = BeatTrack.fromJSON(text);
        this.engine.bpm = track.bpm;
        this.engine.start(track.notes);
        return track;
    }

    tick(dt, input = null) {
        if (input && input.type === 'click') {
            this.engine.update(dt);
            const res = this.engine.clickAt(input.x, input.y);
            this.events.push({ t: this.engine.clock, ...res });
            if (this.engine.isFinished()) this.engine.finish();
            return res;
        }
        this.engine.update(dt);
        if (this.engine.isFinished()) this.engine.finish();
        return null;
    }

    runScenario(steps) {
        for (const step of steps) {
            this.tick(step.dt, step.click ?? null);
        }
        return this.engine.stats();
    }
}