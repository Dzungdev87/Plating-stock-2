-- =============================================================================
-- CẤU HÌNH LƯU LỊCH SỬ XUẤT NHẬP KHO 6 THÁNG & TỰ ĐỘNG DỌN DẸP (0 BYTE EGRESS)
-- Hướng dẫn: Mở Supabase Dashboard -> SQL Editor -> Dán toàn bộ file này và bấm Run
-- =============================================================================

-- 1. Tạo các Index tối ưu tốc độ phân trang, lọc lịch sử 6 tháng và xóa nhanh
create index if not exists idx_transactions_created_at
  on public.transactions (created_at desc);

create index if not exists idx_transactions_warehouse_created_at
  on public.transactions (warehouse_id, created_at desc);

create index if not exists idx_transactions_model_created_at
  on public.transactions (model_id, created_at desc);

-- 2. Xóa ngay các giao dịch cũ hơn 6 tháng hiện có (nếu có)
delete from public.transactions
where created_at < now() - interval '6 months';

-- 3. Bật extension pg_cron (miễn phí trên gói Supabase Free)
create extension if not exists pg_cron with schema extensions;

-- 4. Gỡ lịch cũ nếu đã từng tạo trước đó để tránh trùng lặp
do $$
begin
  if exists (
    select 1 from cron.job where jobname = 'cleanup-transactions-older-than-6-months'
  ) then
    perform cron.unschedule('cleanup-transactions-older-than-6-months');
  end if;
end
$$;

-- 5. Đặt lịch tự động chạy lúc 19:00 UTC mỗi ngày (tức 02:00 sáng giờ Việt Nam)
-- Tự động xóa các dòng giao dịch cũ hơn 6 tháng (KHÔNG ảnh hưởng tồn kho hiện tại ở bảng stocks)
select cron.schedule(
  'cleanup-transactions-older-than-6-months',
  '0 19 * * *',
  $$delete from public.transactions where created_at < now() - interval '6 months'$$
);

-- 6. Kiểm tra lại danh sách job đã lên lịch thành công
select jobid, jobname, schedule, command, active
from cron.job
where jobname = 'cleanup-transactions-older-than-6-months';
