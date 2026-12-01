import { DEFAULT_BPM } from './constants.js';

export function beatInterval(bpm = DEFAULT_BPM) {
    if (bpm <= 0) throw new Error('BPM must be positive');
    return 60000 / bpm;
}

export function hitWindow(bpm = DEFAULT_BPM, windowRatio = 0.15) {
    return beatInterval(bpm) * windowRatio;
}

export function accuracy(deltaMs, bpm = DEFAULT_BPM, windowRatio = 0.15) {
    const w = hitWindow(bpm, windowRatio);
    return Math.max(0, 1 - Math.abs(deltaMs) / w);
}

export function isHit(deltaMs, bpm = DEFAULT_BPM, windowRatio = 0.15) {
    return Math.abs(deltaMs) <= hitWindow(bpm, windowRatio);
}

export function comboMultiplier(combo) {
    return Math.min(Math.floor(combo / 5) + 1, 3);
}

export function scoreForHit(deltaMs, combo, bpm = DEFAULT_BPM) {
    return Math.round(100 * accuracy(deltaMs, bpm) * comboMultiplier(combo));
}