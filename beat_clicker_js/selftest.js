import { beatInterval, hitWindow, accuracy, isHit, comboMultiplier, scoreForHit } from './js/calc.js';
import { Rect } from './js/rect.js';
import { BeatTrack } from './js/track.js';
import { BeatEngine } from './js/beat_engine.js';
import { Game } from './js/game.js';
import { STATE } from './js/constants.js';

let passed = 0, failed = 0;
function check(name, cond) {
    if (cond) { passed++; console.log(`✅ ${name}`); }
    else { failed++; console.error(`❌ ${name}`); }
}

const a = new Rect(0, 0, 10, 10);
const b = new Rect(5, 5, 10, 10);
check('Rect: центр', a.centerx === 5 && a.centery === 5);
check('Rect: move — копия', (() => { const m = a.move(10, 0); return m.x === 10 && a.x === 0; })());
check('Rect: colliderect true', a.colliderect(b));
check('Rect: colliderect false', !a.colliderect(new Rect(100, 100, 5, 5)));
check('Rect: collidepoint внутри', a.collidepoint(3, 3));
check('Rect: collidepoint снаружи', !a.collidepoint(15, 3));

check('beatInterval(120)=500', beatInterval(120) === 500);
check('beatInterval(60)=1000', beatInterval(60) === 1000);
check('hitWindow(120)=75', Math.abs(hitWindow(120) - 75) < 1e-9);
check('hitWindow(60)=150', Math.abs(hitWindow(60) - 150) < 1e-9);
check('accuracy(0)=1', accuracy(0) === 1);
check('accuracy(75)=0', Math.abs(accuracy(75)) < 1e-9);
check('accuracy монотонна', accuracy(10) > accuracy(50));
check('isHit(±75) true', isHit(75) && isHit(-75));
check('isHit(76) false', !isHit(76));

check('comboMultiplier(0)=1', comboMultiplier(0) === 1);
check('comboMultiplier(5)=2', comboMultiplier(5) === 2);
check('comboMultiplier(10)=3', comboMultiplier(10) === 3);
check('comboMultiplier(100)=3 (кап)', comboMultiplier(100) === 3);
check('scoreForHit(0,0)=100', scoreForHit(0, 0) === 100);
check('scoreForHit(0,5)=200', scoreForHit(0, 5) === 200);

check('fromJSON корректный', (() => {
    const t = BeatTrack.fromJSON(JSON.stringify({ name: 'T', bpm: 120, notes: [{ time: 0, x: 100 }] }));
    return t.bpm === 120 && t.notes.length === 1;
})());
check('fromJSON битый — throw', (() => { try { BeatTrack.fromJSON('{oops'); return false; } catch { return true; } })());
check('fromJSON bpm<=0 — throw', (() => { try { BeatTrack.fromJSON('{"name":"T","bpm":-1,"notes":[]}'); return false; } catch { return true; } })());
check('fromJSON notes не массив — throw', (() => { try { BeatTrack.fromJSON('{"name":"T","bpm":120,"notes":5}'); return false; } catch { return true; } })());

const eng = new BeatEngine(120);
eng.start([{ time: 500, x: 100 }]);
check('старт: state=Playing', eng.state === STATE.PLAYING);
check('старт: score=0', eng.score === 0);
eng.clock = 500;
const r = eng.clickAt(100, 0);
check('точный клик — hit', r.type === 'hit');
check('hit: очки > 0', r.points > 0);
check('hit: combo=1', eng.combo === 1);
check('hit: нота обработана', eng.nextNoteIndex === 1);
eng.finish();
check('после finish: state=GameOver', eng.state === STATE.GAME_OVER);

const eng2 = new BeatEngine(120);
eng2.start([{ time: 0, x: 100 }]);
eng2.clock = 0;
check('клик мимо X — miss_click', eng2.clickAt(500, 0).type === 'miss_click');
check('клик мимо X — combo=0', eng2.combo === 0);

const eng3 = new BeatEngine(120);
eng3.start([{ time: 100, x: 100 }]);
eng3.clock = 1000;
check('поздний клик — miss', eng3.clickAt(100, 0).type === 'miss');
check('после miss — combo=0', eng3.combo === 0);

const eng4 = new BeatEngine(120);
eng4.start([{ time: 100, x: 100 }]);
eng4.update(500);
check('пропуск по времени — miss', eng4.misses === 1);
check('пропуск — нота сдвинута', eng4.nextNoteIndex === 1);
check('пропуск — isFinished', eng4.isFinished());

const game = new Game(new BeatEngine(120));
const track = game.loadTrack(JSON.stringify({
    name: 'Demo', bpm: 120,
    notes: [{ time: 500, x: 100 }, { time: 1000, x: 200 }],
}));
check('Game: трек загружен', track.name === 'Demo');
const stats = game.runScenario([
    { dt: 500, click: { type: 'click', x: 100, y: 0 } },
    { dt: 500 },
    { dt: 0, click: { type: 'click', x: 200, y: 0 } },
]);
check('Game: 2 хита', stats.hits === 2);
check('Game: 0 промахов', stats.misses === 0);
check('Game: combo=2', stats.combo === 2);
check('Game: accuracy=1', stats.accuracy === 1);
check('Game: state=GameOver', game.engine.state === STATE.GAME_OVER);

console.log(`\nПройдено: ${passed}, провалено: ${failed}`);
if (failed > 0) process.exit(1);