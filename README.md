# DAD Explore Travel and Tours

React + TypeScript + Vite + Tailwind. Mặc định EN, nút VI/EN trên header.

## Chạy
    npm install
    npm run dev        # http://localhost:5173
    npm run build      # xuất ra dist/

## Việc cần làm trước khi deploy
1. Sửa `src/config.ts`: số WhatsApp, email, link mạng xã hội.
2. Sửa `src/data/reviews.ts`: đang là đánh giá MẪU, thay bằng đánh giá thật.
3. Sửa domain trong `index.html` (canonical, og:url, og:image) và thêm `public/og.jpg` (1200x630).
4. Tuỳ chọn: đặt `VITE_WEBHOOK_URL` (xem `.env.example`) để form gửi JSON về Zapier/Make/n8n.
5. Privacy Policy / Terms: tạo trang rồi gắn link trong `src/sections/Footer.tsx`.

## Deploy Netlify
- Kéo thả thư mục `dist/` vào Netlify, hoặc nối repo Git: build `npm run build`, publish `dist` (đã có `netlify.toml`).
- `public/_redirects` đã cấu hình SPA fallback.
- Tham số `fbclid` bị xoá khỏi URL ngay khi tải trang (`src/main.tsx`).
