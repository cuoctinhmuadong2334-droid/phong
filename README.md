# phong
luật của phong

Dự án video bằng [Remotion](https://www.remotion.dev/) (React + TypeScript).

## Cài đặt

```bash
npm install
```

## Lệnh

| Lệnh | Mô tả |
|------|-------|
| `npm run dev` | Mở Remotion Studio để xem/chỉnh video |
| `npm run build` | Render `HelloWorld` ra `out/video.mp4` |
| `npm run build:jersey` | Render video giới thiệu áo ra `out/jersey.mp4` |
| `npm run build:chalpha` | Render video dọc CH-Alpha Plus ra `out/chalpha.mp4` |
| `npm run build:chalpha-stats` | Render video dọc CH-Alpha Plus bản số liệu ra `out/chalpha-stats.mp4` |
| `npm run build:chalpha-kv` | Render motion từ hình key visual CH-Alpha Plus ra `out/chalpha-kv.mp4` |
| `npm run build:error-text` | Render chữ "MẮC LỖI, trả giao bóng rất mạnh" trên phông xanh `#00FF00` (1080×1920, 60fps, 7,2 giây) ra `out/error-return-green.mp4`, để chroma key trong CapCut |
| `npm run build:error-text-4k` | Như trên nhưng 2160×3840: mép chữ sắc hơn, ít viền xanh hơn khi chroma key |
| `npm run build:error-text-alpha` | Chữ **nền trong suốt** có bóng đổ và SFX (ProRes 4444 alpha, alpha nhân sẵn, tiếng PCM: `out/error-return-alpha-sfx.mov`), kéo thẳng vào CapCut, không cần chroma key. Cần Python 3 + Pillow + NumPy |
| `npm run build:error-text-sfx` | Chỉ tạo lại file âm thanh `public/sfx/error-return.wav` (tổng hợp bằng code, khớp từng chuyển động: `tools/make_sfx.py`) |
| `npm run build:lesson-title` | Motion tiêu đề "Bài tập / TRẢ GIAO BÓNG" (4,5 giây, nền trong suốt, bóng đổ, SFX) ra `out/lesson-title-alpha-sfx.mov`. Thời gian mọi chuyển động và âm thanh đọc từ `src/captext/lessonTimeline.json` |
| `npm run build:error-text-alpha-webm` | Bản nền trong suốt dạng WebM (VP9 alpha, `out/error-return-alpha.webm`), nhẹ hơn nhiều |
| `npm run build:denoise` | Render motion logo Denoise 15 giây, ngang 16:9, 60fps ra `out/denoise-16x9.mp4` |
| `npm run build:chalpha-voice` | Render motion theo lời đọc của Tùng (~18,4 giây) ra `out/chalpha-voice.mp4` |
| `npm run build:chalpha-story` | Render video ghép liền mạch (khớp gối + key visual, ~19 giây) ra `out/chalpha-story.mp4` |
| `npm run build:chalpha-fortigel` | Video CH-Alpha PLUS theo lời mới (FORTIGEL® 5.000mg, tầm xuân, ~21,5 giây, có phụ đề chạy chữ) ra `out/chalpha-fortigel.mp4`. Lời và mốc giây ở `src/chalpha/fortigelVoiceover.ts` |
| `npm run lint` | Kiểm tra TypeScript |
| `npm run upgrade` | Nâng cấp Remotion |

## Cấu trúc

- `src/index.ts` – điểm vào, đăng ký root
- `src/Root.tsx` – khai báo các composition (kích thước, fps, thời lượng)
- `src/HelloWorld.tsx` – component video mẫu
- `src/jersey/` – video giới thiệu áo thi đấu (1080×1080, ~9,5 giây)
  - `types.ts` – danh sách mẫu áo (tên, màu, nhãn màu) — sửa ở đây để đổi/thêm mẫu
  - `Shirt.tsx` – vẽ áo mặt trước/sau bằng SVG
  - `Badge.tsx`, `Logos.tsx` – huy hiệu và logo dạng chữ/hình đơn giản
- `src/chalpha/` – video quảng cáo dọc 9:16 CH-Alpha Plus (1080×1920, ~15 giây)
  - `content.ts` – toàn bộ chữ trên video (tiêu đề, công dụng, CTA, dòng lưu ý) và màu
  - `Joint.tsx` – minh họa khớp gối: sụn mòn → sụn phục hồi, hạt collagen, vùng viêm
  - `Scenes.tsx` – 4 cảnh: mở đầu, giới thiệu sản phẩm, công dụng, kêu gọi mua
  - `StatsPromo.tsx` – bản thứ hai: ống thuốc tách nền (`public/chalpha/ampoule.png`) + số liệu 42% / 45% / 88% chuyển động
  - `FortigelPromo.tsx` – bản làm lại theo lời mới: key visual nhập khẩu từ Đức → 5.000 mg FORTIGEL® + tái tạo màng sụn → collagen type II → vỏ quả tầm xuân (ảnh `public/chalpha/rosehip.jpg`) dập tắt sưng viêm, không đau dạ dày → thẻ kết có nút đặt hàng
  - `StoryPromo.tsx` – video ghép liền mạch: mở đầu khớp gối đau → key visual giới thiệu sản phẩm → công dụng (sụn phục hồi) → quay lại key visual với thành phần + nút đặt hàng
  - `VoicePromo.tsx` – motion theo lời đọc: khiên bảo vệ khớp → key visual + FORTIGEL® → collagen type II / bôi trơn → vung vợt pickleball → nút đặt hàng
  - `voiceover.ts` – lời đọc và mốc giây từng câu (phụ đề karaoke); gán `VOICE_FILE` khi có file giọng đọc
  - `Captions.tsx`, `Pickleball.tsx`, `Transitions.tsx` – phụ đề, cảnh vung vợt, hệ chuyển cảnh dùng chung
  - `Fx.tsx` – hiệu ứng dùng cho video ghép: sóng đau, rung khung hình, bùng sáng hồi phục, tia lấp lánh, light leak
  - `KeyVisualPromo.tsx` – motion từ nguyên tấm key visual (sản phẩm giữ nguyên trong ảnh, không tách nền); chỉ logo, cờ Đức và tiêu đề được tách lớp để chuyển động (`public/chalpha/kv/`)
- `public/chalpha/product.png` – ảnh sản phẩm đã tách nền
- `src/captext/ErrorReturnText.tsx` – motion chữ phông xanh cho CapCut (7,2 giây): "MẮC LỖI," font Phudu màu đỏ, 3 giây sau "trả giao bóng rất mạnh" (trắng) vào, gạch đỏ quét qua và làm mờ từng từ; nền `#00FF00` phẳng, chữ ra bằng mặt nạ trượt, không bóng đổ để mép chữ sạch khi chroma key
- `src/captext/LessonTitle.tsx` – tiêu đề "Bài tập / TRẢ GIAO BÓNG": nhãn băng dính viết tay (Sriracha), chữ Baloo 2 rơi và bẹp, bóng pickleball nảy; `tools/make_sfx_lesson.py` tạo âm thanh khớp từng cú chạm
- `src/denoise/` – motion logo Denoise (khử nhiễu hạt): ảnh ống kính nhiễu hạt → đường chia trước/sau khử nhiễu ảnh → máy quay lao vào ống kính, ống kính match cut thành chữ "o" → các chữ nhảy vào (mờ, nhiễu) → tia quét khử nhiễu từng chữ → logo sạch
  - `DenoiseLogo.tsx` – cảnh chính (thời gian tính theo giây, render 60fps); `LensPhoto.tsx` – "ảnh" ống kính dựng bằng SVG; `NoiseCanvas.tsx`, `BeforeAfter.tsx`
- `public/denoise/` – logo đã tách: đầy đủ, lõi chữ, hạt mép và từng chữ riêng (`letter-*.png`)
- `public/fonts/` – font đóng gói sẵn (SIL OFL) để render không cần mạng
- `remotion.config.ts` – cấu hình render

## GitHub Actions

Workflow `.github/workflows/render-video.yml` tự render video khi push lên `main`
(hoặc chạy tay qua tab **Actions → Render video → Run workflow**).
File MP4 được tải về trong mục **Artifacts** của lần chạy.
