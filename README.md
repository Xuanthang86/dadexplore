# DAD Explore Travel and Tours

React + TypeScript + Vite + Tailwind CSS. Mặc định **EN**, chuyển đổi **EN / VI** ngay trên header.

## Chạy local

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # Kiểm tra TypeScript
npm run build      # Xuất bản production ra dist/
```

## Cấu hình trước khi vận hành chính thức

1. Cập nhật `src/config.ts`: `whatsapp`, `whatsappDisplay`, `email`, `social` và `url` (hoặc đặt biến môi trường `VITE_SITE_URL`).
2. Thay đánh giá mẫu trong `src/data/reviews.ts` bằng đánh giá thật từ Google / TripAdvisor / Facebook.
3. Kiểm tra lại tên miền chính thức trong `index.html`, `public/robots.txt`, `public/sitemap.xml` (nếu không dùng `https://dadexplore.com`).
4. Tùy chọn: đặt `VITE_WEBHOOK_URL` (xem `.env.example`) để form đặt tour, liên hệ và newsletter gửi JSON về Zapier / Make / n8n / Cloudflare Worker.
5. Có thể thay ảnh social share `public/og.jpg` (khuyến nghị 1200×630) bất kỳ lúc nào.

## Deploy lên Cloudflare

### Cách 1: Cloudflare Pages (khuyến nghị cho SPA tĩnh)
- Build command: `npm run build`
- Build output directory: `dist`
- SPA fallback: đã cấu hình trong `public/_redirects`
- Security & cache headers: đã cấu hình trong `public/_headers`

### Cách 2: Cloudflare Workers Static Assets
- Đã có sẵn `wrangler.jsonc` cấu hình `directory: "./dist"` và `not_found_handling: "single-page-application"`.
- Lệnh deploy: `npm run build && npx wrangler deploy`

### Link sạch (không tracking)
- Tự động loại bỏ `fbclid`, `aem_*`, `gclid`, `igshid`, `utm_*` khi tải trang và trên canonical/share links (`src/lib/share.ts`).
