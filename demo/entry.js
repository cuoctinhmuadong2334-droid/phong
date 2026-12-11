// Bản dùng thử: chạy chính server.js trong trình duyệt, chặn fetch('/api/...') để trả lời tại chỗ.
window.DEMO = true;
const initSqlJs = require('sql.js/dist/sql-asm-memory-growth.js');
const { KEY } = require('./shims/libsql');
const COOKIE_KEY = 'studio-demo-cookie';
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { } },
  del: (k) => { try { localStorage.removeItem(k); } catch { } },
};

let app, cookie = store.get(COOKIE_KEY) || '';

function dispatch(method, url, body) {
  const u = new URL(url, location.href);
  return new Promise((resolve) => {
    const req = {
      method, path: u.pathname.replace(/^.*?(\/api\/)/, '/api/'), query: Object.fromEntries(u.searchParams), body: body || {},
      headers: { cookie }, ip: '127.0.0.1', secure: false, params: {},
    };
    const res = {
      statusCode: 200, headers: {},
      status(c) { this.statusCode = c; return this; },
      setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
      json(d) { resolve({ status: this.statusCode, headers: this.headers, body: d }); },
      sendFile() { resolve({ status: 404, headers: {}, body: {} }); },
    };
    app.handle(req, res, (err) => resolve(err ? { status: 500, headers: {}, body: { error: err.message } } : { status: 404, headers: {}, body: { error: 'Không tìm thấy' } }));
  }).then((r) => {
    const sc = r.headers['set-cookie'];
    if (sc) { cookie = /Max-Age=0/.test(sc) ? '' : sc.split(';')[0]; store.set(COOKIE_KEY, cookie); }
    if (method !== 'GET') globalThis.__studioDb.save();
    return r;
  });
}

const ready = (async () => {
  globalThis.__SQL = await initSqlJs();
  app = require('../server.js');
  await app.ready;
  const st = await dispatch('GET', '/api/setup-status');
  if (st.body.needsSetup) {
    await dispatch('POST', '/api/register', { mode: 'studio', studio_name: 'Phong Studio (demo)', name: 'Phong', username: 'phong', password: '123456', demo: true });
  }
})();

const realFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  if (!/\/api\//.test(new URL(url, location.href).pathname)) return realFetch(input, init);
  await ready;
  const method = (init.method || 'GET').toUpperCase();
  let body;
  try { body = init.body ? JSON.parse(init.body) : undefined; } catch { body = undefined; }
  const r = await dispatch(method, url, body);
  return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'Content-Type': 'application/json' } });
};

// Thanh công cụ demo: đổi vai trò, làm mới dữ liệu
async function loginAs(username) {
  await fetch('/api/logout', { method: 'POST', body: '{}' }).catch(() => { });
  await fetch('/api/login', { method: 'POST', body: JSON.stringify({ username, password: '123456' }) });
  location.hash = '#/';
  window.__boot();
}
function resetData() {
  store.del(KEY); store.del(COOKIE_KEY);
  location.hash = '';
  location.reload();
}
function bar() {
  const el = document.createElement('div');
  el.className = 'demo-bar';
  el.innerHTML = `<span><b>Bản dùng thử</b> · dữ liệu mẫu, chỉ lưu trên trình duyệt này</span>
    <span class="demo-actions"><button data-u="phong">Xem như Quản lý</button><button data-u="khoa">Xem như Ekip</button><button data-reset>Làm mới</button></span>`;
  document.body.prepend(el);
  el.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => loginAs(b.dataset.u)));
  el.querySelector('[data-reset]').onclick = resetData;
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bar); else bar();
