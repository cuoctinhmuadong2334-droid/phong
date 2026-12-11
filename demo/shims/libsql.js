// Giả lập @libsql/client bằng sql.js (chạy trong trình duyệt), lưu vào localStorage
const KEY = 'studio-demo-db';
function load() {
  let data = null;
  try { const s = localStorage.getItem(KEY); if (s) data = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); } catch {}
  try { const db = new globalThis.__SQL.Database(data); db.exec('SELECT count(*) FROM sqlite_master'); return db; }
  catch { return new globalThis.__SQL.Database(); }
}
function execute(db, stmt) {
  const { sql, args = [] } = typeof stmt === 'string' ? { sql: stmt } : stmt;
  const s = db.prepare(sql);
  try {
    if (args.length) s.bind(args);
    const columns = s.getColumnNames(), rows = [];
    while (s.step()) rows.push(s.get());
    const isWrite = !/^\s*(SELECT|PRAGMA|WITH)\b/i.test(sql);
    return { columns, rows, rowsAffected: isWrite ? db.getRowsModified() : 0, lastInsertRowid: isWrite ? db.exec('SELECT last_insert_rowid()')[0].values[0][0] : undefined };
  } finally { s.free(); }
}
function createClient() {
  const db = load();
  const client = {
    db,
    execute: async (stmt) => execute(db, stmt),
    executeMultiple: async (sql) => { db.exec(sql); },
    transaction: async () => {
      db.exec('BEGIN');
      return { execute: async (stmt) => execute(db, stmt), commit: async () => db.exec('COMMIT'), rollback: async () => db.exec('ROLLBACK'), close() {} };
    },
    save() {
      try {
        const bytes = db.export();
        let s = '';
        for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        localStorage.setItem(KEY, btoa(s));
      } catch (e) { console.warn('Không lưu được dữ liệu demo', e); }
    },
  };
  globalThis.__studioDb = client;
  return client;
}
module.exports = { createClient, KEY };
