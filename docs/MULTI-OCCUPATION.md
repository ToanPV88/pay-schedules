# Nền tảng đa ngành (Phase 0)

Ngày: 2026-12-01. Nhánh: `feat/multi-occupation-phase0`. Trạng thái: đã code và test xong, **chưa deploy production**. Quyết định: D-166 đến D-171 trong `docs/DECISIONS.md`.

## 1. Nguyên tắc

- Employer là trung tâm của pipeline; Occupation là trung tâm của điều hướng, tìm kiếm và SEO.
- Chỉ thêm, không sửa bảng cũ. Pipeline giáo viên chạy nguyên trên `districts` và `schedules`.
- Mọi URL, canonical, metadata và chức năng trang giáo viên giữ nguyên.
- Chỉ xuất bản và index ngành đã qua kiểm tra chất lượng; không có trang rỗng.
- Không dùng API AI trả phí, không nâng hạ tầng.

## 2. Kết quả kiểm tra schema thật (yêu cầu 4)

- `lanes`, `steps`, `stipends`: chỉ trỏ `schedules(id)`, ON DELETE CASCADE. `cells`: khóa kép (D-012).
- `schedules` là chỗ chặn: `district_id NOT NULL` trỏ `districts`; CHECK `pay_basis` chỉ có annual, monthly, hourly, daily; CHECK `school_year`; khóa published duy nhất theo `district_id`.
- Dựng lại `schedules` làm mất `cells` (đã thử: 1 dòng về 0). Vì vậy dùng bảng song song.

## 3. Mô hình dữ liệu (migration `0020_multi_occupation.sql`)

| Bảng | Vai trò |
|---|---|
| `employer_types`, `occupations`, `pay_bases` | bảng mã (seed bằng INSERT) |
| `employers` | `id` AUTOINCREMENT, `uid` bất biến, `kind`, `district_id` 1:1 với học khu, `active` |
| `job_classifications`, `classification_occupations` | chức danh/grade/lane → ngành, trạng thái proposed/confirmed/rejected |
| `rate_schedules`, `pay_rates` | bảng lương employer ngoài học khu; `pay_basis` ở cấp dòng |
| `schedule_occupations` | publish theo từng ngành từ cùng một tài liệu |
| `employer_pipeline`, `employer_document_candidates`, `source_document_employers` | pipeline theo employer, song song với `district_*` |

Trigger: đồng bộ `districts` → `employers` (insert/update/delete), `uid` bất biến, cổng publish theo ngành, chặn hạ bảng cha khi còn ngành published.

## 4. pay_basis và quy đổi

Tám cách trả: hourly, daily, weekly, biweekly, semimonthly, monthly, annual, stipend. Quy đổi sang năm chỉ khi tài liệu nêu số giờ hoặc ngày (`conversion_*` kèm `conversion_note`, CHECK bắt buộc). Không tự đoán 2.080 giờ. Kỳ cố định hiện "≈ năm" có nhãn nguồn (`document` hoặc `convention`).

## 5. Phân loại chức danh

`pipeline/src/pay_pipeline/employers/classify.py`, tất định, không AI. Chỉ chức danh khớp tuyệt đối trong danh sách mới tự `confirmed`; khớp từ khóa chỉ `proposed`; chức danh hỗ trợ (clerk, dispatcher, inspector, corrections...) không bị gán vào police hay firefighters. Trang ngành chỉ đọc dòng `confirmed`.

## 6. Web

- Cờ `OCCUPATION_ROUTES` và `NAV_V2`: production `false`, preview `true`. Tắt thì 404 và menu cũ, giống hệt trước.
- URL mới: `/teachers`, `/{ngành}`, `/{ngành}/{bang}`, `/{ngành}/{bang}/{employer}`, `/employers/{bang}/{employer}` (noindex), `/sitemap-occupations.xml`.
- `RESERVED_TOP_LEVEL_SLUGS` chặn va chạm với `/:state`; route ngành đăng ký trước `/:state`.
- Menu: Education, Public Safety, Healthcare, Government, Tools, Jobs; chỉ hiện mục có dữ liệu.
- Cache 1 giờ cho trang mới (chưa có hàng chờ xóa cache theo employer).

## 7. Kiểm tra tự động (yêu cầu 10)

| Mục | Nơi kiểm |
|---|---|
| Hồi quy khóa ngoại cũ, dữ liệu giáo viên nguyên vẹn | `packages/db/test/multi-occupation.test.ts` |
| Rollback rồi áp dụng lại | `packages/db/test/rollback.test.ts` |
| Va chạm route, slug dành riêng, thứ tự route | `apps/web/test/routes.test.ts` |
| Trang giáo viên giống hệt khi cờ tắt/bật; sitemap cũ không đổi | `apps/web/test/occupations.test.ts` |
| Sitemap: mọi URL trả 200, canonical khớp | `apps/web/test/routes.test.ts` |
| Độ chính xác bảng lương (quy đổi, cổng publish) | db và web tests |
| Phân loại chức danh, nhập CSV | `pipeline/tests/test_employers.py` |

Chưa có test trùng nội dung giữa Employer Hub và trang học khu; Hub đang `noindex` nên chưa cần.

## 8. Vận hành

Triển khai (chỉ sau khi chủ dự án duyệt):
1. `scripts/d1-backup.sh` (xuất, sha256, đếm dòng).
2. Áp dụng migration 0020 trên D1 production.
3. Kiểm tra số dòng `employers` bằng số dòng `districts`, và hồi quy URL mẫu.
4. Bật `OCCUPATION_ROUTES`, `NAV_V2` ở preview trước; production sau cùng.

Rollback:
- Phía web: đặt hai cờ về `false` và deploy. Không động tới D1.
- Phía D1: chạy `packages/db/rollback/0020_down.sql` (xóa trigger, bảng mới và dòng `d1_migrations` của 0020). Dữ liệu giáo viên không bị ảnh hưởng (có test).
- Khôi phục từ bản sao lưu chỉ là phương án cuối.

## 9. Pilot Police và Firefighters

Bộ công cụ: `pay-pipeline employer-seeds <csv> --out <dir> --release-prefix <tiền tố>` đọc CSV link do Gemini liệt kê (15 cột cố định), loại aggregator và trang việc làm, ra `manifest.json` cho workflow `fetch-sources`, `targets.json` và `skipped.csv`. Không gọi mạng, không tự tạo URL.

Hạn chế hiện tại: shell của phiên này không tới được website thành phố (proxy 403) và token `gh` hết hạn, nên bước tải và đọc tài liệu phải chạy qua GitHub Actions sau khi sửa token.

Đánh giá tái sử dụng (sơ bộ, từ mã nguồn):
- Dùng lại nguyên: `PoliteFetcher`, `CrawlPolicy`, robots, manifest, SHA-256, GitHub Release, đọc PDF tất định.
- Cần làm: `pick_table` chỉ chọn một bảng giáo viên mỗi tài liệu, trong khi pay plan thành phố có nhiều bảng; `documents/classify.py` chấm điểm theo từ khóa giáo viên; `validate.py` có khoảng hợp lý theo năm/tháng cho giáo viên; nhiều câu SQL gắn với `district_*` (khoảng 26 chỗ trong `schedules/d1sql.py`).

### Kết quả pilot (2026-12-01, workflow `fetch-sources` run 46654762449, Release `src-employers-pilot-20261201-46654762449`)

- Danh sách Gemini: 67 dòng, 25 employer; 49 dòng hợp lệ (43 URL), 18 dòng bị loại (NOT_FOUND hoặc chỉ là trang tuyển dụng).
- Tải: 40/43 URL thành công. 3 lỗi: 1 URL Dallas trả 404; 2 URL Denver bị chặn vì không đọc được robots.txt (pipeline coi như cấm, đúng quy tắc).
- 40 tệp: 27 HTML, 13 PDF (không có PDF dạng ảnh quét).
- Bộ phân loại giáo viên hiện có chỉ nhận 5/40 tệp là "có bảng lương" (Dallas x3, Charlotte, Nashville). Đây là thước đo mức tái sử dụng khi chưa sửa, không phải tỷ lệ tài liệu thật sự có bảng lương.
- Đếm thô: 13 tệp PDF/HTML có từ 30 số tiền trở lên cùng từ khóa chức danh; nhiều trang HTML chỉ có số tiền trong đoạn văn (không có `<table>`), một số có 0 số tiền (có thể do tải bằng JavaScript hoặc không phải trang lương).
- Chưa đọc ra dòng lương nào và chưa publish gì; chưa đo độ chính xác. Đó là bước tiếp theo: đọc tất định nhiều bảng mỗi tài liệu (thay `pick_table`) rồi so với giá trị người đọc tay.
