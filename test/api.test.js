// Test luồng chính qua HTTP: setup → show → giao việc → ekip nhận show → hợp đồng ký online → cọc VietQR → lương → thuê đồ
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
process.env.DB_PATH = path.join(dir, 'test.db');
const app = require('../server');

let server, base;
before(async () => { await app.ready; server = app.listen(0); await new Promise((r) => server.once('listening', r)); base = `http://127.0.0.1:${server.address().port}`; });
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

function client() {
  let cookie = '';
  return async (method, url, body) => {
    const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', cookie }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const data = await r.json().catch(() => null);
    return { status: r.status, data };
  };
}
const admin = client(), member = client(), anon = client();
const month = new Date().toISOString().slice(0, 7);
const date = `${month}-15`;
const ids = {};

test('setup lần đầu & đăng nhập', async () => {
  assert.equal((await anon('GET', '/api/setup-status')).data.needsSetup, true);
  assert.equal((await admin('POST', '/api/setup', { studio_name: 'Phong Studio', name: 'Phong', username: 'Phong', password: '123456' })).status, 200);
  assert.equal((await anon('POST', '/api/setup', { studio_name: 'x', name: 'x', username: 'x', password: '123456' })).status, 400);
  assert.equal((await anon('GET', '/api/shows')).status, 401);
  const me = await admin('GET', '/api/me');
  assert.equal(me.data.user.role, 'admin');
  assert.equal(me.data.user.username, 'phong');
});

test('cài đặt ngân hàng + thêm ekip', async () => {
  await admin('PUT', '/api/settings', { bank_bin: '970436', bank_account: '0123456789', bank_account_name: 'Nguyễn Văn Phong' });
  const s = await admin('GET', '/api/me');
  assert.equal(s.data.settings.bank_account_name, 'NGUYEN VAN PHONG');
  const u = await admin('POST', '/api/users', { name: 'Khoa', username: 'khoa', password: '123456', skills: 'Chụp chính', default_fee: 1500000 });
  ids.khoa = u.data.id;
  assert.equal((await admin('POST', '/api/users', { name: 'X', username: 'khoa', password: '123456' })).status, 400);
  assert.equal((await member('POST', '/api/login', { username: 'khoa', password: '123456' })).status, 200);
});

test('tạo show kèm khách mới, giao việc, ekip nhận show', async () => {
  const r = await admin('POST', '/api/shows', { title: 'Pre-wedding', date, start_time: '07:00', price: 10000000, deposit_amount: 3000000, new_customer_name: 'Nam & Mai', new_customer_phone: '0988' });
  ids.show = r.data.id;
  const a = await admin('POST', `/api/shows/${ids.show}/assignments`, { user_id: ids.khoa, role: 'Chụp chính', fee: 2000000 });
  ids.asg = a.data.id;
  // ekip chỉ thấy show của mình, không thấy giá
  const list = await member('GET', '/api/shows');
  assert.equal(list.data.length, 1);
  assert.equal(list.data[0].price, undefined);
  assert.equal((await member('POST', '/api/shows', { title: 'x', date })).status, 403);
  assert.equal((await member('POST', `/api/assignments/${ids.asg}/respond`, { status: 'accepted' })).status, 200);
  const detail = await admin('GET', `/api/shows/${ids.show}`);
  assert.equal(detail.data.assignments[0].status, 'accepted');
  assert.ok(detail.data.customer_id);
  ids.customer = detail.data.customer_id;
});

test('hợp đồng: tạo từ mẫu, gửi, khách ký online', async () => {
  const tpl = (await admin('GET', '/api/templates')).data[0];
  const k = await admin('POST', '/api/contracts', { show_id: ids.show, template_id: tpl.id });
  const c = (await admin('GET', `/api/contracts/${k.data.id}`)).data;
  assert.match(c.body, /Nam & Mai/);
  assert.match(c.body, /10\.000\.000/);
  assert.equal((await anon('GET', `/api/public/contracts/${c.token}`)).status, 400); // nháp
  await admin('PUT', `/api/contracts/${c.id}`, { status: 'sent' });
  const pub = await anon('GET', `/api/public/contracts/${c.token}`);
  assert.equal(pub.data.status, 'sent');
  const sig = 'data:image/png;base64,iVBORw0KGgo=';
  assert.equal((await anon('POST', `/api/public/contracts/${c.token}/sign`, { signer_name: 'Nam', signature: sig })).status, 400); // chưa đồng ý
  assert.equal((await anon('POST', `/api/public/contracts/${c.token}/sign`, { signer_name: 'Nam', signature: sig, agree: true })).status, 200);
  assert.equal((await anon('POST', `/api/public/contracts/${c.token}/sign`, { signer_name: 'Nam', signature: sig, agree: true })).status, 400); // ký 2 lần
  assert.equal((await admin('PUT', `/api/contracts/${c.id}`, { body: 'sửa' })).status, 400); // đã ký thì khóa
  assert.equal((await admin('GET', `/api/shows/${ids.show}`)).data.status, 'confirmed');
});

test('yêu cầu cọc VietQR & xác nhận', async () => {
  const p = await admin('POST', '/api/payments', { show_id: ids.show, kind: 'deposit', amount: 3000000 });
  const qr = await admin('GET', `/api/payments/${p.data.id}/qr`);
  assert.match(qr.data.qr_svg, /<svg/);
  assert.match(qr.data.content, /^COC S\d+ NAM MAI$/);
  const pub = await anon('GET', `/api/public/payments/${qr.data.token}`);
  assert.equal(pub.data.amount, 3000000);
  assert.equal(pub.data.bank_name, 'Vietcombank');
  await admin('PUT', `/api/payments/${p.data.id}`, { status: 'paid' });
  assert.equal((await admin('GET', `/api/shows/${ids.show}`)).data.paid, 3000000);
});

test('lương ekip: phí show + thưởng − đã trả', async () => {
  await admin('POST', '/api/payroll/adjustments', { user_id: ids.khoa, month, amount: 500000, note: 'Thưởng' });
  await admin('POST', '/api/payroll/payments', { user_id: ids.khoa, month, amount: 1000000 });
  const r = (await admin('GET', `/api/payroll?month=${month}`)).data.rows.find((x) => x.user.id === ids.khoa);
  assert.equal(r.total, 2500000);
  assert.equal(r.remaining, 1500000);
  const mine = (await member('GET', `/api/my/payroll?month=${month}`)).data;
  assert.equal(mine.total, 2500000);
  assert.equal((await member('GET', `/api/payroll?month=${month}`)).status, 403);
});

test('kho đồ: thuê, kiểm tra tồn, trả đồ & hoàn cọc một phần', async () => {
  const it = await admin('POST', '/api/inventory', { name: 'Váy cưới', quantity: 1, rental_price: 1000000, deposit_amount: 5000000 });
  const r = await admin('POST', '/api/rentals', { customer_id: ids.customer, due_date: date, items: [{ item_id: it.data.id, qty: 1 }], deposit_amount: 5000000 });
  assert.equal(r.status, 200);
  assert.equal((await admin('POST', '/api/rentals', { customer_id: ids.customer, items: [{ item_id: it.data.id, qty: 1 }] })).status, 400); // hết hàng
  assert.equal((await admin('GET', '/api/inventory')).data[0].available, 0);
  await admin('POST', `/api/rentals/${r.data.id}/return`, { refund_amount: 4000000, return_note: 'Rách nhẹ' });
  const rr = (await admin('GET', `/api/rentals/${r.data.id}`)).data;
  assert.equal(rr.deposit_status, 'partial');
  assert.equal((await admin('GET', '/api/inventory')).data[0].available, 1);
});

test('dashboard & báo cáo', async () => {
  const d = (await admin('GET', '/api/dashboard')).data;
  assert.ok(d.stats);
  const rep = (await admin('GET', '/api/report')).data;
  assert.equal(rep.months.length, 12);
  const md = (await member('GET', '/api/dashboard')).data;
  assert.ok(md.payroll);
});

test('hồi quy: giá trị trống không ghi đè mặc định, trang khách có số liệu show, ekip không thấy show đã từ chối', async () => {
  const e = await admin('POST', '/api/expenses', { show_id: ids.show, amount: 100000, category: 'Xăng xe', date: '' });
  assert.equal(e.status, 200);
  const c = (await admin('GET', `/api/customers/${ids.customer}`)).data;
  assert.equal(c.shows[0].crew_count, 1);
  assert.equal(c.shows[0].paid, 3000000);
  await member('POST', `/api/assignments/${ids.asg}/respond`, { status: 'declined' });
  assert.equal((await member('GET', '/api/shows')).data.length, 0);
});

test('hồi quy: POST không có body trả 400 thay vì 500; không giả mạo IP để vượt giới hạn đăng nhập', async () => {
  const r = await fetch(base + '/api/login', { method: 'POST' });
  assert.equal(r.status, 400);
  let last;
  for (let i = 0; i < 12; i++) {
    last = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `10.0.0.${i}, 203.0.113.9` }, body: JSON.stringify({ username: 'phong', password: 'sai' }) });
  }
  assert.equal(last.status, 429);
});

test('xóa show: gỡ giao việc, giữ lại thanh toán/hợp đồng (không còn trỏ tới show)', async () => {
  const r = await admin('POST', '/api/shows', { title: 'Show tạm', date });
  const a = await admin('POST', `/api/shows/${r.data.id}/assignments`, { user_id: ids.khoa, fee: 100000 });
  const p = await admin('POST', '/api/payments', { show_id: r.data.id, amount: 100000 });
  assert.equal((await admin('DELETE', `/api/shows/${r.data.id}`)).status, 200);
  const pay = (await admin('GET', '/api/payments')).data.find((x) => x.id === p.data.id);
  assert.equal(pay.show_id, null);
  assert.equal((await admin('PUT', `/api/assignments/${a.data.id}`, { fee: 1 })).status, 200);
  const rows = (await admin('GET', `/api/payroll?month=${month}`)).data.rows.find((x) => x.user.id === ids.khoa);
  assert.ok(!rows.items.some((i) => i.title === 'Show tạm'));
});
