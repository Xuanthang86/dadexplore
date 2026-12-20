# DAD Explore Travel and Tours — Full-Stack Cloudflare Production App

React 18 + TypeScript + Vite + Tailwind CSS + **Cloudflare Workers Static Assets + D1 + R2**.  
Mặc định **EN**, chuyển đổi **EN / VI** và **USD / VND** ngay trên thanh tiêu đề.

## 1. Chạy local & kiểm thử

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint       # TypeScript strict check cho cả frontend & Cloudflare Worker
npm test           # Unit tests (Pricing Engine & URL tracking sanitizer)
npm run build      # Xuất bản production ra dist/
```

## 2. Cơ chế giá linh hoạt (Fixed / Giá gốc & Giá giảm / Liên hệ)

- Mỗi tour và xe riêng (`src/data/tours.ts`, `src/data/vehicles.ts` và bảng `pricing_rules` trên D1) hỗ trợ:
  - **Giá cụ thể (`fixed`)**: hiển thị `amountUsd` (kèm `originalAmountUsd` gạch ngang & badge giảm `%` nếu có).
  - **Liên hệ (`contact`)**: không điền giá cứng, chỉ hiển thị **Contact / Liên hệ**.
- Quản trị viên đổi giá trực tiếp tại `/admin` → **Pricing Manager** mà không cần sửa code.

## 3. Quy trình triển khai lên Cloudflare (Workers + D1 + R2)

1. Thay thông tin thật trong `src/config.ts` (`url`, `whatsapp`, `email`, `social`) và ảnh/reviews thật (`src/data/reviews.ts`).
2. Tạo D1 database và R2 bucket trên Cloudflare:
   ```bash
   npx wrangler d1 create dad-explore-db
   npx wrangler r2 bucket create dad-explore-media
   ```
   Điền `database_id` vào `wrangler.jsonc` và đặt `vars.SITE_URL` theo tên miền chính thức của bạn.
3. Chạy migrations & seed:
   ```bash
   npx wrangler d1 migrations apply dad-explore-db --remote
   ```
4. Tạo tài khoản `super_admin` đầu tiên (KHÔNG có mật khẩu mặc định trong mã nguồn):
   ```bash
   ADMIN_EMAIL="you@yourdomain.com" ADMIN_NAME="Hoang Ngo" ADMIN_PASSWORD="your-strong-password" node scripts/bootstrap-admin.mjs > /tmp/admin.sql
   npx wrangler d1 execute dad-explore-db --remote --file=/tmp/admin.sql
   rm /tmp/admin.sql
   ```
5. Build & Deploy:
   ```bash
   npm run build
   npx wrangler deploy
   ```
6. Gắn **Custom Domain** trên Cloudflare Workers → **Settings → Domains & Routes**, đặt SSL/TLS **Full (Strict)**, bật **Always Use HTTPS** và Redirect Rule từ `www` về domain chính.

## 4. Clean links & Analytics

- Tự động loại bỏ `fbclid`, `aem_*`, `gclid`, `igshid`, `utm_*` khi tải trang, đổi route, canonical và link chia sẻ.
- GA4 / Meta Pixel chỉ kích hoạt khi đặt ID thật trong `.env` **và** khách nhấn đồng ý trên Consent Banner.
