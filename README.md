<<<<<<< HEAD
# Plating Stock 2

## Kiến trúc tổng thể

- Frontend: Next.js (App Router) + React + Tailwind CSS
- Backend: Supabase
  - Postgres database
  - Supabase Auth (JWT)
  - Row Level Security (RLS)
  - Realtime subscriptions
- Deploy: Vercel
- Chart / UI: Recharts + Tailwind / Shadcn UI style

## Module chính

1. **Dashboard live**
   - Tổng tồn 4 kho theo model
   - Biểu đồ tồn kho và trạng thái
   - Slide / carousel để xem chi tiết từng kho
2. **Quản lý model** (`/admin/settings`)
   - Admin cấu hình model, thuộc tính và mã theo kho
   - Thêm/sửa/xóa model với attributes tùy chỉnh
3. **Quản lý kho** (`/admin/settings`)
   - Admin thêm / sửa / xóa kho
   - Quản lý thông tin kho (name, code)
4. **Xuất nhập hàng** (`/transactions`)
   - User nhập và xuất với form chi tiết
   - Chọn kho, model, số lượng, ghi chú
   - Khách chỉ xem dashboard và lịch sử
5. **Lịch sử giao dịch**
   - Hiển thị 5 lượt xuất nhập gần nhất
   - Tìm theo model / kho / ngày

## Phân quyền

- **Admin**: Toàn quyền quản lý (models, warehouses, xem tất cả transactions)
- **User**: Xuất/nhập hàng, xem transactions của mình
- **Viewer**: Chỉ xem dashboard và lịch sử giao dịch

## Cấu trúc database

- warehouses
- models
- stocks
- transactions
- profiles

## Routes

- `/` - Dashboard chính với tổng quan tồn kho
- `/transactions` - Trang xuất/nhập hàng
- `/admin/settings` - Trang quản trị (models & warehouses)

## Cài đặt

1. `npm install`
2. Thiết lập Supabase URL và ANON KEY trong `.env.local`
3. Chạy `npm run dev`
4. Triển khai lên Vercel bằng repo Git
=======
# Plating Stock 2

## Kiến trúc tổng thể

- Frontend: Next.js (App Router) + React + Tailwind CSS
- Backend: Supabase
  - Postgres database
  - Supabase Auth (JWT)
  - Row Level Security (RLS)
  - Realtime subscriptions
- Deploy: Vercel
- Chart / UI: Recharts + Tailwind / Shadcn UI style

## Module chính

1. **Dashboard live**
   - Tổng tồn 4 kho theo model
   - Biểu đồ tồn kho và trạng thái
   - Slide / carousel để xem chi tiết từng kho
2. **Quản lý model** (`/admin/settings`)
   - Admin cấu hình model, thuộc tính và mã theo kho
   - Thêm/sửa/xóa model với attributes tùy chỉnh
3. **Quản lý kho** (`/admin/settings`)
   - Admin thêm / sửa / xóa kho
   - Quản lý thông tin kho (name, code)
4. **Xuất nhập hàng** (`/transactions`)
   - User nhập và xuất với form chi tiết
   - Chọn kho, model, số lượng, ghi chú
   - Khách chỉ xem dashboard và lịch sử
5. **Lịch sử giao dịch**
   - Hiển thị 5 lượt xuất nhập gần nhất
   - Tìm theo model / kho / ngày

## Phân quyền

- **Admin**: Toàn quyền quản lý (models, warehouses, xem tất cả transactions)
- **User**: Xuất/nhập hàng, xem transactions của mình
- **Viewer**: Chỉ xem dashboard và lịch sử giao dịch

## Cấu trúc database

- warehouses
- models
- stocks
- transactions
- profiles

## Routes

- `/` - Dashboard chính với tổng quan tồn kho
- `/transactions` - Trang xuất/nhập hàng
- `/admin/settings` - Trang quản trị (models & warehouses)

## Cài đặt

1. `npm install`
2. Thiết lập Supabase URL và ANON KEY trong `.env.local`
3. Chạy `npm run dev`
4. Triển khai lên Vercel bằng repo Git
>>>>>>> a623ea677b0e5efd6af6a441798d4d174c7f9d40
