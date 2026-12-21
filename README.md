# DAD Explore Travel and Tours - Full-Stack Cloudflare Production App

React 18 + TypeScript + Vite + Tailwind CSS + **Cloudflare Workers Static Assets + D1 + ImageKit**.  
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

## 3. Triển khai production lên Cloudflare (Workers + D1 + ImageKit)

Quy trình production hiện được chuẩn hóa bằng `scripts/deploy.mjs`. **Không chạy trực tiếp `npx wrangler deploy`**, vì lệnh đó bỏ qua bước nạp D1 ID từ biến môi trường và có thể gây lỗi binding DB.

1. Trong Cloudflare, xác nhận đã có D1 `dad-explore-db` (media lưu trên **ImageKit**, không cần R2 bucket).
2. Trong Workers Builds của project `dadexplore`, cấu hình:
   - Root directory: `/`
   - Build command: `bun run build`
   - Deploy command: `bun run deploy`
3. Thêm biến môi trường `CLOUDFLARE_D1_DATABASE_ID` với giá trị UUID Database ID thực tế của D1 `dad-explore-db`, và thêm secret `IMAGEKIT_PRIVATE_KEY` (`npx wrangler secret put IMAGEKIT_PRIVATE_KEY`) cùng tùy chọn `IMAGEKIT_URL_ENDPOINT` / `IMAGEKIT_UPLOAD_FOLDER`. Không đưa API token, private key hoặc mật khẩu vào Git.
4. Đảm bảo môi trường Workers Builds đã được cấp quyền xác thực Wrangler để triển khai.
5. Khi build thành công, script sẽ kiểm tra D1 ID, tạo Wrangler config tạm thời, áp dụng các migration còn thiếu lên D1 từ xa (gồm `0006_imagekit_media.sql`), triển khai Worker cùng static assets rồi xóa config tạm.

Hướng dẫn chi tiết và checklist kiểm tra sau triển khai: [CLOUDFLARE_DEPLOY.md](./CLOUDFLARE_DEPLOY.md).

### Khởi tạo tài khoản quản trị đầu tiên

Sau khi triển khai và migration thành công, tạo tài khoản `super_admin` đầu tiên theo hướng dẫn trong `CLOUDFLARE_DEPLOY.md`. Script `scripts/bootstrap-admin.mjs` chỉ tạo câu lệnh SQL từ thông tin môi trường; không có mật khẩu mặc định trong mã nguồn. Không commit file SQL hoặc mật khẩu.

### Kiểm tra website sau triển khai

- Trang chủ: `https://dadexplore.com/`
- API khởi tạo dữ liệu công khai: `https://dadexplore.com/api/public/bootstrap`
- Robots: `https://dadexplore.com/robots.txt`
- Sitemap: `https://dadexplore.com/sitemap.xml`

Chỉ xem website đã online khi build/deploy Cloudflare báo thành công và các URL kiểm tra phản hồi bình thường.

## 4. Clean links & Analytics

- Tự động loại bỏ `fbclid`, `aem_*`, `gclid`, `igshid`, `utm_*` khi tải trang, đổi route, canonical và link chia sẻ.
- GA4 / Meta Pixel chỉ kích hoạt khi đặt ID thật trong `.env` **và** khách nhấn đồng ý trên Consent Banner.
