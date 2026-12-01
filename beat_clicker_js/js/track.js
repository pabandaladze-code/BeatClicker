export class BeatTrack {
  constructor(name, bpm, notes) {
    this.name = name;
    this.bpm = bpm;
    this.notes = notes;
  }

  static validate(cfg) {
    if (!cfg || typeof cfg !== 'object') throw new Error('Конфиг не объект');
    if (typeof cfg.name !== 'string' || !cfg.name) throw new Error('name обязателен');
    if (typeof cfg.bpm !== 'number' || cfg.bpm <= 0) throw new Error('bpm должен быть > 0');
    if (!Array.isArray(cfg.notes)) throw new Error('notes должен быть массивом');
    cfg.notes.forEach((n, i) => {
      if (typeof n.time !== 'number') throw new Error(`notes[${i}].time — число`);
      if (typeof n.x !== 'number') throw new Error(`notes[${i}].x — число`);
    });
  }

  static fromJSON(text) {
    let cfg;
    try { cfg = JSON.parse(text); }
    catch (e) { throw new Error(`Ошибка парсинга JSON: ${e.message}`); }
    BeatTrack.validate(cfg);
    return new BeatTrack(cfg.name, cfg.bpm, cfg.notes);
  }
}