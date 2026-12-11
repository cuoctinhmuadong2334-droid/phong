# Studio Manager – Quản lý studio chụp ảnh / quay phim

App web (dùng như app điện thoại – PWA) gom mọi việc của một show chụp về một chỗ: **lịch chụp, giao việc & lương ekip, hợp đồng khách ký online, yêu cầu cọc có sẵn mã VietQR, kho đồ & tiền cọc giữ đồ.**

## Chức năng

| Nhóm | Chức năng |
|---|---|
| **Tổng quan** | Doanh thu tháng, đã thu / chờ thu, hợp đồng chưa ký, đồ đang cho thuê, lương ekip. Danh sách **cần xử lý**: quá hạn cọc, show chưa nhận cọc, show chưa có ekip, ekip từ chối, quá hạn trả đồ, chưa giao file |
| **Lịch chụp** | Lịch tháng có chấm màu theo trạng thái, xem show theo ngày, thêm show nhanh |
| **Show** | Khách hàng, loại show, giờ, địa điểm (mở Google Maps), gói, giá, cọc (tự gợi ý theo % cọc), trạng thái (chờ xác nhận → đã chốt → đã chụp / hủy), hẹn giao file và trạng thái hậu kỳ, chi phí phát sinh, **lợi nhuận dự kiến** |
| **Giao việc ekip** | Giao người + vai trò + thù lao, **cảnh báo trùng lịch**, ekip **nhận / từ chối show ngay trên app**, copy tin nhắn giao việc để gửi Zalo |
| **Lương ekip** | Tự cộng thù lao theo show trong tháng, thêm thưởng / phạt / tạm ứng, ghi nhận đã trả, copy phiếu lương. Thành viên tự xem thu nhập của mình |
| **Hợp đồng** | Mẫu hợp đồng có biến tự điền (`{{customer_name}}`, `{{show_date}}`, `{{price}}`, `{{deposit}}`…), gửi link cho khách, **khách ký tay trên điện thoại**, lưu chữ ký + thời gian + IP, khóa sửa sau khi ký, in / lưu PDF. Khách ký xong show tự chuyển "Đã chốt" |
| **Cọc VietQR** | Tạo yêu cầu cọc / thanh toán còn lại / cọc giữ đồ, **mã VietQR chuẩn NAPAS có sẵn số tiền + nội dung** (quét bằng mọi app ngân hàng), link trang thanh toán cho khách, tin nhắn nhắc cọc, hạn thanh toán, xác nhận đã nhận |
| **Kho đồ & thuê đồ** | Quản lý váy, vest, áo dài, đạo cụ, thiết bị (số lượng, size, giá thuê, cọc). Phiếu thuê tự tính tiền thuê + cọc, kiểm tra tồn kho, nhận lại đồ và **hoàn cọc toàn bộ / một phần / trừ hết** kèm ghi chú hư hỏng |
| **Khách hàng** | Danh bạ, lịch sử show & thanh toán, gọi / Zalo 1 chạm |
| **Báo cáo** | Doanh thu, đã thu, thuê đồ, lương, chi phí, lợi nhuận theo tháng; doanh thu theo loại show |
| **Tài khoản** | Quản lý (toàn quyền) và thành viên ekip (chỉ thấy show của mình, không thấy giá show). Sao lưu dữ liệu JSON |

## Chạy app

Cần **Node.js ≥ 22.5** (dùng SQLite có sẵn trong Node, không phải cài database).

```bash
npm install
```

```bash
npm start
```

Mở http://localhost:3000 → tạo studio (có thể tick "Tạo dữ liệu mẫu" để dùng thử; tài khoản ekip mẫu: `khoa` / `123456`).

Biến môi trường:

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | `3000` | Cổng web |
| `DB_PATH` | `data/studio.db` | File dữ liệu SQLite (nhớ sao lưu file này) |
| `TZ` | `Asia/Ho_Chi_Minh` | Múi giờ |

Chạy test:

```bash
npm test
```

## Đưa lên mạng (Render)

Repo đã có sẵn `render.yaml`. Trên Render: **New → Blueprint** → chọn repo này → Render tự tạo web service (Node 22, khu vực Singapore) + ổ đĩa 1 GB gắn ở `/var/data` để lưu `studio.db`.

- Cần gói trả phí có ổ đĩa (Starter). Gói Free xóa dữ liệu mỗi lần khởi động lại / deploy.
- Có ổ đĩa thì Render không deploy không-gián-đoạn (mất vài chục giây khi cập nhật) và chỉ chạy 1 instance – đủ cho một studio.
- Sau khi chạy: mở link `https://<tên>.onrender.com` → tạo studio. Có thể gắn tên miền riêng trong Settings → Custom Domains.
- Sao lưu: Thêm → Sao lưu dữ liệu (JSON), và bật snapshot ổ đĩa của Render.

Trên điện thoại: mở web → **Chia sẻ → Thêm vào màn hình chính** để dùng như app.

## Cấu trúc

```
server.js          API (Express) + phục vụ giao diện
src/db.js          SQLite schema + helper
src/vietqr.js      Tạo chuỗi VietQR (EMVCo/NAPAS) + danh sách ngân hàng
src/seed.js        Mẫu hợp đồng mặc định + dữ liệu mẫu
public/            Giao diện (index.html, app.js, app.css), trang khách (public.html/js), PWA
test/              Test API
```
