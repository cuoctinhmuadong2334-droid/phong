/* Studio Manager – SPA (vanilla JS, không cần build) */
'use strict';

// ================= tiện ích =================
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (Number(n) || 0).toLocaleString('vi-VN') + 'đ';
const moneyShort = (n) => {
  n = Number(n) || 0; const a = Math.abs(n);
  if (a >= 1e9) return +(n / 1e9).toFixed(2) + ' tỷ';
  if (a >= 1e6) return +(n / 1e6).toFixed(1) + 'tr';
  if (a >= 1e3) return Math.round(n / 1e3) + 'k';
  return String(n);
};
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd();
const parseD = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WD_LONG = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
const fmtDate = (s) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '');
const fmtDateLong = (s) => (s ? `${WD_LONG[parseD(s).getDay()]}, ${fmtDate(s)}` : '');
const fmtDT = (s) => (s ? `${s.slice(11, 16)} ${fmtDate(s)}` : '');
const monthLabel = (m) => `Tháng ${Number(m.slice(5, 7))}/${m.slice(0, 4)}`;
const addMonth = (m, k) => { const d = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + k, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const timeRange = (s) => [s.start_time, s.end_time].filter(Boolean).join(' – ');
const initials = (n) => String(n || '?').trim().split(/\s+/).slice(-1)[0][0]?.toUpperCase() || '?';
const COLORS = ['#5b47e0', '#e11d48', '#0891b2', '#16a34a', '#d97706', '#9333ea', '#2563eb', '#db2777'];
const avatar = (name, id) => `<div class="avatar" style="background:${COLORS[(id || 0) % COLORS.length]}">${esc(initials(name))}</div>`;
const telLink = (p) => (p ? esc(`tel:${String(p).replace(/[^\d+]/g, '')}`) : '#');
const zaloLink = (p) => (p ? `https://zalo.me/${String(p).replace(/\D/g, '')}` : '#');
const mapLink = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q || '')}`;
const origin = location.origin;
const DEMO = !!window.DEMO;
// Link trang khách: bản thật dùng /c/<token>, /p/<token>; bản demo mở ngay trong app
const publicLink = (type, token) => (DEMO ? `${location.href.split('#')[0]}#/guest/${type}/${token}` : `${origin}/${type}/${token}`);
const publicHref = (type, token) => (DEMO ? `#/guest/${type}/${token}` : `/${type}/${token}`);
const newTab = DEMO ? '' : 'target="_blank" rel="noopener"';

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.8a3.3 3.3 0 0 1 0 6.4M18 14.8c1.9.7 3.1 2.5 3.5 5.2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  shirt: '<path d="M8 3 4 5 2 10l3 1v10h14V11l3-1-2-5-4-2a4 4 0 0 1-8 0z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
  printer: '<path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7"/>',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  msg: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
};
const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`;

// ================= trạng thái =================
const S = { user: null, settings: {}, banks: [], members: null };
const isAdmin = () => S.user?.role === 'admin';

const SHOW_STATUS = { pending: ['Chờ xác nhận', 'amber'], confirmed: ['Đã chốt', 'blue'], done: ['Đã chụp', 'green'], cancelled: ['Đã hủy', 'gray'] };
const ASG_STATUS = { pending: ['Chờ nhận', 'amber'], accepted: ['Đã nhận', 'green'], declined: ['Từ chối', 'red'] };
const PAY_STATUS = { pending: ['Chờ thanh toán', 'amber'], paid: ['Đã nhận', 'green'], cancelled: ['Đã hủy', 'gray'] };
const PAY_KIND = { deposit: 'Đặt cọc', final: 'Thanh toán còn lại', rental_deposit: 'Cọc giữ đồ', other: 'Khác' };
const CONTRACT_STATUS = { draft: ['Nháp', 'gray'], sent: ['Chờ ký', 'amber'], signed: ['Đã ký', 'green'] };
const DEPOSIT_STATUS = { none: ['Không cọc', 'gray'], holding: ['Đang giữ cọc', 'amber'], refunded: ['Đã hoàn cọc', 'green'], partial: ['Hoàn 1 phần', 'blue'], deducted: ['Trừ hết cọc', 'red'] };
const DELIVERY = { none: ['Chưa xử lý', 'gray'], editing: ['Đang hậu kỳ', 'blue'], delivered: ['Đã giao', 'green'] };
const SHOW_TYPES = ['Cưới', 'Pre-wedding', 'Kỷ yếu', 'Sự kiện', 'Sản phẩm', 'Chân dung', 'Gia đình', 'Thời trang', 'Quay phim', 'Khác'];
const ROLES = ['Chụp chính', 'Chụp phụ', 'Quay phim', 'Makeup', 'Làm tóc', 'Trợ lý', 'Flycam', 'Hậu kỳ'];
const badge = (map, key) => { const [t, c] = map[key] || [key, 'gray']; return `<span class="badge ${c}">${esc(t)}</span>`; };

// ================= API =================
async function api(path, opts = {}) {
  const r = await fetch('/api' + path, {
    method: opts.method || (opts.body ? 'POST' : 'GET'),
    headers: opts.body ? { 'Content-Type': 'application/json' } : {},
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: 'same-origin',
  });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && !['/login', '/register'].includes(path)) { S.user = null; renderLogin(); throw new Error(data.error || 'Hết phiên đăng nhập'); }
  if (!r.ok) throw new Error(data.error || 'Có lỗi xảy ra');
  return data;
}
const put = (p, body) => api(p, { method: 'PUT', body });
const del = (p) => api(p, { method: 'DELETE' });

async function members(force) {
  if (!S.members || force) S.members = await api('/users');
  return S.members;
}

// ================= UI chung =================
function toast(msg, err) {
  const t = $('#toast');
  t.innerHTML = `<div class="${err ? 'err' : ''}">${esc(msg)}</div>`;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.innerHTML = ''), 2600);
}
async function copy(text, msg = 'Đã sao chép') {
  try { await navigator.clipboard.writeText(text); }
  catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  toast(msg);
}
async function share(text, title) {
  if (navigator.share && /Mobi|Android|iPhone/i.test(navigator.userAgent)) { try { await navigator.share({ text, title }); return; } catch { } }
  copy(text, 'Đã sao chép tin nhắn – dán vào Zalo/Messenger');
}
const go = (h) => { location.hash = h; };

function modal({ title, body = '', foot = '', onClose } = {}) {
  const el = document.createElement('div');
  el.className = 'overlay';
  el.innerHTML = `<div class="sheet" role="dialog"><div class="sheet-head"><h3>${esc(title || '')}</h3><button class="icon-btn" data-close>${icon('x')}</button></div>
    <div class="sheet-body">${body}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}</div>`;
  const close = () => { el.remove(); onClose?.(); };
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) close(); });
  $('#modal-root').appendChild(el);
  return { el, close, body: $('.sheet-body', el) };
}

function confirmBox(message, { ok = 'Đồng ý', danger } = {}) {
  return new Promise((resolve) => {
    const m = modal({ title: 'Xác nhận', body: `<p style="margin:4px 0 8px">${esc(message)}</p>`, foot: `<button class="btn secondary" data-close>Hủy</button><button class="btn ${danger ? 'danger' : ''}" data-ok>${esc(ok)}</button>`, onClose: () => resolve(false) });
    $('[data-ok]', m.el).onclick = () => { m.el.remove(); resolve(true); };
  });
}

// Form builder
// field: {name,label,type,options:[[v,l]],required,placeholder,hint,half,showIf(values),list:[...],min,step}
function fieldHTML(f, v) {
  const id = 'f_' + f.name;
  const req = f.required ? 'required' : '';
  const ph = f.placeholder ? `placeholder="${esc(f.placeholder)}"` : '';
  let input;
  if (f.type === 'select') {
    input = `<select id="${id}" name="${f.name}" ${req}>${f.options.map(([ov, ol]) => `<option value="${esc(ov)}" ${String(ov) === String(v ?? '') ? 'selected' : ''}>${esc(ol)}</option>`).join('')}</select>`;
  } else if (f.type === 'textarea') {
    input = `<textarea id="${id}" name="${f.name}" ${req} ${ph} style="${f.rows ? `min-height:${f.rows * 22}px` : ''}">${esc(v ?? '')}</textarea>`;
  } else if (f.type === 'checkbox') {
    return `<div class="field check" data-field="${f.name}"><label><input type="checkbox" name="${f.name}" ${v ? 'checked' : ''}> ${esc(f.label)}</label>${f.hint ? `<div class="hint">${esc(f.hint)}</div>` : ''}</div>`;
  } else if (f.type === 'money') {
    input = `<input id="${id}" name="${f.name}" inputmode="numeric" data-money value="${v ? Number(v).toLocaleString('vi-VN') : ''}" ${req} ${ph || 'placeholder="0"'}>`;
  } else {
    const list = f.list ? `list="${id}_l"` : '';
    input = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${esc(v ?? '')}" ${req} ${ph} ${list} ${f.autocomplete ? `autocomplete="${f.autocomplete}"` : ''}>` +
      (f.list ? `<datalist id="${id}_l">${f.list.map((o) => `<option value="${esc(o)}">`).join('')}</datalist>` : '');
  }
  return `<div class="field" data-field="${f.name}"><label for="${id}">${esc(f.label)}${f.required ? ' *' : ''}</label>${input}${f.hint ? `<div class="hint" data-hint="${f.name}">${esc(f.hint)}</div>` : `<div class="hint" data-hint="${f.name}"></div>`}</div>`;
}
function readForm(root, fields) {
  const o = {};
  for (const f of fields) {
    const el = root.querySelector(`[name="${f.name}"]`);
    if (!el) continue;
    if (f.type === 'checkbox') o[f.name] = el.checked;
    else if (f.type === 'money') o[f.name] = Number(el.value.replace(/\D/g, '')) || 0;
    else o[f.name] = el.value.trim();
  }
  return o;
}
function bindMoney(root) {
  $$('[data-money]', root).forEach((el) => el.addEventListener('input', () => {
    const n = el.value.replace(/\D/g, '');
    el.value = n ? Number(n).toLocaleString('vi-VN') : '';
  }));
}
function layoutFields(fields, values) {
  let html = '', i = 0;
  while (i < fields.length) {
    const f = fields[i];
    if (f.half && fields[i + 1]?.half) { html += `<div class="grid2">${fieldHTML(f, values[f.name])}${fieldHTML(fields[i + 1], values[fields[i + 1].name])}</div>`; i += 2; }
    else { html += fieldHTML(f, values[f.name]); i++; }
  }
  return html;
}
function formModal({ title, fields, values = {}, submit = 'Lưu', onSubmit, onDelete, onChange, intro = '' }) {
  const m = modal({
    title,
    body: `<form novalidate>${intro}<div class="form-error hidden"></div>${layoutFields(fields, values)}<button type="submit" class="hidden"></button></form>`,
    foot: `${onDelete ? `<button class="btn danger" data-del style="flex:0 0 auto">${icon('trash')}</button>` : ''}<button class="btn secondary" data-close>Hủy</button><button class="btn" data-save>${esc(submit)}</button>`,
  });
  const form = $('form', m.el);
  bindMoney(form);
  const refresh = () => {
    const v = readForm(form, fields);
    for (const f of fields) if (f.showIf) $(`[data-field="${f.name}"]`, form)?.classList.toggle('hidden', !f.showIf(v));
    onChange?.(v, form);
  };
  form.addEventListener('input', refresh); form.addEventListener('change', refresh);
  refresh();
  const save = async () => {
    const v = readForm(form, fields);
    const missing = fields.find((f) => f.required && (!f.showIf || f.showIf(v)) && (v[f.name] === '' || v[f.name] == null));
    const err = $('.form-error', form);
    if (missing) { err.textContent = `Vui lòng nhập: ${missing.label}`; err.classList.remove('hidden'); return; }
    const btn = $('[data-save]', m.el); btn.disabled = true;
    try { await onSubmit(v, m); m.close(); }
    catch (e) { err.textContent = e.message; err.classList.remove('hidden'); m.body.scrollTop = 0; }
    finally { btn.disabled = false; }
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); save(); });
  $('[data-save]', m.el).onclick = save;
  if (onDelete) $('[data-del]', m.el).onclick = async () => { if (await confirmBox('Bạn chắc chắn muốn xóa?', { ok: 'Xóa', danger: true })) { try { await onDelete(); m.close(); } catch (e) { toast(e.message, 1); } } };
  return m;
}

// ================= cài app lên màn hình chính (PWA) =================
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
window.addEventListener('appinstalled', () => { installEvt = null; toast('Đã cài app lên màn hình chính'); });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installDismissed = () => { try { return localStorage.getItem('install-dismissed') === '1'; } catch { return false; } };
function installBanner() {
  if (DEMO || isStandalone() || installDismissed()) return '';
  return `<div class="card install-card"><div style="display:flex;gap:12px;align-items:center"><img src="/icon-192.png" alt="" width="44" height="44" style="border-radius:12px">
    <div style="flex:1"><b>Cài app lên điện thoại</b><div class="small muted">Mở nhanh từ màn hình chính, toàn màn hình như app thật. Miễn phí.</div></div></div>
    <div class="btn-row" style="margin-top:10px"><button class="btn sm secondary" data-install-skip>Để sau</button><button class="btn sm" data-install>${icon('download')} Cài app</button></div></div>`;
}
function bindInstall(root) {
  $$('[data-install]', root).forEach((b) => (b.onclick = installApp));
  $$('[data-install-skip]', root).forEach((b) => (b.onclick = () => { try { localStorage.setItem('install-dismissed', '1'); } catch { } b.closest('.install-card')?.remove(); }));
}
async function installApp() {
  if (isStandalone()) return toast('App đã được cài – bạn đang mở từ màn hình chính');
  if (installEvt) {
    installEvt.prompt();
    const r = await installEvt.userChoice.catch(() => null);
    installEvt = null;
    if (r?.outcome === 'accepted') return;
  }
  const step = (n, t) => `<div class="row" style="padding:10px 0"><div class="avatar" style="background:var(--accent);width:30px;height:30px;font-size:13px">${n}</div><div class="grow">${t}</div></div>`;
  const ios = isIOS();
  const inSafari = ios && /Safari/i.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|Zalo|FBAN|FBAV|Instagram/i.test(navigator.userAgent);
  modal({
    title: 'Cài app lên màn hình chính',
    body: ios
      ? `${inSafari ? '' : `<div class="warn-box" style="margin:0 0 10px">Trên iPhone cần mở bằng <b>Safari</b>. Hãy copy link rồi dán vào Safari.</div><button class="btn secondary block" data-copy-link style="margin-bottom:10px">${icon('copy')} Copy link app</button>`}
        ${step(1, 'Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên) ở thanh dưới của Safari')}${step(2, 'Kéo xuống, chọn <b>Thêm vào MH chính</b>')}${step(3, 'Bấm <b>Thêm</b> ở góc trên bên phải')}`
      : `${step(1, 'Mở link app bằng <b>Chrome</b> (nếu đang mở trong Zalo/Messenger, chọn "Mở bằng trình duyệt")')}${step(2, 'Bấm dấu <b>⋮</b> ở góc trên bên phải')}${step(3, 'Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b> → <b>Cài đặt</b>')}`,
  }).el.querySelector('[data-copy-link]')?.addEventListener('click', () => copy(origin, 'Đã copy link – dán vào Safari'));
}

// ================= khung app =================
const ADMIN_TABS = [['#/', 'home', 'Tổng quan'], ['#/calendar', 'calendar', 'Lịch'], ['#/shows', 'camera', 'Show'], ['#/team', 'users', 'Ekip'], ['#/more', 'grid', 'Thêm']];
const MEMBER_TABS = [['#/', 'home', 'Việc của tôi'], ['#/calendar', 'calendar', 'Lịch'], ['#/mypay', 'wallet', 'Thu nhập'], ['#/account', 'user', 'Tài khoản']];

function renderShell() {
  const tabs = isAdmin() ? ADMIN_TABS : MEMBER_TABS;
  $('#app').innerHTML = `<div class="shell">
    <header class="topbar"><button class="icon-btn hidden" id="backBtn">${icon('back')}</button><h1 id="title"></h1><div class="actions" id="actions"></div></header>
    <main id="view"></main></div>
    <nav class="tabbar"><div class="inner">${tabs.map(([h, ic, l]) => `<a href="${h}" data-tab="${h}">${icon(ic)}<span>${l}</span></a>`).join('')}</div></nav>`;
  $('#backBtn').onclick = () => (history.length > 1 ? history.back() : go('#/'));
}
function setHeader(title, { back, actions = [] } = {}) {
  document.title = `${title} · ${S.settings.studio_name || 'Studio Manager'}`;
  $('#title').textContent = title;
  $('#backBtn').classList.toggle('hidden', !back);
  const a = $('#actions'); a.innerHTML = '';
  for (const act of actions) {
    const b = document.createElement('button');
    b.className = 'icon-btn' + (act.primary ? ' primary' : '');
    b.innerHTML = icon(act.icon); b.title = act.label || ''; b.setAttribute('aria-label', act.label || '');
    b.onclick = act.onClick; a.appendChild(b);
  }
}
const view = () => $('#view');

const ROUTES = {};
async function router() {
  if (!S.user) return;
  const [path, query] = location.hash.slice(1).split('?');
  const parts = (path || '/').split('/').filter(Boolean);
  const name = parts[0] || '';
  const fn = ROUTES[name] || ROUTES[''];
  const tabKey = '#/' + (['show', 'customer', 'customers', 'payroll', 'contract', 'contracts', 'templates', 'payments', 'inventory', 'rental', 'settings', 'report', 'account'].includes(name) && isAdmin()
    ? ({ show: 'shows', payroll: 'team', customer: 'more' }[name] || 'more') : name);
  $$('.tabbar a').forEach((a) => a.classList.toggle('on', a.dataset.tab === tabKey || (tabKey === '#/' && a.dataset.tab === '#/')));
  view().innerHTML = '<div class="empty">Đang tải…</div>';
  window.scrollTo(0, 0);
  try { await fn(parts.slice(1), new URLSearchParams(query || '')); }
  catch (e) { if (S.user) view().innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
}
window.addEventListener('hashchange', router);
const reload = () => router();

// ================= đăng nhập / đăng ký =================
const joinCodeFromHash = () => (location.hash.match(/^#\/join\/([A-Za-z0-9]+)/) || [])[1];
async function boot() {
  try {
    const me = await api('/me');
    Object.assign(S, { user: me.user, settings: me.settings, banks: me.banks });
    renderShell(); router();
  } catch (e) {
    if (S.user) return;
    const code = joinCodeFromHash();
    if (code) return renderRegister({ mode: 'join', code });
    const st = await api('/setup-status').catch(() => ({}));
    if (st.needsSetup) return renderRegister({ mode: 'studio' });
    if (!$('.auth')) renderLogin();
  }
}
function authError(f, err) { const b = $('.form-error', f); b.textContent = err.message; b.classList.remove('hidden'); b.scrollIntoView({ block: 'center' }); }
function renderLogin() {
  $('#modal-root').innerHTML = '';
  $('#app').innerHTML = `<div class="auth"><div class="logo">${icon('camera')}</div><h1>Studio Manager</h1><p>Đăng nhập để quản lý lịch chụp, ekip và hợp đồng.</p>
    <form id="loginForm"><div class="form-error hidden"></div>
    <div class="field"><label>Tên đăng nhập</label><input name="username" autocomplete="username" autocapitalize="none" required></div>
    <div class="field"><label>Mật khẩu</label><input name="password" type="password" autocomplete="current-password" required></div>
    <button class="btn block">Đăng nhập</button></form>
    <p class="auth-switch">Chưa có tài khoản? <button class="link" id="toRegister">Đăng ký</button></p>
    ${DEMO ? '<p class="small muted" style="margin-top:16px">Bản dùng thử: quản lý <b>phong</b> / <b>123456</b> · ekip <b>khoa</b> / <b>123456</b></p>' : ''}</div>`;
  $('#toRegister').onclick = () => renderRegister({ mode: 'studio' });
  $('#loginForm').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    try { await api('/login', { body: { username: f.username.value, password: f.password.value } }); if (joinCodeFromHash()) location.hash = '#/'; boot(); }
    catch (err) { authError(f, err); }
  };
}
const REG_MODES = {
  studio: ['Mở studio', 'camera', 'Bạn là chủ studio: quản lý show, ekip, hợp đồng, cọc, kho đồ.'],
  personal: ['Cá nhân', 'user', 'Bạn tự quản lý công việc của mình (thợ chụp / quay tự do). Đủ chức năng như studio.'],
  join: ['Vào studio', 'users', 'Bạn là nhân sự: nhập mã mời chủ studio gửi để vào ekip.'],
};
function renderRegister({ mode = 'studio', code = '' } = {}) {
  $('#modal-root').innerHTML = '';
  const v = renderRegister.values || {};
  const isJoin = mode === 'join';
  $('#app').innerHTML = `<div class="auth"><div class="logo">${icon(REG_MODES[mode][1])}</div><h1>Tạo tài khoản</h1>
    <div class="seg reg-modes">${Object.entries(REG_MODES).map(([k, [l]]) => `<button type="button" data-mode="${k}" class="${k === mode ? 'on' : ''}">${l}</button>`).join('')}</div>
    <p>${REG_MODES[mode][2]}${isJoin ? '' : ' Dữ liệu của bạn tách riêng hoàn toàn với tài khoản khác.'}</p>
    <form id="regForm"><div class="form-error hidden"></div>
    ${isJoin ? `<div class="field"><label>Mã mời</label><input name="invite_code" required autocapitalize="characters" autocomplete="off" placeholder="VD: K7M2QX9P" value="${esc(code || v.invite_code || '')}" style="text-transform:uppercase;letter-spacing:.12em"><div class="hint" id="inviteInfo">Hỏi chủ studio: tab Ekip → Mã mời</div></div>`
      : `<div class="field"><label>${mode === 'personal' ? 'Tên thương hiệu (không bắt buộc)' : 'Tên studio'}</label><input name="studio_name" ${mode === 'studio' ? 'required' : ''} placeholder="${mode === 'personal' ? 'Để trống sẽ dùng tên của bạn' : 'VD: Khánh Studio'}" value="${esc(v.studio_name || '')}"></div>`}
    <div class="field"><label>Tên của bạn</label><input name="name" required autocomplete="name" value="${esc(v.name || '')}"></div>
    ${isJoin ? `<div class="field"><label>Số điện thoại</label><input name="phone" type="tel" autocomplete="tel" value="${esc(v.phone || '')}"></div>` : ''}
    <div class="field"><label>Tên đăng nhập</label><input name="username" autocapitalize="none" autocomplete="username" required placeholder="VD: khanh" value="${esc(v.username || '')}"><div class="hint">Chữ không dấu, số, dấu . _ - (không có khoảng trắng)</div></div>
    <div class="field"><label>Mật khẩu (≥ 6 ký tự)</label><input name="password" type="password" autocomplete="new-password" required></div>
    ${isJoin ? '' : '<div class="field check"><label><input type="checkbox" name="demo"> Tạo sẵn dữ liệu mẫu để dùng thử</label></div>'}
    <button class="btn block">${isJoin ? 'Vào studio' : mode === 'personal' ? 'Bắt đầu' : 'Mở studio'}</button></form>
    <p class="auth-switch">Đã có tài khoản? <button class="link" id="toLogin">Đăng nhập</button></p></div>`;
  const f = $('#regForm');
  const keep = () => { renderRegister.values = Object.fromEntries([...new FormData(f)].filter(([k]) => k !== 'password' && k !== 'demo')); };
  $$('[data-mode]').forEach((b) => (b.onclick = () => { keep(); renderRegister({ mode: b.dataset.mode }); }));
  $('#toLogin').onclick = () => { renderRegister.values = null; if (joinCodeFromHash()) location.hash = ''; renderLogin(); };
  if (isJoin) {
    const inp = f.invite_code, info = $('#inviteInfo');
    const check = async () => {
      const c = inp.value.trim().toUpperCase();
      if (c.length < 8) { info.textContent = 'Hỏi chủ studio: tab Ekip → Mã mời'; info.className = 'hint'; return; }
      try { const r = await api('/invite/' + encodeURIComponent(c)); if (inp.value.trim().toUpperCase() === c) { info.textContent = `✓ Studio: ${r.studio_name}`; info.className = 'hint green'; } }
      catch (err) { info.textContent = err.message; info.className = 'hint red'; }
    };
    inp.oninput = check; check();
  }
  f.onsubmit = async (e) => {
    e.preventDefault();
    const body = { mode, ...Object.fromEntries(new FormData(f)), demo: !!f.demo?.checked };
    try { await api('/register', { body }); renderRegister.values = null; location.hash = '#/'; boot(); }
    catch (err) { authError(f, err); }
  };
}

// ================= component: show =================
function showItem(s) {
  const d = parseD(s.date), t = today();
  const cls = s.date === t ? 'today' : s.date < t ? 'past' : '';
  const chips = [badge(SHOW_STATUS, s.status)];
  if (s.my_assignment) chips.push(badge(ASG_STATUS, s.my_assignment.status), s.my_assignment.role ? `<span class="badge violet">${esc(s.my_assignment.role)}</span>` : '');
  if (isAdmin()) {
    chips.push(`<span class="badge ${s.crew_count ? (s.crew_pending || s.crew_declined ? 'amber' : 'violet') : 'red'}">${icon('users')} ${s.crew_count || 'Chưa có'} ekip</span>`);
    if (s.price) chips.push(`<span class="badge ${s.paid >= s.price ? 'green' : s.paid > 0 ? 'blue' : 'gray'}">${moneyShort(s.paid)}/${moneyShort(s.price)}</span>`);
    if (s.contract_status) chips.push(badge({ draft: ['HĐ nháp', 'gray'], sent: ['HĐ chờ ký', 'amber'], signed: ['HĐ đã ký', 'green'] }, s.contract_status));
  }
  return `<button class="show" data-href="#/show/${s.id}">
    <div class="datebox ${cls}"><div class="m">${WD[d.getDay()]}</div><div class="d">${d.getDate()}</div><div class="m">Th${d.getMonth() + 1}</div></div>
    <div class="body"><div class="title">${esc(s.title)}</div>
      <div class="meta">${timeRange(s) ? `<span>${icon('clock')}${esc(timeRange(s))}</span>` : ''}${s.location ? `<span>${icon('pin')}${esc(s.location)}</span>` : ''}${s.customer_name ? `<span>${icon('user')}${esc(s.customer_name)}</span>` : ''}</div>
      <div class="chips">${chips.join('')}</div></div></button>`;
}
const showList = (rows, empty = 'Chưa có show nào') => (rows.length ? `<div class="list">${rows.map(showItem).join('')}</div>` : `<div class="list"><div class="empty">${empty}</div></div>`);

// ================= TỔNG QUAN =================
ROUTES[''] = async () => (isAdmin() ? dashboardAdmin() : dashboardMember());

async function dashboardAdmin() {
  setHeader(S.settings.studio_name || 'Tổng quan', { actions: [{ icon: 'plus', label: 'Thêm show', primary: true, onClick: () => showForm() }] });
  const d = await api('/dashboard');
  const st = d.stats;
  const pct = st.revenue ? Math.min(100, Math.round((st.collected / st.revenue) * 100)) : 0;
  const alerts = [
    ...d.overdue_payments.map((p) => ({ c: 'var(--red)', t: `Quá hạn cọc: ${money(p.amount)}`, s: `${p.customer_name || ''} · ${p.show_title || ''} · hạn ${fmtDate(p.due_date)}`, go: `pay:${p.id}` })),
    ...d.no_deposit.map((s) => ({ c: 'var(--amber)', t: `Chưa nhận cọc: ${s.title}`, s: `${fmtDate(s.date)} · ${s.customer_name || ''} · cọc ${money(s.deposit_amount)}`, go: `#/show/${s.id}` })),
    ...d.no_crew.map((s) => ({ c: 'var(--red)', t: `Chưa giao ekip: ${s.title}`, s: fmtDateLong(s.date), go: `#/show/${s.id}` })),
    ...d.declined.map((a) => ({ c: 'var(--amber)', t: `${a.user_name} từ chối show ${a.title}`, s: `${fmtDate(a.date)} · cần tìm người thay`, go: `#/show/${a.show_id}` })),
    ...d.overdue_rentals.map((r) => ({ c: 'var(--red)', t: `Quá hạn trả đồ: ${r.customer_name || ''}`, s: `${r.items_text || ''} · hạn ${fmtDate(r.due_date)}`, go: `#/rental/${r.id}` })),
    ...d.to_deliver.map((s) => ({ c: 'var(--blue)', t: `Chưa giao file: ${s.title}`, s: `${badgeText(DELIVERY, s.delivery_status || 'none')}${s.delivery_date ? ' · hẹn ' + fmtDate(s.delivery_date) : ''}`, go: `#/show/${s.id}` })),
  ];
  view().innerHTML = `
    <div class="stats">
      <div class="stat hero"><div class="l">Doanh thu ${monthLabel(d.month).toLowerCase()} · ${st.shows} show</div><div class="v">${money(st.revenue)}</div>
        <div class="x">Đã thu ${money(st.collected)} (${pct}%)</div><div class="progress"><i style="width:${pct}%"></i></div></div>
      <button class="stat" data-href="#/payments"><div class="l">Chờ thu</div><div class="v amber">${moneyShort(st.pending_amount)}</div><div class="x">${st.pending_count} yêu cầu thanh toán</div></button>
      <button class="stat" data-href="#/contracts"><div class="l">Hợp đồng chưa ký</div><div class="v">${st.unsigned}</div><div class="x">bấm để xem</div></button>
      <button class="stat" data-href="#/inventory?tab=rentals"><div class="l">Đồ đang cho thuê</div><div class="v">${st.rentals_out}</div><div class="x">Giữ cọc ${moneyShort(st.deposit_holding)}</div></button>
      <button class="stat" data-href="#/payroll"><div class="l">Lương ekip tháng</div><div class="v">${moneyShort(st.payroll_total)}</div><div class="x">Đã trả ${moneyShort(st.payroll_paid)}</div></button>
    </div>
    ${installBanner()}
    <div class="quick">
      <button data-do="show">${icon('camera')}Thêm show</button>
      <button data-href="#/calendar">${icon('calendar')}Lịch</button>
      <button data-do="rental">${icon('shirt')}Cho thuê đồ</button>
      <button data-href="#/report">${icon('chart')}Báo cáo</button>
    </div>
    ${alerts.length ? `<div class="section-title"><h2>Cần xử lý (${alerts.length})</h2></div><div class="list">${alerts.map((a) =>
      `<button class="alert" data-go="${esc(a.go)}"><span class="dot" style="background:${a.c}"></span><div class="grow" style="min-width:0"><div class="t" style="font-weight:600">${esc(a.t)}</div><div class="s muted small">${esc(a.s)}</div></div>${icon('chevron', 'muted')}</button>`).join('')}</div>` : ''}
    <div class="section-title"><h2>Hôm nay · ${fmtDate(today())}</h2></div>
    ${showList(d.today, 'Hôm nay không có show')}
    <div class="section-title"><h2>Sắp tới (14 ngày)</h2><button class="link" data-href="#/shows">Xem tất cả</button></div>
    ${showList(d.upcoming, 'Không có show nào sắp tới')}`;
  $$('[data-go]', view()).forEach((b) => (b.onclick = () => (b.dataset.go.startsWith('pay:') ? paymentModal(Number(b.dataset.go.slice(4))) : go(b.dataset.go))));
  bindInstall(view());
}
const badgeText = (map, k) => (map[k] || [k])[0];

async function dashboardMember() {
  setHeader(`Chào ${S.user.name.split(' ').slice(-1)[0]} 👋`);
  const d = await api('/dashboard');
  const invites = d.upcoming.filter((s) => s.my_assignment?.status === 'pending');
  view().innerHTML = `
    <div class="stats">
      <div class="stat hero"><div class="l">Thu nhập ${monthLabel(today().slice(0, 7)).toLowerCase()}</div><div class="v">${money(d.payroll.total)}</div>
        <div class="x">${d.payroll.items.length} show · đã nhận ${money(d.payroll.paid)}</div></div>
    </div>
    ${invites.length ? `<div class="section-title"><h2>Lời mời đi show (${invites.length})</h2></div>
      <div class="list">${invites.map((s) => `<div class="row" style="flex-wrap:wrap"><div class="grow"><div class="t">${esc(s.title)}</div>
        <div class="s">${fmtDateLong(s.date)} ${esc(timeRange(s))} · ${esc(s.my_assignment.role || '')} · ${money(s.my_assignment.fee)}</div></div>
        <div class="btn-row" style="width:100%"><button class="btn sm danger" data-resp="declined" data-id="${s.my_assignment.id}">Từ chối</button><button class="btn sm success" data-resp="accepted" data-id="${s.my_assignment.id}">${icon('check')} Nhận show</button><button class="btn sm secondary" data-href="#/show/${s.id}">Chi tiết</button></div></div>`).join('')}</div>` : ''}
    ${installBanner()}
    <div class="section-title"><h2>Lịch sắp tới của tôi</h2></div>
    ${showList(d.upcoming, 'Chưa có show nào được giao')}`;
  bindRespond(view());
  bindInstall(view());
}
function bindRespond(root) {
  $$('[data-resp]', root).forEach((b) => (b.onclick = async () => {
    try { await api(`/assignments/${b.dataset.id}/respond`, { body: { status: b.dataset.resp } }); toast(b.dataset.resp === 'accepted' ? 'Đã nhận show' : 'Đã từ chối'); reload(); }
    catch (e) { toast(e.message, 1); }
  }));
}

// ================= LỊCH =================
let calMonth = today().slice(0, 7), calSel = today();
ROUTES.calendar = async () => {
  setHeader('Lịch chụp', { actions: isAdmin() ? [{ icon: 'plus', label: 'Thêm show', primary: true, onClick: () => showForm({ date: calSel }) }] : [] });
  const first = parseD(calMonth + '-01');
  const startOffset = (first.getDay() + 6) % 7; // thứ 2 đầu tuần
  const start = new Date(first); start.setDate(1 - startOffset);
  const days = [...Array(42)].map((_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return ymd(d); });
  const shows = await api(`/shows?from=${days[0]}&to=${days[41]}`);
  const byDay = {};
  shows.forEach((s) => (byDay[s.date] ||= []).push(s));
  const dotColor = (s) => ({ pending: 'amber', done: 'green', cancelled: 'gray' }[s.status] || '');
  view().innerHTML = `
    <div class="cal-head"><button class="icon-btn" data-m="-1">${icon('back')}</button><b>${monthLabel(calMonth)}</b><button class="icon-btn" data-m="1">${icon('chevron')}</button></div>
    <div class="cal">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => `<div class="wd">${w}</div>`).join('')}
      ${days.map((d) => `<button data-d="${d}" class="${d.slice(0, 7) !== calMonth ? 'out' : ''} ${d === today() ? 'today' : ''} ${d === calSel ? 'sel' : ''}">${Number(d.slice(8))}
        <span class="dots">${(byDay[d] || []).slice(0, 4).map((s) => `<i class="${dotColor(s)}"></i>`).join('')}</span></button>`).join('')}</div>
    <div class="section-title"><h2>${fmtDateLong(calSel)}</h2>${isAdmin() ? `<button class="link" data-do="show" data-date="${calSel}">+ Thêm show</button>` : ''}</div>
    ${showList(byDay[calSel] || [], 'Ngày này trống lịch')}
    <p class="small muted" style="text-align:center">Tháng này: ${shows.filter((s) => s.date.startsWith(calMonth) && s.status !== 'cancelled').length} show</p>`;
  $$('[data-m]', view()).forEach((b) => (b.onclick = () => { calMonth = addMonth(calMonth, Number(b.dataset.m)); calSel = calMonth === today().slice(0, 7) ? today() : calMonth + '-01'; reload(); }));
  $$('[data-d]', view()).forEach((b) => (b.onclick = () => { calSel = b.dataset.d; if (calSel.slice(0, 7) !== calMonth) calMonth = calSel.slice(0, 7); reload(); }));
};

// ================= DANH SÁCH SHOW =================
let showFilter = 'upcoming', showQ = '';
ROUTES.shows = async () => {
  setHeader('Show chụp', { actions: [{ icon: 'plus', label: 'Thêm show', primary: true, onClick: () => showForm() }] });
  const filters = [['upcoming', 'Sắp tới'], ['all', 'Tất cả'], ['pending', 'Chờ xác nhận'], ['confirmed', 'Đã chốt'], ['done', 'Đã chụp'], ['cancelled', 'Đã hủy']];
  view().innerHTML = `<div class="search">${icon('search')}<input id="q" placeholder="Tìm show, khách, SĐT, địa điểm…" value="${esc(showQ)}"></div>
    <div class="chipbar">${filters.map(([k, l]) => `<button class="chip ${showFilter === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div><div id="res"></div>`;
  const load = async () => {
    const p = new URLSearchParams();
    if (showFilter === 'upcoming') { p.set('from', today()); }
    else { p.set('order', 'desc'); if (showFilter !== 'all') p.set('status', showFilter); }
    if (showQ) p.set('q', showQ);
    let rows = await api('/shows?' + p);
    if (showFilter === 'upcoming') rows = rows.filter((s) => s.status !== 'cancelled');
    $('#res').innerHTML = showList(rows) + `<p class="small muted" style="text-align:center">${rows.length} show</p>`;
  };
  $$('[data-f]', view()).forEach((b) => (b.onclick = () => { showFilter = b.dataset.f; $$('[data-f]').forEach((x) => x.classList.toggle('on', x === b)); load(); }));
  let t; $('#q').oninput = (e) => { clearTimeout(t); t = setTimeout(() => { showQ = e.target.value.trim(); load(); }, 250); };
  await load();
};

async function customerOptions() {
  const cs = await api('/customers');
  return [['', '— Chọn khách hàng —'], ['__new', '+ Thêm khách mới'], ...cs.map((c) => [c.id, `${c.name}${c.phone ? ' · ' + c.phone : ''}`])];
}

async function showForm(s = {}) {
  const isNew = !s.id;
  const opts = await customerOptions();
  const pct = Number(S.settings.deposit_percent) || 30;
  const fields = [
    { name: 'title', label: 'Tên show', required: true, placeholder: 'VD: Pre-wedding Nam & Mai' },
    { name: 'customer_id', label: 'Khách hàng', type: 'select', options: opts },
    { name: 'new_customer_name', label: 'Tên khách mới', half: true, showIf: (v) => v.customer_id === '__new' },
    { name: 'new_customer_phone', label: 'SĐT khách', type: 'tel', half: true, showIf: (v) => v.customer_id === '__new' },
    { name: 'type', label: 'Loại show', list: SHOW_TYPES, half: true },
    { name: 'date', label: 'Ngày chụp', type: 'date', required: true, half: true },
    { name: 'start_time', label: 'Bắt đầu', type: 'time', half: true },
    { name: 'end_time', label: 'Kết thúc', type: 'time', half: true },
    { name: 'location', label: 'Địa điểm' },
    { name: 'package', label: 'Gói dịch vụ', placeholder: 'VD: Gói Premium 2 máy + 1 quay' },
    { name: 'price', label: 'Giá trị show', type: 'money', half: true },
    { name: 'deposit_amount', label: 'Tiền cọc', type: 'money', half: true, hint: `Gợi ý ${pct}% giá trị` },
    { name: 'status', label: 'Trạng thái', type: 'select', options: Object.entries(SHOW_STATUS).map(([k, [l]]) => [k, l]), half: true },
    { name: 'delivery_date', label: 'Hẹn giao file', type: 'date', half: true },
    { name: 'note', label: 'Ghi chú', type: 'textarea', placeholder: 'Concept, yêu cầu đặc biệt, trang phục…' },
  ];
  let lastPrice = s.price || 0;
  formModal({
    title: isNew ? 'Thêm show mới' : 'Sửa show', fields, values: { status: 'pending', date: today(), ...s },
    onChange: (v, form) => {
      // tự gợi ý cọc theo % nếu chưa nhập tay
      const dep = $('[name=deposit_amount]', form);
      if (v.price !== lastPrice) {
        const auto = Math.round((lastPrice * pct) / 100 / 1000) * 1000;
        if (!v.deposit_amount || v.deposit_amount === auto) {
          const nv = Math.round((v.price * pct) / 100 / 1000) * 1000;
          dep.value = nv ? nv.toLocaleString('vi-VN') : '';
        }
        lastPrice = v.price;
      }
    },
    onSubmit: async (v) => {
      if (v.customer_id === '__new') { if (!v.new_customer_name) throw new Error('Nhập tên khách mới'); v.customer_id = ''; } else { delete v.new_customer_name; delete v.new_customer_phone; }
      if (isNew) { const r = await api('/shows', { body: v }); toast('Đã thêm show'); go(`#/show/${r.id}`); }
      else { await put(`/shows/${s.id}`, v); toast('Đã lưu'); reload(); }
    },
    onDelete: isNew ? null : async () => { await del(`/shows/${s.id}`); toast('Đã xóa show'); go('#/shows'); },
  });
}

// ================= CHI TIẾT SHOW =================
ROUTES.show = async ([id]) => {
  const s = await api(`/shows/${id}`);
  if (!isAdmin()) return showDetailMember(s);
  setHeader(s.title, { back: true, actions: [{ icon: 'edit', label: 'Sửa', onClick: () => showForm(s) }] });
  const paid = s.payments.filter((p) => p.status === 'paid' && p.kind !== 'rental_deposit').reduce((t, p) => t + p.amount, 0);
  const crewCost = s.assignments.filter((a) => a.status !== 'declined').reduce((t, a) => t + a.fee, 0);
  const expCost = s.expenses.reduce((t, e) => t + e.amount, 0);
  const pct = s.price ? Math.min(100, Math.round((paid / s.price) * 100)) : 0;
  const c = s.customer;
  view().innerHTML = `
    <div class="card">
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${badge(SHOW_STATUS, s.status)}${s.type ? `<span class="badge violet">${esc(s.type)}</span>` : ''}${badge(DELIVERY, s.delivery_status || 'none')}</div>
      <div class="meta" style="flex-direction:column;gap:6px;font-size:14px;color:var(--text)">
        <span>${icon('calendar')} ${fmtDateLong(s.date)}${timeRange(s) ? ' · ' + esc(timeRange(s)) : ''}</span>
        ${s.location ? `<span>${icon('pin')} <a href="${mapLink(s.location)}" target="_blank" rel="noopener">${esc(s.location)}</a></span>` : ''}
        ${s.package ? `<span>${icon('box')} ${esc(s.package)}</span>` : ''}
        ${s.delivery_date ? `<span>${icon('send')} Hẹn giao file: ${fmtDate(s.delivery_date)}</span>` : ''}
      </div>
      ${s.note ? `<div class="small muted" style="margin-top:10px;white-space:pre-wrap">${esc(s.note)}</div>` : ''}
      <div class="seg" style="margin:14px 0 0">${Object.entries(SHOW_STATUS).map(([k, [l]]) => `<button data-st="${k}" class="${s.status === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    </div>
    ${c ? `<div class="list"><div class="row">${avatar(c.name, c.id)}<div class="grow"><div class="t">${esc(c.name)}</div><div class="s">${esc(c.phone || 'Chưa có SĐT')}</div></div>
      ${c.phone ? `<a class="icon-btn" href="${telLink(c.phone)}">${icon('phone')}</a><a class="icon-btn" href="${zaloLink(c.phone)}" target="_blank" rel="noopener">${icon('msg')}</a>` : ''}
      <button class="icon-btn" data-href="#/customer/${c.id}">${icon('chevron')}</button></div></div>` : ''}

    <div class="card">
      <div class="money-row"><span class="muted">Giá trị show</span><b>${money(s.price)}</b></div>
      <div class="money-row"><span class="muted">Cọc yêu cầu</span><b>${money(s.deposit_amount)}</b></div>
      <div class="money-row"><span class="muted">Đã thu</span><b class="green">${money(paid)}</b></div>
      <div class="money-row total"><span>Còn phải thu</span><span class="${s.price - paid > 0 ? 'amber' : 'green'}">${money(Math.max(0, s.price - paid))}</span></div>
      <div class="progress"><i style="width:${pct}%"></i></div>
      <div class="money-row" style="margin-top:10px"><span class="muted">Chi phí ekip + phát sinh</span><b>${money(crewCost + expCost)}</b></div>
      <div class="money-row"><span class="muted">Lợi nhuận dự kiến</span><b class="${s.price - crewCost - expCost >= 0 ? 'green' : 'red'}">${money(s.price - crewCost - expCost)}</b></div>
    </div>

    <div class="section-title"><h2>Ekip (${s.assignments.filter((a) => a.status !== 'declined').length})</h2><button class="link" data-act="crewmsg">${icon('copy')} Tin nhắn giao việc</button></div>
    <div class="list">${s.assignments.map((a) => `<button class="row" data-asg="${a.id}">${avatar(a.user_name, a.user_id)}<div class="grow"><div class="t">${esc(a.user_name)}</div><div class="s">${esc(a.role || '—')}${a.note ? ' · ' + esc(a.note) : ''}</div></div>
      <div class="r"><b>${money(a.fee)}</b>${badge(ASG_STATUS, a.status)}</div></button>`).join('') || '<div class="empty">Chưa giao việc cho ai</div>'}
      <button class="row" data-act="assign" style="color:var(--accent);font-weight:650">${icon('plus')} Giao việc cho ekip</button></div>

    <div class="section-title"><h2>Thanh toán & cọc</h2></div>
    <div class="list">${s.payments.map(paymentRow).join('') || '<div class="empty">Chưa có yêu cầu thanh toán</div>'}
      <div class="row" style="gap:8px"><button class="btn sm soft" data-act="pay-deposit" style="flex:1">${icon('qr')} Yêu cầu cọc</button><button class="btn sm secondary" data-act="pay-final" style="flex:1">Thu phần còn lại</button></div></div>

    <div class="section-title"><h2>Hợp đồng</h2></div>
    <div class="list">${s.contracts.map(contractRow).join('') || '<div class="empty">Chưa có hợp đồng</div>'}
      <button class="row" data-act="contract" style="color:var(--accent);font-weight:650">${icon('file')} Tạo hợp đồng từ mẫu</button></div>

    <div class="section-title"><h2>Thuê đồ</h2></div>
    <div class="list">${s.rentals.map((r) => `<button class="row" data-href="#/rental/${r.id}"><div class="grow"><div class="t">Phiếu thuê #${r.id}</div><div class="s">${fmtDate(r.start_date)} → ${fmtDate(r.due_date)}</div></div><div class="r"><b>${money(r.deposit_amount)}</b>${badge(DEPOSIT_STATUS, r.deposit_status)}</div></button>`).join('')}
      <button class="row" data-act="rental" style="color:var(--accent);font-weight:650">${icon('shirt')} Cho khách thuê đồ</button></div>

    <div class="section-title"><h2>Chi phí phát sinh</h2></div>
    <div class="list">${s.expenses.map((e) => `<button class="row" data-exp="${e.id}"><div class="grow"><div class="t">${esc(e.category || 'Chi phí')}</div><div class="s">${fmtDate(e.date)}${e.note ? ' · ' + esc(e.note) : ''}</div></div><div class="r"><b>${money(e.amount)}</b></div></button>`).join('')}
      <button class="row" data-act="expense" style="color:var(--accent);font-weight:650">${icon('receipt')} Thêm chi phí (xăng xe, ăn uống, thuê địa điểm…)</button></div>

    <div class="section-title"><h2>Bàn giao sản phẩm</h2></div>
    <div class="seg">${Object.entries(DELIVERY).map(([k, [l]]) => `<button data-dl="${k}" class="${(s.delivery_status || 'none') === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <button class="btn danger block" data-act="delete" style="margin-top:16px">${icon('trash')} Xóa show</button>`;

  const v = view();
  $$('[data-st]', v).forEach((b) => (b.onclick = async () => { await put(`/shows/${s.id}`, { status: b.dataset.st }); toast('Đã cập nhật trạng thái'); reload(); }));
  $$('[data-dl]', v).forEach((b) => (b.onclick = async () => { await put(`/shows/${s.id}`, { delivery_status: b.dataset.dl }); toast('Đã cập nhật'); reload(); }));
  $$('[data-asg]', v).forEach((b) => (b.onclick = () => assignForm(s, s.assignments.find((a) => a.id === Number(b.dataset.asg)))));
  $$('[data-pay]', v).forEach((b) => (b.onclick = () => paymentModal(Number(b.dataset.pay))));
  $$('[data-contract]', v).forEach((b) => (b.onclick = () => go(`#/contract/${b.dataset.contract}`)));
  $$('[data-exp]', v).forEach((b) => (b.onclick = async () => { if (await confirmBox('Xóa khoản chi phí này?', { ok: 'Xóa', danger: true })) { await del(`/expenses/${b.dataset.exp}`); reload(); } }));
  const acts = {
    assign: () => assignForm(s),
    crewmsg: () => share(crewMessage(s), s.title),
    'pay-deposit': () => paymentForm({ show_id: s.id, kind: 'deposit', amount: Math.max(0, s.deposit_amount - paid) || s.deposit_amount }),
    'pay-final': () => paymentForm({ show_id: s.id, kind: 'final', amount: Math.max(0, s.price - paid) }),
    contract: () => contractCreate(s),
    rental: () => rentalForm({ show_id: s.id, customer_id: s.customer_id }),
    expense: () => formModal({
      title: 'Thêm chi phí', fields: [
        { name: 'category', label: 'Loại chi phí', list: ['Xăng xe / di chuyển', 'Ăn uống', 'Thuê địa điểm', 'Thuê thiết bị', 'In ấn / album', 'Đạo cụ', 'Khác'], required: true },
        { name: 'amount', label: 'Số tiền', type: 'money', required: true, half: true }, { name: 'date', label: 'Ngày', type: 'date', half: true }, { name: 'note', label: 'Ghi chú' }],
      values: { date: s.date }, onSubmit: async (d) => { await api('/expenses', { body: { ...d, show_id: s.id } }); toast('Đã thêm chi phí'); reload(); },
    }),
    delete: async () => { if (await confirmBox(`Xóa show "${s.title}"? Ekip, chi phí đi kèm sẽ bị xóa.`, { ok: 'Xóa', danger: true })) { await del(`/shows/${s.id}`); toast('Đã xóa'); go('#/shows'); } },
  };
  $$('[data-act]', v).forEach((b) => (b.onclick = acts[b.dataset.act]));
};

function crewMessage(s) {
  const crew = s.assignments.filter((a) => a.status !== 'declined').map((a) => `- ${a.user_name}${a.role ? ` (${a.role})` : ''}${a.user_phone ? ' ' + a.user_phone : ''}`).join('\n');
  return `📸 ${S.settings.studio_name || ''} – LỊCH SHOW\n` +
    `▪️ Show: ${s.title}\n▪️ Ngày: ${fmtDateLong(s.date)}${timeRange(s) ? `\n▪️ Giờ: ${timeRange(s)}` : ''}` +
    `${s.location ? `\n▪️ Địa điểm: ${s.location}\n▪️ Map: ${mapLink(s.location)}` : ''}` +
    `${s.customer_name ? `\n▪️ Khách: ${s.customer_name}${s.customer_phone ? ' – ' + s.customer_phone : ''}` : ''}` +
    `${s.package ? `\n▪️ Gói: ${s.package}` : ''}${crew ? `\n👥 Ekip:\n${crew}` : ''}${s.note ? `\n📝 Ghi chú: ${s.note}` : ''}\n\nMọi người xác nhận trên app giúp mình nhé: ${origin}`;
}

function showDetailMember(s) {
  setHeader(s.title, { back: true });
  const a = s.my_assignment;
  view().innerHTML = `
    <div class="card"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${badge(SHOW_STATUS, s.status)}${s.type ? `<span class="badge violet">${esc(s.type)}</span>` : ''}</div>
      <div class="meta" style="flex-direction:column;gap:6px;font-size:14px;color:var(--text)">
        <span>${icon('calendar')} ${fmtDateLong(s.date)}${timeRange(s) ? ' · ' + esc(timeRange(s)) : ''}</span>
        ${s.location ? `<span>${icon('pin')} <a href="${mapLink(s.location)}" target="_blank" rel="noopener">${esc(s.location)}</a></span>` : ''}
        ${s.package ? `<span>${icon('box')} ${esc(s.package)}</span>` : ''}
        ${s.customer_name ? `<span>${icon('user')} ${esc(s.customer_name)}${s.customer_phone ? ` · <a href="${telLink(s.customer_phone)}">${esc(s.customer_phone)}</a>` : ''}</span>` : ''}
      </div>${s.note ? `<div class="small muted" style="margin-top:10px;white-space:pre-wrap">${esc(s.note)}</div>` : ''}</div>
    <div class="card"><div class="money-row"><span class="muted">Vai trò của bạn</span><b>${esc(a.role || '—')}</b></div>
      <div class="money-row"><span class="muted">Thù lao</span><b>${money(a.fee)}</b></div>
      <div class="money-row"><span class="muted">Trạng thái</span>${badge(ASG_STATUS, a.status)}</div>
      ${a.status !== 'accepted' || s.date >= today() ? `<div class="btn-row" style="margin-top:12px">${a.status !== 'declined' ? `<button class="btn danger" data-resp="declined" data-id="${a.id}">Từ chối</button>` : ''}${a.status !== 'accepted' ? `<button class="btn success" data-resp="accepted" data-id="${a.id}">${icon('check')} Nhận show</button>` : ''}</div>` : ''}</div>
    <div class="section-title"><h2>Ekip đi cùng</h2></div>
    <div class="list">${s.assignments.map((x) => `<div class="row">${avatar(x.user_name, x.id)}<div class="grow"><div class="t">${esc(x.user_name)}</div><div class="s">${esc(x.role || '')}</div></div>
      ${x.user_phone ? `<a class="icon-btn" href="${telLink(x.user_phone)}">${icon('phone')}</a>` : ''}${badge(ASG_STATUS, x.status)}</div>`).join('')}</div>`;
  bindRespond(view());
}

async function assignForm(show, a) {
  const ms = (await members(true)).filter((m) => m.active || m.id === a?.user_id);
  const busy = await api(`/availability?date=${show.date}&exclude=${show.id}`);
  const taken = new Set(show.assignments.map((x) => x.user_id));
  const opts = [['', '— Chọn thành viên —'], ...ms.filter((m) => !taken.has(m.id) || m.id === a?.user_id).map((m) => {
    const b = busy.filter((x) => x.user_id === m.id);
    return [m.id, `${m.name}${m.skills ? ' · ' + m.skills : ''}${b.length ? ' ⚠️ bận' : ''}`];
  })];
  formModal({
    title: a ? 'Sửa giao việc' : 'Giao việc', values: a || { status: 'pending' },
    fields: [
      { name: 'user_id', label: 'Thành viên', type: 'select', options: opts, required: true },
      { name: 'role', label: 'Vai trò', list: ROLES, half: true },
      { name: 'fee', label: 'Thù lao show', type: 'money', half: true },
      { name: 'status', label: 'Trạng thái', type: 'select', options: Object.entries(ASG_STATUS).map(([k, [l]]) => [k, l]) },
      { name: 'note', label: 'Ghi chú cho ekip' },
    ],
    onChange: (v, form) => {
      const m = ms.find((x) => x.id === Number(v.user_id));
      const hint = $('[data-hint="user_id"]', form);
      const b = busy.filter((x) => x.user_id === Number(v.user_id));
      hint.innerHTML = b.length ? `<span class="amber">⚠️ Ngày này đã có show: ${b.map((x) => esc(`${x.title} ${x.start_time || ''}`)).join(', ')}</span>` : '';
      if (m && form.dataset.lastUser !== v.user_id) {
        form.dataset.lastUser = v.user_id;
        if (!a || Number(v.user_id) !== a.user_id) {
          if (m.default_fee) $('[name=fee]', form).value = Number(m.default_fee).toLocaleString('vi-VN');
          if (m.skills && !$('[name=role]', form).value) $('[name=role]', form).value = m.skills.split(',')[0].trim();
        }
      }
    },
    onSubmit: async (v) => {
      if (a) await put(`/assignments/${a.id}`, v); else await api(`/shows/${show.id}/assignments`, { body: v });
      toast('Đã lưu giao việc'); reload();
    },
    onDelete: a ? async () => { await del(`/assignments/${a.id}`); toast('Đã gỡ khỏi show'); reload(); } : null,
  });
}

// ================= THANH TOÁN / VIETQR =================
function paymentRow(p) {
  return `<button class="row" data-pay="${p.id}"><div class="avatar" style="background:${p.status === 'paid' ? 'var(--green)' : 'var(--amber)'}">${icon('qr')}</div>
    <div class="grow"><div class="t">${PAY_KIND[p.kind] || p.kind}${p.customer_name ? ' · ' + esc(p.customer_name) : ''}</div>
    <div class="s">${p.status === 'paid' ? 'Nhận lúc ' + fmtDT(p.paid_at) : p.due_date ? `Hạn ${fmtDate(p.due_date)}` : esc(p.content || '')}${p.show_title ? ' · ' + esc(p.show_title) : ''}</div></div>
    <div class="r"><b>${money(p.amount)}</b>${badge(PAY_STATUS, p.status)}</div></button>`;
}
function paymentForm(values) {
  if (!S.settings.bank_account) toast('Hãy cài đặt tài khoản ngân hàng để tạo mã VietQR', 1);
  formModal({
    title: 'Tạo yêu cầu thanh toán', values: { kind: 'deposit', ...values }, submit: 'Tạo mã VietQR',
    fields: [
      { name: 'kind', label: 'Loại', type: 'select', options: Object.entries(PAY_KIND), half: true },
      { name: 'amount', label: 'Số tiền', type: 'money', required: true, half: true },
      { name: 'due_date', label: 'Hạn thanh toán', type: 'date', half: true },
      { name: 'content', label: 'Nội dung CK', half: true, placeholder: 'Tự tạo nếu để trống', hint: 'Không dấu, tối đa ~25 ký tự' },
      { name: 'paid_now', label: 'Khách đã chuyển/đưa tiền mặt rồi (ghi nhận luôn)', type: 'checkbox' },
      { name: 'note', label: 'Ghi chú' },
    ],
    onSubmit: async (v) => {
      const r = await api('/payments', { body: { ...values, ...v, status: v.paid_now ? 'paid' : 'pending', method: v.paid_now ? 'Tiền mặt/CK' : null } });
      reload(); if (!v.paid_now) setTimeout(() => paymentModal(r.id), 50); else toast('Đã ghi nhận thanh toán');
    },
  });
}
async function paymentModal(id) {
  const p = await api(`/payments/${id}/qr`);
  const link = publicLink('p', p.token);
  const msg = `Chào anh/chị ${p.customer_name || ''},\n${p.studio_name || ''} gửi yêu cầu ${PAY_KIND[p.kind].toLowerCase()} ${money(p.amount)}${p.show_title ? ` cho show "${p.show_title}"${p.show_date ? ' ngày ' + fmtDate(p.show_date) : ''}` : ''}.${p.due_date ? `\nHạn thanh toán: ${fmtDate(p.due_date)}.` : ''}\nAnh/chị quét mã VietQR tại link sau để chuyển khoản nhanh (đã điền sẵn số tiền & nội dung):\n${link}\nCảm ơn anh/chị ạ!`;
  const m = modal({
    title: `${PAY_KIND[p.kind]} · ${money(p.amount)}`,
    body: `<div style="margin-bottom:10px">${badge(PAY_STATUS, p.status)} ${p.paid_at ? `<span class="small muted">Nhận lúc ${fmtDT(p.paid_at)}</span>` : ''}</div>
      ${DEMO ? '<div class="warn-box" style="margin:0 0 10px">Mã QR mẫu của bản dùng thử – KHÔNG chuyển tiền thật.</div>' : ''}${p.qr_svg ? `<div class="qr-box">${p.qr_svg}<div class="small muted">Quét bằng app ngân hàng bất kỳ</div></div>` : `<div class="form-error">${esc(p.error || 'Không tạo được QR')} – vào Thêm → Cài đặt studio.</div>`}
      <div class="card flat" style="margin-top:12px">
        <div class="copy-line"><span>Ngân hàng</span><b>${esc(p.bank_name || '')}</b></div>
        <div class="copy-line"><span>Số TK</span><b>${esc(p.bank_account || '')}</b><button data-c="${esc(p.bank_account || '')}">Copy</button></div>
        <div class="copy-line"><span>Chủ TK</span><b>${esc(p.bank_account_name || '')}</b></div>
        <div class="copy-line"><span>Số tiền</span><b>${money(p.amount)}</b><button data-c="${p.amount}">Copy</button></div>
        <div class="copy-line"><span>Nội dung</span><b>${esc(p.content)}</b><button data-c="${esc(p.content)}">Copy</button></div>
      </div>
      <div class="btn-row" style="margin-bottom:8px"><button class="btn soft" data-a="msg">${icon('msg')} Gửi tin nhắc cọc</button><button class="btn secondary" data-a="link">${icon('link')} Copy link</button></div>
      ${p.status === 'pending' ? `<button class="btn success block" data-a="paid" style="margin-bottom:8px">${icon('check')} Xác nhận đã nhận tiền</button>` : `<button class="btn secondary block" data-a="unpaid" style="margin-bottom:8px">Đánh dấu chưa nhận</button>`}
      <div class="btn-row"><a class="btn secondary" href="${publicHref('p', p.token)}" ${newTab} data-close>Xem trang khách</a>${p.status === 'pending' ? `<button class="btn secondary" data-a="cancel">Hủy yêu cầu</button>` : ''}<button class="btn danger" data-a="delete">${icon('trash')}</button></div>`,
  });
  $$('[data-c]', m.el).forEach((b) => (b.onclick = () => copy(b.dataset.c)));
  const acts = {
    msg: () => share(msg, 'Yêu cầu thanh toán'),
    link: () => copy(link, 'Đã copy link thanh toán'),
    paid: async () => { await put(`/payments/${id}`, { status: 'paid', method: 'Chuyển khoản' }); toast('Đã ghi nhận thanh toán'); m.close(); reload(); },
    unpaid: async () => { await put(`/payments/${id}`, { status: 'pending' }); m.close(); reload(); },
    cancel: async () => { await put(`/payments/${id}`, { status: 'cancelled' }); m.close(); reload(); },
    delete: async () => { if (await confirmBox('Xóa yêu cầu thanh toán này?', { ok: 'Xóa', danger: true })) { await del(`/payments/${id}`); m.close(); reload(); } },
  };
  $$('[data-a]', m.el).forEach((b) => (b.onclick = () => acts[b.dataset.a]().catch?.((e) => toast(e.message, 1))));
}

let payFilter = 'pending';
ROUTES.payments = async () => {
  setHeader('Thanh toán & cọc', { back: true });
  const rows = await api('/payments' + (payFilter === 'all' ? '' : `?status=${payFilter}`));
  const sum = rows.reduce((t, p) => t + (p.status !== 'cancelled' ? p.amount : 0), 0);
  view().innerHTML = `<div class="chipbar">${[['pending', 'Chờ thu'], ['paid', 'Đã nhận'], ['cancelled', 'Đã hủy'], ['all', 'Tất cả']].map(([k, l]) => `<button class="chip ${payFilter === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
    <div class="card"><div class="muted small">Tổng ${rows.length} khoản</div><div class="big">${money(sum)}</div></div>
    <div class="list">${rows.map(paymentRow).join('') || '<div class="empty">Không có khoản nào</div>'}</div>
    <p class="small muted">Tạo yêu cầu cọc trong trang chi tiết từng show hoặc phiếu thuê đồ.</p>`;
  $$('[data-f]', view()).forEach((b) => (b.onclick = () => { payFilter = b.dataset.f; reload(); }));
  $$('[data-pay]', view()).forEach((b) => (b.onclick = () => paymentModal(Number(b.dataset.pay))));
};

// ================= HỢP ĐỒNG =================
function contractRow(k) {
  return `<button class="row" data-contract="${k.id}"><div class="avatar" style="background:${k.status === 'signed' ? 'var(--green)' : 'var(--soft)'}">${icon('file')}</div>
    <div class="grow"><div class="t">${esc(k.title)}</div><div class="s">${k.status === 'signed' ? `Ký bởi ${esc(k.signer_name)} · ${fmtDT(k.signed_at)}` : `Tạo ${fmtDate(k.created_at)}`}${k.customer_name ? ' · ' + esc(k.customer_name) : ''}</div></div>
    ${badge(CONTRACT_STATUS, k.status)}</button>`;
}
async function contractCreate(show) {
  const tpls = await api('/templates');
  if (!tpls.length) { toast('Chưa có mẫu hợp đồng – tạo mẫu trước', 1); return go('#/contracts?tab=templates'); }
  formModal({
    title: 'Tạo hợp đồng', submit: 'Tạo', values: { template_id: tpls[0].id, title: `Hợp đồng ${show.title}` },
    intro: '<p class="small muted" style="margin-top:0">Thông tin khách, ngày chụp, giá, cọc… sẽ tự điền vào mẫu.</p>',
    fields: [{ name: 'template_id', label: 'Mẫu hợp đồng', type: 'select', options: tpls.map((t) => [t.id, t.name]) }, { name: 'title', label: 'Tiêu đề' }],
    onSubmit: async (v) => { const r = await api('/contracts', { body: { ...v, show_id: show.id } }); toast('Đã tạo hợp đồng'); go(`#/contract/${r.id}`); },
  });
}
ROUTES.contract = async ([id]) => {
  const k = await api(`/contracts/${id}`);
  const link = publicLink('c', k.token);
  setHeader(k.title, { back: true, actions: DEMO ? [] : [{ icon: 'printer', label: 'In', onClick: () => window.print() }] });
  const msg = `Chào anh/chị ${k.customer_name || ''},\n${S.settings.studio_name || ''} gửi hợp đồng "${k.title}".\nAnh/chị xem và ký online tại đây (ký trực tiếp trên điện thoại):\n${link}\nCảm ơn anh/chị ạ!`;
  view().innerHTML = `
    <div class="card no-print"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px">${badge(CONTRACT_STATUS, k.status)}
      ${k.show_id ? `<button class="btn sm secondary" data-href="#/show/${k.show_id}">${esc(k.show_title || 'Xem show')}</button>` : ''}</div>
      ${k.status === 'draft' ? `<p class="small muted">Hợp đồng nháp – kiểm tra nội dung rồi bấm "Gửi khách ký". Khách sẽ nhận link để ký online.</p>` : ''}
      <div class="btn-row" style="margin-top:10px">
        ${k.status !== 'signed' ? `<button class="btn" data-a="send">${icon('send')} ${k.status === 'sent' ? 'Gửi lại link' : 'Gửi khách ký'}</button><button class="btn secondary" data-a="edit">${icon('edit')} Sửa</button>` : ''}
        ${k.status !== 'draft' ? `<a class="btn secondary" href="${publicHref('c', k.token)}" ${newTab}>${icon('link')} ${DEMO ? 'Xem trang khách ký' : 'Mở link'}</a>` : ''}
      </div></div>
    <div class="card"><div class="contract-body">${esc(k.body)}</div>
      ${k.status === 'signed' ? `<div style="margin-top:20px;display:grid;grid-template-columns:1fr 1fr;gap:12px;text-align:center">
        <div><b>BÊN A</b><br><img class="signature-img" src="${esc(k.signature)}" alt="Chữ ký"><br>${esc(k.signer_name)}<div class="small muted">Ký online lúc ${fmtDT(k.signed_at)}<br>IP: ${esc(k.signed_ip || '')}</div></div>
        <div><b>BÊN B</b><br><div style="height:80px"></div>${esc(S.settings.studio_name || '')}</div></div>` : ''}</div>
    <button class="btn danger block no-print" data-a="delete">${icon('trash')} Xóa hợp đồng</button>`;
  const acts = {
    send: async () => { if (k.status === 'draft') await put(`/contracts/${k.id}`, { status: 'sent' }); await share(msg, k.title); reload(); },
    edit: () => formModal({
      title: 'Sửa hợp đồng', values: k, fields: [{ name: 'title', label: 'Tiêu đề', required: true }, { name: 'body', label: 'Nội dung', type: 'textarea', rows: 18, required: true }],
      onSubmit: async (v) => { await put(`/contracts/${k.id}`, v); toast('Đã lưu'); reload(); },
    }),
    delete: async () => { if (await confirmBox(k.status === 'signed' ? 'Hợp đồng ĐÃ KÝ. Vẫn xóa?' : 'Xóa hợp đồng?', { ok: 'Xóa', danger: true })) { await del(`/contracts/${k.id}`); history.back(); } },
  };
  $$('[data-a]', view()).forEach((b) => (b.onclick = acts[b.dataset.a]));
};

const TEMPLATE_VARS = ['studio_name', 'studio_phone', 'studio_address', 'customer_name', 'customer_phone', 'customer_address', 'customer_email', 'show_title', 'show_type', 'show_date', 'show_time', 'location', 'package', 'price', 'deposit', 'remaining', 'note', 'today'];
ROUTES.contracts = async (_, q) => {
  const tab = q.get('tab') || 'list';
  setHeader('Hợp đồng', { back: true, actions: tab === 'templates' ? [{ icon: 'plus', label: 'Thêm mẫu', primary: true, onClick: () => templateForm() }] : [] });
  const seg = `<div class="seg"><button class="${tab === 'list' ? 'on' : ''}" data-href="#/contracts">Hợp đồng</button><button class="${tab === 'templates' ? 'on' : ''}" data-href="#/contracts?tab=templates">Mẫu hợp đồng</button></div>`;
  if (tab === 'templates') {
    const tpls = await api('/templates');
    view().innerHTML = seg + `<div class="list">${tpls.map((t) => `<button class="row" data-t="${t.id}">${icon('file')}<div class="grow"><div class="t">${esc(t.name)}</div><div class="s">${esc(t.body.slice(0, 80))}</div></div>${icon('chevron', 'muted')}</button>`).join('') || '<div class="empty">Chưa có mẫu</div>'}</div>
      <p class="small muted">Biến tự điền: ${TEMPLATE_VARS.map((v) => `<code>{{${v}}}</code>`).join(' ')}</p>`;
    $$('[data-t]', view()).forEach((b) => (b.onclick = () => templateForm(tpls.find((t) => t.id === Number(b.dataset.t)))));
    return;
  }
  const rows = await api('/contracts');
  view().innerHTML = seg + `<div class="list">${rows.map(contractRow).join('') || '<div class="empty">Chưa có hợp đồng. Tạo từ trang chi tiết show.</div>'}</div>`;
  $$('[data-contract]', view()).forEach((b) => (b.onclick = () => go(`#/contract/${b.dataset.contract}`)));
};
function templateForm(t) {
  formModal({
    title: t ? 'Sửa mẫu hợp đồng' : 'Mẫu hợp đồng mới', values: t || {},
    intro: `<p class="small muted" style="margin-top:0">Dùng biến như <code>{{customer_name}}</code>, <code>{{show_date}}</code>, <code>{{price}}</code>, <code>{{deposit}}</code>… để tự điền.</p>`,
    fields: [{ name: 'name', label: 'Tên mẫu', required: true }, { name: 'body', label: 'Nội dung', type: 'textarea', rows: 18, required: true }],
    onSubmit: async (v) => { if (t) await put(`/templates/${t.id}`, v); else await api('/templates', { body: v }); toast('Đã lưu mẫu'); reload(); },
    onDelete: t ? async () => { await del(`/templates/${t.id}`); reload(); } : null,
  });
}

// ================= EKIP & LƯƠNG =================
ROUTES.team = async () => {
  setHeader('Ekip', { actions: [{ icon: 'plus', label: 'Thêm thành viên', primary: true, onClick: () => memberForm() }] });
  const us = await members(true);
  const active = us.filter((u) => u.active), inactive = us.filter((u) => !u.active);
  const row = (u) => `<button class="row" data-u="${u.id}">${avatar(u.name, u.id)}<div class="grow"><div class="t">${esc(u.name)} ${u.role === 'admin' ? '<span class="badge violet">Quản lý</span>' : ''}</div>
    <div class="s">${esc(u.skills || '—')} · @${esc(u.username)}${u.phone ? ' · ' + esc(u.phone) : ''}</div></div><div class="r">${u.default_fee ? `<b>${moneyShort(u.default_fee)}</b>/show` : ''}</div></button>`;
  view().innerHTML = `<div class="seg"><button class="on">Thành viên</button><button data-href="#/payroll">Lương tháng</button></div>
    <div class="list">${active.map(row).join('') || '<div class="empty">Chưa có thành viên</div>'}</div>
    ${inactive.length ? `<div class="section-title"><h2>Đã nghỉ / khóa</h2></div><div class="list">${inactive.map(row).join('')}</div>` : ''}
    <div class="card"><h3 style="margin:0 0 4px;font-size:15px">Mời nhân sự vào ${S.settings.studio_kind === 'personal' ? 'nhóm của bạn' : 'studio'}</h3>
      <p class="small muted" style="margin:0 0 10px">Gửi link mời cho nhân sự: họ mở link, điền tên + tên đăng nhập + mật khẩu là vào thẳng ekip. Hoặc bấm <b>+</b> ở trên để tự tạo tài khoản cho họ.</p>
      <div class="invite-code">${esc(S.settings.invite_code || '—')}</div>
      <div class="invite-actions"><button class="btn" data-inv="share">${icon('send')} Gửi link mời</button><button class="btn secondary" data-inv="copy">${icon('copy')} Copy mã</button></div>
      <button class="link small" data-inv="reset" style="margin-top:10px">Đổi mã mời (mã cũ hết hiệu lực)</button></div>
    <p class="small muted">Mỗi thành viên có tài khoản riêng để xem lịch, nhận/từ chối show và xem thu nhập của mình.</p>`;
  $$('[data-u]', view()).forEach((b) => (b.onclick = () => memberForm(us.find((u) => u.id === Number(b.dataset.u)))));
  const inviteLink = () => `${location.href.split('#')[0]}#/join/${S.settings.invite_code}`;
  const inv = {
    share: () => share(`Mời bạn vào ekip ${S.settings.studio_name || ''} trên Studio Manager.\nMở link để tạo tài khoản (đã điền sẵn mã mời):\n${inviteLink()}\nMã mời: ${S.settings.invite_code}`, 'Mời vào ekip'),
    copy: () => copy(S.settings.invite_code, 'Đã copy mã mời'),
    reset: async () => {
      if (!await confirmBox('Đổi mã mời? Link/mã cũ sẽ không dùng được nữa (người đã vào ekip không bị ảnh hưởng).', { ok: 'Đổi mã' })) return;
      S.settings.invite_code = (await api('/studio/invite', { body: {} })).invite_code; toast('Đã đổi mã mời'); reload();
    },
  };
  $$('[data-inv]', view()).forEach((b) => (b.onclick = inv[b.dataset.inv]));
};
function memberForm(u) {
  formModal({
    title: u ? u.name : 'Thêm thành viên ekip', values: u ? { ...u, active: !!u.active } : { role: 'member', active: true },
    fields: [
      { name: 'name', label: 'Họ tên', required: true },
      { name: 'phone', label: 'Số điện thoại', type: 'tel', half: true },
      { name: 'skills', label: 'Chuyên môn', list: ROLES, half: true, placeholder: 'Chụp chính, Quay…' },
      { name: 'default_fee', label: 'Thù lao mặc định / show', type: 'money' },
      { name: 'username', label: 'Tên đăng nhập', required: true, half: true, autocomplete: 'off' },
      { name: 'password', label: u ? 'Mật khẩu mới' : 'Mật khẩu', type: 'password', required: !u, half: true, placeholder: u ? 'Để trống nếu không đổi' : '≥ 6 ký tự', autocomplete: 'new-password' },
      { name: 'role', label: 'Quyền', type: 'select', options: [['member', 'Thành viên ekip'], ['admin', 'Quản lý (toàn quyền)']] },
      { name: 'bank_info', label: 'Tài khoản nhận lương', placeholder: 'VD: MB 0123456789 NGUYEN VAN A' },
      { name: 'active', label: 'Đang hoạt động (bỏ chọn để khóa tài khoản)', type: 'checkbox' },
    ],
    onSubmit: async (v) => {
      v.active = v.active ? 1 : 0;
      if (!v.password) delete v.password;
      if (u) await put(`/users/${u.id}`, v); else await api('/users', { body: v });
      toast('Đã lưu'); S.members = null; reload();
    },
  });
}

let payMonth = today().slice(0, 7);
ROUTES.payroll = async () => {
  setHeader('Lương ekip', { back: false });
  const d = await api(`/payroll?month=${payMonth}`);
  view().innerHTML = `<div class="seg"><button data-href="#/team">Thành viên</button><button class="on">Lương tháng</button></div>
    <div class="cal-head"><button class="icon-btn" data-m="-1">${icon('back')}</button><b>${monthLabel(d.month)}</b><button class="icon-btn" data-m="1">${icon('chevron')}</button></div>
    <div class="stats" style="margin-bottom:12px"><div class="stat"><div class="l">Tổng lương</div><div class="v">${money(d.total)}</div></div>
      <div class="stat"><div class="l">Còn phải trả</div><div class="v ${d.total - d.paid > 0 ? 'amber' : 'green'}">${money(d.total - d.paid)}</div></div></div>
    ${d.rows.map((r) => `<div class="card">
      <div style="display:flex;align-items:center;gap:10px">${avatar(r.user.name, r.user.id)}<div class="grow" style="flex:1"><b>${esc(r.user.name)}</b><div class="small muted">${r.items.length} show · ${esc(r.user.skills || '')}</div></div>
        <div style="text-align:right"><b>${money(r.total)}</b><div>${r.remaining <= 0 && r.total > 0 ? '<span class="badge green">Đã trả đủ</span>' : r.total ? `<span class="badge amber">Còn ${moneyShort(r.remaining)}</span>` : ''}</div></div></div>
      <details style="margin-top:8px"><summary class="small" style="color:var(--accent);font-weight:600;cursor:pointer">Chi tiết</summary>
        ${r.items.map((i) => `<div class="money-row"><span>${fmtDate(i.date)} · ${esc(i.title)} <span class="muted">(${esc(i.role || '')})</span></span><b>${money(i.fee)}</b></div>`).join('')}
        ${r.adjustments.map((a) => `<div class="money-row"><span>${a.amount > 0 ? '➕' : '➖'} ${esc(a.note || 'Điều chỉnh')} <button class="link" style="border:0;background:none;color:var(--red)" data-deladj="${a.id}">xóa</button></span><b class="${a.amount > 0 ? 'green' : 'red'}">${money(a.amount)}</b></div>`).join('')}
        <div class="money-row total"><span>Tổng</span><span>${money(r.total)}</span></div>
        ${r.payments.map((p) => `<div class="money-row small"><span class="muted">Đã trả ${fmtDT(p.paid_at)}${p.note ? ' · ' + esc(p.note) : ''} <button class="link" style="border:0;background:none;color:var(--red)" data-delpay="${p.id}">xóa</button></span><span class="green">${money(p.amount)}</span></div>`).join('')}
        ${r.user.bank_info ? `<div class="small muted" style="margin-top:6px">TK nhận: ${esc(r.user.bank_info)}</div>` : ''}
      </details>
      <div class="btn-row" style="margin-top:10px"><button class="btn sm secondary" data-adj="${r.user.id}">± Thưởng/Phạt</button><button class="btn sm secondary" data-slip="${r.user.id}">${icon('copy')} Phiếu lương</button>
        ${r.remaining > 0 ? `<button class="btn sm success" data-paid="${r.user.id}" data-amt="${r.remaining}">${icon('check')} Trả lương</button>` : ''}</div>
    </div>`).join('') || '<div class="empty">Chưa có dữ liệu</div>'}`;
  const v = view();
  $$('[data-m]', v).forEach((b) => (b.onclick = () => { payMonth = addMonth(payMonth, Number(b.dataset.m)); reload(); }));
  $$('[data-adj]', v).forEach((b) => (b.onclick = () => formModal({
    title: 'Thưởng / phạt / tạm ứng', submit: 'Thêm',
    fields: [{ name: 'type', label: 'Loại', type: 'select', options: [['+', 'Thưởng / phụ cấp (+)'], ['-', 'Phạt / tạm ứng / khấu trừ (−)']] }, { name: 'amount', label: 'Số tiền', type: 'money', required: true }, { name: 'note', label: 'Lý do', required: true }],
    onSubmit: async (x) => { await api('/payroll/adjustments', { body: { user_id: b.dataset.adj, month: d.month, amount: x.type === '-' ? -x.amount : x.amount, note: x.note } }); reload(); },
  })));
  $$('[data-paid]', v).forEach((b) => (b.onclick = () => formModal({
    title: 'Ghi nhận trả lương', submit: 'Xác nhận đã trả', values: { amount: b.dataset.amt, note: 'Chuyển khoản' },
    fields: [{ name: 'amount', label: 'Số tiền', type: 'money', required: true }, { name: 'note', label: 'Ghi chú' }],
    onSubmit: async (x) => { await api('/payroll/payments', { body: { user_id: b.dataset.paid, month: d.month, ...x } }); toast('Đã ghi nhận trả lương'); reload(); },
  })));
  $$('[data-slip]', v).forEach((b) => (b.onclick = () => share(payslip(d.rows.find((r) => r.user.id === Number(b.dataset.slip)), d.month), 'Phiếu lương')));
  $$('[data-deladj]', v).forEach((b) => (b.onclick = async () => { if (await confirmBox('Xóa khoản điều chỉnh?', { danger: true, ok: 'Xóa' })) { await del(`/payroll/adjustments/${b.dataset.deladj}`); reload(); } }));
  $$('[data-delpay]', v).forEach((b) => (b.onclick = async () => { if (await confirmBox('Xóa lần trả lương này?', { danger: true, ok: 'Xóa' })) { await del(`/payroll/payments/${b.dataset.delpay}`); reload(); } }));
};
function payslip(r, month) {
  return `💰 PHIẾU LƯƠNG ${monthLabel(month).toUpperCase()} – ${S.settings.studio_name || ''}\n👤 ${r.user.name}\n\n` +
    r.items.map((i) => `• ${fmtDate(i.date)} ${i.title} (${i.role || ''}): ${money(i.fee)}`).join('\n') +
    (r.adjustments.length ? '\n' + r.adjustments.map((a) => `• ${a.note || 'Điều chỉnh'}: ${money(a.amount)}`).join('\n') : '') +
    `\n\nTổng: ${money(r.total)}\nĐã trả: ${money(r.paid)}\nCòn lại: ${money(r.remaining)}`;
}

// thu nhập của thành viên
ROUTES.mypay = async () => {
  setHeader('Thu nhập của tôi');
  const d = await api(`/my/payroll?month=${payMonth}`);
  view().innerHTML = `<div class="cal-head"><button class="icon-btn" data-m="-1">${icon('back')}</button><b>${monthLabel(d.month)}</b><button class="icon-btn" data-m="1">${icon('chevron')}</button></div>
    <div class="stats" style="margin-bottom:12px"><div class="stat hero"><div class="l">Tổng thu nhập · ${d.items.length} show</div><div class="v">${money(d.total)}</div><div class="x">Đã nhận ${money(d.paid)} · Còn ${money(d.remaining)}</div></div></div>
    <div class="list">${d.items.map((i) => `<button class="row" data-href="#/show/${i.show_id}"><div class="grow"><div class="t">${esc(i.title)}</div><div class="s">${fmtDate(i.date)} · ${esc(i.role || '')}</div></div><div class="r"><b>${money(i.fee)}</b>${badge(ASG_STATUS, i.status)}</div></button>`).join('') || '<div class="empty">Tháng này chưa có show</div>'}</div>
    ${d.adjustments.length ? `<div class="section-title"><h2>Thưởng / khấu trừ</h2></div><div class="list">${d.adjustments.map((a) => `<div class="row"><div class="grow"><div class="t">${esc(a.note || '')}</div></div><b class="${a.amount > 0 ? 'green' : 'red'}">${money(a.amount)}</b></div>`).join('')}</div>` : ''}
    ${d.payments.length ? `<div class="section-title"><h2>Đã nhận</h2></div><div class="list">${d.payments.map((p) => `<div class="row"><div class="grow"><div class="t">${fmtDT(p.paid_at)}</div><div class="s">${esc(p.note || '')}</div></div><b class="green">${money(p.amount)}</b></div>`).join('')}</div>` : ''}`;
  $$('[data-m]', view()).forEach((b) => (b.onclick = () => { payMonth = addMonth(payMonth, Number(b.dataset.m)); reload(); }));
};

// ================= KHÁCH HÀNG =================
let custQ = '';
ROUTES.customers = async () => {
  setHeader('Khách hàng', { back: true, actions: [{ icon: 'plus', label: 'Thêm khách', primary: true, onClick: () => customerForm() }] });
  const rows = await api('/customers');
  view().innerHTML = `<div class="search">${icon('search')}<input id="q" placeholder="Tìm tên, SĐT…" value="${esc(custQ)}"></div><div id="res"></div>`;
  const render = () => {
    const q = custQ.toLowerCase();
    const f = rows.filter((c) => !q || `${c.name} ${c.phone || ''}`.toLowerCase().includes(q));
    $('#res').innerHTML = `<div class="list">${f.map((c) => `<button class="row" data-href="#/customer/${c.id}">${avatar(c.name, c.id)}<div class="grow"><div class="t">${esc(c.name)}</div><div class="s">${esc(c.phone || '')}${c.address ? ' · ' + esc(c.address) : ''}</div></div><div class="r"><b>${c.show_count} show</b>${moneyShort(c.paid_total)}</div></button>`).join('') || '<div class="empty">Không có khách hàng</div>'}</div>`;
  };
  $('#q').oninput = (e) => { custQ = e.target.value; render(); };
  render();
};
function customerForm(c) {
  formModal({
    title: c ? 'Sửa khách hàng' : 'Thêm khách hàng', values: c || {},
    fields: [{ name: 'name', label: 'Tên khách hàng', required: true }, { name: 'phone', label: 'Số điện thoại', type: 'tel', half: true }, { name: 'email', label: 'Email', type: 'email', half: true },
      { name: 'address', label: 'Địa chỉ' }, { name: 'social', label: 'Facebook / Zalo / Instagram' }, { name: 'note', label: 'Ghi chú', type: 'textarea' }],
    onSubmit: async (v) => { if (c) await put(`/customers/${c.id}`, v); else { const r = await api('/customers', { body: v }); return go(`#/customer/${r.id}`); } toast('Đã lưu'); reload(); },
    onDelete: c ? async () => { await del(`/customers/${c.id}`); go('#/customers'); } : null,
  });
}
ROUTES.customer = async ([id]) => {
  const c = await api(`/customers/${id}`);
  setHeader(c.name, { back: true, actions: [{ icon: 'edit', label: 'Sửa', onClick: () => customerForm(c) }] });
  const paid = c.payments.filter((p) => p.status === 'paid').reduce((t, p) => t + p.amount, 0);
  view().innerHTML = `<div class="card"><dl class="kv">
      <dt>Điện thoại</dt><dd>${c.phone ? `<a href="${telLink(c.phone)}">${esc(c.phone)}</a>` : '—'}</dd>
      <dt>Email</dt><dd>${esc(c.email || '—')}</dd><dt>Địa chỉ</dt><dd>${esc(c.address || '—')}</dd><dt>MXH</dt><dd>${esc(c.social || '—')}</dd>
      <dt>Đã thanh toán</dt><dd class="green">${money(paid)}</dd></dl>
      ${c.note ? `<p class="small muted" style="white-space:pre-wrap">${esc(c.note)}</p>` : ''}
      ${c.phone ? `<div class="btn-row" style="margin-top:12px"><a class="btn secondary" href="${telLink(c.phone)}">${icon('phone')} Gọi</a><a class="btn secondary" href="${zaloLink(c.phone)}" target="_blank" rel="noopener">${icon('msg')} Zalo</a></div>` : ''}</div>
    <div class="section-title"><h2>Show (${c.shows.length})</h2><button class="link" id="addShow">+ Thêm show</button></div>
    ${showList(c.shows.map((s) => ({ ...s, customer_name: null })), 'Chưa có show')}
    ${c.payments.length ? `<div class="section-title"><h2>Thanh toán</h2></div><div class="list">${c.payments.map(paymentRow).join('')}</div>` : ''}`;
  $('#addShow').onclick = () => showForm({ customer_id: c.id });
  $$('[data-pay]', view()).forEach((b) => (b.onclick = () => paymentModal(Number(b.dataset.pay))));
};

// ================= KHO ĐỒ & THUÊ ĐỒ =================
ROUTES.inventory = async (_, q) => {
  const tab = q.get('tab') || 'items';
  setHeader('Kho đồ', { back: true, actions: [{ icon: 'plus', label: 'Thêm', primary: true, onClick: () => (tab === 'items' ? itemForm() : rentalForm()) }] });
  const seg = `<div class="seg"><button class="${tab === 'items' ? 'on' : ''}" data-href="#/inventory">Kho đồ</button><button class="${tab === 'rentals' ? 'on' : ''}" data-href="#/inventory?tab=rentals">Phiếu thuê & cọc</button></div>`;
  if (tab === 'rentals') {
    const rows = await api('/rentals');
    const out = rows.filter((r) => r.status === 'out');
    const holding = out.reduce((t, r) => t + r.deposit_amount, 0);
    const rr = (r) => `<button class="row" data-href="#/rental/${r.id}"><div class="grow"><div class="t">#${r.id} · ${esc(r.customer_name || 'Khách')}</div><div class="s">${esc(r.items_text || '')}</div>
      <div class="s ${r.status === 'out' && r.due_date < today() ? 'red' : ''}">${fmtDate(r.start_date)} → ${fmtDate(r.due_date)}${r.status === 'out' && r.due_date < today() ? ' · QUÁ HẠN' : ''}</div></div>
      <div class="r"><b>${money(r.deposit_amount)}</b>${badge(DEPOSIT_STATUS, r.deposit_status)}</div></button>`;
    view().innerHTML = seg + `<div class="stats" style="margin-bottom:12px"><div class="stat"><div class="l">Phiếu đang thuê</div><div class="v">${out.length}</div></div><div class="stat"><div class="l">Tiền cọc đang giữ</div><div class="v amber">${moneyShort(holding)}</div></div></div>
      <div class="section-title"><h2>Đang cho thuê</h2><button class="link" data-do="rental">+ Phiếu thuê</button></div><div class="list">${out.map(rr).join('') || '<div class="empty">Không có đồ đang cho thuê</div>'}</div>
      <div class="section-title"><h2>Đã trả</h2></div><div class="list">${rows.filter((r) => r.status === 'returned').map(rr).join('') || '<div class="empty">Chưa có</div>'}</div>`;
    return;
  }
  const items = await api('/inventory');
  const cats = [...new Set(items.map((i) => i.category || 'Khác'))];
  view().innerHTML = seg + (cats.map((c) => `<div class="section-title"><h2>${esc(c)}</h2></div><div class="list">${items.filter((i) => (i.category || 'Khác') === c).map((i) => `
    <button class="row" data-i="${i.id}"><div class="avatar" style="background:${i.available > 0 ? 'var(--accent)' : 'var(--soft)'}">${icon('shirt')}</div><div class="grow"><div class="t">${esc(i.name)}${i.size ? ` <span class="muted">· size ${esc(i.size)}</span>` : ''}</div>
    <div class="s">Thuê ${money(i.rental_price)} · Cọc ${money(i.deposit_amount)}</div></div><div class="r"><b class="${i.available > 0 ? 'green' : 'red'}">${i.available}/${i.quantity}</b>còn</div></button>`).join('')}</div>`).join('') || '<div class="list"><div class="empty">Kho trống – thêm váy, vest, áo dài, đạo cụ, thiết bị…</div></div>');
  $$('[data-i]', view()).forEach((b) => (b.onclick = () => itemForm(items.find((i) => i.id === Number(b.dataset.i)))));
};
function itemForm(i) {
  formModal({
    title: i ? 'Sửa đồ' : 'Thêm đồ vào kho', values: i || { quantity: 1 },
    fields: [{ name: 'name', label: 'Tên đồ', required: true }, { name: 'category', label: 'Nhóm', list: ['Váy cưới', 'Vest', 'Áo dài', 'Trang phục', 'Phụ kiện', 'Đạo cụ', 'Thiết bị'], half: true },
      { name: 'size', label: 'Size', half: true }, { name: 'quantity', label: 'Số lượng', type: 'number', half: true }, { name: 'rental_price', label: 'Giá thuê', type: 'money', half: true },
      { name: 'deposit_amount', label: 'Tiền cọc giữ đồ / cái', type: 'money' }, { name: 'condition', label: 'Tình trạng' }, { name: 'note', label: 'Ghi chú', type: 'textarea' }],
    onSubmit: async (v) => { if (i) await put(`/inventory/${i.id}`, v); else await api('/inventory', { body: v }); toast('Đã lưu'); reload(); },
    onDelete: i ? async () => { await del(`/inventory/${i.id}`); reload(); } : null,
  });
}
async function rentalForm(pre = {}) {
  const [items, copts, shows] = await Promise.all([api('/inventory'), customerOptions(), api(`/shows?from=${ymd(new Date(Date.now() - 30 * 864e5))}`)]);
  const qty = {};
  const due = new Date(); due.setDate(due.getDate() + 3);
  const fields = [
    { name: 'customer_id', label: 'Khách thuê', type: 'select', options: copts, required: true },
    { name: 'new_customer_name', label: 'Tên khách mới', half: true, showIf: (v) => v.customer_id === '__new' },
    { name: 'new_customer_phone', label: 'SĐT', type: 'tel', half: true, showIf: (v) => v.customer_id === '__new' },
    { name: 'show_id', label: 'Gắn với show (tùy chọn)', type: 'select', options: [['', '— Không —'], ...shows.map((s) => [s.id, `${fmtDate(s.date)} · ${s.title}`])] },
    { name: 'start_date', label: 'Ngày lấy đồ', type: 'date', half: true }, { name: 'due_date', label: 'Hạn trả', type: 'date', half: true },
  ];
  const fields2 = [{ name: 'rental_fee', label: 'Tiền thuê', type: 'money', half: true }, { name: 'deposit_amount', label: 'Tiền cọc giữ đồ', type: 'money', half: true }, { name: 'note', label: 'Ghi chú' }];
  const m = modal({
    title: 'Phiếu cho thuê đồ',
    body: `<form novalidate><div class="form-error hidden"></div>${layoutFields(fields, { start_date: today(), due_date: ymd(due), ...pre })}
      <div class="field"><label>Chọn đồ *</label><div class="list" style="margin:0">${items.map((i) => `<div class="row"><div class="grow"><div class="t">${esc(i.name)}${i.size ? ' · ' + esc(i.size) : ''}</div><div class="s">Còn ${i.available} · thuê ${moneyShort(i.rental_price)} · cọc ${moneyShort(i.deposit_amount)}</div></div>
        <div class="stepper"><button type="button" data-q="${i.id}" data-d="-1">−</button><b id="q${i.id}">0</b><button type="button" data-q="${i.id}" data-d="1">+</button></div></div>`).join('') || '<div class="empty">Kho trống</div>'}</div></div>
      ${layoutFields(fields2, {})}</form>`,
    foot: `<button class="btn secondary" data-close>Hủy</button><button class="btn" data-save>Tạo phiếu</button>`,
  });
  const form = $('form', m.el); bindMoney(form);
  const refresh = () => { const v = readForm(form, fields); for (const f of fields) if (f.showIf) $(`[data-field="${f.name}"]`, form).classList.toggle('hidden', !f.showIf(v)); };
  form.addEventListener('change', refresh); refresh();
  $$('[data-q]', form).forEach((b) => (b.onclick = () => {
    const id = Number(b.dataset.q), it = items.find((x) => x.id === id);
    qty[id] = Math.max(0, Math.min(it.available, (qty[id] || 0) + Number(b.dataset.d)));
    $('#q' + id, form).textContent = qty[id];
    const fee = items.reduce((t, x) => t + (qty[x.id] || 0) * x.rental_price, 0), dep = items.reduce((t, x) => t + (qty[x.id] || 0) * x.deposit_amount, 0);
    $('[name=rental_fee]', form).value = fee ? fee.toLocaleString('vi-VN') : ''; $('[name=deposit_amount]', form).value = dep ? dep.toLocaleString('vi-VN') : '';
  }));
  $('[data-save]', m.el).onclick = async () => {
    const v = { ...readForm(form, fields), ...readForm(form, fields2) };
    if (v.customer_id === '__new') v.customer_id = ''; else { delete v.new_customer_name; delete v.new_customer_phone; }
    v.items = Object.entries(qty).filter(([, n]) => n > 0).map(([item_id, n]) => ({ item_id, qty: n }));
    try { const r = await api('/rentals', { body: v }); m.close(); toast('Đã tạo phiếu thuê'); go(`#/rental/${r.id}`); }
    catch (e) { const err = $('.form-error', form); err.textContent = e.message; err.classList.remove('hidden'); m.body.scrollTop = 0; }
  };
}
ROUTES.rental = async ([id]) => {
  const r = await api(`/rentals/${id}`);
  setHeader(`Phiếu thuê #${r.id}`, { back: true });
  const overdue = r.status === 'out' && r.due_date < today();
  view().innerHTML = `<div class="card"><div style="display:flex;gap:6px;margin-bottom:10px">${r.status === 'out' ? `<span class="badge ${overdue ? 'red' : 'blue'}">${overdue ? 'Quá hạn trả' : 'Đang thuê'}</span>` : '<span class="badge green">Đã trả đồ</span>'}${badge(DEPOSIT_STATUS, r.deposit_status)}</div>
    <dl class="kv"><dt>Khách</dt><dd>${esc(r.customer_name || '')}${r.customer_phone ? `<br><a href="${telLink(r.customer_phone)}">${esc(r.customer_phone)}</a>` : ''}</dd>
    ${r.show_title ? `<dt>Show</dt><dd><a href="#/show/${r.show_id}">${esc(r.show_title)}</a></dd>` : ''}
    <dt>Ngày lấy</dt><dd>${fmtDate(r.start_date)}</dd><dt>Hạn trả</dt><dd class="${overdue ? 'red' : ''}">${fmtDate(r.due_date)}</dd>
    ${r.returned_at ? `<dt>Đã trả lúc</dt><dd>${fmtDT(r.returned_at)}</dd>` : ''}
    <dt>Tiền thuê</dt><dd>${money(r.rental_fee)}</dd><dt>Tiền cọc giữ đồ</dt><dd>${money(r.deposit_amount)}</dd>
    <dt>Cọc đã nhận (QR)</dt><dd class="green">${money(r.deposit_paid)}</dd>
    ${r.status === 'returned' ? `<dt>Đã hoàn cọc</dt><dd>${money(r.deposit_refunded)}</dd><dt>Giữ lại</dt><dd class="red">${money(r.deposit_amount - r.deposit_refunded)}</dd>` : ''}</dl>
    ${r.note ? `<p class="small muted">${esc(r.note)}</p>` : ''}${r.return_note ? `<p class="small">Ghi chú trả đồ: ${esc(r.return_note)}</p>` : ''}</div>
    <div class="section-title"><h2>Đồ cho thuê</h2></div>
    <div class="list">${r.items.map((i) => `<div class="row">${icon('shirt')}<div class="grow"><div class="t">${esc(i.name)}</div><div class="s">${esc(i.category || '')}${i.size ? ' · size ' + esc(i.size) : ''}</div></div><b>x${i.qty}</b></div>`).join('')}</div>
    <div class="section-title"><h2>Thanh toán cọc / tiền thuê</h2></div>
    <div class="list">${r.payments.map(paymentRow).join('') || '<div class="empty">Chưa có</div>'}
      <div class="row" style="gap:8px"><button class="btn sm soft" style="flex:1" data-a="dep">${icon('qr')} QR cọc giữ đồ</button><button class="btn sm secondary" style="flex:1" data-a="fee">QR tiền thuê</button></div></div>
    ${r.status === 'out' ? `<button class="btn success block" data-a="return" style="margin-top:8px">${icon('check')} Nhận lại đồ & hoàn cọc</button>` : ''}
    <button class="btn danger block" data-a="delete" style="margin-top:10px">${icon('trash')} Xóa phiếu</button>`;
  $$('[data-pay]', view()).forEach((b) => (b.onclick = () => paymentModal(Number(b.dataset.pay))));
  const acts = {
    dep: () => paymentForm({ rental_id: r.id, kind: 'rental_deposit', amount: Math.max(0, r.deposit_amount - r.deposit_paid) || r.deposit_amount }),
    fee: () => paymentForm({ rental_id: r.id, kind: 'other', amount: r.rental_fee, content: `THUE DO T${r.id}` }),
    return: () => formModal({
      title: 'Nhận lại đồ', submit: 'Xác nhận đã trả', values: { refund_amount: r.deposit_amount },
      intro: `<p class="small muted" style="margin-top:0">Kiểm tra đồ. Nếu hư hỏng/mất, nhập số tiền hoàn thấp hơn tiền cọc (${money(r.deposit_amount)}).</p>`,
      fields: [{ name: 'refund_amount', label: 'Số tiền hoàn cọc cho khách', type: 'money' }, { name: 'return_note', label: 'Ghi chú (tình trạng đồ, lý do trừ cọc…)', type: 'textarea' }],
      onSubmit: async (v) => { await api(`/rentals/${r.id}/return`, { body: v }); toast('Đã nhận lại đồ'); reload(); },
    }),
    delete: async () => { if (await confirmBox('Xóa phiếu thuê này?', { ok: 'Xóa', danger: true })) { await del(`/rentals/${r.id}`); go('#/inventory?tab=rentals'); } },
  };
  $$('[data-a]', view()).forEach((b) => (b.onclick = acts[b.dataset.a]));
};

// ================= BÁO CÁO =================
let repYear = String(new Date().getFullYear());
ROUTES.report = async () => {
  setHeader('Báo cáo doanh thu', { back: true });
  const d = await api(`/report?year=${repYear}`);
  const max = Math.max(1, ...d.months.map((m) => m.revenue + m.rental));
  const sum = (k) => d.months.reduce((t, m) => t + m[k], 0);
  view().innerHTML = `<div class="cal-head"><button class="icon-btn" data-y="-1">${icon('back')}</button><b>Năm ${d.year}</b><button class="icon-btn" data-y="1">${icon('chevron')}</button></div>
    <div class="stats"><div class="stat hero"><div class="l">Doanh thu năm · ${sum('shows')} show</div><div class="v">${money(sum('revenue') + sum('rental'))}</div><div class="x">Lợi nhuận ước tính ${money(sum('profit'))}</div></div></div>
    <div class="card" style="margin-top:12px"><div class="bar-chart">${d.months.map((m) => `<div class="b"><i style="height:${((m.revenue + m.rental) / max) * 100}%" title="${money(m.revenue + m.rental)}"></i><span>${Number(m.month.slice(5))}</span></div>`).join('')}</div></div>
    <div class="card table-wrap"><table class="t"><thead><tr><th>Tháng</th><th>Show</th><th>Doanh thu</th><th>Đã thu</th><th>Thuê đồ</th><th>Lương</th><th>Chi phí</th><th>Lợi nhuận</th></tr></thead>
      <tbody>${d.months.map((m) => `<tr><td>T${Number(m.month.slice(5))}</td><td>${m.shows}</td><td>${moneyShort(m.revenue)}</td><td>${moneyShort(m.collected)}</td><td>${moneyShort(m.rental)}</td><td>${moneyShort(m.payroll)}</td><td>${moneyShort(m.expenses)}</td><td class="${m.profit < 0 ? 'red' : ''}"><b>${moneyShort(m.profit)}</b></td></tr>`).join('')}</tbody></table></div>
    <div class="section-title"><h2>Theo loại show</h2></div>
    <div class="list">${d.byType.map((t) => `<div class="row"><div class="grow"><div class="t">${esc(t.type)}</div><div class="s">${t.n} show</div></div><b>${money(t.v)}</b></div>`).join('') || '<div class="empty">Chưa có dữ liệu</div>'}</div>`;
  $$('[data-y]', view()).forEach((b) => (b.onclick = () => { repYear = String(Number(repYear) + Number(b.dataset.y)); reload(); }));
};

// ================= THÊM / CÀI ĐẶT / TÀI KHOẢN =================
ROUTES.more = async () => {
  setHeader('Thêm');
  const items = [
    ['#/customers', 'users', 'Khách hàng', '#e11d48'], ['#/payments', 'qr', 'Thanh toán & cọc', '#16a34a'], ['#/contracts', 'file', 'Hợp đồng', '#2563eb'],
    ['#/inventory', 'box', 'Kho đồ', '#d97706'], ['#/inventory?tab=rentals', 'shirt', 'Thuê đồ & cọc', '#9333ea'], ['#/payroll', 'wallet', 'Lương ekip', '#0891b2'],
    ['#/report', 'chart', 'Báo cáo', '#5b47e0'], ['#/contracts?tab=templates', 'edit', 'Mẫu hợp đồng', '#db2777'], ['#/settings', 'sliders', 'Cài đặt studio', '#57534e'],
  ];
  view().innerHTML = `<div class="more-grid">${items.map(([h, ic, l, c]) => `<a href="${h}"><span class="ic" style="background:${c}1a;color:${c}">${icon(ic)}</span>${l}</a>`).join('')}</div>
    <div class="section-title"><h2>Tài khoản</h2></div>
    <div class="list"><a class="row" href="#/account">${avatar(S.user.name, S.user.id)}<div class="grow"><div class="t">${esc(S.user.name)}</div><div class="s">@${esc(S.user.username)} · Quản lý</div></div>${icon('chevron', 'muted')}</a>
      ${DEMO ? '' : `<a class="row" href="/api/export" download>${icon('download')}<div class="grow"><div class="t">Sao lưu dữ liệu (JSON)</div></div></a>`}
${DEMO ? '' : `<button class="row" data-install>${icon('download')}<div class="grow"><div class="t">Cài app lên màn hình chính</div><div class="s">${isStandalone() ? 'Đã cài' : 'Miễn phí, dùng như app thật'}</div></div>${icon('chevron', 'muted')}</button>`}
      <button class="row" id="logout" style="color:var(--red)">${icon('logout')}<div class="grow"><div class="t" style="color:var(--red)">Đăng xuất</div></div></button></div>`;
  $('#logout').onclick = logout;
  bindInstall(view());
};
async function logout() { await api('/logout', { body: {} }).catch(() => { }); S.user = null; renderLogin(); }

ROUTES.settings = async () => {
  setHeader('Cài đặt studio', { back: true });
  const me = await api('/me'); S.settings = me.settings;
  const s = S.settings;
  const fields = [
    { name: 'studio_name', label: 'Tên studio / thương hiệu', required: true },
    { name: 'studio_kind', label: 'Loại tài khoản', type: 'select', options: [['studio', 'Studio'], ['personal', 'Cá nhân quản lý']] },
    { name: 'studio_phone', label: 'Số điện thoại', type: 'tel' }, { name: 'studio_address', label: 'Địa chỉ' },
    { name: 'deposit_percent', label: 'Tỉ lệ cọc mặc định (%)', type: 'number' },
  ];
  const bankFields = [
    { name: 'bank_bin', label: 'Ngân hàng', type: 'select', options: [['', '— Chọn ngân hàng —'], ...me.banks.map(([b, n]) => [b, n])] },
    { name: 'bank_account', label: 'Số tài khoản', half: true }, { name: 'bank_account_name', label: 'Tên chủ TK (không dấu)', half: true },
  ];
  view().innerHTML = `<form id="sf"><div class="card"><h3 style="margin:0 0 12px;font-size:15px">Thông tin studio</h3>${layoutFields(fields, s)}</div>
    <div class="card"><h3 style="margin:0 0 4px;font-size:15px">Tài khoản nhận cọc (VietQR)</h3><p class="small muted" style="margin:0 0 12px">Dùng để tạo mã QR có sẵn số tiền & nội dung cho khách quét.</p>${layoutFields(bankFields, s)}
      <div id="qrPreview"></div></div>
    <button class="btn block">Lưu cài đặt</button></form>`;
  $('#sf').onsubmit = async (e) => {
    e.preventDefault();
    try { const r = await put('/settings', { ...readForm(e.target, fields), ...readForm(e.target, bankFields) }); S.settings = r.settings; toast('Đã lưu cài đặt'); reload(); }
    catch (err) { toast(err.message, 1); }
  };
  if (s.bank_account && s.bank_bin) $('#qrPreview').innerHTML = `<p class="small green">✓ Đã cấu hình: ${esc(me.banks.find((b) => b[0] === s.bank_bin)?.[1] || s.bank_bin)} · ${esc(s.bank_account)} · ${esc(s.bank_account_name || '')}</p>`;
};

ROUTES.account = async () => {
  setHeader('Tài khoản', { back: isAdmin() });
  const me = await api('/me'); S.user = me.user;
  view().innerHTML = `<div class="card" style="display:flex;gap:12px;align-items:center">${avatar(S.user.name, S.user.id)}<div><b>${esc(S.user.name)}</b><div class="small muted">@${esc(S.user.username)} · ${isAdmin() ? 'Quản lý' : 'Thành viên ekip'}</div></div></div>
    <div class="list"><button class="row" data-a="profile">${icon('user')}<div class="grow"><div class="t">Thông tin cá nhân</div><div class="s">Tên, SĐT, tài khoản nhận lương</div></div>${icon('chevron', 'muted')}</button>
    <button class="row" data-a="pw">${icon('sliders')}<div class="grow"><div class="t">Đổi mật khẩu</div></div>${icon('chevron', 'muted')}</button>
${DEMO ? '' : `<button class="row" data-install>${icon('download')}<div class="grow"><div class="t">Cài app lên màn hình chính</div><div class="s">${isStandalone() ? 'Đã cài' : 'Miễn phí, dùng như app thật'}</div></div>${icon('chevron', 'muted')}</button>`}
    <button class="row" data-a="logout">${icon('logout')}<div class="grow"><div class="t" style="color:var(--red)">Đăng xuất</div></div></button></div>
`;
  const acts = {
    profile: () => formModal({
      title: 'Thông tin cá nhân', values: S.user,
      fields: [{ name: 'name', label: 'Họ tên', required: true }, { name: 'phone', label: 'Số điện thoại', type: 'tel' }, { name: 'bank_info', label: 'Tài khoản nhận lương', placeholder: 'VD: MB 0123456789 NGUYEN VAN A' }],
      onSubmit: async (v) => { await put('/me', v); toast('Đã lưu'); reload(); },
    }),
    pw: () => formModal({
      title: 'Đổi mật khẩu', fields: [{ name: 'old_password', label: 'Mật khẩu hiện tại', type: 'password', required: true }, { name: 'new_password', label: 'Mật khẩu mới (≥ 6 ký tự)', type: 'password', required: true }],
      onSubmit: async (v) => { await api('/me/password', { body: v }); toast('Đã đổi mật khẩu'); },
    }),
    logout,
  };
  $$('[data-a]', view()).forEach((b) => (b.onclick = acts[b.dataset.a]));
  bindInstall(view());
};

// Đang đăng nhập mà mở link mời
ROUTES.join = async () => {
  setHeader('Link mời vào studio', { back: true });
  view().innerHTML = `<div class="card"><p>Bạn đang đăng nhập tài khoản <b>@${esc(S.user.username)}</b> (${esc(S.settings.studio_name || '')}).</p>
    <p class="small muted">Mỗi tài khoản thuộc 1 studio. Để vào studio khác bằng link mời, hãy đăng xuất rồi tạo tài khoản mới.</p>
    <button class="btn block" id="joinLogout">${icon('logout')} Đăng xuất & tạo tài khoản mới</button></div>`;
  const code = joinCodeFromHash();
  $('#joinLogout').onclick = async () => { await api('/logout', { body: {} }).catch(() => { }); S.user = null; renderRegister({ mode: 'join', code }); };
};

// Trang khách hàng xem (bản demo mở trong app để thử ký hợp đồng / quét QR)
ROUTES.guest = async ([type, token]) => {
  setHeader(type === 'c' ? 'Khách ký hợp đồng' : 'Khách quét mã cọc', { back: true });
  view().innerHTML = `<div class="warn-box" style="margin:0 0 12px">Đây là trang khách hàng thấy khi mở link bạn gửi qua Zalo/Messenger.</div><div id="guestRoot"></div>`;
  await window.renderPublic($('#guestRoot'), type, token);
};

// Điều hướng / hành động qua data-attribute (không dùng onclick inline)
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-href],[data-do]');
  if (!t) return;
  if (t.dataset.href) return go(t.dataset.href);
  if (t.dataset.do === 'show') showForm(t.dataset.date ? { date: t.dataset.date } : {});
  if (t.dataset.do === 'rental') rentalForm();
});
// expose cho onclick inline
Object.assign(window, { go, showForm, rentalForm, __boot: boot });

if (!DEMO && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { });
boot();
