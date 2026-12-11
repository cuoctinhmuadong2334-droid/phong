const crypto = require('crypto');
const { insert, get, setSetting } = require('./db');

const DEFAULT_TEMPLATE = `HỢP ĐỒNG DỊCH VỤ CHỤP ẢNH / QUAY PHIM

Hôm nay, ngày {{today}}, chúng tôi gồm:

BÊN A (Khách hàng): {{customer_name}}
Số điện thoại: {{customer_phone}}
Địa chỉ: {{customer_address}}

BÊN B (Studio): {{studio_name}}
Số điện thoại: {{studio_phone}}
Địa chỉ: {{studio_address}}

Hai bên thống nhất ký kết hợp đồng với các điều khoản sau:

ĐIỀU 1. NỘI DUNG DỊCH VỤ
- Show: {{show_title}}
- Gói dịch vụ: {{package}}
- Thời gian: {{show_date}}, {{show_time}}
- Địa điểm: {{location}}

ĐIỀU 2. GIÁ TRỊ HỢP ĐỒNG VÀ THANH TOÁN
- Tổng giá trị: {{price}}
- Đặt cọc: {{deposit}} ngay sau khi ký hợp đồng (chuyển khoản qua mã VietQR studio gửi).
- Số tiền còn lại: {{remaining}} thanh toán ngay sau buổi chụp.

ĐIỀU 3. BÀN GIAO SẢN PHẨM
- Bên B bàn giao file ảnh/video đã chỉnh sửa trong vòng 14–30 ngày kể từ ngày chụp.
- File gốc được bàn giao qua link Google Drive trong vòng 3 ngày.

ĐIỀU 4. HỦY / ĐỔI LỊCH
- Bên A đổi lịch trước 7 ngày: không mất phí, được giữ cọc cho lịch mới (đổi tối đa 1 lần).
- Bên A hủy show: không hoàn lại tiền cọc.
- Bên B hủy vì lý do chủ quan: hoàn 100% tiền cọc và bồi thường bằng 100% tiền cọc.
- Trường hợp bất khả kháng (thiên tai, dịch bệnh...): hai bên thỏa thuận lại lịch.

ĐIỀU 5. QUYỀN SỬ DỤNG HÌNH ẢNH
- Bên B được sử dụng một số hình ảnh để quảng bá, trừ khi Bên A có yêu cầu khác bằng văn bản.

ĐIỀU 6. CAM KẾT
Hai bên cam kết thực hiện đúng các điều khoản trên. Hợp đồng có hiệu lực kể từ khi Bên A ký xác nhận online.`;

// Chạy tuần tự để id tạo ra theo đúng thứ tự
const seq = async (arr, fn) => { const out = []; for (const x of arr) out.push(await fn(x)); return out; };

async function seedTemplate(sid, now) {
  if (!(await get('SELECT id FROM contract_templates WHERE studio_id=? LIMIT 1', sid))) {
    await insert('contract_templates', { studio_id: sid, name: 'Hợp đồng chụp ảnh chuẩn', body: DEFAULT_TEMPLATE, created_at: now });
  }
}

async function seedDemo(sid, { now, hashPassword, ymd }) {
  await setSetting(sid, 'bank_bin', '970436');
  await setSetting(sid, 'bank_account', '0123456789');
  await setSetting(sid, 'bank_account_name', 'TAI KHOAN MAU');
  await setSetting(sid, 'studio_phone', '0901 234 567');
  await setSetting(sid, 'studio_address', '123 Lê Lợi, Quận 1, TP.HCM');
  // Tên đăng nhập là duy nhất toàn hệ thống: nếu "khoa" đã có người dùng thì thành "khoa<id studio>"
  const freeName = async (u) => ((await get('SELECT id FROM users WHERE username=?', u)) ? `${u}${sid}` : u);

  const members = await seq([
    ['Trần Minh Khoa', '0912000111', 'khoa', 'Chụp chính', 1500000],
    ['Lê Thu Hà', '0912000222', 'ha', 'Makeup', 800000],
    ['Phạm Quốc Bảo', '0912000333', 'bao', 'Quay phim', 1200000],
    ['Ngô Anh Thư', '0912000444', 'thu', 'Chụp phụ', 700000],
  ], ([name, phone, username, skills, fee]) =>
    freeName(username).then((u) => insert('users', { studio_id: sid, name, phone, username: u, password_hash: hashPassword('123456'), role: 'member', skills, default_fee: fee, active: 1, created_at: now }))
  );

  const customers = await seq([
    ['Nguyễn Hoàng Nam & Vũ Thanh Mai', '0988111222', 'Quận 3, TP.HCM'],
    ['Trường THPT Lê Quý Đôn – 12A1', '0977333444', 'Quận 3, TP.HCM'],
    ['Công ty Hoa Sen Cosmetics', '0966555666', 'Thủ Đức, TP.HCM'],
    ['Đỗ Phương Linh', '0955777888', 'Bình Thạnh, TP.HCM'],
  ], ([name, phone, address]) => insert('customers', { studio_id: sid, name, phone, address, created_at: now }));

  const d = (offset) => { const t = new Date(); t.setDate(t.getDate() + offset); return ymd(t); };
  const shows = await seq([
    ['Pre-wedding Đà Lạt', customers[0], 'Cưới', d(3), '05:30', '17:00', 'Đồi chè Cầu Đất, Đà Lạt', 'Pre-wedding Premium', 18000000, 5000000, 'confirmed'],
    ['Kỷ yếu 12A1', customers[1], 'Kỷ yếu', d(6), '07:00', '12:00', 'Trường THPT Lê Quý Đôn', 'Kỷ yếu Full Day', 12000000, 3000000, 'pending'],
    ['Lookbook mỹ phẩm', customers[2], 'Sản phẩm', d(1), '09:00', '15:00', 'Studio', 'Lookbook 30 ảnh', 8000000, 2400000, 'confirmed'],
    ['Chụp chân dung', customers[3], 'Chân dung', d(-4), '16:00', '18:00', 'Phố đi bộ Nguyễn Huệ', 'Basic 2h', 2500000, 1000000, 'done'],
  ], ([title, customer_id, type, date, start_time, end_time, location, pkg, price, deposit_amount, status]) =>
    insert('shows', { studio_id: sid, title, customer_id, type, date, start_time, end_time, location, package: pkg, price, deposit_amount, status, created_at: now })
  );

  const asg = (show, user, role, fee, status) => insert('assignments', { studio_id: sid, show_id: show, user_id: user, role, fee, status, created_at: now });
  await asg(shows[0], members[0], 'Chụp chính', 2000000, 'accepted');
  await asg(shows[0], members[1], 'Makeup', 1000000, 'accepted');
  await asg(shows[0], members[2], 'Quay phim', 1500000, 'pending');
  await asg(shows[1], members[0], 'Chụp chính', 1500000, 'pending');
  await asg(shows[1], members[3], 'Chụp phụ', 700000, 'declined');
  await asg(shows[2], members[0], 'Chụp chính', 1500000, 'accepted');
  await asg(shows[2], members[1], 'Makeup', 800000, 'accepted');
  await asg(shows[3], members[3], 'Chụp chính', 600000, 'accepted');

  const tok = () => crypto.randomBytes(12).toString('hex');
  await insert('payments', { studio_id: sid, show_id: shows[0], customer_id: customers[0], kind: 'deposit', amount: 5000000, content: `COC S${shows[0]} NAM MAI`, status: 'paid', paid_at: now, method: 'Chuyển khoản', token: tok(), created_at: now });
  await insert('payments', { studio_id: sid, show_id: shows[1], customer_id: customers[1], kind: 'deposit', amount: 3000000, content: `COC S${shows[1]} 12A1`, due_date: d(-1), status: 'pending', token: tok(), created_at: now });
  await insert('payments', { studio_id: sid, show_id: shows[3], customer_id: customers[3], kind: 'deposit', amount: 1000000, content: `COC S${shows[3]} LINH`, status: 'paid', paid_at: now, method: 'Chuyển khoản', token: tok(), created_at: now });

  const items = await seq([
    ['Váy cưới đuôi cá trắng', 'Váy cưới', 'M', 2, 1500000, 5000000],
    ['Vest nam xanh navy', 'Vest', 'L', 3, 500000, 2000000],
    ['Áo dài lụa đỏ', 'Áo dài', 'S', 4, 300000, 1000000],
    ['Bóng bay chữ LOVE', 'Đạo cụ', '', 5, 100000, 200000],
  ], ([name, category, size, quantity, rental_price, deposit_amount]) =>
    insert('inventory_items', { studio_id: sid, name, category, size, quantity, rental_price, deposit_amount, created_at: now })
  );
  const rental = await insert('rentals', { studio_id: sid, customer_id: customers[0], show_id: shows[0], start_date: d(2), due_date: d(5), rental_fee: 2000000, deposit_amount: 7000000, deposit_status: 'holding', status: 'out', created_at: now });
  await insert('rental_items', { rental_id: rental, item_id: items[0], qty: 1 });
  await insert('rental_items', { rental_id: rental, item_id: items[1], qty: 1 });
}

module.exports = { seedTemplate, seedDemo, DEFAULT_TEMPLATE };
