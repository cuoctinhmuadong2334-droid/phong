// Đóng gói bản dùng thử (chạy hoàn toàn trong trình duyệt) vào dist-demo/
const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'dist-demo');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const shim = (name) => path.join(__dirname, 'shims', name);
const map = { express: shim('express.js'), '@libsql/client': shim('libsql.js'), 'node:async_hooks': shim('async_hooks.js'), crypto: shim('crypto.js'), path: shim('path.js'), fs: shim('fs.js') };
for (const k of ['crypto', 'path', 'fs']) map['node:' + k] = map[k];

esbuild.build({
  entryPoints: [path.join(__dirname, 'entry.js')],
  bundle: true, minify: true, format: 'iife', platform: 'browser', target: 'es2020',
  outfile: path.join(out, 'demo.js'),
  define: { __dirname: '"/"', 'process.env.NODE_ENV': '"production"' },
  banner: { js: 'var process=globalThis.process||{env:{},versions:{}};globalThis.process=process;' },
  inject: [shim('globals.js')],
  logLevel: 'warning',
  plugins: [{
    name: 'shims',
    setup(b) {
      b.onResolve({ filter: /^(express|@libsql\/client|node:async_hooks|(node:)?(crypto|path|fs))$/ }, (a) => ({ path: map[a.path] }));
    },
  }],
}).then(() => {
  for (const f of ['app.css', 'app.js', 'public.js', 'icon.svg', 'icon-192.png']) fs.copyFileSync(path.join(root, 'public', f), path.join(out, f));
  fs.writeFileSync(path.join(out, 'index.html'), `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Studio Manager – bản dùng thử</title>
<meta name="claude:search" content="Bản dùng thử app quản lý studio chụp ảnh trên điện thoại. Xem lịch chụp, giao việc và tính lương cho ekip, tạo hợp đồng cho khách ký online, tạo mã VietQR yêu cầu đặt cọc, quản lý kho đồ cho thuê và tiền cọc giữ đồ. Giao diện dạng app di động với thanh tab dưới cùng, thẻ trắng trên nền xám ấm, điểm nhấn tím.">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="app.css">
</head>
<body>
<div id="app"><div class="empty" style="padding-top:30vh">Đang mở bản dùng thử…</div></div>
<div id="modal-root"></div>
<div id="toast"></div>
<script src="demo.js"></script>
<script src="public.js"></script>
<script src="app.js"></script>
</body>
</html>
`);
  const sz = fs.statSync(path.join(out, 'demo.js')).size;
  console.log('dist-demo ready, demo.js', (sz / 1024).toFixed(0), 'KB');
});
