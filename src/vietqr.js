// Tạo chuỗi VietQR (chuẩn EMVCo / NAPAS) để mọi app ngân hàng quét được.
// Không phụ thuộc dịch vụ bên ngoài.

const BANKS = [
  ['970436', 'Vietcombank'], ['970415', 'VietinBank'], ['970418', 'BIDV'], ['970405', 'Agribank'],
  ['970407', 'Techcombank'], ['970422', 'MB Bank'], ['970416', 'ACB'], ['970432', 'VPBank'],
  ['970423', 'TPBank'], ['970403', 'Sacombank'], ['970437', 'HDBank'], ['970441', 'VIB'],
  ['970443', 'SHB'], ['970431', 'Eximbank'], ['970426', 'MSB'], ['970448', 'OCB'],
  ['970440', 'SeABank'], ['970449', 'LPBank'], ['970428', 'Nam A Bank'], ['970409', 'Bac A Bank'],
  ['970425', 'ABBank'], ['970454', 'BVBank (Viet Capital)'], ['970412', 'PVcomBank'], ['970452', 'KienlongBank'],
  ['970427', 'VietABank'], ['970419', 'NCB'], ['970400', 'SaigonBank'], ['970438', 'BaoViet Bank'],
  ['970430', 'PGBank'], ['970433', 'Vietbank'], ['970424', 'Shinhan Bank'], ['970457', 'Woori Bank'],
  ['546034', 'CAKE by VPBank'], ['546035', 'Ubank by VPBank'], ['963388', 'Timo'], ['422589', 'CIMB'],
  ['970458', 'UOB'], ['458761', 'HSBC'],
];

const tlv = (id, value) => id + String(value.length).padStart(2, '0') + value;

function crc16(str) {
  // CRC-16/CCITT-FALSE
  let crc = 0xffff;
  const bytes = Buffer.from(str, 'utf8');
  for (const b of bytes) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// Bỏ dấu tiếng Việt, chỉ giữ ký tự an toàn cho nội dung chuyển khoản
function toTransferText(s, max = 50) {
  return String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ').trim().toUpperCase().slice(0, max);
}

function buildVietQR({ bin, account, amount, content }) {
  if (!bin || !account) throw new Error('Chưa cấu hình tài khoản ngân hàng');
  const beneficiary = tlv('00', String(bin)) + tlv('01', String(account).replace(/\s/g, ''));
  const merchant = tlv('00', 'A000000727') + tlv('01', beneficiary) + tlv('02', 'QRIBFTTA');
  let payload =
    tlv('00', '01') +
    tlv('01', amount ? '12' : '11') +
    tlv('38', merchant) +
    tlv('53', '704') +
    (amount ? tlv('54', String(Math.round(amount))) : '') +
    tlv('58', 'VN');
  const text = toTransferText(content, 50);
  if (text) payload += tlv('62', tlv('08', text));
  payload += '6304';
  return payload + crc16(payload);
}

const bankName = (bin) => (BANKS.find((b) => b[0] === bin) || [null, bin || ''])[1];

module.exports = { BANKS, buildVietQR, toTransferText, bankName, crc16 };
