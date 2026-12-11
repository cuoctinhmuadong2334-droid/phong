process.env.TZ = process.env.TZ || 'Asia/Ho_Chi_Minh';

const express = require('express');
const crypto = require('crypto');
const path = require('path');
const QRCode = require('qrcode');
const { all, get, run, insert, tx, getSettings, setSetting, createStudio, newInviteCode, ready: dbReady, DB_URL } = require('./src/db');
const { BANKS, buildVietQR, toTransferText, bankName } = require('./src/vietqr');
const { seedTemplate, seedDemo } = require('./src/seed');

const app = express();
app.set('trust proxy', 1); // chỉ tin 1 lớp proxy (Render/Nginx), tránh giả mạo IP qua X-Forwarded-For
app.use(express.json({ limit: '2mb' }));
app.use((req, res, next) => { if (!req.body || typeof req.body !== 'object') req.body = {}; next(); });

// ---------- tiện ích ----------
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const now = () => { const d = new Date(); return `${ymd(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
const thisMonth = () => ymd().slice(0, 7);
const token = (n = 16) => crypto.randomBytes(n).toString('hex');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const money = (n) => (Number(n) || 0).toLocaleString('vi-VN') + ' đ';
const fmtDate = (s) => (s ? s.split('-').reverse().join('/') : '');

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(pw, salt, 64).toString('hex');
}
function checkPassword(pw, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const h = crypto.scryptSync(pw, salt, 64);
  return crypto.timingSafeEqual(h, Buffer.from(hash, 'hex'));
}

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const bad = (msg) => { throw new HttpError(400, msg); };
const notFound = (what = 'Không tìm thấy') => { throw new HttpError(404, what); };

// Giá trị mặc định chỉ áp dụng khi field trống (null/undefined), không bị null ghi đè
const withDefaults = (def, d) => {
  const o = { ...def };
  for (const [k, v] of Object.entries(d)) if (v !== null && v !== undefined) o[k] = v; else if (!(k in def)) o[k] = v;
  return o;
};

// Lấy & ép kiểu field theo whitelist
function pick(body, spec) {
  const o = {};
  for (const [k, type] of Object.entries(spec)) {
    if (body[k] === undefined) continue;
    let v = body[k];
    if (v === '' || v === null) { o[k] = type === 'int' ? 0 : null; continue; }
    if (type === 'int') { v = Math.round(Number(String(v).replace(/[^\d-]/g, ''))); if (!Number.isFinite(v)) bad(`Giá trị không hợp lệ: ${k}`); }
    else if (type === 'id') { v = Number(v) || null; }
    else if (type === 'date') { if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) bad(`Ngày không hợp lệ: ${k}`); }
    else if (type === 'time') { if (!/^\d{2}:\d{2}$/.test(v)) bad(`Giờ không hợp lệ: ${k}`); }
    else if (Array.isArray(type)) { if (!type.includes(v)) bad(`Giá trị không hợp lệ: ${k}`); }
    else v = String(v).slice(0, 20000);
    o[k] = v;
  }
  return o;
}

// ---------- dữ liệu theo studio ----------
// Mỗi tài khoản thuộc 1 studio (hoặc không gian cá nhân); mọi truy vấn đều lọc theo studio_id
const SID = (req) => req.user.studio_id;
// Kiểm tra id (khách, show, nhân sự...) gửi lên có thuộc studio này không
async function own(table, id, sid, msg = 'Dữ liệu không hợp lệ') {
  if (!id) return null;
  const r = await get(`SELECT * FROM ${table} WHERE id=? AND studio_id=?`, id, sid);
  if (!r) bad(msg);
  return r;
}
async function updateOwn(table, sid, id, obj) {
  const keys = Object.keys(obj);
  if (!keys.length) { if (!await get(`SELECT id FROM ${table} WHERE id=? AND studio_id=?`, id, sid)) notFound(); return; }
  const r = await run(`UPDATE ${table} SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=? AND studio_id=?`, ...keys.map((k) => obj[k]), id, sid);
  if (!r.changes) notFound();
}
const deleteOwn = (table, sid, id) => run(`DELETE FROM ${table} WHERE id=? AND studio_id=?`, id, sid);

// ---------- auth ----------
function parseCookies(h = '') {
  return Object.fromEntries(h.split(';').map((c) => c.trim().split('=')).filter((p) => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
}
async function createSession(res, req, userId) {
  const t = token(32);
  const exp = new Date(Date.now() + 30 * 864e5);
  await insert('sessions', { token_hash: sha(t), user_id: userId, created_at: now(), expires_at: exp.toISOString() });
  const secure = req.secure ? '; Secure' : '';
  res.setHeader('Set-Cookie', `sid=${t}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${30 * 86400}${secure}`);
}
async function auth(req, res, next) {
  const t = parseCookies(req.headers.cookie).sid;
  const u = t && await get(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id JOIN studios st ON st.id=u.studio_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1`, sha(t), new Date().toISOString());
  if (!u) return res.status(401).json({ error: 'Vui lòng đăng nhập' });
  req.user = u;
  next();
}
const admin = (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Chỉ quản lý studio mới có quyền này' }));
const publicUser = (u) => ({ id: u.id, name: u.name, phone: u.phone, username: u.username, role: u.role, skills: u.skills, default_fee: u.default_fee, bank_info: u.bank_info, active: u.active });

const loginAttempts = new Map();
function rateLimit(key, max = 10) {
  if (loginAttempts.size > 1000) for (const [k, v] of loginAttempts) if (Date.now() - v.t > 15 * 60e3) loginAttempts.delete(k);
  const e = loginAttempts.get(key) || { n: 0, t: Date.now() };
  if (Date.now() - e.t > 15 * 60e3) { e.n = 0; e.t = Date.now(); }
  e.n++; loginAttempts.set(key, e);
  if (e.n > max) throw new HttpError(429, 'Thử quá nhiều lần, vui lòng đợi 15 phút');
}

const api = express.Router();

api.get('/setup-status', async (req, res) => {
  res.json({ needsSetup: !await get('SELECT id FROM users LIMIT 1') });
});

// Xem trước studio từ mã mời (trước khi đăng ký)
api.get('/invite/:code', async (req, res) => {
  rateLimit('invite:' + req.ip, 30);
  const st = await get('SELECT name, kind FROM studios WHERE invite_code=?', String(req.params.code).trim().toUpperCase());
  if (!st) notFound('Mã mời không đúng hoặc đã được đổi');
  res.json({ studio_name: st.name, studio_kind: st.kind });
});

// Đăng ký: mở studio / quản lý cá nhân (thành quản lý) hoặc tham gia studio bằng mã mời (thành ekip)
api.post('/register', async (req, res) => {
  rateLimit('register:' + req.ip, 20);
  const { name, phone, username, password, invite_code, studio_name, demo } = req.body;
  const mode = ['studio', 'personal', 'join'].includes(req.body.mode) ? req.body.mode : 'studio';
  if (!name || !String(name).trim() || !username || !password) bad('Vui lòng nhập đủ thông tin');
  if (String(password).length < 6) bad('Mật khẩu tối thiểu 6 ký tự');
  const uname = String(username).trim().toLowerCase();
  if (!/^[a-z0-9._-]{2,32}$/.test(uname)) bad('Tên đăng nhập 2–32 ký tự, chỉ gồm chữ không dấu, số, dấu . _ -');
  if (await get('SELECT id FROM users WHERE username=?', uname)) bad('Tên đăng nhập đã có người dùng, hãy chọn tên khác');
  const user = { name: String(name).trim().slice(0, 120), phone: phone ? String(phone).slice(0, 30) : null, username: uname, password_hash: hashPassword(password), active: 1, created_at: now() };
  let id;
  if (mode === 'join') {
    const st = await get('SELECT id FROM studios WHERE invite_code=?', String(invite_code || '').trim().toUpperCase());
    if (!st) bad('Mã mời không đúng hoặc đã được đổi');
    id = await insert('users', { ...user, studio_id: st.id, role: 'member' });
  } else {
    const sname = String(studio_name || '').trim() || (mode === 'personal' ? user.name : '');
    if (!sname) bad('Nhập tên studio');
    id = await tx(async () => {
      const sid = await createStudio(sname.slice(0, 120), mode, now());
      await setSetting(sid, 'deposit_percent', 30);
      const id = await insert('users', { ...user, studio_id: sid, role: 'admin' });
      await seedTemplate(sid, now());
      if (demo) await seedDemo(sid, { now: now(), hashPassword, ymd });
      return id;
    });
  }
  await createSession(res, req, id);
  res.json({ ok: true });
});
api.post('/login', async (req, res) => {
  const { username, password } = req.body;
  rateLimit(req.ip + ':' + username);
  const u = await get('SELECT * FROM users WHERE username=? AND active=1', String(username || '').trim().toLowerCase());
  if (!u || !checkPassword(String(password || ''), u.password_hash)) bad('Sai tên đăng nhập hoặc mật khẩu');
  loginAttempts.delete(req.ip + ':' + username);
  await createSession(res, req, u.id);
  res.json({ ok: true });
});

// ---------- PUBLIC: khách xem hợp đồng / mã cọc ----------
const studioPublic = async (sid) => {
  const s = await getSettings(sid);
  return { studio_name: s.studio_name, studio_phone: s.studio_phone, studio_address: s.studio_address };
};

api.get('/public/contracts/:token', async (req, res) => {
  const c = await get(`SELECT c.*, cu.name customer_name, s.title show_title, s.date show_date FROM contracts c
    LEFT JOIN customers cu ON cu.id=c.customer_id LEFT JOIN shows s ON s.id=c.show_id WHERE c.token=?`, req.params.token);
  if (!c) notFound('Hợp đồng không tồn tại');
  if (c.status === 'draft') bad('Hợp đồng chưa được gửi');
  const payments = c.show_id ? await all(`SELECT token, kind, amount, status FROM payments WHERE show_id=? AND status!='cancelled' ORDER BY id`, c.show_id) : [];
  res.json({
    ...(await studioPublic(c.studio_id)), title: c.title, body: c.body, status: c.status, customer_name: c.customer_name,
    show_title: c.show_title, show_date: c.show_date, signer_name: c.signer_name, signature: c.signature, signed_at: c.signed_at, payments,
  });
});

api.post('/public/contracts/:token/sign', async (req, res) => {
  const c = await get('SELECT * FROM contracts WHERE token=?', req.params.token);
  if (!c) notFound('Hợp đồng không tồn tại');
  if (c.status === 'signed') bad('Hợp đồng đã được ký');
  if (c.status === 'draft') bad('Hợp đồng chưa được gửi');
  const { signer_name, signature, agree } = req.body;
  if (!agree) bad('Vui lòng xác nhận đã đọc và đồng ý');
  if (!signer_name || String(signer_name).trim().length < 2) bad('Vui lòng nhập họ tên');
  if (typeof signature !== 'string' || !signature.startsWith('data:image/png;base64,') || signature.length > 600000) bad('Chữ ký không hợp lệ');
  await tx(async () => {
    await updateOwn('contracts', c.studio_id, c.id, { status: 'signed', signer_name: String(signer_name).trim().slice(0, 120), signature, signed_at: now(), signed_ip: req.ip });
    if (c.show_id) await run(`UPDATE shows SET status='confirmed' WHERE id=? AND status='pending'`, c.show_id);
  });
  res.json({ ok: true });
});

async function paymentView(p) {
  const s = await getSettings(p.studio_id);
  const bin = s.bank_bin, account = s.bank_account;
  let qr = null, error = null;
  try {
    const payload = buildVietQR({ bin, account, amount: p.amount, content: p.content });
    qr = await QRCode.toString(payload, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', width: 280 });
  } catch (e) { error = e.message; }
  return {
    ...(await studioPublic(p.studio_id)), kind: p.kind, amount: p.amount, content: toTransferText(p.content), status: p.status, paid_at: p.paid_at,
    due_date: p.due_date, bank_name: bankName(bin), bank_account: account, bank_account_name: s.bank_account_name,
    show_title: p.show_title, show_date: p.show_date, customer_name: p.customer_name, qr_svg: qr, error,
  };
}
const PAYMENT_SELECT = `SELECT p.*, s.title show_title, s.date show_date, c.name customer_name FROM payments p
  LEFT JOIN shows s ON s.id=p.show_id LEFT JOIN customers c ON c.id=p.customer_id`;

api.get('/public/payments/:token', async (req, res) => {
  const p = await get(`${PAYMENT_SELECT} WHERE p.token=?`, req.params.token);
  if (!p || p.status === 'cancelled') notFound('Yêu cầu thanh toán không tồn tại');
  res.json(await paymentView(p));
});

// ---------- từ đây cần đăng nhập ----------
api.use(auth);

api.post('/logout', async (req, res) => {
  const t = parseCookies(req.headers.cookie).sid;
  if (t) await run('DELETE FROM sessions WHERE token_hash=?', sha(t));
  res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/; Max-Age=0');
  res.json({ ok: true });
});

api.get('/me', async (req, res) => {
  const s = await getSettings(SID(req));
  const settings = req.user.role === 'admin' ? s : { studio_name: s.studio_name, studio_kind: s.studio_kind };
  res.json({ user: publicUser(req.user), settings, banks: BANKS });
});

api.put('/me', async (req, res) => {
  const d = pick(req.body, { name: 'text', phone: 'text', bank_info: 'text' });
  if (d.name === null) bad('Tên không được trống');
  await updateOwn('users', SID(req), req.user.id, d);
  res.json({ ok: true });
});

api.post('/me/password', async (req, res) => {
  const { old_password, new_password } = req.body;
  if (!checkPassword(String(old_password || ''), req.user.password_hash)) bad('Mật khẩu cũ không đúng');
  if (String(new_password || '').length < 6) bad('Mật khẩu mới tối thiểu 6 ký tự');
  await updateOwn('users', SID(req), req.user.id, { password_hash: hashPassword(new_password) });
  res.json({ ok: true });
});

api.put('/settings', admin, async (req, res) => {
  const sid = SID(req);
  const st = {};
  if (req.body.studio_name !== undefined) { st.name = String(req.body.studio_name || '').trim().slice(0, 120); if (!st.name) bad('Tên không được trống'); }
  if (req.body.studio_kind !== undefined) st.kind = req.body.studio_kind === 'personal' ? 'personal' : 'studio';
  if (Object.keys(st).length) await run(`UPDATE studios SET ${Object.keys(st).map((k) => `${k}=?`).join(',')} WHERE id=?`, ...Object.values(st), sid);
  const keys = ['studio_phone', 'studio_address', 'bank_bin', 'bank_account', 'bank_account_name', 'deposit_percent', 'payroll_note'];
  for (const k of keys) if (req.body[k] !== undefined) await setSetting(sid, k, k === 'bank_account_name' ? toTransferText(req.body[k], 60) : req.body[k]);
  res.json({ ok: true, settings: await getSettings(sid) });
});
// Đổi mã mời (mã cũ hết hiệu lực)
api.post('/studio/invite', admin, async (req, res) => {
  const code = await newInviteCode();
  await run('UPDATE studios SET invite_code=? WHERE id=?', code, SID(req));
  res.json({ invite_code: code });
});

// ---------- Ekip / tài khoản ----------
api.get('/users', async (req, res) => {
  const rows = (await all('SELECT * FROM users WHERE studio_id=? ORDER BY active DESC, role, name', SID(req))).map(publicUser);
  // Thành viên chỉ thấy tên + vai trò của đồng đội
  res.json(req.user.role === 'admin' ? rows : rows.filter((u) => u.active).map((u) => ({ id: u.id, name: u.name, skills: u.skills })));
});

const USER_SPEC = { name: 'text', phone: 'text', username: 'text', role: ['admin', 'member'], skills: 'text', default_fee: 'int', bank_info: 'text', active: 'int' };
api.post('/users', admin, async (req, res) => {
  const d = pick(req.body, USER_SPEC);
  if (!d.name || !d.username) bad('Cần nhập tên và tên đăng nhập');
  if (!req.body.password || String(req.body.password).length < 6) bad('Mật khẩu tối thiểu 6 ký tự');
  d.username = d.username.trim().toLowerCase();
  if (await get('SELECT id FROM users WHERE username=?', d.username)) bad('Tên đăng nhập đã tồn tại');
  const id = await insert('users', { ...withDefaults({ role: 'member', active: 1 }, d), studio_id: SID(req), password_hash: hashPassword(req.body.password), created_at: now() });
  res.json({ id });
});
api.put('/users/:id', admin, async (req, res) => {
  await own('users', req.params.id, SID(req), 'Không tìm thấy thành viên');
  const d = pick(req.body, USER_SPEC);
  if (d.username) {
    d.username = d.username.trim().toLowerCase();
    if (await get('SELECT id FROM users WHERE username=? AND id!=?', d.username, req.params.id)) bad('Tên đăng nhập đã tồn tại');
  }
  if (Number(req.params.id) === req.user.id && (d.role === 'member' || d.active === 0)) bad('Không thể tự hạ quyền / khóa chính mình');
  if (req.body.password) {
    if (String(req.body.password).length < 6) bad('Mật khẩu tối thiểu 6 ký tự');
    d.password_hash = hashPassword(req.body.password);
    await run('DELETE FROM sessions WHERE user_id=?', req.params.id);
  }
  if (d.active === 0) await run('DELETE FROM sessions WHERE user_id=?', req.params.id);
  await updateOwn('users', SID(req), req.params.id, d);
  res.json({ ok: true });
});

// ---------- Khách hàng ----------
const CUSTOMER_SPEC = { name: 'text', phone: 'text', email: 'text', address: 'text', social: 'text', note: 'text' };
api.get('/customers', admin, async (req, res) => {
  res.json(await all(`SELECT c.*,
    (SELECT COUNT(*) FROM shows s WHERE s.customer_id=c.id) show_count,
    (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.customer_id=c.id AND p.status='paid') paid_total
    FROM customers c WHERE c.studio_id=? ORDER BY c.id DESC`, SID(req)));
});
api.get('/customers/:id', admin, async (req, res) => {
  const c = await get('SELECT * FROM customers WHERE id=? AND studio_id=?', req.params.id, SID(req));
  if (!c) notFound();
  c.shows = await all(`${SHOW_SELECT} WHERE s.customer_id=? ORDER BY s.date DESC`, c.id);
  c.payments = await all('SELECT * FROM payments WHERE customer_id=? ORDER BY id DESC', c.id);
  c.rentals = await all('SELECT * FROM rentals WHERE customer_id=? ORDER BY id DESC', c.id);
  res.json(c);
});
api.post('/customers', admin, async (req, res) => {
  const d = pick(req.body, CUSTOMER_SPEC);
  if (!d.name) bad('Cần nhập tên khách');
  res.json({ id: await insert('customers', { ...d, studio_id: SID(req), created_at: now() }) });
});
api.put('/customers/:id', admin, async (req, res) => { await updateOwn('customers', SID(req), req.params.id, pick(req.body, CUSTOMER_SPEC)); res.json({ ok: true }); });
api.delete('/customers/:id', admin, async (req, res) => {
  const id = req.params.id;
  await own('customers', id, SID(req), 'Không tìm thấy khách');
  await tx(async () => {
    for (const t of ['shows', 'contracts', 'payments', 'rentals']) await run(`UPDATE ${t} SET customer_id=NULL WHERE customer_id=?`, id);
    await run('DELETE FROM customers WHERE id=?', id);
  });
  res.json({ ok: true });
});

// ---------- Show / lịch chụp ----------
const SHOW_STATUS = ['pending', 'confirmed', 'done', 'cancelled'];
const SHOW_SPEC = {
  title: 'text', customer_id: 'id', type: 'text', date: 'date', start_time: 'time', end_time: 'time', location: 'text', package: 'text',
  price: 'int', deposit_amount: 'int', status: SHOW_STATUS, delivery_date: 'date', delivery_status: ['none', 'editing', 'delivered'], note: 'text',
};
const SHOW_SELECT = `SELECT s.*, c.name customer_name, c.phone customer_phone,
  (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.show_id=s.id AND p.status='paid' AND p.kind!='rental_deposit') paid,
  (SELECT COUNT(*) FROM assignments a WHERE a.show_id=s.id AND a.status!='declined') crew_count,
  (SELECT GROUP_CONCAT(u.name, ', ') FROM assignments a JOIN users u ON u.id=a.user_id WHERE a.show_id=s.id AND a.status!='declined') crew_names,
  (SELECT COUNT(*) FROM assignments a WHERE a.show_id=s.id AND a.status='pending') crew_pending,
  (SELECT COUNT(*) FROM assignments a WHERE a.show_id=s.id AND a.status='declined') crew_declined,
  (SELECT status FROM contracts k WHERE k.show_id=s.id ORDER BY k.id DESC LIMIT 1) contract_status
  FROM shows s LEFT JOIN customers c ON c.id=s.customer_id`;
const MEMBER_HIDDEN = ['price', 'deposit_amount', 'paid', 'contract_status'];
const forMember = (s) => { for (const k of MEMBER_HIDDEN) delete s[k]; return s; };

api.get('/shows', async (req, res) => {
  const where = ['s.studio_id=?'], p = [SID(req)];
  if (req.query.from) { where.push('s.date>=?'); p.push(req.query.from); }
  if (req.query.to) { where.push('s.date<=?'); p.push(req.query.to); }
  if (req.query.status) { where.push('s.status=?'); p.push(req.query.status); }
  if (req.query.customer_id) { where.push('s.customer_id=?'); p.push(req.query.customer_id); }
  if (req.query.q) { where.push('(s.title LIKE ? OR c.name LIKE ? OR s.location LIKE ? OR c.phone LIKE ?)'); const q = `%${req.query.q}%`; p.push(q, q, q, q); }
  if (req.user.role !== 'admin') {
    where.push(`EXISTS (SELECT 1 FROM assignments a WHERE a.show_id=s.id AND a.user_id=? AND a.status!='declined')`); p.push(req.user.id);
  }
  const order = req.query.order === 'desc' ? 'DESC' : 'ASC';
  let rows = await all(`${SHOW_SELECT} WHERE ${where.join(' AND ')} ORDER BY s.date ${order}, s.start_time ${order}`, ...p);
  if (req.user.role !== 'admin') {
    const mine = Object.fromEntries((await all('SELECT * FROM assignments WHERE user_id=?', req.user.id)).map((a) => [a.show_id, a]));
    rows = rows.map((s) => ({ ...forMember(s), my_assignment: mine[s.id] }));
  }
  res.json(rows);
});

api.get('/shows/:id', async (req, res) => {
  const s = await get(`${SHOW_SELECT} WHERE s.id=? AND s.studio_id=?`, req.params.id, SID(req));
  if (!s) notFound('Không tìm thấy show');
  s.assignments = await all(`SELECT a.*, u.name user_name, u.phone user_phone FROM assignments a JOIN users u ON u.id=a.user_id WHERE a.show_id=? ORDER BY a.id`, s.id);
  if (req.user.role !== 'admin') {
    const mine = s.assignments.find((a) => a.user_id === req.user.id);
    if (!mine) throw new HttpError(403, 'Bạn không tham gia show này');
    forMember(s);
    s.my_assignment = mine;
    s.assignments = s.assignments.map((a) => (a.user_id === req.user.id ? a : { id: a.id, user_name: a.user_name, user_phone: a.user_phone, role: a.role, status: a.status }));
    return res.json(s);
  }
  s.customer = s.customer_id ? await get('SELECT * FROM customers WHERE id=?', s.customer_id) : null;
  s.contracts = await all('SELECT id, title, status, token, signer_name, signed_at, created_at FROM contracts WHERE show_id=? ORDER BY id DESC', s.id);
  s.payments = await all('SELECT * FROM payments WHERE show_id=? ORDER BY id', s.id);
  s.rentals = await all('SELECT * FROM rentals WHERE show_id=? ORDER BY id', s.id);
  s.expenses = await all('SELECT * FROM expenses WHERE show_id=? ORDER BY date', s.id);
  res.json(s);
});

api.post('/shows', admin, async (req, res) => {
  const d = pick(req.body, SHOW_SPEC);
  if (!d.title || !d.date) bad('Cần nhập tên show và ngày chụp');
  await own('customers', d.customer_id, SID(req));
  // Tạo khách mới nhanh nếu có
  if (!d.customer_id && req.body.new_customer_name) {
    d.customer_id = await insert('customers', { studio_id: SID(req), name: String(req.body.new_customer_name), phone: req.body.new_customer_phone || null, created_at: now() });
  }
  res.json({ id: await insert('shows', { ...withDefaults({ status: 'pending' }, d), studio_id: SID(req), created_at: now() }) });
});
api.put('/shows/:id', admin, async (req, res) => {
  const d = pick(req.body, SHOW_SPEC);
  if (d.title === null || d.date === null) bad('Tên show và ngày chụp không được trống');
  await own('customers', d.customer_id, SID(req));
  await updateOwn('shows', SID(req), req.params.id, d);
  res.json({ ok: true });
});
api.delete('/shows/:id', admin, async (req, res) => {
  const id = req.params.id;
  await own('shows', id, SID(req), 'Không tìm thấy show');
  await tx(async () => {
    await run('DELETE FROM assignments WHERE show_id=?', id);
    for (const t of ['contracts', 'payments', 'rentals', 'expenses']) await run(`UPDATE ${t} SET show_id=NULL WHERE show_id=?`, id);
    await run('DELETE FROM shows WHERE id=?', id);
  });
  res.json({ ok: true });
});

// Giao việc
const ASG_SPEC = { user_id: 'id', role: 'text', fee: 'int', status: ['pending', 'accepted', 'declined'], note: 'text' };
api.get('/availability', admin, async (req, res) => {
  // Ai đã có lịch trong ngày này?
  const rows = await all(`SELECT a.user_id, s.id show_id, s.title, s.start_time, s.end_time FROM assignments a JOIN shows s ON s.id=a.show_id
    WHERE s.studio_id=? AND s.date=? AND s.status!='cancelled' AND a.status!='declined' AND s.id!=?`, SID(req), req.query.date, Number(req.query.exclude) || 0);
  res.json(rows);
});
api.post('/shows/:id/assignments', admin, async (req, res) => {
  const d = pick(req.body, ASG_SPEC);
  if (!d.user_id) bad('Chọn thành viên ekip');
  if (!await get('SELECT id FROM shows WHERE id=? AND studio_id=?', req.params.id, SID(req))) notFound();
  await own('users', d.user_id, SID(req), 'Thành viên không thuộc studio');
  if (await get('SELECT id FROM assignments WHERE show_id=? AND user_id=?', req.params.id, d.user_id)) bad('Thành viên này đã được giao show');
  res.json({ id: await insert('assignments', { ...withDefaults({ status: 'pending' }, d), studio_id: SID(req), show_id: Number(req.params.id), created_at: now() }) });
});
api.put('/assignments/:id', admin, async (req, res) => {
  const d = pick(req.body, ASG_SPEC);
  await own('users', d.user_id, SID(req), 'Thành viên không thuộc studio');
  await updateOwn('assignments', SID(req), req.params.id, d);
  res.json({ ok: true });
});
api.delete('/assignments/:id', admin, async (req, res) => { await deleteOwn('assignments', SID(req), req.params.id); res.json({ ok: true }); });
api.post('/assignments/:id/respond', async (req, res) => {
  const a = await get('SELECT * FROM assignments WHERE id=?', req.params.id);
  if (!a || a.user_id !== req.user.id) notFound();
  const d = pick(req.body, { status: ['accepted', 'declined'], note: 'text' });
  if (!d.status) bad('Thiếu trạng thái');
  await updateOwn('assignments', SID(req), a.id, d);
  res.json({ ok: true });
});

// ---------- Chi phí show ----------
api.post('/expenses', admin, async (req, res) => {
  const d = pick(req.body, { show_id: 'id', date: 'date', category: 'text', amount: 'int', note: 'text' });
  if (!d.amount) bad('Nhập số tiền');
  await own('shows', d.show_id, SID(req));
  res.json({ id: await insert('expenses', { ...withDefaults({ date: ymd() }, d), studio_id: SID(req), created_at: now() }) });
});
api.delete('/expenses/:id', admin, async (req, res) => { await deleteOwn('expenses', SID(req), req.params.id); res.json({ ok: true }); });

// ---------- Lương ekip ----------
async function payrollFor(userId, month) {
  const items = await all(`SELECT a.id, a.role, a.fee, a.status, s.id show_id, s.title, s.date, s.status show_status FROM assignments a
    JOIN shows s ON s.id=a.show_id WHERE a.user_id=? AND substr(s.date,1,7)=? AND s.status!='cancelled' AND a.status!='declined' ORDER BY s.date`, userId, month);
  const adjustments = await all('SELECT * FROM payroll_adjustments WHERE user_id=? AND month=? ORDER BY id', userId, month);
  const payments = await all('SELECT * FROM payroll_payments WHERE user_id=? AND month=? ORDER BY id', userId, month);
  const fees = items.reduce((t, i) => t + i.fee, 0);
  const adj = adjustments.reduce((t, i) => t + i.amount, 0);
  const paid = payments.reduce((t, i) => t + i.amount, 0);
  return { items, adjustments, payments, fees, adj, total: fees + adj, paid, remaining: fees + adj - paid };
}
api.get('/payroll', admin, async (req, res) => {
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : thisMonth();
  const users = await all('SELECT * FROM users WHERE studio_id=? ORDER BY role DESC, name', SID(req));
  const rows = (await Promise.all(users.map(async (u) => ({ user: publicUser(u), ...(await payrollFor(u.id, month)) }))))
    .filter((r) => r.user.active || r.items.length || r.adjustments.length || r.payments.length);
  res.json({ month, rows, total: rows.reduce((t, r) => t + r.total, 0), paid: rows.reduce((t, r) => t + r.paid, 0) });
});
api.get('/my/payroll', async (req, res) => {
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : thisMonth();
  res.json({ month, user: publicUser(req.user), ...(await payrollFor(req.user.id, month)) });
});
api.post('/payroll/adjustments', admin, async (req, res) => {
  const d = pick(req.body, { user_id: 'id', month: 'text', amount: 'int', note: 'text' });
  if (!d.user_id || !/^\d{4}-\d{2}$/.test(d.month || '') || !d.amount) bad('Thiếu thông tin');
  await own('users', d.user_id, SID(req));
  res.json({ id: await insert('payroll_adjustments', { ...d, studio_id: SID(req), created_at: now() }) });
});
api.delete('/payroll/adjustments/:id', admin, async (req, res) => { await deleteOwn('payroll_adjustments', SID(req), req.params.id); res.json({ ok: true }); });
api.post('/payroll/payments', admin, async (req, res) => {
  const d = pick(req.body, { user_id: 'id', month: 'text', amount: 'int', note: 'text' });
  if (!d.user_id || !/^\d{4}-\d{2}$/.test(d.month || '') || !d.amount) bad('Thiếu thông tin');
  await own('users', d.user_id, SID(req));
  res.json({ id: await insert('payroll_payments', { ...d, studio_id: SID(req), paid_at: now() }) });
});
api.delete('/payroll/payments/:id', admin, async (req, res) => { await deleteOwn('payroll_payments', SID(req), req.params.id); res.json({ ok: true }); });

// ---------- Hợp đồng ----------
api.get('/templates', admin, async (req, res) => res.json(await all('SELECT * FROM contract_templates WHERE studio_id=? ORDER BY id', SID(req))));
api.post('/templates', admin, async (req, res) => {
  const d = pick(req.body, { name: 'text', body: 'text' });
  if (!d.name || !d.body) bad('Cần tên và nội dung mẫu');
  res.json({ id: await insert('contract_templates', { ...d, studio_id: SID(req), created_at: now() }) });
});
api.put('/templates/:id', admin, async (req, res) => { await updateOwn('contract_templates', SID(req), req.params.id, pick(req.body, { name: 'text', body: 'text' })); res.json({ ok: true }); });
api.delete('/templates/:id', admin, async (req, res) => { await deleteOwn('contract_templates', SID(req), req.params.id); res.json({ ok: true }); });

async function renderTemplate(body, show, sid) {
  const st = await getSettings(sid);
  const c = show?.customer_id ? await get('SELECT * FROM customers WHERE id=?', show.customer_id) : {};
  const deposit = show?.deposit_amount || 0;
  const vars = {
    today: fmtDate(ymd()), studio_name: st.studio_name, studio_phone: st.studio_phone, studio_address: st.studio_address,
    customer_name: c?.name, customer_phone: c?.phone, customer_address: c?.address, customer_email: c?.email,
    show_title: show?.title, show_date: fmtDate(show?.date), show_time: [show?.start_time, show?.end_time].filter(Boolean).join(' – '),
    location: show?.location, package: show?.package, show_type: show?.type,
    price: money(show?.price), deposit: money(deposit), remaining: money((show?.price || 0) - deposit), note: show?.note,
  };
  return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k) => (k in vars ? (vars[k] ?? '') || '……………' : m));
}

api.get('/contracts', admin, async (req, res) => {
  res.json(await all(`SELECT k.id, k.title, k.status, k.token, k.signer_name, k.signed_at, k.created_at, k.show_id, s.title show_title, s.date show_date, c.name customer_name
    FROM contracts k LEFT JOIN shows s ON s.id=k.show_id LEFT JOIN customers c ON c.id=k.customer_id WHERE k.studio_id=? ORDER BY k.id DESC`, SID(req)));
});
api.get('/contracts/:id', admin, async (req, res) => {
  const k = await get(`SELECT k.*, s.title show_title, c.name customer_name, c.phone customer_phone FROM contracts k
    LEFT JOIN shows s ON s.id=k.show_id LEFT JOIN customers c ON c.id=k.customer_id WHERE k.id=? AND k.studio_id=?`, req.params.id, SID(req));
  if (!k) notFound();
  res.json(k);
});
api.post('/contracts', admin, async (req, res) => {
  const sid = SID(req);
  const show = await own('shows', Number(req.body.show_id) || null, sid, 'Không tìm thấy show');
  const tpl = await own('contract_templates', Number(req.body.template_id) || null, sid, 'Không tìm thấy mẫu hợp đồng');
  if (!show?.customer_id) await own('customers', Number(req.body.customer_id) || null, sid);
  const body = req.body.body || (tpl ? await renderTemplate(tpl.body, show, sid) : null);
  if (!body) bad('Chọn mẫu hợp đồng');
  const id = await insert('contracts', {
    studio_id: sid, show_id: show?.id, customer_id: show?.customer_id || req.body.customer_id || null,
    title: req.body.title || `Hợp đồng ${show ? show.title : ''}`.trim(), body, token: token(16), status: 'draft', created_at: now(),
  });
  res.json({ id });
});
api.put('/contracts/:id', admin, async (req, res) => {
  const k = await get('SELECT * FROM contracts WHERE id=? AND studio_id=?', req.params.id, SID(req));
  if (!k) notFound();
  if (k.status === 'signed') bad('Hợp đồng đã ký, không thể sửa');
  const d = pick(req.body, { title: 'text', body: 'text', status: ['draft', 'sent'] });
  await updateOwn('contracts', SID(req), k.id, d);
  res.json({ ok: true });
});
api.delete('/contracts/:id', admin, async (req, res) => { await deleteOwn('contracts', SID(req), req.params.id); res.json({ ok: true }); });

// ---------- Thanh toán / cọc VietQR ----------
const PAY_SPEC = { show_id: 'id', customer_id: 'id', rental_id: 'id', kind: ['deposit', 'final', 'rental_deposit', 'other'], amount: 'int', content: 'text', due_date: 'date', note: 'text', method: 'text' };
async function checkPayRefs(d, sid) {
  await own('shows', d.show_id, sid);
  await own('customers', d.customer_id, sid);
  await own('rentals', d.rental_id, sid);
}
api.get('/payments', admin, async (req, res) => {
  const where = ['p.studio_id=?'], p = [SID(req)];
  if (req.query.status) { where.push('p.status=?'); p.push(req.query.status); }
  res.json(await all(`${PAYMENT_SELECT} WHERE ${where.join(' AND ')} ORDER BY CASE p.status WHEN 'pending' THEN 0 ELSE 1 END, COALESCE(p.due_date, p.created_at) DESC`, ...p));
});
api.get('/payments/:id/qr', admin, async (req, res) => {
  const p = await get(`${PAYMENT_SELECT} WHERE p.id=? AND p.studio_id=?`, req.params.id, SID(req));
  if (!p) notFound();
  res.json({ ...(await paymentView(p)), token: p.token });
});
api.post('/payments', admin, async (req, res) => {
  const d = pick(req.body, PAY_SPEC);
  if (!d.amount || d.amount <= 0) bad('Nhập số tiền');
  await checkPayRefs(d, SID(req));
  if (d.show_id && !d.customer_id) d.customer_id = (await get('SELECT customer_id FROM shows WHERE id=?', d.show_id))?.customer_id;
  if (d.rental_id && !d.customer_id) d.customer_id = (await get('SELECT customer_id FROM rentals WHERE id=?', d.rental_id))?.customer_id;
  if (!d.content) {
    const cust = d.customer_id ? (await get('SELECT name FROM customers WHERE id=?', d.customer_id))?.name : '';
    const prefix = { deposit: 'COC', final: 'TT', rental_deposit: 'COC DO', other: 'TT' }[d.kind || 'deposit'];
    const ref = d.show_id ? `S${d.show_id}` : d.rental_id ? `T${d.rental_id}` : '';
    d.content = toTransferText(`${prefix} ${ref} ${cust}`, 25);
  }
  const status = req.body.status === 'paid' ? 'paid' : 'pending';
  const id = await insert('payments', { ...withDefaults({ kind: 'deposit' }, d), studio_id: SID(req), status, paid_at: status === 'paid' ? now() : null, token: token(12), created_at: now() });
  res.json({ id });
});
api.put('/payments/:id', admin, async (req, res) => {
  const d = pick(req.body, { ...PAY_SPEC, status: ['pending', 'paid', 'cancelled'] });
  if (d.status === 'paid') d.paid_at = req.body.paid_at || now();
  if (d.status === 'pending') d.paid_at = null;
  await checkPayRefs(d, SID(req));
  await updateOwn('payments', SID(req), req.params.id, d);
  res.json({ ok: true });
});
api.delete('/payments/:id', admin, async (req, res) => { await deleteOwn('payments', SID(req), req.params.id); res.json({ ok: true }); });

// ---------- Kho đồ & cho thuê ----------
const ITEM_SPEC = { name: 'text', category: 'text', size: 'text', quantity: 'int', rental_price: 'int', deposit_amount: 'int', condition: 'text', note: 'text' };
const ITEM_SELECT = `SELECT i.*, i.quantity - COALESCE((SELECT SUM(ri.qty) FROM rental_items ri JOIN rentals r ON r.id=ri.rental_id WHERE ri.item_id=i.id AND r.status='out'),0) available FROM inventory_items i`;
api.get('/inventory', admin, async (req, res) => res.json(await all(`${ITEM_SELECT} WHERE i.studio_id=? ORDER BY i.category, i.name`, SID(req))));
api.post('/inventory', admin, async (req, res) => {
  const d = pick(req.body, ITEM_SPEC);
  if (!d.name) bad('Nhập tên đồ');
  res.json({ id: await insert('inventory_items', { ...withDefaults({ quantity: 1 }, d), studio_id: SID(req), created_at: now() }) });
});
api.put('/inventory/:id', admin, async (req, res) => { await updateOwn('inventory_items', SID(req), req.params.id, pick(req.body, ITEM_SPEC)); res.json({ ok: true }); });
api.delete('/inventory/:id', admin, async (req, res) => {
  await own('inventory_items', req.params.id, SID(req), 'Không tìm thấy món đồ');
  if (await get(`SELECT 1 FROM rental_items ri JOIN rentals r ON r.id=ri.rental_id WHERE ri.item_id=? AND r.status='out'`, req.params.id)) bad('Đồ đang được cho thuê, không thể xóa');
  await tx(async () => {
    await run('DELETE FROM rental_items WHERE item_id=?', req.params.id);
    await run('DELETE FROM inventory_items WHERE id=?', req.params.id);
  });
  res.json({ ok: true });
});

const RENTAL_SELECT = `SELECT r.*, c.name customer_name, c.phone customer_phone, s.title show_title,
  (SELECT GROUP_CONCAT(i.name || ' x' || ri.qty, ', ') FROM rental_items ri JOIN inventory_items i ON i.id=ri.item_id WHERE ri.rental_id=r.id) items_text,
  (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.rental_id=r.id AND p.status='paid') deposit_paid
  FROM rentals r LEFT JOIN customers c ON c.id=r.customer_id LEFT JOIN shows s ON s.id=r.show_id`;
api.get('/rentals', admin, async (req, res) => {
  const where = req.query.status ? 'AND r.status=?' : '';
  res.json(await all(`${RENTAL_SELECT} WHERE r.studio_id=? ${where} ORDER BY CASE r.status WHEN 'out' THEN 0 ELSE 1 END, r.due_date`, SID(req), ...(req.query.status ? [req.query.status] : [])));
});
api.get('/rentals/:id', admin, async (req, res) => {
  const r = await get(`${RENTAL_SELECT} WHERE r.id=? AND r.studio_id=?`, req.params.id, SID(req));
  if (!r) notFound();
  r.items = await all('SELECT ri.*, i.name, i.category, i.size FROM rental_items ri JOIN inventory_items i ON i.id=ri.item_id WHERE ri.rental_id=?', r.id);
  r.payments = await all('SELECT * FROM payments WHERE rental_id=? ORDER BY id', r.id);
  res.json(r);
});
const RENTAL_SPEC = { customer_id: 'id', show_id: 'id', start_date: 'date', due_date: 'date', rental_fee: 'int', deposit_amount: 'int', note: 'text' };
api.post('/rentals', admin, async (req, res) => {
  const d = pick(req.body, RENTAL_SPEC);
  const items = (Array.isArray(req.body.items) ? req.body.items : []).map((i) => ({ item_id: Number(i.item_id), qty: Math.max(1, Number(i.qty) || 1) })).filter((i) => i.item_id);
  if (!items.length) bad('Chọn ít nhất 1 món đồ');
  const sid = SID(req);
  await own('customers', d.customer_id, sid);
  await own('shows', d.show_id, sid);
  if (!d.customer_id && req.body.new_customer_name) d.customer_id = await insert('customers', { studio_id: sid, name: String(req.body.new_customer_name), phone: req.body.new_customer_phone || null, created_at: now() });
  if (!d.customer_id) bad('Chọn khách thuê');
  const id = await tx(async () => {
    for (const i of items) {
      const it = await get(`${ITEM_SELECT} WHERE i.id=? AND i.studio_id=?`, i.item_id, sid);
      if (!it) bad('Món đồ không tồn tại');
      if (it.available < i.qty) bad(`"${it.name}" chỉ còn ${it.available} cái`);
    }
    const id = await insert('rentals', { ...withDefaults({ start_date: ymd() }, d), studio_id: sid, deposit_status: d.deposit_amount ? 'holding' : 'none', status: 'out', created_at: now() });
    for (const i of items) await insert('rental_items', { rental_id: id, ...i });
    return id;
  });
  res.json({ id });
});
api.put('/rentals/:id', admin, async (req, res) => {
  const d = pick(req.body, RENTAL_SPEC);
  await own('customers', d.customer_id, SID(req));
  await own('shows', d.show_id, SID(req));
  await updateOwn('rentals', SID(req), req.params.id, d);
  res.json({ ok: true });
});
api.post('/rentals/:id/return', admin, async (req, res) => {
  const r = await get('SELECT * FROM rentals WHERE id=? AND studio_id=?', req.params.id, SID(req));
  if (!r) notFound();
  if (r.status === 'returned') bad('Đã trả đồ rồi');
  const refund = Math.max(0, Math.min(r.deposit_amount, Number(req.body.refund_amount ?? r.deposit_amount) || 0));
  const deposit_status = !r.deposit_amount ? 'none' : refund >= r.deposit_amount ? 'refunded' : refund === 0 ? 'deducted' : 'partial';
  await updateOwn('rentals', SID(req), r.id, { status: 'returned', returned_at: now(), deposit_refunded: refund, deposit_status, return_note: req.body.return_note || null });
  res.json({ ok: true });
});
api.delete('/rentals/:id', admin, async (req, res) => {
  const id = req.params.id;
  await own('rentals', id, SID(req), 'Không tìm thấy đơn thuê');
  await tx(async () => {
    await run('DELETE FROM rental_items WHERE rental_id=?', id);
    await run('UPDATE payments SET rental_id=NULL WHERE rental_id=?', id);
    await run('DELETE FROM rentals WHERE id=?', id);
  });
  res.json({ ok: true });
});

// ---------- Tổng quan ----------
api.get('/dashboard', async (req, res) => {
  const today = ymd();
  const sid = SID(req);
  const in14 = ymd(new Date(Date.now() + 14 * 864e5));
  if (req.user.role !== 'admin') {
    const upcoming = (await all(`${SHOW_SELECT} WHERE s.studio_id=? AND s.date>=? AND s.status!='cancelled' AND EXISTS (SELECT 1 FROM assignments a WHERE a.show_id=s.id AND a.user_id=? AND a.status!='declined') ORDER BY s.date, s.start_time LIMIT 20`, sid, today, req.user.id)).map(forMember);
    const mine = Object.fromEntries((await all('SELECT * FROM assignments WHERE user_id=?', req.user.id)).map((a) => [a.show_id, a]));
    return res.json({ upcoming: upcoming.map((s) => ({ ...s, my_assignment: mine[s.id] })), payroll: await payrollFor(req.user.id, thisMonth()) });
  }
  const m = thisMonth();
  const stat = await get(`SELECT COUNT(*) shows, COALESCE(SUM(price),0) revenue FROM shows WHERE studio_id=? AND substr(date,1,7)=? AND status!='cancelled'`, sid, m);
  const collected = (await get(`SELECT COALESCE(SUM(amount),0) v FROM payments WHERE studio_id=? AND status='paid' AND kind!='rental_deposit' AND substr(paid_at,1,7)=?`, sid, m)).v;
  const expenses = (await get(`SELECT COALESCE(SUM(amount),0) v FROM expenses WHERE studio_id=? AND substr(date,1,7)=?`, sid, m)).v;
  const pendingPay = await get(`SELECT COUNT(*) n, COALESCE(SUM(amount),0) v FROM payments WHERE studio_id=? AND status='pending'`, sid);
  const unsigned = (await get(`SELECT COUNT(*) n FROM contracts WHERE studio_id=? AND status!='signed'`, sid)).n;
  const rentalsOut = await get(`SELECT COUNT(*) n, COALESCE(SUM(deposit_amount),0) v FROM rentals WHERE studio_id=? AND status='out'`, sid);
  const payroll = (await Promise.all((await all('SELECT id FROM users WHERE studio_id=?', sid)).map((u) => payrollFor(u.id, m)))).reduce((t, r) => ({ total: t.total + r.total, paid: t.paid + r.paid }), { total: 0, paid: 0 });
  res.json({
    month: m,
    stats: { shows: stat.shows, revenue: stat.revenue, collected, expenses, pending_count: pendingPay.n, pending_amount: pendingPay.v, unsigned, rentals_out: rentalsOut.n, deposit_holding: rentalsOut.v, payroll_total: payroll.total, payroll_paid: payroll.paid },
    today: await all(`${SHOW_SELECT} WHERE s.studio_id=? AND s.date=? AND s.status!='cancelled' ORDER BY s.start_time`, sid, today),
    upcoming: await all(`${SHOW_SELECT} WHERE s.studio_id=? AND s.date>? AND s.date<=? AND s.status!='cancelled' ORDER BY s.date, s.start_time`, sid, today, in14),
    no_crew: await all(`${SHOW_SELECT} WHERE s.studio_id=? AND s.date>=? AND s.status!='cancelled' AND NOT EXISTS (SELECT 1 FROM assignments a WHERE a.show_id=s.id AND a.status!='declined') ORDER BY s.date LIMIT 10`, sid, today),
    declined: await all(`SELECT a.*, u.name user_name, s.title, s.date FROM assignments a JOIN users u ON u.id=a.user_id JOIN shows s ON s.id=a.show_id WHERE s.studio_id=? AND a.status='declined' AND s.date>=? AND s.status!='cancelled' ORDER BY s.date`, sid, today),
    overdue_payments: await all(`${PAYMENT_SELECT} WHERE p.studio_id=? AND p.status='pending' AND p.due_date IS NOT NULL AND p.due_date<? ORDER BY p.due_date`, sid, today),
    no_deposit: await all(`${SHOW_SELECT} WHERE s.studio_id=? AND s.date>=? AND s.status!='cancelled' AND s.deposit_amount>0 AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.show_id=s.id AND p.status='paid' AND p.kind='deposit') ORDER BY s.date LIMIT 10`, sid, today),
    overdue_rentals: await all(`${RENTAL_SELECT} WHERE r.studio_id=? AND r.status='out' AND r.due_date<? ORDER BY r.due_date`, sid, today),
    to_deliver: await all(`${SHOW_SELECT} WHERE s.studio_id=? AND s.status='done' AND COALESCE(s.delivery_status,'none')!='delivered' ORDER BY COALESCE(s.delivery_date, s.date) LIMIT 10`, sid),
  });
});

// ---------- Báo cáo / sao lưu ----------
api.get('/report', admin, async (req, res) => {
  const year = /^\d{4}$/.test(req.query.year || '') ? req.query.year : String(new Date().getFullYear());
  const sid = SID(req);
  const userIds = (await all('SELECT id FROM users WHERE studio_id=?', sid)).map((u) => u.id);
  const months = [];
  for (let i = 1; i <= 12; i++) {
    const m = `${year}-${pad(i)}`;
    const s = await get(`SELECT COUNT(*) n, COALESCE(SUM(price),0) v FROM shows WHERE studio_id=? AND substr(date,1,7)=? AND status!='cancelled'`, sid, m);
    const collected = (await get(`SELECT COALESCE(SUM(amount),0) v FROM payments WHERE studio_id=? AND status='paid' AND kind!='rental_deposit' AND substr(paid_at,1,7)=?`, sid, m)).v;
    const rental = (await get(`SELECT COALESCE(SUM(rental_fee),0) v FROM rentals WHERE studio_id=? AND substr(start_date,1,7)=?`, sid, m)).v;
    const expenses = (await get(`SELECT COALESCE(SUM(amount),0) v FROM expenses WHERE studio_id=? AND substr(date,1,7)=?`, sid, m)).v;
    const payroll = (await Promise.all(userIds.map((id) => payrollFor(id, m)))).reduce((t, r) => t + r.total, 0);
    months.push({ month: m, shows: s.n, revenue: s.v, collected, rental, expenses, payroll, profit: s.v + rental - expenses - payroll });
  }
  const byType = await all(`SELECT COALESCE(type,'Khác') type, COUNT(*) n, COALESCE(SUM(price),0) v FROM shows WHERE studio_id=? AND substr(date,1,4)=? AND status!='cancelled' GROUP BY 1 ORDER BY v DESC`, sid, year);
  res.json({ year, months, byType });
});

api.get('/export', admin, async (req, res) => {
  const sid = SID(req);
  const tables = ['customers', 'shows', 'assignments', 'payroll_adjustments', 'payroll_payments', 'contract_templates', 'contracts', 'payments', 'inventory_items', 'rentals', 'expenses'];
  const data = { exported_at: now(), studio: await get('SELECT id, name, kind, created_at FROM studios WHERE id=?', sid), settings: await all('SELECT key, value FROM studio_settings WHERE studio_id=?', sid), users: (await all('SELECT * FROM users WHERE studio_id=?', sid)).map(publicUser) };
  for (const t of tables) data[t] = await all(`SELECT * FROM ${t} WHERE studio_id=?`, sid);
  data.rental_items = await all('SELECT ri.* FROM rental_items ri JOIN rentals r ON r.id=ri.rental_id WHERE r.studio_id=?', sid);
  res.setHeader('Content-Disposition', `attachment; filename="studio-backup-${ymd()}.json"`);
  res.json(data);
});

app.use('/api', api);

// ---------- static ----------
const pub = path.join(__dirname, 'public');
app.use(express.static(pub, { index: false })); // không cache lâu: luôn kiểm tra bản mới (ETag) sau mỗi lần deploy
app.get(['/c/:token', '/p/:token'], async (req, res) => res.sendFile(path.join(pub, 'public.html')));
app.get('/', async (req, res) => res.sendFile(path.join(pub, 'index.html')));

app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Dữ liệu gửi lên không hợp lệ' });
  console.error(err);
  res.status(500).json({ error: 'Lỗi máy chủ' });
});

// Khởi tạo database (tạo bảng) + dọn session hết hạn
const ready = dbReady.then(() => run('DELETE FROM sessions WHERE expires_at<?', new Date().toISOString()));

const PORT = Number(process.env.PORT) || 3000;
if (require.main === module) {
  ready.then(() => app.listen(PORT, () => console.log(`Studio Manager đang chạy: http://localhost:${PORT} (database: ${DB_URL.startsWith('file:') ? 'file trên máy' : 'Turso'})`)))
    .catch((e) => { console.error('Không kết nối được database:', e.message); process.exit(1); });
}
app.ready = ready;
module.exports = app;
