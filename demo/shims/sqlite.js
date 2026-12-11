// Giả lập node:sqlite (DatabaseSync) bằng sql.js, lưu vào localStorage
const KEY = 'studio-demo-db';
class Stmt {
  constructor(db, sql) { this.db = db; this.sql = sql; }
  _use(p, cb) { const s = this.db.prepare(this.sql); try { if (p.length) s.bind(p); return cb(s); } finally { s.free(); } }
  all(...p) { return this._use(p, (s) => { const out = []; while (s.step()) out.push(s.getAsObject()); return out; }); }
  get(...p) { return this._use(p, (s) => (s.step() ? s.getAsObject() : undefined)); }
  run(...p) {
    this._use(p, (s) => s.step());
    return { changes: this.db.getRowsModified(), lastInsertRowid: this.db.exec('SELECT last_insert_rowid()')[0].values[0][0] };
  }
}
class DatabaseSync {
  constructor() {
    let data = null;
    try { const s = localStorage.getItem(KEY); if (s) data = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); } catch {}
    try { this.db = new globalThis.__SQL.Database(data); this.db.exec('SELECT count(*) FROM sqlite_master'); }
    catch { this.db = new globalThis.__SQL.Database(); }
    globalThis.__studioDb = this;
  }
  exec(sql) { this.db.exec(sql); }
  prepare(sql) { return new Stmt(this.db, sql); }
  save() {
    try {
      const bytes = this.db.export();
      this.db.exec('PRAGMA foreign_keys = ON');
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      localStorage.setItem(KEY, btoa(s));
    } catch (e) { console.warn('Không lưu được dữ liệu demo', e); }
  }
}
module.exports = { DatabaseSync, KEY };
