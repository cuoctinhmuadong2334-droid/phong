// Kết nối SQLite (built-in node:sqlite, cần Node >= 22.5) + schema + helper
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'studio.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, phone TEXT, email TEXT, address TEXT, social TEXT, note TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS shows (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  show_id INTEGER NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT, fee INTEGER DEFAULT 0,
  status TEXT DEFAULT 'pending',            -- pending | accepted | declined
  note TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS payroll_adjustments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month TEXT NOT NULL, amount INTEGER NOT NULL, note TEXT, created_at TEXT
);
CREATE TABLE IF NOT EXISTS payroll_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month TEXT NOT NULL, amount INTEGER NOT NULL, note TEXT, paid_at TEXT
);
CREATE TABLE IF NOT EXISTS contract_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT
);
CREATE TABLE IF NOT EXISTS contracts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  show_id INTEGER REFERENCES shows(id) ON DELETE SET NULL,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  title TEXT NOT NULL, body TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'draft',              -- draft | sent | signed
  signer_name TEXT, signature TEXT, signed_at TEXT, signed_ip TEXT,
  created_at TEXT
);
CREATE TABLE IF NOT EXISTS rentals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  show_id INTEGER REFERENCES shows(id) ON DELETE SET NULL,
  date TEXT NOT NULL, category TEXT, amount INTEGER NOT NULL, note TEXT, created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_shows_date ON shows(date);
CREATE INDEX IF NOT EXISTS idx_assign_show ON assignments(show_id);
CREATE INDEX IF NOT EXISTS idx_assign_user ON assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_pay_show ON payments(show_id);
`);

// ---------- helpers ----------
const clean = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const all = (sql, ...p) => db.prepare(sql).all(...p.map(clean));
const get = (sql, ...p) => db.prepare(sql).get(...p.map(clean));
const run = (sql, ...p) => db.prepare(sql).run(...p.map(clean));

function insert(table, obj) {
  const keys = Object.keys(obj);
  const r = run(
    `INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`,
    ...keys.map((k) => obj[k])
  );
  return Number(r.lastInsertRowid);
}
function update(table, id, obj) {
  const keys = Object.keys(obj);
  if (!keys.length) return 0;
  return run(`UPDATE ${table} SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`, ...keys.map((k) => obj[k]), id).changes;
}
function tx(fn) {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

function getSettings() {
  const o = {};
  for (const r of all('SELECT key, value FROM settings')) o[r.key] = r.value;
  return o;
}
function setSetting(key, value) {
  run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, value == null ? '' : String(value));
}

module.exports = { db, all, get, run, insert, update, tx, getSettings, setSetting, DB_PATH };
