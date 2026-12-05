# Ôn động từ bất quy tắc

Website tĩnh (Vite + React + TypeScript) để ôn 68 động từ bất quy tắc với lịch ôn ngắt quãng theo `docs/PLAN.md`.

## Chạy

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # kiểm thử logic và dữ liệu (Vitest)
npm run build:production  # xuất bản 77 trang HTML vào dist/, kiểm tra SEO
npm run audio      # (macOS) tạo audio còn thiếu cho mọi dạng, cập nhật manifest
npm run audio:check  # kiểm tra audio đủ cho CSV (chạy được trên mọi hệ điều hành)
```

## SEO và triển khai

Tên miền production được cấu hình trong `.env.production`: `https://ivenglish.finbert.ngo`.
Chạy `npm run build:production` trước khi triển khai toàn bộ `dist/`. Các trang `/verbs/`,
`/verbs/<id>/`, `/patterns/` và `/patterns/<id>/` có HTML sẵn, đọc được khi tắt JavaScript.

Nếu triển khai dưới thư mục con, đặt `VITE_BASE_PATH=/ten-thu-muc/` lúc build; không di chuyển
một bản build ở root vào thư mục con mà không build lại. Máy chủ cần phục vụ các tệp
`index.html` trong thư mục và trả HTTP 404 thật cho URL lạ, thay vì fallback mọi URL về homepage.
Xem [báo cáo SEO và checklist Google Search Console](docs/SEO.md).

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `docs/irregular-verbs.csv` | Nguồn từ vựng (ID, V1, V2, V3, nghĩa; `\|` tách biến thể). Đọc trực tiếp lúc build. |
| `src/data/groups.ts` | Sáu nhóm quy luật, thứ tự học, ánh xạ ID → nhóm và hàm kiểm tra. |
| `src/data/sentences.json` | 204 câu mẫu (68 × V1/V2/V3), đáp án theo ngữ cảnh, bản dịch, giải thích. |
| `src/data/ipa.json` | IPA cho từng dạng và biến thể. |
| `src/lib/` | Logic thuần, không phụ thuộc giao diện: ngày (`date`), chấm bài (`grading`), lịch ôn (`scheduler`), phiên (`session`), lưu trữ (`storage`), phát âm (`speech`). |
| `src/components/` | Màn hình Hôm nay, giới thiệu nhóm, Flashcard, Điền câu, Gõ hai dạng, kết quả. |
| `public/audio/words/` | Audio tạo sẵn cho mọi dạng và biến thể. **Chỉ ở máy local**: không commit (`.gitignore`), không xuất vào `dist/`. |
| `audio.config.json` | Giọng, tốc độ, bitrate và chính tả gợi âm (`speakAs`, ví dụ `read`). |
| `src/data/audio-manifest.json` | Sinh tự động: ánh xạ id → dạng → từ → tệp audio. Không sửa tay. |

## Tiến độ

Lưu trong `localStorage` (khóa `irregular-verbs:progress`, có `version`). Mỗi thẻ có khóa `<id động từ>::<chế độ>`
nên thêm từ mới vào CSV không ảnh hưởng tiến độ cũ; giữ nguyên ID khi sửa dữ liệu. Nếu trình duyệt chặn lưu trữ,
ứng dụng hiện cảnh báo và vẫn cho học trong phiên.

Trang **Tiến độ** (`P`) hiện số từ đã học, độ chính xác, thời gian học (tính từ lúc câu hỏi hiện ra đến lúc trả lời,
tối đa 2 phút mỗi câu), chuỗi ngày học, các phiên gần đây và danh sách từ đã học với bậc ôn, hạn, số lần đúng/sai
theo từng chế độ. Trong ô "Nhóm từ mới", lựa chọn **Tất cả động từ còn lại** đưa mọi động từ chưa học vào phiên
(theo thứ tự các nhóm, bỏ qua giới hạn số từ mới).

Khi thêm động từ: thêm dòng vào CSV, thêm ID vào đúng một nhóm trong `groups.ts`, thêm ba câu vào `sentences.json`
và IPA vào `ipa.json`, rồi chạy `npm run audio` (macOS) để tạo audio cho từ mới. `npm test` sẽ báo thiếu.

## Phím tắt

Mọi nút đều có phím tắt (hiện trên nút). Khi không gõ trong ô nhập, nhấn phím là bấm nút dù nút không có focus.
Khi đang gõ trong ô nhập, chữ được gõ bình thường; dùng **Alt + phím** (hoặc Esc) để bấm nút.

| Màn hình | Phím |
|---|---|
| Hôm nay | `1` `2` `3` chọn chế độ · `Enter` bắt đầu · `P` tiến độ · `X` xóa tiến độ |
| Phiên học | `Esc` thoát · `Enter` kiểm tra / tiếp · `K` không nhớ · `Space` lật thẻ · `1` `2` `3` Quên/Khó/Nhớ |
| Nghe | `Q` `W` `E` nghe V1/V2/V3 · `A` `S` `D` nghe biến thể thứ hai (was/were, learned/learnt, got/gotten) |
| Tiến độ | `Esc` hoặc `B` về Hôm nay |

## Phát âm

- **Local (`npm run dev`)**: bấm nút nghe phát tệp audio tạo sẵn trong `public/audio/words/` (giọng macOS qua `say`).
- **Bản build (`npm run build`)**: không chứa audio này và không dùng manifest; nút nghe dùng Speech Synthesis của
  trình duyệt. Lý do: giọng hệ thống macOS có điều khoản sử dụng riêng, cần kiểm tra trước khi phát hành.
  Khi đã có audio được phép phát hành, build bằng `VITE_INCLUDE_AUDIO=1 npm run build` để đưa audio vào `dist/`.

Nếu tệp không phát được (ví dụ máy chưa chạy `npm run audio`), ứng dụng dùng Speech Synthesis của trình duyệt; với từ có `speakAs` (như `read`) sẽ đọc
chính tả gợi âm (`reed` / `red`). IPA luôn hiển thị cạnh từng dạng.

Tạo lại audio (`scripts/generate-audio.mjs`):

- `npm run audio` chỉ tạo tệp còn thiếu hoặc có văn bản đọc thay đổi, xóa tệp không còn dùng và ghi lại manifest.
  Đổi `voice`, `rate` hoặc `bitrate` trong `audio.config.json` thì lần chạy sau tự tạo lại toàn bộ.
- `npm run audio -- --force` tạo lại toàn bộ.
- Từ cùng chính tả nhưng khác cách đọc: thêm vào `speakAs`, ví dụ `"lead": { "v1": "leed" }`.
- `src/data/audio-manifest.json` vẫn được commit (chỉ chứa đường dẫn); tệp audio thì không. Sau khi clone, chạy
  `npm run audio` để có audio ở local. Kiểm thử tồn tại tệp audio tự bỏ qua nếu chưa có thư mục này.
