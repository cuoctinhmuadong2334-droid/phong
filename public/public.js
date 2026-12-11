// Trang dành cho KHÁCH – bọc trong hàm để không đụng biến của app.js khi chạy chung (bản demo)
(() => {
'use strict';
// Trang dành cho KHÁCH: /c/<token> ký hợp đồng, /p/<token> quét mã VietQR
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => (Number(n) || 0).toLocaleString('vi-VN') + 'đ';
const fmtDate = (s) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '');
const fmtDT = (s) => (s ? `${s.slice(11, 16)} ${fmtDate(s)}` : '');
const KIND = { deposit: 'Đặt cọc', final: 'Thanh toán còn lại', rental_deposit: 'Cọc giữ đồ', other: 'Thanh toán' };
const ICON = window.DEMO ? 'icon.svg' : '/icon.svg';
const payHref = (t) => (window.DEMO ? `#/guest/p/${t}` : `/p/${t}`);

function toast(msg, err) {
  const t = $('#toast'); t.innerHTML = `<div class="${err ? 'err' : ''}">${esc(msg)}</div>`;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.innerHTML = ''), 2500);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); } catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  toast('Đã sao chép');
}
async function get(url) {
  const r = await fetch(url); const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Không tải được dữ liệu');
  return d;
}
const brand = (d, sub) => `<div class="brand"><img src="${ICON}" alt=""><div><b>${esc(d.studio_name || 'Studio')}</b><span class="small muted">${esc(sub)}</span></div></div>`;

async function paymentPage(root, token) {
  const d = await get(`/api/public/payments/${token}`);
  document.title = `${KIND[d.kind]} ${money(d.amount)} – ${d.studio_name || ''}`;
  const paid = d.status === 'paid';
  root.innerHTML = brand(d, KIND[d.kind] || 'Thanh toán') + `
    <div class="card" style="text-align:center">
      ${d.show_title ? `<div class="muted small">${esc(d.show_title)}${d.show_date ? ' · ' + fmtDate(d.show_date) : ''}</div>` : ''}
      <div class="big" style="font-size:30px;margin:4px 0">${money(d.amount)}</div>
      ${paid ? `<span class="badge green">✓ Đã thanh toán ${fmtDT(d.paid_at)}</span>` : d.due_date ? `<span class="badge amber">Hạn thanh toán ${fmtDate(d.due_date)}</span>` : ''}
    </div>
    ${paid ? '<div class="card" style="text-align:center">Studio đã nhận được thanh toán. Cảm ơn anh/chị! 💜</div>' : `
    ${window.DEMO ? '<div class="warn-box" style="margin:0 0 10px">Mã QR mẫu của bản dùng thử – KHÔNG chuyển tiền thật.</div>' : ''}${d.qr_svg ? `<div class="qr-box">${d.qr_svg}<div class="small muted">Mở app ngân hàng → Quét QR. Số tiền và nội dung đã điền sẵn.</div></div>` : `<div class="form-error">${esc(d.error || 'Studio chưa cấu hình tài khoản')}</div>`}
    <div class="card" style="margin-top:12px">
      <div class="copy-line"><span>Ngân hàng</span><b>${esc(d.bank_name)}</b></div>
      <div class="copy-line"><span>Số tài khoản</span><b>${esc(d.bank_account)}</b><button data-c="${esc(d.bank_account)}">Copy</button></div>
      <div class="copy-line"><span>Chủ tài khoản</span><b>${esc(d.bank_account_name)}</b></div>
      <div class="copy-line"><span>Số tiền</span><b>${money(d.amount)}</b><button data-c="${d.amount}">Copy</button></div>
      <div class="copy-line"><span>Nội dung</span><b>${esc(d.content)}</b><button data-c="${esc(d.content)}">Copy</button></div>
    </div>
    <p class="small muted" style="text-align:center">Sau khi chuyển khoản, studio sẽ xác nhận và cập nhật trạng thái tại trang này.</p>`}
    ${d.studio_phone ? `<p class="small muted" style="text-align:center">Liên hệ: <a href="tel:${esc(d.studio_phone.replace(/\s/g, ''))}">${esc(d.studio_phone)}</a></p>` : ''}`;
  root.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => copy(b.dataset.c)));
}

async function contractPage(root, token) {
  const d = await get(`/api/public/contracts/${token}`);
  document.title = `${d.title} – ${d.studio_name || ''}`;
  const signed = d.status === 'signed';
  const pays = (d.payments || []).filter((p) => p.status === 'pending');
  root.innerHTML = brand(d, 'Hợp đồng dịch vụ') + `
    ${signed ? `<div class="card" style="background:var(--green-soft);color:var(--green);font-weight:600">✓ Hợp đồng đã được ký bởi ${esc(d.signer_name)} lúc ${fmtDT(d.signed_at)}</div>` : ''}
    <div class="card"><div class="contract-body">${esc(d.body)}</div>
      ${signed ? `<div style="margin-top:20px;text-align:center"><b>BÊN A ký xác nhận</b><br><img class="signature-img" src="${esc(d.signature)}" alt="Chữ ký"><br>${esc(d.signer_name)}</div>` : ''}</div>
    ${signed ? '' : `
    <div class="card" id="signCard"><h3 style="margin:0 0 10px;font-size:16px">Ký xác nhận</h3>
      <div class="form-error hidden" id="err"></div>
      <div class="field"><label>Họ và tên người ký *</label><input id="name" value="${esc(d.customer_name || '')}" autocomplete="name"></div>
      <div class="field"><label style="display:flex;justify-content:space-between">Chữ ký (vẽ bằng ngón tay) <a href="#" id="clear">Ký lại</a></label><canvas class="pad" id="pad"></canvas></div>
      <div class="field check"><label><input type="checkbox" id="agree"> Tôi đã đọc, hiểu và đồng ý với toàn bộ điều khoản hợp đồng.</label></div>
      <button class="btn block" id="sign">Ký hợp đồng</button></div>`}
    ${pays.length ? `<div class="card"><b>Thanh toán</b>${pays.map((p) => `<div class="copy-line"><span>${KIND[p.kind]}</span><b>${money(p.amount)}</b><a class="btn sm" href="${payHref(esc(p.token))}">Quét QR</a></div>`).join('')}</div>` : ''}
    ${d.studio_phone ? `<p class="small muted" style="text-align:center">Thắc mắc vui lòng liên hệ: <a href="tel:${esc(d.studio_phone.replace(/\s/g, ''))}">${esc(d.studio_phone)}</a></p>` : ''}`;
  if (!signed) setupPad(root, token);
}

function setupPad(root, token) {
  const c = $('#pad'), ctx = c.getContext('2d');
  let drawing = false, dirty = false, last = null;
  const resize = () => {
    const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    c.width = r.width * dpr; c.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1c1917';
    dirty = false;
  };
  resize();
  const onResize = () => { if (!c.isConnected) return window.removeEventListener('resize', onResize); if (!dirty) resize(); };
  window.addEventListener('resize', onResize);
  const pos = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  c.addEventListener('pointerdown', (e) => { drawing = true; last = pos(e); c.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.arc(last.x, last.y, 1, 0, Math.PI * 2); ctx.fill(); dirty = true; });
  c.addEventListener('pointermove', (e) => { if (!drawing) return; const p = pos(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; dirty = true; });
  const end = () => (drawing = false);
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  $('#clear').onclick = (e) => { e.preventDefault(); ctx.clearRect(0, 0, c.width, c.height); dirty = false; };
  $('#sign').onclick = async () => {
    const err = $('#err');
    const show = (m) => { err.textContent = m; err.classList.remove('hidden'); };
    if (!$('#name').value.trim()) return show('Vui lòng nhập họ tên');
    if (!dirty) return show('Vui lòng ký vào ô chữ ký');
    if (!$('#agree').checked) return show('Vui lòng tích xác nhận đồng ý điều khoản');
    $('#sign').disabled = true;
    try {
      const r = await fetch(`/api/public/contracts/${token}/sign`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ signer_name: $('#name').value, signature: c.toDataURL('image/png'), agree: true }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      toast('Ký hợp đồng thành công!'); contractPage(root, token); window.scrollTo(0, 0);
    } catch (e) { show(e.message); $('#sign').disabled = false; }
  };
}

function renderPublic(root, type, token) {
  return (type === 'p' ? paymentPage(root, token) : contractPage(root, token)).catch((e) => { root.innerHTML = `<div class="empty">${esc(e.message)}</div>`; });
}
window.renderPublic = renderPublic;
if (!window.DEMO && $('#root')) { const [, type, token] = location.pathname.split('/'); renderPublic($('#root'), type, token); }
})();
