// Kết nối database qua @libsql/client:
// - Mặc định: file SQLite trên máy (DB_PATH, mặc định data/studio.db)
// - Đặt DB_URL=libsql://...turso.io + DB_AUTH_TOKEN để dùng Turso (database SQLite miễn phí trên mạng)
const { createClient } = require('@libsql/client');
const { AsyncLocalStorage } = require('node:async_hooks');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'studio.db');
const DB_URL = process.env.DB_URL || 'file:' + DB_PATH;
const isLocal = DB_URL.startsWith('file:');
if (isLocal) fs.mkdirSync(path.dirname(DB_URL.slice(5)), { recursive: true });

const client = createClient({ url: DB_URL, authToken: process.env.DB_AUTH_TOKEN || undefined });
const txStore = new AsyncLocalStorage(); // giao dịch đang chạy (nếu có)

// Mỗi studio / cá nhân là 1 "không gian" riêng: mọi bảng dữ liệu đều có studio_id
const TENANT_TABLES = ['users', 'customers', 'shows', 'assignments', 'payroll_adjustments', 'payroll_payments', 'contract_templates', 'contracts', 'rentals', 'payments', 'inventory_items', 'expenses'];

const SCHEMA = `CREATE TABLE IF NOT EXISTS studios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'studio',      -- studio | personal
  invite_code TEXT UNIQUE,                  -- mã mời nhân sự vào studio
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS studio_settings (
  studio_id INTEGER NOT NULL, key TEXT NOT NULL, value TEXT,
  PRIMARY KEY (studio_id, key)
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  studio_id INTEGER,
  name TEXT NOT NULL,
  phone TEXT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',      -- admin | member
  skills TEXT,                              -- Chụp chính, Chụp phụ, Quay, Makeup...
  default_fee INTEGER DEFAULT 0,
  bank_info TEXT,
  active INTEGER DEFAULT 1,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT,
  expires_at TEXT
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT); -- bản cũ (1 studio), chỉ dùng để chuyển dữ liệu
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER,
  name TEXT NOT NULL, phone TEXT, email TEXT, address TEXT, social TEXT, note TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS shows (
  id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER,
  title TEXT NOT NULL,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  type TEXT,
  date TEXT NOT NULL, start_time TEXT, end_time TEXT,
  location TEXT, package TEXT,
  price INTEGER DEFAULT 0,
  deposit_amount INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',            -- pending | confirmed | done | cancelled
  delivery_date TEXT, delivery_status TEXT DEFAULT 'none', -- none | editing | delivered
  note TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER,
  show_id INTEGER NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT, fee INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',            -- pending | accepted | declined
  note TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS payroll_adjustments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month TEXT NOT NULL, amount INTEGER NOT NULL, note TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS payroll_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month TEXT NOT NULL, amount INTEGER NOT NULL, note TEXT, paid_at TEXT
);
CREATE TABLE IF NOT EXISTS contract_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER, name TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT
);
CREATE TABLE IF NOT EXISTS contracts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER,
  show_id INTEGER REFERENCES shows(id) ON DELETE SET NULL,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  title TEXT NOT NULL, body TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'draft',              -- draft | sent | signed
  signer_name TEXT, signature TEXT, signed_at TEXT, signed_ip TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS rentals (
  id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  show_id INTEGER REFERENCES shows(id) ON DELETE SET NULL,
  start_date TEXT, due_date TEXT, returned_at TEXT,
  rental_fee INTEGER DEFAULT 0,
  deposit_amount INTEGER DEFAULT 0,
  deposit_status TEXT DEFAULT 'holding',    -- none | holding | refunded | partial | deducted
  deposit_refunded INTEGER DEFAULT 0,
  status TEXT DEFAULT 'out',                -- out | returned
  note TEXT, return_note TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER,
  show_id INTEGER REFERENCES shows(id) ON DELETE SET NULL,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  rental_id INTEGER REFERENCES rentals(id) ON DELETE SET NULL,
  kind TEXT DEFAULT 'deposit',              -- deposit | final | rental_deposit | other
  amount INTEGER NOT NULL,
  content TEXT,
  due_date TEXT,
  status TEXT DEFAULT 'pending',            -- pending | paid | cancelled
  token TEXT UNIQUE NOT NULL,
  method TEXT, paid_at TEXT, note TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS inventory_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER,
  name TEXT NOT NULL, category TEXT, size TEXT,
  quantity INTEGER DEFAULT 1,
  rental_price INTEGER DEFAULT 0,
  deposit_amount INTEGER DEFAULT 0,
  condition TEXT, note TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS rental_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rental_id INTEGER NOT NULL REFERENCES rentals(id) ON DELETE CASCADE,
  item_id INTEGER NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
  qty INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT, studio_id INTEGER,
  show_id INTEGER REFERENCES shows(id) ON DELETE SET NULL,
  date TEXT NOT NULL, category TEXT, amount INTEGER NOT NULL, note TEXT, created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_shows_date ON shows(date);
CREATE INDEX IF NOT EXISTS idx_assign_show ON assignments(show_id);
CREATE INDEX IF NOT EXISTS idx_assign_user ON assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_pay_show ON payments(show_id);
`;
// Tạo sau khi đã thêm cột studio_id cho database cũ
const INDEXES = TENANT_TABLES.map((t) => `CREATE INDEX IF NOT EXISTS idx_${t}_studio ON ${t}(studio_id);`).join('\n');

// ---------- helpers (đều trả Promise) ----------
const clean = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const exec = (sql, p = []) => (txStore.getStore() || client).execute({ sql, args: p.map(clean) });
const toObjects = (rs) => rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]])));
const all = async (sql, ...p) => toObjects(await exec(sql, p));
const get = async (sql, ...p) => toObjects(await exec(sql, p))[0];
const run = async (sql, ...p) => { const r = await exec(sql, p); return { changes: r.rowsAffected, lastInsertRowid: Number(r.lastInsertRowid ?? 0) }; };

async function insert(table, obj) {
  const keys = Object.keys(obj);
  const r = await run(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`, ...keys.map((k) => obj[k]));
  return r.lastInsertRowid;
}
async function update(table, id, obj) {
  const keys = Object.keys(obj);
  if (!keys.length) return 0;
  return (await run(`UPDATE ${table} SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`, ...keys.map((k) => obj[k]), id)).changes;
}
// Giao dịch: mọi lệnh all/get/run bên trong fn tự chạy trong cùng transaction
async function tx(fn) {
  if (txStore.getStore()) return fn();
  const t = await client.transaction('write');
  try { const r = await txStore.run(t, fn); await t.commit(); return r; }
  catch (e) { await t.rollback().catch(() => {}); throw e; }
  finally { t.close(); }
}

// Mã mời: 8 ký tự, bỏ các ký tự dễ nhầm (0/O, 1/I/L)
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
async function newInviteCode() {
  for (;;) {
    const code = Array.from(crypto.randomBytes(8), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
    if (!(await get('SELECT id FROM studios WHERE invite_code=?', code))) return code;
  }
}
async function createStudio(name, kind, createdAt) {
  return insert('studios', { name, kind: kind === 'personal' ? 'personal' : 'studio', invite_code: await newInviteCode(), created_at: createdAt });
}

// Cài đặt của 1 studio (tên/loại lấy từ bảng studios)
async function getSettings(studioId) {
  const o = {};
  for (const r of await all('SELECT key, value FROM studio_settings WHERE studio_id=?', studioId)) o[r.key] = r.value;
  const st = await get('SELECT * FROM studios WHERE id=?', studioId);
  if (st) Object.assign(o, { studio_name: st.name, studio_kind: st.kind, invite_code: st.invite_code });
  return o;
}
async function setSetting(studioId, key, value) {
  await run('INSERT INTO studio_settings (studio_id, key, value) VALUES (?, ?, ?) ON CONFLICT(studio_id, key) DO UPDATE SET value=excluded.value', studioId, key, value == null ? '' : String(value));
}

// Database bản cũ (1 studio): thêm cột studio_id, gom toàn bộ dữ liệu cũ vào studio đầu tiên
async function migrate() {
  for (const t of TENANT_TABLES) {
    const cols = await all(`PRAGMA table_info(${t})`);
    if (!cols.some((c) => c.name === 'studio_id')) await run(`ALTER TABLE ${t} ADD COLUMN studio_id INTEGER`);
  }
  if (await get('SELECT id FROM users WHERE studio_id IS NULL LIMIT 1')) {
    await tx(async () => {
      const name = (await get(`SELECT value FROM settings WHERE key='studio_name'`))?.value || 'Studio';
      const d = new Date(), p = (n) => String(n).padStart(2, '0');
      const id = await createStudio(name, 'studio', `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`);
      for (const t of TENANT_TABLES) await run(`UPDATE ${t} SET studio_id=? WHERE studio_id IS NULL`, id);
      await run(`INSERT OR IGNORE INTO studio_settings (studio_id, key, value) SELECT ?, key, value FROM settings WHERE key!='studio_name'`, id);
    });
  }
  await client.executeMultiple(INDEXES);
}

const ready = (async () => {
  if (isLocal) { try { await client.execute('PRAGMA journal_mode = WAL'); } catch {} }
  await client.executeMultiple(SCHEMA);
  await migrate();
})();

module.exports = { client, all, get, run, insert, update, tx, getSettings, setSetting, createStudio, newInviteCode, ready, DB_PATH, DB_URL, TENANT_TABLES };
