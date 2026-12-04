# GoldAsiaBreakout – EA vàng (XAUUSD) cho MT5

EA đánh **phá vùng giá phiên Á**, chỉ vào lệnh **cùng chiều xu hướng EMA H1**. Bot **tự dừng trong ngày** khi đạt mục tiêu lời hoặc chạm mức lỗ tối đa.
Không dùng martingale, không đánh lưới, lệnh nào cũng có SL và TP.

File: `MQL5/Experts/GoldAsiaBreakout.mq5`

## Logic

1. **Vùng phiên Á** (mặc định 00:00–07:00 giờ server): lấy giá cao nhất và thấp nhất từ nến M15.
2. **Tín hiệu** (07:00–15:00): nến M15 vừa đóng phá lên trên đỉnh vùng + buffer thì BUY, phá xuống dưới đáy vùng − buffer thì SELL. Chỉ tính lần phá đầu tiên, không đuổi giá.
3. **Lọc xu hướng H1**: chỉ BUY khi EMA50 > EMA200 và giá đóng cửa > EMA200; SELL thì ngược lại.
4. **SL** = 1.5 × ATR(H1), kẹp trong khoảng 5–30 $ giá. **TP** = 2 × SL. Khi lời được 1R thì dời SL về hòa vốn.
5. **Lot** tính theo % rủi ro, nhưng không bao giờ rủi ro quá phần lỗ còn được phép trong ngày.
6. **Bảo vệ trong ngày**:
   - Lời ≥ +200 thì đóng hết lệnh và nghỉ.
   - Lỗ ≤ −200 thì đóng hết lệnh và nghỉ.
   - Tối đa 2 lệnh/ngày.
   - Đến 20:00 thì đóng hết lệnh.
7. **Bộ lọc**: spread > 0.6 $ thì không vào lệnh; tránh tin USD mức High trong ±30 phút (chỉ có tác dụng khi chạy live).

## Tham số mặc định (vốn 10.000 USC)

| Tham số | Mặc định | Ghi chú |
|---|---|---|
| InpRiskPercent | 1.0 | 100 USC/lệnh. Muốn an toàn hơn thì để 0.5 |
| InpDailyTarget | 200 | Mục tiêu ngày (USC) |
| InpDailyMaxLoss | 200 | Lỗ tối đa ngày (USC) |
| InpMaxTradesPerDay | 2 | |
| InpAsiaStart/End | 0 / 7 | Giờ **server**. Exness dùng GMT+0 |
| InpTradeStart/End | 7 / 15 | |
| InpCloseAllHour | 20 | |
| InpMin/MaxRangeUSD | 5 / 50 | Vùng phiên Á hợp lệ |
| InpSlAtrMult / InpRR | 1.5 / 2.0 | |
| InpMaxSpreadUSD | 0.6 | |

> Khoảng cách giá (SL, buffer, vùng giá, spread) tính bằng **$ giá vàng**, không tính bằng point.
> Ví dụ: vàng đi từ 4000.00 lên 4005.00 là 5 $.

## Cài đặt

1. Copy file `.mq5` vào thư mục `MQL5/Experts/` (trong MT5 mở **File → Open Data Folder**).
2. Mở MetaEditor, nhấn **F7** để compile.
3. Kéo EA vào chart **XAUUSD** (với Exness cent là `XAUUSDc`), khung thời gian nào cũng được, rồi bật **Algo Trading**.
4. Muốn lọc tin hoạt động thì cần bật Economic Calendar trong MT5.

## Backtest trước khi chạy thật

1. Mở Strategy Tester (Ctrl+R), chọn EA `GoldAsiaBreakout` và symbol `XAUUSDc`.
2. Modeling: **Every tick based on real ticks**. Chọn giai đoạn ít nhất 12 tháng.
3. Deposit **10000**, đơn vị USC.
4. Các chỉ số cần xem:
   - Max drawdown: nên < 20%.
   - Profit factor: nên > 1.3.
   - Số ngày đạt mục tiêu so với số ngày chạm lỗ tối đa.
5. Sau đó chạy **demo cent ít nhất 2–4 tuần** rồi mới chạy tiền thật.

## Kỳ vọng thực tế

- 200 USC trên vốn 10.000 USC là **2% một ngày**, và lỗ tối đa ngày cũng là 2%. Đây là mức trung bình–cao, chưa phải "rủi ro thấp" thật sự.
- Với R:R 1:2 và win rate khoảng 40–50%: **một lệnh thắng là đủ mục tiêu ngày**. Nhưng sẽ có những chuỗi ngày lỗ liên tiếp; 5 ngày thua liền là khoảng −10% vốn.
- Muốn giảm rủi ro thì để `InpRiskPercent = 0.5` (mục tiêu thực tế khi đó khoảng 100 USC/ngày), hoặc tăng vốn.
