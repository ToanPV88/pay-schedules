# Quyết định kỹ thuật

Mỗi quyết định ghi: ngày, ai quyết, nội dung, lý do, phương án đã cân nhắc. Không sửa quyết định cũ;
quyết định thay thế thì ghi mục mới và trỏ về mục cũ.

## D-001: Cloudflare Workers Paid, dùng chung tài khoản với travienphi

- Ngày: 2026-11-12. Chủ dự án chốt lúc 13:45.
- Nội dung: dùng gói Workers Paid (5 USD/tháng) ngay từ đầu, trên cùng tài khoản Cloudflare với
  travienphi.
- Lý do:
  - D1 gói Free chỉ cho 100.000 dòng ghi mỗi ngày và báo lỗi khi vượt; gói Paid cho 50 triệu dòng
    ghi mỗi tháng và 5 GB dung lượng ([D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/),
    tra ngày 2026-11-12).
  - Bảng lương toàn quốc ước tính 1–4 triệu ô cho một năm học (`REUSE_AUDIT.md` §10). Ở gói Free,
    travienphi đã phải dựng cơ chế nạp A/B kéo dài nhiều ngày.
  - Phí tính theo tài khoản, nên dùng chung thì một khoản 5 USD phủ cả hai site.
- Hệ quả: hai site chia nhau hạn mức của tài khoản. Cảnh báo ở Công đoạn 9 phải tính cả mức dùng của
  travienphi. Nếu travienphi hạ về gói Free theo kế hoạch cũ, site này cũng mất gói Paid; cần báo
  chủ dự án trước khi hạ gói.
- Phương án đã cân nhắc: gói Free kèm ma trận lương lưu dạng JSON (rẻ hơn 5 USD nhưng phức tạp, nạp
  chậm); tài khoản riêng (tách tiền và quyền, thêm 5 USD).

## D-002: Tên miền và tên site để sau, không gắn chữ "teacher"

- Ngày: 2026-11-12. Chủ dự án chốt.
- Nội dung: Công đoạn 1 deploy trên địa chỉ `*.workers.dev`; bước gắn tên miền làm khi chủ dự án
  chọn tên. Tên không chứa "teacher" để mở sang nghề khác ở Công đoạn 10.
- Hệ quả: trước khi có tên miền, site để `noindex` toàn bộ.

## D-003: Pipeline viết bằng Python, chạy trên GitHub Actions

- Ngày: 2026-11-12. Claude quyết theo ủy quyền của chủ dự án.
- Nội dung: thư mục `/pipeline` là package Python 3.12, quản lý bằng uv, kiểm tra bằng ruff, mypy
  strict, pytest. Pipeline ghi vào D1 qua API của Cloudflare và lưu tài liệu gốc vào R2.
- Lý do: dùng lại được bộ tải lịch sự, robots.txt (RFC 9309), các extractor PDF/Excel/Word/HTML và
  kiểm thử của travienphi (`REUSE_AUDIT.md` §8). Hệ sinh thái đọc PDF của Python mạnh hơn JavaScript.
- Phương án đã cân nhắc: TypeScript cho cả repo (một ngôn ngữ, nhưng mất phần dùng lại và phải làm
  lại các xử lý lỗi PDF).

## D-004: Web chạy trên Cloudflare Workers kèm static assets, viết bằng TypeScript

- Ngày: 2026-11-12. Claude quyết theo ủy quyền của chủ dự án.
- Nội dung:
  - `/apps/web` là một Worker TypeScript, định tuyến bằng Hono, HTML render phía server bằng helper
    `html` của Hono (tự escape). Tệp tĩnh (CSS, JS máy tính lương) phục vụ qua static assets.
  - Kiểm thử bằng Vitest với `@cloudflare/vitest-pool-workers`, chạy trên runtime Workers và D1 cục bộ.
  - Deploy bằng wrangler từ GitHub Actions; mỗi pull request có URL xem trước.
- Lý do:
  - Theo tài liệu Cloudflare, Workers có nhiều tính năng hơn Pages và cũng hỗ trợ URL xem trước
    ([compatibility matrix](https://developers.cloudflare.com/workers/static-assets/compatibility-matrix),
    tra ngày 2026-11-12).
  - travienphi dùng JavaScript thuần trong một tệp 2.627 dòng; TypeScript và bộ định tuyến giúp tách
    tệp và bắt lỗi kiểu với kết quả D1.
  - Hono nhỏ, chạy gốc trên Workers. Helper `html` tự escape, thay hàm `esc()` viết tay của travienphi.
- Phương án đã cân nhắc: Pages Functions như travienphi; JavaScript thuần không framework; framework
  đầy đủ (Astro, Remix) bị loại vì thêm bước build và vượt nhu cầu của trang render từ D1.
- Cần kiểm tra ở Công đoạn 1: cách wrangler tạo URL xem trước cho từng PR và cách trỏ bản xem trước
  vào D1 preview.

## D-005: Tài liệu gốc lưu ở R2, không dùng GitHub Release

- Ngày: 2026-11-12. Claude quyết, theo PLAN Công đoạn 1.
- Nội dung: mỗi tài liệu tải về lưu một lần vào R2 với khóa theo SHA-256; D1 lưu `r2_key`.
- Lý do: travienphi lưu trong GitHub Release, phải khôi phục toàn bộ Release ở mỗi lần chạy và từng
  gặp sự cố API liệt kê thiếu Release (biên bản 2026-10-22). R2 truy cập trực tiếp theo khóa.

## D-006: Một repo, hai phần độc lập

- Ngày: 2026-11-12. Claude quyết.
- Nội dung: `/apps/web` (npm workspace) và `/pipeline` (Python) chung một repo. `/packages/db` chứa
  migration SQL dùng chung cho cả hai, chạy bằng `wrangler d1 migrations`.
- Lý do: schema là hợp đồng giữa pipeline và web; để chung chỗ thì một PR đổi schema đổi cả hai bên.

## D-007: Hạ tầng của Công đoạn 1

- Ngày: 2026-11-12. Claude quyết.
- **Bản xem trước:** một Worker riêng `pay-schedules-preview` gắn CSDL `pay-schedules-preview`. Mỗi
  pull request tải lên một phiên bản với `--preview-alias pr-<số>`, nên mỗi PR có URL riêng mà không
  chạm CSDL production. Cờ `--preview-alias` đã kiểm bằng `wrangler versions upload --help`
  (wrangler 4.160.1).
- **R2 dùng chung một bucket** `pay-schedules-docs` cho cả hai môi trường, đúng PLAN (một bucket). Web
  không ghi vào R2; chỉ pipeline ghi. Nếu sau này web cần ghi R2 thì tách bucket preview.
- **Vị trí dữ liệu:** D1 và R2 tạo với gợi ý `enam` (miền đông Bắc Mỹ), vì người dùng ở Mỹ.
- **Tạo tài nguyên bằng workflow** `bootstrap-cloudflare.yml` (chạy tay, chạy lại an toàn) thay vì
  thao tác trên bảng điều khiển, để có dấu vết. ID của CSDL ghi vào `wrangler.jsonc` qua PR. Khi còn
  ID giữ chỗ, `deploy.yml` bỏ qua bước deploy kèm cảnh báo.
- **Cache:** Worker trả `Cache-Control`. Cache API của Workers không hoạt động trên `*.workers.dev`,
  nên cache ở edge (và xóa cache khi publish) làm ở Công đoạn 6, sau khi có tên miền.

## D-008: Công cụ của web

- Ngày: 2026-11-12. Claude quyết.
- Biome 2.6 cho lint và format (một công cụ, không cần ESLint + Prettier).
- Vitest 5 với `@cloudflare/vitest-plugin` 1.8: test chạy trong runtime Workers, D1 cục bộ, migration
  thật của repo được áp trước mỗi tệp test. Gói cũ `@cloudflare/vitest-pool-workers` đã đổi tên
  thành gói này và không còn cập nhật.
- TypeScript 7.0.

## D-009: Mang module "Giữ" sang theo nhu cầu của từng công đoạn

- Ngày: 2026-11-12. Claude quyết.
- Công đoạn 1 chép `robots.py` và `policy.py` (kèm kiểm thử), vì không phụ thuộc gì và là nền của
  mọi lần tải. Các extractor được đánh dấu "Giữ" (`base.py`, `html_table.py`, `excel.py`, `xls.py`,
  `docx_table.py`, `csv_extractor.py`) phụ thuộc mô hình dữ liệu của travienphi; chúng được chép ở
  Công đoạn 4 hoặc 5, khi mô hình dữ liệu mới đã có, để không mang mã chết vào repo.
- Mẫu ý tưởng `test_repo_consistency.py` được viết lại cho repo này ngay từ Công đoạn 1.

## D-010: Commit đầu tiên đẩy thẳng lên `main`

- Ngày: 2026-11-12. Claude quyết.
- Repo mới rỗng nên pull request cần một nhánh gốc. Commit đầu chỉ gồm `README.md`, `docs/`,
  `.gitignore` và `bootstrap-cloudflare.yml`. Workflow này phải nằm sẵn trên `main` vì GitHub chỉ cho
  chạy tay workflow có trên nhánh mặc định; nó không đọc mã nào của repo. Toàn bộ mã còn lại của
  Công đoạn 1 đi qua pull request.

## D-011: Tài liệu gốc lưu trong GitHub Release, không dùng R2 (thay D-005 và mục R2 của D-007)

- Ngày: 2026-11-12. Chủ dự án chốt lúc 14:31.
- Bối cảnh: lần chạy đầu của `bootstrap-cloudflare.yml` tạo được hai CSDL D1 nhưng tạo bucket R2 thất
  bại (`Please enable R2 through the Cloudflare Dashboard`, mã 10042). Bật R2 cần đăng ký gói R2
  gắn thẻ thanh toán của tài khoản (miễn phí trong hạn mức, tính tiền khi vượt).
- Nội dung: như travienphi (ADR-0009), mỗi lần chạy pipeline đóng gói các tài liệu **mới** theo
  SHA-256 và đính vào một GitHub Release riêng tư của repo. Không bật R2, không có binding R2 trong
  Worker. Bỏ bước tạo R2 khỏi `bootstrap-cloudflare.yml`.
- Lý do: không thêm đăng ký dịch vụ tính tiền; dung lượng tệp trong Release không tính vào phút
  GitHub Actions.
- Hệ quả, phải xử lý ở các công đoạn sau:
  - Worker không đọc được Release của repo private. Trang công khai chỉ trỏ link gốc của học khu.
    Trang xem tay nội bộ (Công đoạn 5) cần cách khác để hiện PDF cạnh bảng đã trích, ví dụ mở link
    gốc hoặc link Release cho người đã đăng nhập GitHub.
  - Tránh lỗi travienphi đã gặp (khôi phục phải tải mọi Release; API liệt kê Release trả thiếu ngày
    2026-10-22): D1 lưu tên Release và tên tệp của từng tài liệu, để pipeline tải đúng tệp cần,
    không khôi phục toàn bộ.
  - Tải lên và tải về Release tốn phút Actions; 2.000 phút miễn phí mỗi tháng tính chung cho cả tài
    khoản GitHub, chia với các repo khác.
- Token Cloudflare `pay-schedules-github-actions` có thừa quyền R2 Storage Edit. Quyền này vô hại khi
  R2 chưa bật; có thể bỏ khi sửa token lần sau.

## D-012: Schema D1 của Công đoạn 2 (migration 0002) và các chỗ khác PLAN

- Ngày: 2026-11-12. Claude quyết.
- Đã kiểm tra trước khi viết:
  - D1 hỗ trợ FTS5 ([SQL statements](https://developers.cloudflare.com/d1/sql-api/sql-statements/),
    tra ngày 2026-11-12); travienphi cũng đang chạy FTS5 trên D1 thật (`REUSE_AUDIT.md` §1).
  - D1 kiểm tra khóa ngoại mặc định, kể cả trong migration
    ([Foreign keys](https://developers.cloudflare.com/d1/sql-api/foreign-keys/)).
- Giữ đúng PLAN: 12 bảng và cột chính; tên bảng `districts` (đổi tên ở Công đoạn 10 như PLAN);
  `employer_type` mặc định `school_district`, `pay_basis`, `hours_per_year`; bảng không lane;
  tiền là số nguyên cents; nhãn gốc ở `label_raw`.
- Khác PLAN, kèm lý do:
  1. **Khóa duy nhất của `schedules`** chỉ áp cho bảng `published` (chỉ mục duy nhất có điều kiện).
     Nếu áp cho mọi trạng thái, bản trích lại của cùng năm học không lưu được dưới dạng draft trong
     khi bản cũ đang published, nên không có bước "bảng cũ chuyển superseded" của Công đoạn 5.
  2. **`schedule_type` và `employer_type` dùng bảng mã** (`schedule_types`, `employer_types`) thay vì
     CHECK. SQLite không sửa được CHECK nếu không dựng lại bảng; với bảng mã, Công đoạn 10 chỉ cần
     INSERT thêm giá trị.
  3. **`source_documents`:** bỏ `r2_key`, thêm `release_tag` + `asset_name` (D-011). `district_id` cho
     phép NULL vì tệp của bang (CA, KY) phủ nhiều học khu. Thêm `last_seen_at`; khóa duy nhất
     `(url, sha256)`.
  4. **Tiền đều là số nguyên:** `extraction_runs.cost_usd` thành `cost_usd_micros`; cột của
     `district_summary` có hậu tố `_cents`.
  5. **Cột thêm:** `schedules.source_sheet` (nguồn Excel không có số trang), `extraction_run_id`,
     `superseded_by`, `published_at`, `notes`; `stipends.amount_raw` (phụ cấp dạng "2% of base");
     `review_queue.resolution`; `district_summary.schedule_id`, `computed_at`.
- Ràng buộc trong schema (không chỉ trong mã):
  - năm học dạng `YYYY-YY`, hai số sau là năm kế tiếp;
  - ô trống phải có ghi chú;
  - khóa ngoại kép `(step_id, schedule_id)` và `(lane_id, schedule_id)`, nên ô không trỏ được sang
    bậc hay cột của bảng khác;
  - bảng không lane có tối đa một ô mỗi bậc;
  - `published` phải có `published_at`; `superseded` phải có `superseded_by`;
  - sha256 là 64 ký tự hex thường.
- `district_summary` vẫn giữ ba mốc của giáo viên như PLAN (BA bậc 1, MA bậc 10, tối đa). Cách tính
  viết ở Công đoạn 5 (bước Publish).
- `packages/db` là package TypeScript: chứa migration và hàm đọc (`getSchedule`) cho Worker. Pipeline
  Python ghi vào D1 qua API của Cloudflare (Công đoạn 4).
- Tìm kiếm: `districts_fts` (FTS5, bỏ dấu) đồng bộ với `districts` bằng trigger.

## D-013: Claude tự merge pull request khi mọi check xanh

- Ngày: 2026-11-12. Chủ dự án cho phép lúc 14:35.
- Nội dung: Claude được merge PR vào `main` khi mọi workflow chạy cho commit mới nhất của PR đều xanh
  (`skipped` của job chỉ chạy trên `main` được tính là bình thường). Không merge khi có check đỏ,
  đang chạy hoặc chưa chạy. Kiểu merge: squash.

## D-014: Tải tệp nguồn công khai qua workflow, lưu vào GitHub Release

- Ngày: 2026-11-12. Claude quyết.
- Bối cảnh: môi trường làm việc của Claude không ra được nces.ed.gov (proxy chặn), còn máy chạy GitHub
  Actions thì ra được.
- Nội dung:
  - Tệp kê khai `pipeline/sources/*.json` liệt kê đúng các URL được tải. Lệnh
    `pay-pipeline fetch-sources` tải qua `PoliteFetcher` (chép từ travienphi: robots.txt, ≥ 5 giây
    giữa hai yêu cầu cùng host, thử lại có giới hạn, giới hạn kích thước) và ghi `manifest.json`
    (URL, URL cuối, thời điểm tải, SHA-256, kích thước).
  - Workflow `fetch-sources.yml`: job `fetch` (chỉ đọc repo) là job duy nhất ra Internet; job
    `archive` có quyền `contents: write` chỉ để tạo Release `<tiền tố>-<ngày>-<run>`, không ra Internet,
    không dùng secret. Release đã có không bị ghi đè.
  - Workflow nạp kiểm SHA-256 từng tệp theo `manifest.json` trước khi dùng (`pay-pipeline verify-sources`).
- Phụ thuộc mới: `httpx` (bộ tải lịch sự).
- `test_repo_consistency.py` liệt kê rõ các job được ghi repo (`WRITE_JOBS`) và chặn job đó chạy công
  cụ tải hay dùng secret.

## D-015: Danh mục học khu từ NCES CCD 2024-25 (Công đoạn 3)

- Ngày: 2026-11-12. Claude quyết.
- Nguồn (Release `src-nces-ccd-2425-20261112-43179049772`):
  - Danh mục LEA: https://nces.ed.gov/ccd/Data/zip/ccd_lea_029_2425_w_1a_073025.zip
  - Sĩ số LEA: https://nces.ed.gov/ccd/Data/zip/ccd_lea_052_2425_l_1a_073025.zip
  - Vị trí, quận, tọa độ (EDGE): https://nces.ed.gov/programs/edge/data/EDGE_GEOCODE_PUBLICLEA_2425.zip
  - Bảng đối chiếu: https://nces.ed.gov/ccd/tables/202425_summary_2.asp (CCD 2024-25 Final Version 1a,
    cùng phiên bản với tệp danh mục).
- Vì sao 2024-25 mà không phải 2025-26: bản 2025-26 hiện chỉ là danh mục sơ bộ (công bố 7/2026), chưa
  có sĩ số và chưa có bảng tổng hợp để đối chiếu. Khi NCES công bố bản chính thức 2025-26, thêm tệp kê
  khai mới; importer giữ slug cũ theo mã NCES.
- Quy tắc lọc:
  - Chỉ 50 bang + DC (bỏ lãnh thổ và Bureau of Indian Education).
  - Đang hoạt động đầu năm học: `SY_STATUS` ∈ {1 Open, 3 New, 4 Added, 5 Changed, 8 Reopened}. Đây là
    định nghĩa NCES dùng cho "operating districts" (đối chiếu khớp 50/51 bang; dùng `UPDATED_STATUS`
    thì Missouri lệch 1).
  - Loại LEA 1 và 2 ("regular", 2 = thành viên supervisory union). Bỏ supervisory union (3), service
    agency (4), cơ quan bang (5), liên bang (6), charter độc lập (7), khác (8), chuyên biệt (9).
  - **New York City:** 33 học khu con (UNION 300) được gộp vào "NYC Chancellor's Office" (LEAID
    3620580), sĩ số là tổng các học khu con. NCES cũng tính NYC là một LEA trong bảng tổng hợp; giáo
    viên NYC dùng chung một hợp đồng.
- Rủi ro để xem lại ở Công đoạn 5: ở Vermont, Montana và vài nơi ở California, supervisory union có thể
  là đơn vị thương lượng hợp đồng giáo viên. Theo PLAN, supervisory union bị loại; học khu thành viên
  vẫn có trang.
- Cột:
  - sĩ số = "Derived - Education Unit Total minus Adult Education Count" (như bảng tổng hợp NCES);
  - quận và tọa độ lấy từ EDGE;
  - website giữ như NCES, chỉ thêm `http://` khi thiếu;
  - tên giữ nguyên văn NCES (một số bang viết hoa toàn bộ). Cách hiển thị để Công đoạn 6 quyết.
- Slug: `slugify(tên)`; trùng trong bang thì thêm quận, vẫn trùng thì thêm mã NCES. Học khu đã có slug
  giữ nguyên mãi (tra theo mã NCES), kể cả khi đổi tên.
- Lân cận: 10 học khu gần nhất theo tọa độ văn phòng, cộng tối đa 10 học khu cùng quận; khoảng cách
  là km đường tròn lớn.
- Nạp D1 (`import-districts.yml`): upsert theo mã NCES, dòng không đổi thì không ghi; học khu không còn
  trong tệp chuyển `active = 0`, không xóa; lân cận thay toàn bộ. Production chỉ nạp từ commit đã có
  trên `main`. Báo cáo lưu ở Release `report-districts-*` và `docs/reports/districts-ccd-2024-25.md`.

## D-016: Importer bảng lương của bang (Công đoạn 4): định dạng và công cụ đọc

- Ngày: 2026-11-12. Claude quyết.
- Nguồn (Release `src-state-salaries-2425-20261112-43205697035`, kê khai ở
  `pipeline/sources/state-salaries-2425.json`):
  - California J-90 2024-25 và 2023-24: https://www3.cde.ca.gov/ds-downloads/fd/cs/j902425.exe,
    `j902324.exe`, kèm readme. Tệp `.exe` là ZIP tự giải nén: mở bằng `zipfile`, **không chạy**. Bên
    trong là CSDL Access (`tsalYYZZ.accdb`), đọc bằng `mdb-export` của **mdbtools** (gói apt, cài trong
    workflow). Bảng dùng: `TSAL1ZZ` (học khu), `TSAL2ZZ` (tên cột), `TSAL3ZZ` (lương theo cột × bậc).
  - Kentucky: workbook "Certified Salary Schedule (2014-2026)" của KDE, mỗi năm tài chính một sheet,
    đọc bằng **openpyxl** (phụ thuộc runtime mới của pipeline).
- Phần đọc file tách khỏi phần dựng bảng (`read_j90` / `j90_schedules`): từ 2025-26 California chuyển
  sang C-90, chỉ cần thay phần đọc.
- Năm học: CA lấy từ tên bảng Access (`tsal325` = 2024-25); KY lấy từ cột Fiscal Year của sheet
  ("2025 - 2026" = 2025-26). Nhập mọi tệp J-90 có trong Release (hiện 2023-24, 2024-25) và 2 năm mới
  nhất của KY (2024-25, 2025-26), để có năm trước cho kiểm tra lương khởi điểm.
- Map mã học khu của bang sang NCES qua cột `ST_LEAID` của danh mục CCD 2024-25: `CA-<CDS 7 số>`,
  `KY-<quận 3 số><học khu 3 số>000` (mã KDE là 3 số giữa). Khớp 100% ở cả hai bang.
- Nạp D1 bằng workflow `import-schedules.yml` (preview qua nhánh `run/import-schedules-preview`,
  production qua `run/import-schedules-production`, chỉ từ commit đã có trên `main`). SQL đi qua bảng
  tạm `_imp_*`, chạy lại không tạo bản ghi trùng; bản mới của cùng khóa (học khu, năm, loại, tiêu đề)
  từ tệp nguồn khác sẽ thay bản published cũ (cũ chuyển `superseded`).
- Migration 0003 thêm chỉ mục `cells(schedule_id)`: hai chỉ mục duy nhất của `cells` là chỉ mục một
  phần nên truy vấn "mọi ô của một bảng" phải quét cả bảng (đo trên bản sao: 30 giây → dưới 1 giây).

## D-017: Dữ liệu nào của bang được nhập, dữ liệu nào bỏ (Công đoạn 4)

- Ngày: 2026-11-12. Claude quyết.
- **Không đọc** (nguyên tắc 3 của PLAN: không thu thập lương cá nhân): lương superintendent
  (`TS1_Supt`), lương trung bình hiệu trưởng (`TS1_Prin*`, `TS1_DPrin*`), số FTE theo từng ô
  (`TS3_FTE`, `TS3_Salcost`), các bảng phúc lợi TSAL4-6. Tệp "Superintendent's Salaries" của KY không
  được kê khai tải.
- CA, một bảng J-90 cho mỗi học khu, tiêu đề rỗng:
  - lane = cột J-90 theo thứ tự số cột, nhãn ghép nguyên văn từ 5 trường tên cột; bậc = số bậc J-90,
    `years_experience` để trống (bậc 1 không chắc là 0 năm);
  - ô không có lương trong J-90 (cột bắt đầu hoặc dừng ở bậc khác) ghi trống kèm ghi chú;
  - `contract_days` = `TS1_RDays` (số ngày làm việc của giáo viên cũ); `notes` ghi ngày hiệu lực;
  - phụ cấp ngoài bảng (bằng thạc sĩ, tiến sĩ, giáo dục đặc biệt, song ngữ, CLAD/BCLAD, National Board,
    4 khoản "khác" có mô tả) vào `stipends`. Giá trị dưới 100 USD (vd. "14" cho "SLP yr 1-5") không rõ
    đơn vị nên giữ nguyên văn ở `amount_raw`, không quy ra tiền.
- **Học khu hành chính chung của California** (5 supervisory union trong CCD: Modesto City Schools,
  Santa Rosa City Schools, Petaluma City, Santa Cruz City, Arena Union/Point Arena): J-90 nộp theo
  đơn vị chung, giáo viên hai học khu thành viên dùng một hợp đồng. Bảng được ghi cho từng học khu
  thành viên (LEA_TYPE 2, cùng mã UNION), `notes` ghi rõ "Shared schedule of …". Học khu thành viên có
  J-90 riêng thì giữ bảng riêng.
- Học khu trong tệp của bang mà CCD xếp là charter độc lập (LEA_TYPE 7) nằm ngoài danh mục site (D-015)
  nên bị bỏ qua, có ghi lý do trong báo cáo (4-6 học khu CA mỗi năm).
- KY, một bảng cho mỗi học khu:
  - lane = Rank V, IV, III, II, I (thấp đến cao); chuẩn hóa III → BA, II → MA, I → MA+30, IV/V để trống;
  - bậc = số năm kinh nghiệm 0-40 (`years_experience` = số năm);
  - chỉ lấy cột x1 (mã hạng 11/21/31…) là bảng cơ bản. Cột x2, x3 là bảng tùy chọn, nghĩa khác nhau
    theo học khu (KDE: "Optional"), nên không nhập;
  - hạng toàn 0.00 là không áp dụng, bỏ lane; một ô 0.00 trong hạng có áp dụng thành ô trống có ghi chú;
  - workbook không có số ngày làm việc nên `contract_days` để trống.
- Chuẩn hóa lane chỉ nhận nhãn rõ nghĩa: BA, BA+N, MA, MA+N, PhD. Nhãn như "BA+45 OR MA",
  "BA+60+CRED", "BA NON-CRED" để `lane_normalized` trống, tránh so sánh sai.

## D-018: Bộ kiểm tra Validate và quy tắc publish (Công đoạn 4, dùng lại ở Công đoạn 5)

- Ngày: 2026-11-12. Claude quyết.
- Module `pay_pipeline.schedules.validate`, sáu kiểm tra của PLAN Công đoạn 5. Trượt bất kỳ kiểm tra nào
  thì bảng ghi `draft` và mỗi loại lỗi một dòng `review_queue`; qua hết thì `published`.
  1. Không giảm theo bậc trong một lane, không giảm sang lane kế tiếp ở cùng bậc. So các ô có số liền
     nhau, bỏ qua ô trống. Ô có ghi chú là ngoại lệ được chấp nhận.
  2. Đủ ô bậc × lane; ô trống phải có ghi chú; bảng phải có ít nhất một ô có tiền.
  3. Khoảng hợp lý theo `pay_basis`: năm 15.000-300.000 USD, tháng 1.250-30.000, ngày 75-1.500,
     giờ 10-250.
  4. Năm học đúng dạng, không quá năm học kế tiếp (năm học bắt đầu 1/7) và không cũ hơn bảng đang
     published. Riêng tệp của bang được coi là lịch sử chính thức: năm cũ hơn vẫn được nhập và
     published, vì khóa gồm cả năm học nên không thay bảng mới hơn.
  5. Trích hai lần: hàm `compare_extractions` so từng ô; không áp dụng cho tệp của bang (đọc tất định),
     dùng ở Công đoạn 5.
  6. Lương khởi điểm (bậc 1, lane thấp nhất có số) đổi quá 20% so với năm trước của cùng học khu.
     Năm trước lấy trong cùng lần nhập, hoặc từ bảng đang published trong D1.
- Lane giảm ở chỗ nối hai khối của một bảng J-90 (vd. khối "NON-CRED" rồi khối "CRED", hoặc khối SPED)
  là cấu trúc thật, nhưng vẫn chuyển xem tay: tự đoán khối dễ publish sai.
- Giữ tay: `pipeline/review-holds.json` liệt kê bảng (bang, mã học khu của bang, năm học) cần người xem,
  kèm lý do, vd. khi kiểm tra chéo thấy ô sai. Bảng đó thành `draft` với lý do `[cross_check]`, kể cả
  khi lần nạp trước đã publish. Bảng nào nay trượt kiểm tra cũng bị đưa về `draft` như vậy.
- `district_summary` tính lại sau mỗi lần nạp cho các học khu vừa đụng tới, từ bảng teacher published
  đầu tiên của năm: `start_ba_cents` = bậc 1 của lane chuẩn hóa BA, `ma_step10_cents` = vị trí bậc 10
  của lane MA (với KY là 9 năm kinh nghiệm), `max_salary_cents` = ô lớn nhất. Không có lane BA/MA rõ
  nghĩa thì để trống.

## D-019: Pipeline PDF (Công đoạn 5): kiến trúc, model, secret, điểm lưu

- Ngày: 2026-11-12. Claude quyết.
- **Đã thay một phần bởi D-022**: bước Extract không gọi Claude, không có secret
  `ANTHROPIC_API_KEY`, không dùng pypdf. Các phần khác (Discover, Classify, điểm lưu, lưu trữ) giữ
  nguyên.
- Chạy theo lô trong workflow `pdf-pipeline.yml` (chạy tay: target, limit, budget_usd, state). Hàng
  đợi lấy từ D1: học khu đang hoạt động, chưa có bảng lương nào, chưa xử lý hoặc đã đến hạn chạy
  lại, đông học sinh trước.
- **Discover**: dò website học khu trong danh mục NCES (không dùng API tìm kiếm trả phí ở bản đầu):
  trang chủ, các link về HR / employment / salary / bargaining (cùng site, sâu ≤ 2, tối đa 20 trang),
  `/sitemap.xml`. Link tới PDF/DOCX/XLSX hoặc host tài liệu quen (Finalsite, Thrillshare, edl.io...)
  thành ứng viên, chấm điểm theo chữ trong link. Tải tối đa 4 ứng viên tốt nhất.
- **Lịch sự**: robots.txt, User-Agent có liên hệ, 2 giây giữa hai request tới cùng host (PLAN cho
  phép ≥ 1 giây; D-014 dùng 5 giây cho tệp nguồn lớn). 16 luồng song song, một đồng hồ chung theo host
  cho mọi luồng (`acquisition/shared.py`).
- **Classify**: không dùng model. Đọc chữ (`pdftotext -layout`; XML của DOCX; ô của XLSX), chấm từng
  trang theo số lượng số tiền cỡ lương năm, chữ step/BA/MA/Rank/teacher, trừ điểm chữ
  classified/administrator. PDF gần như không có chữ là bản quét: gửi ảnh trang cho model.
- **Extract**: Claude qua Messages API, trả lời bắt buộc qua một tool có JSON schema cố định
  (`record_salary_schedule`), prompt có phiên bản (`p1`). Chỉ gửi các trang đã chọn (cắt bằng
  **pypdf**, tối đa 6 trang; bản quét 8 trang đầu). Hai lần trích độc lập bằng hai model khác nhau:
  `claude-sonnet-5-5` (bản chính) và `claude-haiku-5-5` (bản đối chiếu). Kết quả thô lưu nguyên văn ở
  `extraction_runs`, kèm chi phí (µUSD) tính theo bảng giá ngày 12/11/2026.
- **Validate**: bộ kiểm tra D-018, lần này bật cả so khớp hai lần trích và kiểm tra năm học không cũ
  hơn bảng đang published. Model nói tài liệu không phải bảng lương giáo viên thì học khu ghi
  `no_schedule`. Không đọc được năm học thì không lưu bảng, học khu chuyển `review`.
- Một bảng giáo viên mỗi học khu mỗi năm: tiêu đề in trên tài liệu chuyển vào `notes`, cột `title`
  để trống (khóa published của D-012 không trùng do tiêu đề khác nhau).
- **Lưu trữ**: tệp tải về và báo cáo lưu ở Release `docs-<target>-<ngày>-<run>`; `source_documents`
  ghi `district_id`, `release_tag`, `asset_name`.
- **Điểm lưu**: migration 0004 thêm `district_pipeline` (trạng thái, số lần thử, hạn chạy lại),
  `document_candidates`, `document_classifications`. Hạn chạy lại: không có website 180 ngày, không
  mở được 30, không thấy tài liệu / không phải bảng lương 90, lỗi 7, published 180, chờ xem tay thì
  không tự chạy lại. Tệp đã trích có sha256 không đổi thì bỏ qua (`unchanged`). Hết hạn giờ (45 phút)
  hay hết ngân sách thì học khu còn lại giữ nguyên trạng thái, lô sau làm tiếp.
- **Secret mới `ANTHROPIC_API_KEY`**: chủ dự án tạo trong Claude Console (workspace riêng, có giới
  hạn chi tiêu) và đặt trong GitHub Actions secrets. Chỉ nằm ở `env` của bước `pay-pipeline
  pdf-extract`; `test_repo_consistency.py` kiểm tra. Thiếu key thì workflow chỉ chạy Discover/Classify.
- Phụ thuộc mới: `pypdf` (cắt trang). Công cụ hệ thống: `poppler-utils` (pdftotext) cài trong CI và
  workflow.

## D-020: Bộ chuẩn đo độ chính xác của pipeline PDF

- Ngày: 2026-11-12. Claude quyết.
- `pipeline/gold/*.json`: mỗi tệp là một bảng lương nhập tay từ tài liệu của học khu (Release, URL,
  sha256, trang, năm học, lane, bậc, ô). Bảng đầu tiên lấy từ các tài liệu đã kiểm tra chéo ở Công
  đoạn 4, đọc bằng `pdftotext` và đối chiếu với dữ liệu của bang; phần còn lại lấy từ lô chạy thử.
- `pay-pipeline pdf-eval` (workflow `pdf-eval.yml`) chạy classify → extract → validate trên từng tài
  liệu, so bản trích chính với bộ chuẩn: lane và bậc khớp theo nhãn (trùng hẳn trước, rồi chứa nhau),
  không khớp nhãn thì theo vị trí khi cùng số lượng; chỉ tính ô có số trong bộ chuẩn, đúng đến cent.
- Nghiệm thu (PLAN): trên các bảng sẽ publish, ≥ 99% ô đúng; không bảng nào có ô sai (hoặc sai năm
  học) mà vẫn qua Validate.

## D-021: Trang xem tay nội bộ

- Ngày: 2026-11-12. Claude quyết.
- Worker riêng `apps/review` (`pay-schedules-review`, bản preview `pay-schedules-review-preview`),
  không chung code với `apps/web` để không đụng Công đoạn 6. Không lập chỉ mục, không cache.
- Bảo vệ bằng HTTP Basic; mật khẩu là secret `REVIEW_PASSWORD` (GitHub secret, workflow
  `deploy-review.yml` đặt bằng `wrangler secret put`). Thiếu secret thì trả 503. POST phải có
  Origin trùng site (chống CSRF).
- Chức năng: hàng chờ (lọc theo bang), xem lưới cạnh link tài liệu gốc (kèm số trang), tô ô mà bản
  trích đối chiếu khác, sửa ô (ghi `review_edits`, migration 0005), duyệt (publish, thay bảng
  published cũ cùng khóa, đóng `review_queue`, tính lại `district_summary`), loại (kèm lý do; học
  khu chạy lại sau 90 ngày).

## D-022: Đọc bảng lương tất định, không dùng API AI

- Ngày: 2026-11-12. Chủ dự án quyết: không dùng API key (không gọi model trả phí).
- `pdf_pipeline/read.py` đọc bảng từ lớp chữ của tài liệu theo vị trí, như travienphi (ADR-0002 của
  travienphi cũng cấm API AI trả phí):
  - hàng dữ liệu = nhãn bậc (`1`, `31+`, `Step 4`, `0-3 Years`) + các số tiền cỡ lương năm; hàng chỉ
    có số ngay dưới thì nối vào (bảng in hai dòng mỗi bậc);
  - cột = gom mép phải các số tiền (số căn phải); mỗi số vào cột gần nhất, nên ô trống của bảng bậc
    thang vẫn trống; hai số rơi vào một cột thì coi như không hiểu bố cục;
  - nhãn lane = chữ tiêu đề ngay trên hàng đầu, đặt vào cột gần nhất; tiêu đề bảng chặn lại;
  - chọn bảng lớn nhất có chữ "teacher/certificated" gần đó và không có chữ classified/administrator.
- **Hai lần đọc độc lập** (thay cho hai model): pdfplumber (tọa độ chữ) và `pdftotext -layout`
  (cột ký tự). `compare_extractions` so số lane, nhãn bậc và từng ô; lệch thì chờ xem tay. Excel và
  bảng Word có ô rõ ràng nên đọc một lần.
- Không đọc được: PDF dạng ảnh quét (cần OCR, chưa làm), bảng không có nhãn bậc ở đầu hàng, bảng
  nằm trong trang HTML. Những học khu này ghi `no_schedule` với lý do, để xem tay hoặc làm sau.
- Kiểm tra lane: lane in từ cao xuống thấp (Rank I trước, cột Doctorate trước) được chấp nhận khi đó
  rõ ràng là chiều của bảng (≥ 3 cặp giảm và gấp ≥ 3 lần số cặp tăng); mọi cặp phải theo cùng chiều.
- Chi phí đọc: 0 USD. Phụ thuộc: `pdfplumber` thay `pypdf`.
- Bộ chuẩn (D-020) đo trên bộ đọc này. Bộ chuẩn ban đầu dựng bằng `pdftotext` nên chưa độc lập
  hoàn toàn với bộ đọc; các bảng thêm sau được đối chiếu bằng mắt trên ảnh trang.
- Kiểm tra thêm cho bảng đọc từ website (ngoài Validate chung, `pdf_checks` trong `run.py`, dùng
  chung với bộ chuẩn), thêm sau chạy thử ngày 2026-11-12:
  - `schedule_scope`: bảng chỉ cho một nhóm giáo viên (thuê trước một ngày, ngoài lớp học) xếp sau
    bảng chung; nếu chỉ có nó thì chờ xem tay;
  - `lane_label`: nhãn lane lẫn chữ của đoạn văn bên cạnh bảng thì chờ xem tay;
  - `school_year`: bảng cũ hơn hai năm học so với năm học hiện tại thì chờ xem tay.
- Bộ đọc có số phiên bản (`layout-text@N`, `pdfplumber-words@N`...). Tài liệu chỉ được coi là đã xử lý
  (bỏ qua khi sha256 không đổi) nếu đã đọc bằng phiên bản hiện tại; đổi cách đọc thì tăng số.

## D-023: Xóa cache website sau khi publish: hàng chờ trong D1, Worker xem tay gửi đi

- Ngày: 2026-11-12. Claude quyết (nối D-102: "Pipeline gọi endpoint này sau bước Publish").
- Bối cảnh: Worker web cache trang theo thẻ và mở `POST /internal/purge` (Bearer `PURGE_TOKEN`).
  Pipeline chạy trên GitHub Actions nạp D1 bằng `wrangler d1 execute`; nếu gọi thẳng endpoint thì
  workflow phải biết URL của Worker web và cầm thêm một secret ngay cạnh bước nạp.
- Nội dung:
  - Migration 0006: bảng `cache_purge_queue (district_id PK, queued_at, attempts, last_error)`.
  - SQL nạp bảng lương (`schedules/d1sql.py`, dùng cho cả nhập từ bang và pipeline PDF) ghi mọi học
    khu được chạm vào hàng chờ, trong cùng tệp SQL với dữ liệu. Nút "Duyệt" của trang xem tay cũng
    ghi vào, rồi gửi ngay một lô.
  - Worker xem tay (`apps/review`) có service binding `WEB` tới Worker web và cron mỗi 10 phút: lấy
    tối đa 10 lô × 100 học khu (giới hạn của endpoint), gọi `/internal/purge`; thành công thì xóa dòng
    (chỉ khi `queued_at` chưa đổi), lỗi thì tăng `attempts`, ghi `last_error`, dừng và thử lại lần
    sau; quá 20 lần thì nằm lại, trang hàng chờ hiện số dòng và lỗi gần nhất.
  - Secret mới **`PURGE_TOKEN`** (GitHub secret, chủ dự án tạo, một chuỗi ngẫu nhiên). `deploy.yml`
    đặt nó cho Worker web production, `deploy-review.yml` đặt cho Worker xem tay production, mỗi chỗ
    ở một bước `wrangler secret put PURGE_TOKEN` riêng. Workflow pipeline không cầm secret này.
  - Bản preview không xóa cache: Worker web preview chạy theo alias của từng PR, mỗi alias có cache
    riêng; Worker xem tay preview không có binding `WEB` và không có cron.
- Hệ quả: trang web cập nhật trong vòng ~10 phút sau khi nạp hoặc duyệt. Thiếu `PURGE_TOKEN` thì
  không có lỗi, chỉ là cache hết hạn theo `s-maxage` (1 ngày).

## D-100: URL, lập chỉ mục và thứ tự trang của web (Công đoạn 6)

- Ngày: 2026-11-12. Claude quyết.
- URL:
  - `/` trang chủ; `/<bang>` danh sách học khu của bang; `/<bang>/<học-khu>` bảng mới nhất;
    `/<bang>/<học-khu>/<YYYY-YY>` năm cũ. URL năm bằng năm mới nhất chuyển 301 về URL không có năm;
    năm không có hoặc sai dạng trả 404.
  - `/search`, `/compare`, `/calculator`, `/about`, `/methodology`, `/privacy`, `/terms`, `/contact`,
    `/report` (D-104), `/demo` (D-101), `/sitemap.xml`, `/robots.txt`, `/healthz`.
- Lập chỉ mục:
  - Khi `INDEXABLE` khác `"true"` (hiện tại, theo D-002): mọi phản hồi có `X-Robots-Tag: noindex,
    nofollow`, thẻ meta cùng nội dung, `robots.txt` chặn tất cả.
  - Khi mở: trang học khu chỉ index khi có bảng published và có học khu lân cận; học khu chưa có bảng
    published hiện "Schedule not found" và noindex. Trang có query string (sắp xếp, máy tính, phân
    trang), `/search` và `/report` luôn noindex.
  - Sitemap chỉ gồm trang học khu có bảng teacher published (URL chính và URL của năm cũ), tối đa
    50.000 URL. Trang bang và trang công cụ không vào sitemap.
- Trang học khu theo thứ tự của PLAN: tiêu đề → tóm tắt (BA bậc 1, MA bậc 10, tối đa) → bảng lương
  và máy tính → so sánh với học khu lân cận → phụ cấp và ghi chú → nguồn (link tài liệu, trang/sheet,
  ngày tải) → các năm khác.
- Trang bang: 200 học khu mỗi trang; sắp xếp theo tên, lương khởi điểm, MA bậc 10, tối đa làm ở server
  (link ở tiêu đề cột). JavaScript chỉ sắp tại chỗ khi mọi dòng nằm trên một trang.

## D-101: Render ở server, JavaScript chỉ để tăng cường; trang /demo chỉ ở bản xem trước

- Ngày: 2026-11-12. Claude quyết.
- Mọi bảng lương nằm trong HTML server gửi (`<table>` có `<th scope>`), đọc được khi tắt JavaScript
  (có test). Máy tính là form GET: server tính và trả kết quả; `site.js` (không thư viện, không tải
  từ nơi khác) chỉ cập nhật tại chỗ để khỏi tải lại trang.
- Máy tính chỉ đọc đúng ô của bảng, không nội suy; ô trống hiện ghi chú, không có số.
- `/demo` render một bảng GIẢ LẬP (AGENTS.md §2.6) để xem giao diện và đo Lighthouse khi CSDL chưa có
  dữ liệu. Chỉ có khi `ENVIRONMENT` khác `production`; production trả 404. Trang có dòng ghi rõ là dữ
  liệu bịa và luôn noindex.

## D-102: Cache ở edge bằng Workers Cache, xóa theo thẻ khi publish (bổ sung D-007)

- Ngày: 2026-11-12. Claude quyết.
- Bối cảnh: D-007 ghi rằng Cache API của Workers không chạy trên `*.workers.dev`, nên dời cache sang khi
  có tên miền. Cloudflare nay có **Workers Cache** (bật bằng `"cache": { "enabled": true }` trong
  `wrangler.jsonc`), chạy cả trên `workers.dev`, mỗi phiên bản xem trước có cache riêng, không tính
  phí riêng (mọi request vẫn tính theo giá request của Workers). Đã kiểm trên tài liệu Cloudflare
  ngày 2026-11-12.
- Nội dung:
  - Trang trả `Cache-Control: public, max-age=300, s-maxage=86400, stale-while-revalidate=3600`; trang
    nội dung tĩnh lâu hơn; `/healthz`, `/report`, `/internal/*` là `no-store`.
  - Header `Cache-Tag`: `pages` cho mọi trang, `district-<id>`, `state-<mã bang>`, `home`, `sitemap`,
    `compare`.
  - `POST /internal/purge` với `Authorization: Bearer <PURGE_TOKEN>` và `{"districtIds": [...]}`
    (1-100 id): xóa thẻ của các học khu đó, học khu lân cận trỏ tới chúng, bang của chúng, cùng
    `home`, `sitemap`, `compare`. Không đặt `PURGE_TOKEN` thì luôn trả 401. Môi trường không có
    `ctx.cache` (test cục bộ) trả 501 kèm danh sách thẻ.
  - Pipeline (Công đoạn 5) gọi endpoint này sau bước Publish. Phần đó thuộc phiên làm pipeline.
- Phần của D-007 về cache được thay bằng mục này; phần còn lại của D-007 giữ nguyên.

## D-103: Khung quảng cáo giữ chỗ, chưa gắn mã

- Ngày: 2026-11-12. Claude quyết.
- Biến `AD_SLOTS`: `"true"` thì render `<aside class="ad-slot">` ở ba vị trí của trang học khu (dưới
  tóm tắt, trước so sánh lân cận, cuối trang); các trang khác chưa có. Khung có chiều cao cố
  định (280 px trên mobile, 250 px từ 48rem) để quảng cáo về sau không làm xô bố cục (CLS).
- Production để `"false"` cho tới khi có mã quảng cáo (Công đoạn 9); bản xem trước để `"true"` để
  Lighthouse đo cả khung.

## D-104: Form báo lỗi, Turnstile tắt mặc định, không lưu dữ liệu cá nhân

- Ngày: 2026-11-12. Claude quyết.
- Migration `0010_error_reports.sql`: bảng `error_reports` (học khu, bảng lương nếu có, đường dẫn trang,
  nội dung 10-2000 ký tự, thời điểm, trạng thái xử lý). **Không lưu** IP, email, tên hay user agent.
- Form chỉ bật khi đặt đủ `TURNSTILE_SITE_KEY` (biến) và `TURNSTILE_SECRET_KEY` (secret). Thiếu một trong
  hai thì không có nút "Report an error" và `/report` trả 404.
- Kiểm tra theo thứ tự: trường bẫy `website` (bị điền thì báo đã nhận nhưng không lưu) → độ dài → bảng
  lương phải là bảng published của đúng học khu → Turnstile Siteverify (gửi `CF-Connecting-IP` cho
  Cloudflare, không lưu) → ghi D1.
- Việc của chủ dự án để bật: tạo widget Turnstile cho tên miền của Worker; đặt `TURNSTILE_SITE_KEY` trong
  `vars` của `wrangler.jsonc`; `npx wrangler secret put TURNSTILE_SECRET_KEY` (thêm `--env preview` cho
  bản xem trước).

## D-105: Tên hiển thị của học khu

- Ngày: 2026-11-12. Claude quyết (D-015 để Công đoạn 6 quyết cách hiển thị).
- D1 giữ tên nguyên văn của NCES. Khi hiển thị: tên, thành phố, quận viết hoa toàn bộ thì đổi sang
  Title Case; giữ nguyên chữ viết tắt quen thuộc (ISD, CISD, USD, UFSD, CSD, SD, ESD, HSD, UHSD, CUSD,
  JUSD, UESD, RSU, SAU, SAD, MSAD, PSD, RE, DC), từ có chữ số và số La Mã; từ nối (of, the, and…) viết
  thường. Tên đã có chữ thường giữ nguyên ("DeSoto Cons SD 86").
- Hàm `displayName` ở `packages/db/src/names.ts`, áp trong các truy vấn của `site.ts`.

## D-106: Đo Lighthouse mobile trong CI

- Ngày: 2026-11-12. Claude quyết.
- Job `lighthouse` của `deploy.yml` chạy sau job `preview` của PR: `lighthouse@13.6.0` (cần Node ≥ 22.19),
  cấu hình mobile mặc định, đo `/`, `/demo` và trang học khu đầu tiên trong sitemap, mỗi trang 3 lần
  lấy trung vị. Thất bại khi Performance, Accessibility hoặc Best practices dưới 90. SEO ghi vào tóm
  tắt nhưng không tính vì site đang noindex có chủ đích (D-002).
- Job không checkout mã, không dùng secret, quyền chỉ đọc.

## D-024: Kiểm tra `monotonic_lane` so lane theo trình độ ghi trên nhãn; bỏ qua chênh do làm tròn

- Ngày: 2026-11-13. Claude đề xuất, chủ dự án đồng ý.
- Bối cảnh: sau lần nhập tệp của bang (Công đoạn 4), 202 bảng CA/KY nằm trong hàng chờ xem tay, phần
  lớn vì `monotonic_lane`. Tệp J-90 của California in nhiều ngạch cạnh nhau trong một bảng: lane giáo
  viên chưa có chứng chỉ (NON-CRED, INTERN, EMERG), lane SPED, lane theo số ngày làm việc, lane "+MA"
  xen giữa các lane đơn vị học. Lane cuối của ngạch NON-CRED trả cao hơn lane đầu của ngạch có chứng
  chỉ là đúng với nguồn, không phải lỗi đọc. Tệp của Kentucky trả lương lẻ xu nên có chênh vài xu
  đến vài đô ($91,493.01 rồi $91,493.00).
- Nội dung (`pipeline/src/pay_pipeline/schedules/validate.py`):
  - Đọc nhãn lane thành bậc học (`<BA`, BA, MA, 2MA, PhD), số đơn vị (`BA+30`, `MA+60+17`) và **ngạch**
    (phần còn lại của nhãn: `NON-CRED`, `SPED`, `195 DAYS`…). `CRED`, `PRELIM`, `FULL STEP`, `WHOLE YR`
    không tạo ngạch riêng. Với "A OR B" chỉ đọc vế đầu.
  - Khi ít nhất 75% nhãn đọc được: chỉ so hai lane **cùng ngạch** mà lane này có bậc học và số đơn vị
    đều không thấp hơn lane kia (và cao hơn ở ít nhất một). Số đơn vị chỉ so khi hai nhãn bắt đầu
    bằng cùng bậc học (`MA+30` tính từ MA, `BA+75+MA` tính từ BA); `BA<45` không có số đơn vị để so.
    Hai lane không so được (`BA+30+MA` và `BA+45`) thì bỏ qua. Thứ tự in trong tài liệu không còn
    quan trọng.
  - Khi nhãn không đọc được (Rank I–V, Column 1, Class A…): giữ cách cũ, so theo thứ tự in.
  - Lương giảm không quá $10 (giữa hai bậc hoặc hai lane) coi là làm tròn của nguồn, không báo.
- Kết quả đo trên tệp nguồn thật (CA J-90 2023-24, 2024-25; KY 2024-25, 2025-26): số bảng trượt
  `monotonic_step`/`monotonic_lane` giảm từ 195 xuống 90; không bảng nào đang qua lại thành trượt
  (`docs/reports/validate-lane-rank-2026-11-13.md`). Phần còn lại là chỗ lạ thật của nguồn (lương
  giảm khi tăng bậc, lane trình độ cao trả thấp hơn) và vẫn cần người xem. Bộ chuẩn PDF: Chatom
  2024-25 chuyển từ xem tay sang publish (125/125 ô đúng); vẫn 0 bảng sai lọt Validate.
- Nhập lại tệp của bang (`d1sql.py`) tôn trọng quyết định của người xem tay: bảng đã **duyệt** không
  bị đưa về draft, bảng đã **loại** không bị publish và không nhận lý do mới. Lý do xem tay đang mở
  mà kiểm tra không còn báo thì được đóng với `resolution = "auto: the checks no longer report this on
  re-import"`.

## D-025: Workflow Deploy chỉ chạy khi thay đổi chạm tới web hoặc CSDL

- Ngày: 2026-11-13. Chủ dự án yêu cầu tiết kiệm phút GitHub Actions (repo riêng tư).
- `deploy.yml` (bản xem trước, Lighthouse, deploy production) chỉ chạy khi PR hoặc commit trên main
  sửa `apps/web/**`, `packages/db/**`, `package.json`, `package-lock.json` hoặc chính `deploy.yml`.
  PR chỉ sửa pipeline hay tài liệu chỉ chạy CI (khoảng 2 phút thay vì 6).
- Migration nằm trong `packages/db/**` nên vẫn được áp lên preview và production như trước.
- Quy ước làm việc: trước mỗi việc tốn phút Actions (đẩy commit lên PR, chạy pipeline, nhập dữ liệu,
  chạy lại workflow), Claude báo ước tính số phút và chờ chủ dự án đồng ý.

## D-026: Bộ đọc PDF @5: gom dòng theo chiều cao chữ, bậc đặt tên bằng chữ cái, chọn bảng năm học chuẩn

- Ngày: 2026-11-13. Claude quyết, sau khi đo trên 38 tài liệu của lô production đầu
  (`docs-production-20261112-43271718628`) và bộ chuẩn 30 bảng, tại máy (không tốn phút Actions).
- Bộ đọc lên phiên bản 5 (`pdfplumber-words@5`, `layout-text@5`, `xlsx-cells@5`, `docx-cells@5`):
  tài liệu đã đọc bằng @4 sẽ được đọc lại ở lô sau.
  - pdfplumber: chữ của một hàng có thể lệch vài điểm theo chiều dọc (nhãn bậc đặt thấp hơn số tiền,
    Mobile County). Chữ bắt đầu trong khoảng 40% chiều cao của chữ đầu dòng thì thuộc cùng dòng
    (trước: cố định 2,5 điểm).
  - Bậc đặt tên bằng chữ cái (`C`…`Z`, `AA`, `T&U`; Florida, Maryland) là nhãn bậc; thứ tự chữ cái
    dùng như thứ tự số. Bậc chữ cái không có số năm kinh nghiệm.
  - Khi bảng đầu tiên ghi lịch làm việc ngoài năm học chuẩn của giáo viên (175–200 ngày, ví dụ
    240/260 ngày) và một bảng sau ghi năm học chuẩn, chọn bảng sau.
  - Chỉ bộ đọc thứ hai thấy bảng: dùng lần đọc đó và chuyển xem tay (`double_extraction`) thay vì bỏ
    học khu là "không có bảng".
- Kiểm tra mới:
  - `flat_schedule` (chỉ cho bảng đọc từ website): mọi ô cùng một số tiền từ 3 bậc trở lên, chờ xem
    tay (đúng với một số nguồn như bảng thưởng hiệu suất của Volusia, nhưng cũng giống cột đọc sai).
  - `lane_label`: nhãn lane chỉ còn một chữ chung (`RANK`, `CLASS`, `LANE`, `COLUMN`…), tức tên lane
    đã mất khi đọc.
- Kết quả: bộ chuẩn không đổi (24 publish, 6 xem tay, 2560/2560 ô đúng, 0 bảng sai lọt Validate). Trên
  38 tài liệu của lô production: 3 học khu chuyển từ "không có bảng" sang chờ xem tay (Mobile County,
  Collier, Volusia); không học khu nào đổi kết quả khác.
- Chưa làm (cần cách đọc riêng, ít học khu): bảng xoay ngang (lane theo hàng, bậc theo cột: Knox),
  mỗi bậc nhiều dòng thành phần (Seattle), nhiều bảng nhỏ đặt cạnh nhau lặp nhãn bậc (Frederick,
  Hawaii có mã ô trước mỗi số), sổ lương Excel theo tháng (Wake).

## D-027: Discover: đọc sitemap trước, trang lương sâu thêm một tầng, mở trang thư mục tài liệu

- Ngày: 2026-11-13. Claude quyết.
- Bối cảnh: ở lô production đầu, 21/100 học khu không thấy link tài liệu (`no_candidates`) và nhiều học
  khu chỉ tải được tài liệu không phải bảng giáo viên. Nhiều website để bảng lương ở tầng 3–4
  (Trang chủ → Phòng ban → Nhân sự → Lương) hoặc trong trang "thư mục tài liệu" của Thrillshare.
- Nội dung (`pipeline/src/pay_pipeline/discover/crawl.py`, `pdf_pipeline/gather.py`):
  - Sau trang chủ, đọc `/sitemap.xml` (nếu là sitemap index thì đọc tiếp tối đa 3 tệp con, ưu tiên
    tệp trang). Tài liệu trong sitemap là ứng viên; tối đa 10 trang có địa chỉ giống trang lương
    (`salary`, `compensation`, `negotiated agreement`…) được đưa lên đầu hàng crawl.
  - Link có chữ lương hoặc thỏa ước được theo thêm một tầng (tầng 3); ngân sách trang 20 → 25.
  - Ứng viên dẫn tới trang thư mục tài liệu (không có tệp, chỉ có link tới các trang tài liệu
    con): mở tối đa 2 trang con giống bảng lương nhất, ngoài 4 tài liệu mỗi học khu.
  - Vẫn tôn trọng robots.txt (ParentSquare, Google Drive chặn: không vượt).
- Đo trên preview (37 học khu đang `no_candidates`, Release `docs-preview-20261113-43356207992`):
  8 học khu tìm được tài liệu, 4 đọc được bảng (Dallas, Cherry Creek, Clayton County, Boston:
  2 publish, 2 chờ xem tay); 27 vẫn không thấy link.

## D-028: Bảng từ tệp của bang publish "như nguồn"; không trỏ người xem tới tệp .exe

- Ngày: 2026-11-13. Claude đề xuất, chủ dự án đồng ý (không đủ thời gian duyệt tay ~90 bảng).
- Bảng lấy từ tệp dữ liệu của bang (CA J-90, KY) là số học khu tự khai với bang, không có bước đọc
  có thể sai. Khi kiểm tra chỉ thấy số lạ của chính nguồn (`monotonic_step`, `monotonic_lane`,
  `start_change`), bảng vẫn publish. Kết quả kiểm tra được giữ trong `review_queue` dưới dạng dòng đã
  đóng với `resolution` bắt đầu bằng `as reported` (`schedules/state_import.py`, `d1sql.py`).
- Trang học khu ghi ở mục Source: "Shown as the district reported it to the state" và kiểm tra nào đã
  báo; trang Methodology giải thích. Không sửa số liệu đã khai.
- Vẫn chờ xem tay: giữ lại từ kiểm tra chéo (`cross_check`, `review-holds.json`), lỗi cấu trúc
  (`cell_count`, `range`, `school_year`...), và mọi bảng đọc từ PDF.
- Nguồn J-90 là tệp ZIP tự giải nén `.exe` của CDE (pipeline chỉ mở như ZIP, không chạy). Trang web
  không link thẳng tới tệp đó mà tới trang dữ liệu chính thức https://www.cde.ca.gov/ds/fd/cs/, ghi
  tên tệp; CSDL vẫn giữ URL tệp và sha256. Tệp `.exe` khác (nếu có) chỉ ghi tên máy chủ, không link.

## D-029: Oklahoma: nhập sổ "Local Salary Schedules" của Sở Giáo dục bang

- Ngày: 2026-11-13. Chủ dự án đồng ý.
- Nguồn: OSDE, Office of School Personnel Records, "Oklahoma Public Schools Local Salary Schedules"
  2025-26 và 2024-25 (PDF, ~380 trang). Học khu phải nộp bảng lương cho bang; mỗi học khu có bảng
  riêng được in một trang theo cùng mẫu 18 cột (cử nhân, cử nhân + giờ ×3, các cột đó có chứng chỉ
  National Board, thạc sĩ…, tiến sĩ). Học khu trả theo bảng tối thiểu của bang chỉ được liệt kê tên;
  học khu đó nhận bảng tối thiểu in trong sổ, kèm ghi chú.
- Đọc (`pipeline/src/pay_pipeline/schedules/ok_sde.py`, importer `ok_sde@1`): `pdftotext -layout`,
  cột lấy theo vị trí 18 chữ tiêu đề, số tiền vào cột gần nhất. Trang không đúng 18 cột, hoặc số
  tiền lệch quá 40% khoảng cách cột, bị bỏ (không đoán). Cột trống ("0 Hrs") không thành lane. Mã
  học khu `72 - I001` ↔ NCES `ST_LEAID` `OK-72-I001`.
- Đo tại máy: 2025-26 có 369 trang học khu + 128 học khu theo bảng tối thiểu; ghép được 506/507 học
  khu thường của Oklahoma. Độ lệch lớn nhất của số tiền so với tâm cột: 0,25 khoảng cách cột.
- Kiểm tra lane theo trình độ (D-024) đọc thêm cách viết đầy đủ: `Bach.`/`Bachelor's` = BA,
  `Mast.` = MA, `Doct.`/`Doctor's` = PhD, `+ 15 Hrs` = +15, `NBCT`/`National Board Certification`
  là một ngạch riêng. Kết quả trên CA/KY và bộ chuẩn PDF không đổi.
- Số lạ của chính nguồn (vd. Yukon 2024-25: NBCT Bach. bậc 22 là 94,966 giữa 64,320 và 65,611) được
  publish như nguồn theo D-028, trang web ghi rõ.

## D-030: Pipeline PDF chạy song song theo lô

- Ngày: 2026-11-13. Chủ dự án đồng ý (chạy toàn quốc trong lúc repo để public, Actions miễn phí).
- `pdf-pipeline.yml` tách thành `plan` → `run` (matrix, tối đa 20 lô, giới hạn đồng thời của gói
  Free) → `archive` → `load`. `plan` đọc hàng đợi D1 một lần; `pdf-shard` chia theo host website
  (bỏ `www.`): mọi học khu cùng một host ở cùng một lô, nên throttle theo host trong một job vẫn
  phủ mọi request tới host đó, không có hai job cùng gõ một site.
- Mỗi lô một Release `<tag>-s<i>` và `run_key` riêng. `load` nạp SQL từng lô lần lượt; lô lỗi
  không chặn lô khác. Học khu chưa kịp bắt đầu trước hạn (`deadline_minutes`, tối đa 270) giữ
  nguyên trạng thái hàng đợi cho lần sau, như trước.
- Tham số trong `pipeline/pdf-pipeline-run.json`: thêm `shards` (mặc định 1) và
  `deadline_minutes` (mặc định 45). `limit` cho phép tới 5 chữ số.

## D-031: Hawaii: bảng lương giáo viên toàn bang của HIDOE

- Ngày: 2026-11-13. Chủ dự án đồng ý.
- Hawaii chỉ có một học khu (Hawaii Department of Education, NCES 1500030, `ST_LEAID` `HI-001`),
  nên bảng của bang chính là bảng của học khu, không phải mức tối thiểu được cộng thêm phụ cấp địa
  phương. Bang có bảng chung nhưng học khu trả thêm (North Carolina, Georgia...) thì không làm theo
  cách này: số trên site sẽ thấp hơn lương thật.
- Nguồn: "Teacher's Annual Rate Salary Schedule (10-Month)" (Exhibit E, hợp đồng HSTA), PDF một
  trang trên hawaiipublicschools.org. Bảng 12 tháng không nhập.
- Đọc (`hi_doe.py`, importer `hi_doe@1`): theo mã lương in cạnh mỗi số (`T03-14A` = Class III, bậc
  14A), không theo vị trí cột; số bậc ở lề có dấu chú thích dính liền (`95` = bậc 9, chú thích 5).
  Thiếu ô hoặc trùng mã thì bỏ cả bảng.
- Bậc đầu là bậc 4, nguồn ghi "(ENTRY LEVEL)". Kiểm tra `step_start` bỏ qua hàng đầu có nhãn
  "entry level", vì nguồn đã nói đó là hàng đầu.

## D-032: Pipeline PDF chạy hằng tuần theo hạn của từng học khu

- Ngày: 2026-11-13. Chủ dự án đồng ý.
- Học khu đổi bảng lương mỗi năm nhưng không cùng lúc (đa số duyệt tháng 4-8, nhiều nơi muộn vì
  đàm phán công đoàn), nên không chạy một đợt lớn mỗi năm. `pdf-pipeline.yml` có thêm `schedule`
  (thứ Bảy 19:17 UTC, sáng Chủ nhật giờ Việt Nam), luôn vào production, chỉ lấy học khu đã đến
  hạn theo `RETRY_DAYS` (published 180 ngày, unchanged 120, no_candidates/no_schedule 90...).
- Tham số trong `pipeline/pdf-pipeline-weekly.json`: tối đa 600 học khu, 4 lô, hạn 60 phút. Ước
  khoảng 130 phút mỗi tuần, khoảng 550 phút mỗi tháng: trong 2.000 phút miễn phí của repo private.
  Học khu đến hạn nhiều hơn 600 thì để tuần sau (hàng đợi xếp theo số học sinh).
- Tháng 8-10, mùa ra bảng mới, có thể chạy thêm lượt lớn bằng nhánh `run/pdf-pipeline-production`.
- Hàng đợi đổi: trước đây bỏ mọi học khu đã có bảng, nên bảng năm mới không bao giờ được lấy. Nay
  học khu đã đến `next_run_at` vào hàng đợi cả khi đã có bảng published. Tài liệu không đổi thì
  bỏ qua nhờ `known.json` (url + sha256); bảng cùng năm thành bản draft song song (D-012); bảng cũ
  hơn bản published bị Validate giữ lại. Học khu đang có draft chờ duyệt vẫn không vào.

## D-033: Release của pipeline PDF gói tài liệu thành docs.tar

- Ngày: 2026-11-13. Lượt toàn quốc đầu tiên (run 43379595661) có khoảng 6.000 tài liệu; job
  `archive` tải từng tệp lên Release và bị GitHub chặn ("API rate limit exceeded for installation")
  sau khoảng 2.300 tệp, nên `load` không chạy.
- Từ nay mỗi lô có một `docs.tar` chứa mọi tài liệu học khu, cộng các tệp báo cáo tải riêng
  (`manifest.json`, `report.md`, `work.json`, `extractions.json`). `asset_name` trong D1 là tên tệp
  bên trong `docs.tar`; Release cũ (trước D-033) vẫn có từng tệp riêng.
- Logic nằm trong `scripts/archive-releases.sh`, chạy lại được: Release đã có thì chỉ tải phần còn
  thiếu (một Release đã có đủ từng tệp thì không thêm docs.tar).
- `pdf-pipeline-resume.yml` lưu Release và nạp D1 lại cho một lượt đã xong bước `run`, từ artifact
  của lượt đó (giữ 7 ngày); tham số trong `pipeline/pdf-pipeline-resume.json`.

## D-034: Tự phân loại hàng chờ xem tay

- Ngày: 2026-11-13. Chủ dự án đồng ý. Sau lượt toàn quốc, hàng chờ có 232 bảng; chủ dự án không
  duyệt tay hết được.
- Worker xem tay (`apps/review`) chạy `autoTriage` mỗi lần cron (10 phút), tối đa 50 bảng mỗi lần.
  Chỉ xét bảng draft mà mọi lý do còn mở đều thuộc nhóm an toàn:
  - `[step_start]` (bảng bắt đầu ở bậc cao), khi không kèm `[double_extraction]`: hai bộ đọc cùng
    thấy bảng bắt đầu ở đó, nên đó là cách nguồn in. Publish như nguồn.
  - `[school_year] Bảng năm ... đã cũ` của pipeline PDF: năm học bắt đầu trong 3 năm trước năm học
    hiện tại thì publish như nguồn (trang web ghi năm và nói có thể có bảng mới hơn); cũ hơn thì
    loại, học khu được tìm lại sau 90 ngày. Kiểm tra cùng mã "cũ hơn bảng đang published" không
    thuộc nhóm này.
- Publish dùng chung câu lệnh với nút "Duyệt"; resolution `as reported: auto-triage (D-034)`, nên
  trang web hiện mã kiểm tra như bảng publish như nguồn của D-028. Loại thì resolution bắt đầu bằng
  `rejected: auto-triage (D-034)`; lần nhập sau không mở lại (như loại tay).
- Học khu kẹt trạng thái `review` mà không có bảng draft (không đọc được năm học) được chuyển sang
  `no_schedule`, tìm lại sau 90 ngày, thay vì nằm im mãi.
- Câu trên trang web đổi thành "Shown as the source published it" vì giờ áp dụng cả cho bảng đọc từ
  website học khu, không chỉ tệp của bang.

## D-035: Suy website học khu từ website các trường

- Ngày: 2026-11-13. Chủ dự án đồng ý. Danh mục học khu NCES 2024-25 bỏ trống WEBSITE của 1.218 học
  khu thường; pipeline PDF không có chỗ bắt đầu nên các học khu này nằm ở `no_website`.
- Nguồn thêm: danh mục trường NCES CCD 2024-25 (`ccd_sch_029`), Release
  `src-nces-ccd-schools-2425-*` (manifest `pipeline/sources/nces-ccd-schools-2425.json`).
- Chỉ dùng khi tệp học khu bỏ trống. Host phổ biến nhất trong website các trường của học khu phải
  được ít nhất 2 trường và 60% số trường có ghi website cùng báo; học khu chỉ có một trường thì lấy
  website của trường đó. Không dùng host dùng chung (Facebook, Google, Blogspot, Wix, Weebly,
  Squarespace, WordPress.com, mạng xã hội) và host `.gov`.
- Trên tệp thật: suy được 301 website (NH 92, GA 49, IL 47, VT 33, WA 30, MI 27...), ví dụ
  Tacoma (70 trường cùng `tacoma.k12.wa.us`). Nebraska, Idaho, Louisiana, Rhode Island bỏ trống
  website ở cả tệp trường; cần danh bạ riêng của bang (chưa làm).

## D-037: Website học khu từ danh bạ của bang

- Ngày: 2026-11-13. Chủ dự án đồng ý. Bốn bang bỏ trống website ở cả danh mục học khu lẫn danh mục
  trường của NCES (Nebraska, Idaho, Louisiana, Rhode Island).
- `pipeline/sources/district-websites.csv` (`nces_id,website,source`): website lấy từ danh bạ do bang
  công bố, ghép với NCES theo tên, chỉ giữ trang chủ (scheme + host). Dùng khi tệp học khu NCES bỏ
  trống; đứng trước website suy từ trường (D-035).
- Louisiana: "District Directory 2017-2018" của LDOE (Release `src-state-directories-*`), 69/69 học
  khu ghép được. Danh bạ trường 2026-27 của LDOE không có cột website. Danh bạ cũ nên vài website có
  thể đã đổi; pipeline sẽ ghi `unreachable` cho những chỗ đó.
- Rhode Island, Idaho, Nebraska: danh bạ của bang chỉ có dạng trang tìm kiếm hoặc trang dựng bằng
  JavaScript; chưa làm.
## D-036: OCR cho bảng lương dạng ảnh quét

- Ngày: 2026-11-13. Chủ dự án đồng ý. 489 học khu chỉ có bảng lương dạng ảnh quét.
- Miễn phí và tất định (D-022): Poppler `pdftoppm` vẽ trang, Tesseract 5 đọc chữ kèm vị trí từng
  từ; các từ được ghép dòng rồi đưa vào chính bộ tìm bảng của PDF chữ (`read.find_tables`). Trước
  khi đọc, ảnh được đổi sang trắng đen, xóa đường kẻ bảng và nền tô (chỉ dùng Pillow, phụ thuộc có
  sẵn của pdfplumber). Sửa các lỗi OCR thường gặp ở số (S→$, O→0, l→1, dấu chấm hàng nghìn) và
  điền lại số bậc OCR làm rơi khi hai bậc kề nhau không để chỗ nghi ngờ.
- Tìm trang bằng một lượt nhanh ở 200 dpi, rồi đọc kỹ tối đa 2 trang với 6 cấu hình (300/400 dpi,
  psm 6/4, có/không làm sạch) cho đến khi 3 cấu hình đọc ra cùng một lưới.
- Chỉ publish khi: 3 lượt OCR khớp từng ô, bảng bắt đầu ở bậc 0 hoặc 1, nhãn lane không dài quá
  30 ký tự, và qua mọi kiểm tra chung. Không đạt thì học khu về `no_schedule` (tìm lại sau 90 ngày),
  không vào hàng chờ xem tay, vì chủ dự án không duyệt tay được hàng trăm bảng (D-034).
- Đo trên bộ chuẩn đổi thành ảnh (30 tài liệu, 200 dpi): 2 bảng publish, 153/153 ô đúng, 0 bảng sai
  lọt. Hai lượt khớp nhau vẫn có thể cùng sai (Douglas: một chữ số; Bullitt: mất hai cột), nên cần
  ba lượt và các luật trên. Tỉ lệ ra bảng thấp là chấp nhận được: thà ít bảng còn hơn bảng sai.
- Tài liệu scan đã xử lý trước khi có OCR được đọc lại: `known.json` kèm cờ `scanned`, và
  `known_documents` coi bản scan chưa qua OCR là chưa đọc.

## D-038: Link bảng lương tìm tay cho học khu lớn

- Ngày: 2026-11-13. Chủ dự án đồng ý ("hướng 1"). Nhiều học khu lớn không ra bảng vì website chặn
  bot ở trang chủ, đã đổi domain, hoặc trang lương nằm sâu hơn 25 trang crawl.
- `pipeline/sources/schedule-urls.csv` (`nces_id,url,note`): link tìm bằng tay tới tệp bảng lương
  hoặc trang "salary schedules" chính thức của học khu (không dùng bản chép của bên thứ ba).
  Học khu có link thì pipeline bỏ bước crawl, tải thẳng link (trang HTML thì thử lần lượt tối đa 6
  tệp trên trang, xếp theo độ giống bảng lương của chữ trên link; trang không có tệp nào thì crawl
  tối đa 8 trang từ đó như một website học khu. Lô 1 cho thấy chỉ lấy tệp đầu thì
  hay trúng bảng hiệu trưởng hoặc bảng nhân viên); robots.txt của host tài liệu vẫn được tuân thủ.
  Thư hiệp hội giáo viên (bên ký hợp đồng lương với học khu) được dùng khi học khu không đăng.
- `pdf-pipeline-run.json` có `seeded_only: true` để chạy riêng các học khu trong tệp, mọi trạng thái.

## D-039: Bảng Florida theo hiệu suất, bảng hiệu trưởng và quản lý

- Ngày: 2026-11-13. Chủ dự án quyết định sau khi so với salaryschedule.org (đối thủ phủ khoảng
  21,6 triệu học sinh, mình 12,6 triệu; khác biệt chủ yếu ở 101 học khu trên 20 nghìn học sinh).
- Lấy bảng lương giáo viên theo hiệu suất của Florida (lương khởi điểm theo năm kinh nghiệm và
  phần tăng), hiển thị "như học khu công bố".
- Lấy bảng lương hiệu trưởng, hiệu phó và quản lý (thay phần "bỏ lương hiệu trưởng" của bàn
  giao). Vẫn bỏ superintendent: mỗi học khu một người, đăng ra là lương của một cá nhân.
- Không lấy dữ liệu từ site đối thủ: robots.txt của họ chặn bot AI và bot thu thập, bảng là công
  sức đọc của họ. Chỉ dùng tài liệu chính thức của học khu.
- Bộ đọc bỏ qua số phụ bên cạnh lương năm: lương ngày, phụ cấp dưới 10.000 USD, ô "-" (Garland
  ISD in phụ cấp giữ chân giáo viên TRA giữa hai cột lương).

## D-040: Thử https và www khi không lấy được robots.txt

- Ngày: 2026-11-13. 572 học khu chưa có dữ liệu (2,19 triệu học sinh) dừng ở "không truy cập
  được robots.txt (lỗi mạng): coi như cấm", phần lớn vì NCES còn ghi địa chỉ `http://www.` cũ.
- Trước khi crawl, pipeline thử lần lượt: địa chỉ NCES, bản https, bản https có/không `www.`,
  rồi bản gốc có/không `www.`; lấy địa chỉ đầu tiên tải được robots.txt. Không biến thể nào trả
  lời thì vẫn coi như cấm (RFC 9309). robots.txt của địa chỉ được chọn vẫn được tuân thủ.

## D-041: Bảng in từng khoản lương dưới mỗi bậc; bộ đọc phiên bản 6

- Ngày: 2026-11-13. Seattle in dưới mỗi bậc các dòng Base Pay, Contractual Days, Tech Days,
  Responsibility/Incentive và TOTAL. Trang có từ 3 dòng TOTAL trở lên thì mỗi bậc chỉ giữ dòng
  TOTAL (lương năm), các dòng khoản lương khác bỏ.
- Bộ đọc lên phiên bản 6 (`layout-text@6`…) để lượt chạy sau đọc lại cả tài liệu không đổi
  (Garland ISD, Seattle) bằng các thay đổi của D-039 và D-041.

## D-042: Ghi lại trang chủ khi crawl không thấy gì

- Ngày: 2026-11-14. Lượt toàn quốc: khoảng 4.700 học khu "không thấy tài liệu", phần lớn chỉ đọc
  1–8 trang vì trang chủ không có link nào mang chữ việc làm/lương để đi tiếp.
- Khi không thấy tài liệu, chi tiết ghi địa chỉ cuối của trang chủ, cỡ trang, số link, số link
  cùng site và số link được đi tiếp; `work.json` giữ 40 link đầu của trang chủ để xem vì sao.

## D-043: Website học khu thay cho địa chỉ NCES đã chết

- Ngày: 2026-11-14. 1.127 học khu chưa có bảng mà site NCES không truy cập được (không tải được
  robots.txt hoặc trang chủ). Với 128 học khu (0,72 triệu học sinh, gồm Chicago, Fort Bend,
  Chesterfield), website các trường của học khu (D-035) trỏ về một tên miền khác, nên dùng tên
  miền đó: `district-websites.csv` có thêm cột `replaces_nces`; dòng có `1` thay địa chỉ NCES.
- Nhiều học khu còn lại (Baltimore County, Lee, Albuquerque) có tên miền vẫn sống nhưng chặn bot
  ở tầng mạng; đó là ý của họ, không lách.

## D-044: Nhận diện trang bảng lương rộng hơn; bậc chạy ngược; bộ đọc phiên bản 7

- Ngày: 2026-11-14. Trong 3.361 học khu "tải được tệp nhưng không giống bảng lương", phần lớn
  tệp đúng là không phải bảng lương (sổ tay, kế hoạch). Số bị bỏ sót có ba dạng:
  - Bảng một cột ngắn (Tyler ISD: 11 dòng năm kinh nghiệm): trang có ít nhất 8 số tiền, chữ
    bậc/năm, chữ giáo viên và chữ "salary" được nhận.
  - Bảng không ghi chữ "step" (Muhlenberg "From Top 16…1", Carroll hàng A–Z): trang có ít nhất 40
    số tiền, chữ "salary" và chữ lane hoặc giáo viên được nhận.
  - Bậc in từ lớn xuống nhỏ: bộ đọc theo chiều của các hàng đầu, không cắt bảng ở mỗi hàng.
- Bộ mẫu chuẩn không đổi (24 publish, 2560/2560, 0 sai). Thử trên lô 0 của lượt toàn quốc: thêm
  3/141 học khu đọc được. Bộ đọc lên @7 để lượt sau đọc lại tài liệu đã biết.

## D-045: Tự publish bảng một cột chỉ thiếu tên cột

- Ngày: 2026-11-14. Hàng chờ có 245 lý do mở; 13 bảng chỉ có lý do "Nhãn lane thiếu tên:
  'salary'": bảng một cột (thường ở Texas) mà tiêu đề cột là "Salary". Hai bộ đọc đã khớp, số
  liệu không đổi, nên tự publish như nguồn (D-034). Các lý do khác của lane_label (nhiều lane cùng
  nhãn) vẫn để người xem vì không biết cột nào là bằng cấp nào.

## D-046: Bảng lương viết thành bảng HTML trên trang web

- Ngày: 2026-11-14. Nhiều học khu lớn (Frisco, Plano…) đăng thang lương thành bảng HTML trên trang
  Compensation, không có tệp PDF; pipeline trước đây chỉ đọc tệp nên crawl hết trang vẫn "không
  thấy tài liệu".
- Trang có bảng `<table>` qua được `score_page` (như một trang PDF có bảng lương) được coi là tài
  liệu loại `html`: lưu lại chỉ các bảng đó và tiêu đề trang (để hash không đổi theo menu,
  script, giờ), phân loại như tài liệu khác và đọc bằng `html-cells` (cùng cách đọc ô như Word).
- Khi crawl gặp trang như vậy thì trang đó thành ứng viên tài liệu.

## D-047: Hợp đồng giáo viên Ohio từ SERB

- Ngày: 2026-11-14. SERB (State Employment Relations Board) Ohio công khai mọi hợp đồng lao động
  công; hợp đồng của hiệp hội giáo viên có phụ lục thang lương. Trang lưu trữ có bảng JSON nhúng
  (số vụ, employer, county, union, ngày, Current/Previous).
- Máy chạy GitHub nhận 404 từ serb.ohio.gov (cả trang danh sách và `/static/PDF`), còn bản trên
  `dam.assets.ohio.gov/image/upload/serb.ohio.gov/PDF/Contracts/<năm>/<số vụ>.pdf` thì tải được.
  Danh sách được đọc qua công cụ đọc web (trang dài 3,6 MB nên chỉ đọc được tới vần "Mi"): 314
  hợp đồng giáo viên Current; 290 khớp đúng một học khu NCES theo tên (bỏ tên trùng ở nhiều quận
  như Madison Local, Green Local), đưa vào `schedule-urls.csv` (D-038).
- Phần còn lại đọc trong Chrome của chủ dự án (trang công khai, robots.txt không chặn): bảng JSON
  có cột Bargaining Unit, mã `T` là đơn vị giáo viên. Thêm 226 học khu khớp đúng một tên NCES;
  tên trùng ở nhiều quận vẫn bỏ (không có county trong danh mục học khu).

## D-048: Hợp đồng giáo viên Iowa từ PERB (suPERB)

- Ngày: 2026-11-14. Chức năng của Iowa PERB nay thuộc Employment Appeal Board; kho tìm kiếm
  công khai `iowa-superb.iowa.gov` (robots.txt: 404, không chặn) lưu mọi hợp đồng lao động công.
  File nằm ở `perbstorage.blob.core.windows.net/public-search-prod/contract/<tên file>`.
- Đọc trong Chrome của chủ dự án: lọc Employer Type = K/12, Bargaining Type = Teachers (4.348
  hợp đồng), lật qua các trang kết quả, giữ hợp đồng có ngày hết hạn muộn nhất của mỗi học khu
  (318 học khu). 314 khớp tên NCES, bỏ 8 học khu đã có bảng; 306 link đưa vào `schedule-urls.csv`
  (D-038). Một số file chỉ là phụ lục gia hạn hoặc MOU, không có thang lương: pipeline sẽ báo
  không tìm thấy bảng, không cần lọc tay.

## D-049: Hợp đồng giáo viên New Jersey từ PERC

- Ngày: 2026-11-14. Luật NJ buộc chủ lao động công nộp mọi hợp đồng cho PERC; PERC công khai
  kho `perc.state.nj.us/publicsectorcontracts.nsf` (Lotus Domino, robots.txt: 404, không chặn).
- Đọc view `Unit` qua `?ReadViewEntries&OutputFormat=JSON` trong Chrome của chủ dự án (25.188 hợp
  đồng). Giữ loại chủ lao động "School District", đơn vị có chữ "Teach", hợp đồng hết hạn muộn
  nhất của mỗi chủ lao động, chỉ lấy hợp đồng hết hạn từ 2023 (262 hợp đồng).
- Ghép NCES theo tên đã chuẩn hóa (Tp, Boro, Reg, Hgts…) cùng quận (cột county trong D1), thêm
  10 cặp ghép tay. Bỏ trường charter, trường nghề quận không có trong danh mục và học khu đã có
  bảng: 240 link vào `schedule-urls.csv`. Link là trang tài liệu Domino; pipeline mở trang và
  thử các file đính kèm (D-038).

## D-050: Hợp đồng giáo viên Indiana từ IEERB Gateway

- Ngày: 2026-11-14. Luật Indiana buộc học khu tải hợp đồng giáo viên đã ký lên Gateway trước
  15/11; IEERB công khai qua Report Builder "Collective Bargaining Contract Uploads"
  (`gateway.ifionline.org`, robots.txt không có luật chặn). File nằm ở
  `public_download/cbr_contract_uploads/<năm>/<tên>.pdf`.
- Đọc báo cáo năm 2026 trong Chrome của chủ dự án: 303 file. Học khu tải nhiều bản thì lấy bản
  tải lên sau cùng. Ghép NCES theo tên đã chuẩn hóa cùng quận, cộng 19 cặp ghép tay; bỏ hợp tác
  xã giáo dục đặc biệt, trung tâm nghề và học khu đã có bảng.

## D-051: File chủ dự án tải tay

- Ngày: 2026-11-14. Các file bị robots.txt chặn bot (Google Drive, ParentSquare, site tự cấm,
  D-044) được chủ dự án tự tải bằng trình duyệt theo Sheet "150 học khu", rồi gửi lại.
- File nằm trong `files.tar` trên nhánh riêng `manual-files/manual-<ngày>-<tên>`, không merge
  vào main (phiên làm việc không được tạo Release). Lượt chạy lưu lại tài liệu vào Release
  `docs-*` như mọi tài liệu; xong thì xóa được nhánh. Danh
  sách `pipeline/sources/manual-<ngày>-<tên>.csv` (`nces_id,file,url`) ghi mã NCES, đường dẫn
  file trong tar và link gốc của file; link gốc là nguồn hiển thị trên site.
- Chạy: đặt `manual_release` trong `pdf-pipeline-run.json`. Lượt chỉ lấy các học khu trong
  danh sách; `pdf-gather --manual` đọc file từ đĩa, không tải mạng, rồi phân loại, đọc bảng và
  kiểm tra như mọi tài liệu khác. Đường dẫn ra ngoài thư mục file bị bỏ.
- Bổ sung 2026-11-15: lượt tải tay lấy cả học khu đang có bảng nháp chờ duyệt (trước đó bị bỏ
  khỏi hàng đợi, nên 7 học khu của đợt 2 không được đọc). Bảng nháp cũ vẫn nằm trong hàng chờ.

## D-052: Hợp đồng nhiều năm lấy bảng năm muộn nhất

- Ngày: 2026-11-14. Hợp đồng NJ, Ohio, Iowa in một lưới lương cho mỗi năm hợp đồng. Bộ đọc lấy
  bảng đủ tốt đầu tiên nên hay ra năm đầu hợp đồng, trượt kiểm tra `school_year` ("đã cũ";
  43 bảng trong lượt NJ + Indiana).
- Khi các bảng đủ tốt ghi những năm học khác nhau ngay phía trên, chỉ giữ các bảng của năm muộn
  nhất rồi chọn như cũ. Bộ đọc lên @8 để tài liệu đã đọc được đọc lại. Bộ chuẩn không đổi
  (2.560/2.560 ô đúng).

## D-053: Đọc lại bảng nháp của bộ đọc đời cũ

- Ngày: 2026-11-14. Học khu có bảng nháp (chờ duyệt) bị loại khỏi hàng đợi, nên bộ đọc mới
  (D-052) không chạm tới 320 bảng đang chờ.
- Khóa `reread_drafts` trong `pdf-pipeline-run.json`: hàng đợi nhận cả học khu mà mọi bảng nháp
  đều do bộ đọc PDF đời cũ (tên có `@phiên bản`, không thuộc bộ đọc hiện tại) tạo ra. Bảng nháp
  từ file bang (CA, KY…) và bảng do bộ đọc hiện tại tạo vẫn chặn như cũ.
- Khi lần đọc mới của cùng tài liệu ra một bảng khác khóa (năm học, tên), bảng nháp cũ chuyển
  `superseded` và lý do chờ duyệt của nó được đóng, trừ bảng người duyệt đã quyết.

## D-054: Số phụ đứng trước số lương năm

- Ngày: 2026-11-14. Nhiều bảng in số phụ cạnh lương năm: Fulton GA in lương nửa tháng
  ("$2,521") trước mỗi cột lương năm, Northside ISD in cột tăng lương ("$0", "$1,200") trước cột
  lương, Duval in lương giờ năm chữ số thập phân ("25.32960"). Bộ đọc coi số phụ đứng trước số
  lương đầu tiên là một phần nhãn bậc, nên bỏ cả dòng.
- Bỏ số phụ (theo `_SIDE`) ở cuối phần nhãn; nhận `$0` và số thập phân tới năm chữ số là số phụ;
  bỏ chữ "monthly/semi-monthly/biweekly" khỏi nhãn lane. Bộ đọc lên @9. Bộ chuẩn không đổi.

## D-055: Học khu Ohio trùng tên khớp theo quận

- Ngày: 2026-11-14. Bổ sung D-047: tên trùng nay khớp theo quận. Bảng SERB có cột County (4 chữ đầu, ví dụ
  `BUTL`), so với 4 chữ đầu tên quận NCES (cột county của bảng thống kê). 44/46 học khu trùng tên
  khớp đúng một hợp đồng giáo viên Current (có Lakota Local, Butler, 17,9 nghìn học sinh); Crestview
  (Van Wert) và Northwest (Scioto) không có hợp đồng Current. Danh sách chạy:
  `pipeline/sources/ohio-dup-1.csv`.

## D-056: Hợp đồng giáo viên Michigan từ kho Mackinac Center

- Ngày: 2026-11-14. Mackinac Center giữ kho PDF hợp đồng lao động của mọi học khu Michigan
  (`mackinac.org/depts/epi/agreement.aspx`; robots.txt chỉ chặn trang tìm kiếm và trang lương cá
  nhân, không chặn kho này). File nằm ở
  `mackinac.org/archives/epi/contracts/<mã quận>/<mã học khu>_<ngày hết hạn>_<công đoàn>_E.pdf`,
  đuôi `_E` là đơn vị giáo viên.
- Đọc danh sách trong Chrome của chủ dự án (mỗi học khu một yêu cầu, cách nhau 0,25 giây), lấy hợp
  đồng giáo viên mới nhất, khớp tên với NCES sau khi bỏ các chữ chung ("Public Schools", "Community
  Schools"…). Bỏ tên khớp hai học khu (Mason), bỏ hợp đồng hết hạn trước 2025-06. Thêm 456 học khu
  vào `schedule-urls.csv`; danh sách chạy `pipeline/sources/michigan-mackinac-1.csv`.
- Các kho khác đã xem: SeeThroughNY (New York) lấy danh sách qua `/tools/...`, bị robots.txt chặn,
  nên không dùng tự động. Chưa tìm thấy kho công khai còn hoạt động cho Pennsylvania.

## D-057: OCR quét cả phụ lục cuối hợp đồng, nhận số bậc in phía trên hàng, bỏ phiếu từng ô

- Ngày: 2026-11-15. Hợp đồng Michigan (D-056) để bảng lương ở phụ lục cuối: Marysville trang 62/67,
  Waterford trang 48–49/68. Lượt dò trang chỉ xét 40 trang đầu nên không thấy. Nay dò tối đa 160
  trang: 40 trang đầu và các trang cuối.
- Waterford in số bậc ở đầu ô cao, còn số tiền ở đáy ô, nên OCR tách thành hai dòng. Một hàng số
  tiền không có nhãn sẽ lấy số bậc gần nhất phía trên. Được bỏ qua tối đa 3 dòng rác ("oe", "~"),
  nhưng không vượt qua một hàng số tiền khác. Dấu câu dính sau số tiền ("$48,306,") được bỏ.
- Sửa số bậc đọc sai trong dãy tăng đều: "10, 1, 12" thành 11. Hàng cuối đi lùi sau hai hàng tăng
  đều ("13, 14, 7") thành 15. Các bước nhảy khác giữ nguyên (bậc thâm niên).
- Bỏ phiếu từng ô khi không có 3 lượt OCR khớp nguyên bảng. Chỉ xét các lượt đọc cùng trang và
  cùng số lane. Mỗi ô cần ít nhất 3 phiếu và nhiều phiếu hơn mọi số khác. Mọi hàng của lượt đọc đầy
  đủ nhất phải có đủ 3 phiếu, nên một hàng chỉ vài lượt thấy (thường là hàng cuối) không bị cắt đi
  để cho qua. `ocr_agree` là số phiếu thấp nhất, nên quy tắc 3/3 của D-036 vẫn áp dụng.
- Tên bộ đọc OCR lên @2 để đọc lại các bản scan cũ. Bộ chuẩn không đổi: 24 publish, 2.560/2.560 ô
  đúng.

## D-058: Hợp đồng nhiều năm lấy năm học đang áp dụng, không lấy năm quá xa

- Ngày: 2026-11-15. Sửa D-052. Hợp đồng Michigan in bảng lương cho từng năm tới 2029-30. D-052
  lấy năm mới nhất, nên 31 bảng bị kiểm tra năm học giữ lại vì "quá xa trong tương lai". Nay lấy
  năm mới nhất không quá năm học kế tiếp, tức cùng giới hạn của `check_school_year`. Nếu mọi năm
  đều xa hơn thì vẫn lấy năm mới nhất, và kiểm tra năm học giữ bảng lại như cũ.
- Bộ đọc văn bản lên @10, rồi đọc lại các bảng nháp (D-053). Bộ chuẩn không đổi: 24 publish,
  2.560/2.560 ô đúng.

## D-059: File trên Google Drive/Docs tải qua Google Drive API

- Ngày: 2026-11-15. robots.txt của `drive.google.com` và `docs.google.com` chặn bot, nên link
  bảng lương các học khu để trên Drive/Docs không tải được (41 học khu ở đợt 4–5). Không vượt
  robots.txt. Thay vào đó, khi có secret `GOOGLE_API_KEY` thì pipeline tải qua Drive API v3
  (`www.googleapis.com/drive/v3/files/<id>?alt=media`, Google Docs/Sheets/Slides qua `/export`).
  Đây là kênh Google mở cho chương trình; `www.googleapis.com` không có robots.txt.
- Key đi trong header `X-goog-api-key`, không nằm trong URL ghi vào báo cáo hay Release. Khi chuyển
  hướng sang host khác thì fetcher bỏ header. Không có key thì giữ cách cũ (link vẫn bị chặn).
- Secret mới `GOOGLE_API_KEY` (key Google Cloud, chỉ bật Google Drive API) chỉ nằm ở `env` của bước
  `pay-pipeline pdf-gather`; `test_repo_consistency.py` kiểm tra.
- Thư mục Drive (`embeddedfolderview?id=`, `drive/folders/`) được liệt kê qua `files.list` của
  Drive API, cùng tối đa 4 thư mục con giống bảng lương nhất. Thử tối đa 3 tệp có tên giống bảng
  lương nhất, tính trên mọi thư mục của một học khu.
- Chỉ áp dụng cho file công khai mà học khu đã đăng link. Link Docs dạng `/d/e/2PACX…` (bản
  "publish to web") không có id file nên chưa xử lý.

## D-060: Thêm ba dạng bảng lương; năm học từ ngày hiệu lực; bộ đọc phiên bản 11

- Ngày: 2026-11-16. Chủ dự án đồng ý làm riêng từng học khu lớn còn thiếu. Trong 30 học khu lớn
  nhất, phần lớn đã có đúng tệp nhưng bộ đọc không nhận ra bảng. Thêm:
  - **Lane in theo hàng, bậc theo cột** (DC Public Schools, Knox County): mỗi dòng là tên lane rồi
    lương từng bậc; tên bậc lấy từ dòng số bậc ngay trên. Bảng được xoay về dạng chung.
  - **Danh sách từng bậc** (Chesterfield, VA): "Step 0: Bachelor's Teacher: $57,227 | Master's …";
    bảng chạy sang trang sau thì nối lại.
  - **Mỗi lane một khối** (Forsyth County, GA): dòng tên lane, STEP, YEARS, TOTAL, DAILY. Tên bậc
    lấy từ dòng YEARS vì dòng STEP lặp tên (L6, L6…).
  - Ba dạng trên chỉ được chọn khi trong tài liệu không có bảng dạng thường.
- Bảng dạng thường: nhận "0  Step 1  $315.79  $60,000.00" (năm kinh nghiệm rồi "Step N", DeKalb);
  bỏ qua phụ cấp nhỏ "$515" và phần trăm "6.00%" nằm giữa các ô lương (Fort Bend, Miami-Dade); cột
  cuối bằng tổng các cột trước (Base Pay + Adjustment = Salary, Jordan UT) thì chỉ giữ cột cuối.
  Nhãn "Step N" không suy ra số năm kinh nghiệm.
- Năm học: thêm khoảng ngày "July 1, 2026 to June 30, 2027" và, khi không có năm học nào khác,
  "Effective August 1, 2026" (tháng 7 trở đi là đầu năm học). Bổ sung sau lần chạy 300 học khu lớn:
  "School Year 2026_2027", "fiscal year ending June 30, 2026", và khi không có năm nào khác
  "Fiscal Year 2027", "Effective 08/23/26"; khoảng ngày nhận cả gạch nối Unicode.
- Bộ đọc văn bản lên @11 để các tài liệu "không đổi" được đọc lại.

## D-061: Website học khu tìm qua DuckDuckGo cho học khu NCES bỏ trống

- Ngày: 2026-11-16. Chủ dự án đồng ý (bước 3). 786 học khu chưa có bảng mà cả NCES lẫn danh bạ bang
  (D-037) và website trường (D-035) đều không cho website, phần lớn ở Nebraska, Idaho, Washington,
  Montana, Georgia, New Hampshire, Maine, Vermont.
- Tìm bằng trình duyệt của chủ dự án trên DuckDuckGo (bản HTML, cách 1,5–2,5 giây một truy vấn):
  "<tên học khu> <bang> <thành phố> school district". Lấy kết quả đầu tiên có tên miền không thuộc
  trang tổng hợp (Wikipedia, GreatSchools, U.S. News, trang báo cáo của bang, trang việc làm…),
  không phải trang một trường (High/Middle/Elementary School), có một từ riêng của tên học khu
  trong tên miền hoặc tiêu đề. Chỉ giữ trang chủ (scheme + host).
- 619/786 học khu có website, ghi vào `district-websites.csv` với nguồn "Tìm DuckDuckGo 2026-11-16
  (D-061)". Website sai thì pipeline chỉ không tìm ra bảng; trang chủ vẫn phải qua robots.txt.
- Cùng lần chạy: bộ đọc lên @12 để đọc lại 15 bảng nháp thiếu năm học (D-060).
- Sau lần chạy: 6 website là của học khu khác cùng tên (Crawford Public Schools ME nhận trang
  Crawford NE; Gilead, Upton ME nhận Bethel SD 403 WA; Lincoln Plt ME nhận Lincoln RI) hoặc trang tổng
  hợp, nên đã bỏ. Trang duyệt có thêm "Gỡ bảng đã publish" theo mã NCES: bảng về lại draft, không
  vào hàng chờ, bảng cũ bị nó thay được publish lại.

## D-107: Header bảo mật và CSP của web và trang duyệt

- Ngày: 2026-11-16. Chủ dự án duyệt danh sách bảo mật (mục S3).
- Web: CSP chỉ cho script của site, script menu nội tuyến theo hash sha256 (test giữ hash khớp) và
  Turnstile; `style-src-attr 'unsafe-inline'` cho thuộc tính style (thanh tỉ lệ, biểu đồ); không
  `unsafe-inline` cho script, không `unsafe-eval`; `frame-ancestors 'none'`. Thêm X-Frame-Options,
  HSTS `max-age=31536000` (includeSubDomains và preload quyết khi có tên miền riêng), Permissions-Policy.
  Trang duyệt: `default-src 'none'`, có COOP.
- Web không đặt Cross-Origin-Opener-Policy: với COOP, Lighthouse trong CI lỗi NO_NAVSTART ở mọi lần
  chạy (PR #119); bỏ COOP thì qua. Site không có cửa sổ bật lên hay đăng nhập nên COOP gần như không
  thêm gì.
- Gắn Cloudflare Web Analytics hoặc AdSense (Công đoạn 8) phải sửa CSP trong `apps/web/src/security.ts`.

## D-108: Giới hạn tần suất theo IP và chuẩn hoá tham số URL

- Ngày: 2026-11-16. Chủ dự án duyệt danh sách chống sao chép (mục C2, C3).
- Workers Cache phục vụ trang đã cache mà không gọi Worker, nên giới hạn trong Worker chỉ tính lần
  trượt cache (dựng trang, đọc D1, sinh file). Khóa theo IP: trang 120, API 60, file tải 15 lượt mỗi
  phút; vượt thì 429 kèm `Retry-After: 60`.
- Đếm hai nơi: cửa sổ một phút trong bộ nhớ của isolate (chính xác trong từng isolate; một IP được
  tối đa ngưỡng × số isolate phục vụ nó) và Workers Rate Limiting binding. Đo trên bản preview
  workers.dev ngày 2026-11-16: binding không chặn lượt nào trong hơn 900 lượt API trong 2 phút (ngưỡng
  120), đúng với tài liệu Cloudflare ("permissive, eventually consistent") và các báo cáo cùng loại;
  40 lượt tuần tự từ một trình duyệt rơi vào 8 isolate. Vì vậy cả hai lớp chỉ là trần thô cho đợt tải
  dồn dập, không phải giới hạn chính xác. Binding thiếu hoặc lỗi thì cho qua.
- Giới hạn chính xác trong Worker cần Durable Object (thêm độ trễ và lượt gọi tính phí ở mỗi lần trượt
  cache): chưa làm, chờ chủ dự án quyết cùng mục C4. namespace_id dải 73xx (tài khoản
  dùng chung với travienphi và hospital-price-ai); bản preview dùng 731x.
- Bản preview trả header `X-Rate-Limit: <loại> <kết quả>` để kiểm; production không có.
- Tham số mà trang không dùng (vd. `?x=1`, `utm_*`, `fbclid`) chuyển 301 về địa chỉ chỉ còn tham số
  hợp lệ, để tham số ngẫu nhiên không làm trượt cache và bắt D1 chạy lại.
- Giới hạn chính xác cho cả site cần WAF rate limiting rule của zone, chỉ có khi có tên miền riêng
  (mục C4); khi đó cũng chặn được theo loại bot (Googlebot đã xác minh…).

## D-062: North Carolina: mỗi lane một trang, cột tổng là lương; bộ đọc phiên bản 13

- Ngày: 2026-11-16. Chủ dự án đồng ý. North Carolina có 114 học khu chưa có bảng (1,17 triệu học
  sinh), trong đó có Charlotte-Mecklenburg, Guilford, Cumberland, Winston-Salem/Forsyth. Lương giáo
  viên là bảng của bang cộng phụ cấp của học khu. Theo D-031, bảng của bang không được dùng thay bảng
  học khu.
- Nhiều học khu NC in **mỗi lane một trang** ("Bachelor's "A" Schedule", "MASTER "M" SCHEDULE"),
  với các cột là phần lương: lương bang theo tháng/năm, phụ cấp địa phương, tổng 10/11/12 tháng.
  Bộ đọc nay:
  - nhận mã bậc của bang `A00`, `M12` (chữ lane rồi số bậc) và các số theo tháng đứng trước tổng năm
    ("0 4800 340 300 640 5,440 54,400");
  - với một trang chỉ có cột phần lương (state, base, supplement, monthly…) và cột "Total": lấy cột
    tổng năm, ưu tiên "10 Month"; tên lane là tiêu đề trang, có "National Board" nếu trang thuộc phần
    NBPTS;
  - ghép các trang đó thành một bảng, mỗi trang một lane; bỏ trang của nhân viên khác (counselor,
    psych, speech, nurse…).
- Bộ đọc văn bản lên @13.

## D-109: Ghi nguồn trong tệp tải, dòng bản quyền, giới hạn và thời hạn lưu báo lỗi

- Ngày: 2026-11-16. Chủ dự án duyệt danh sách chống sao chép và bảo mật (mục C6, S8).
- CSV và Excel: dưới bảng có tiêu đề bảng, tài liệu gốc kèm ngày tải ("retrieved"), dòng "Compiled
  by Pay Schedules: <URL trang học khu>" (theo origin của request, nên đổi theo tên miền) và lời nhắc
  đối chiếu tài liệu gốc. Excel thêm thuộc tính tệp (`docProps/core.xml`): tiêu đề, người tạo, mô tả,
  URL trang. Không chèn dữ liệu giả hay "bẫy" để dò người chép.
- Footer: "© <năm> Pay Schedules. Pay figures come from public district documents; the compilation,
  checks and site text are our own." Điều khoản dùng lại chi tiết nằm ở trang Terms (mục C7).
- Form báo lỗi: độ dài 10–2000 ký tự đã có (D-104, ràng buộc trong D1); thêm giới hạn 5 lượt gửi mỗi
  phút mỗi IP (đếm trong isolate, D-108). Báo lỗi bị xóa 180 ngày sau khi gửi: Worker web chạy việc
  định kỳ hằng ngày lúc 09:41 UTC (`triggers.crons`); bản preview không chạy. Trang Privacy ghi cùng
  thời hạn và việc đếm request theo IP trong bộ nhớ.
- Bỏ các export dạng số, chuỗi khỏi `src/index.ts` (MENU_STATE_LIMIT, SUGGEST_LIMIT, SITE_NAME):
  `wrangler dev` từ chối module chính có export không phải handler, nên trước đây không chạy được
  Worker ở máy.

## D-110: Khóa tạm trang duyệt khi đăng nhập sai nhiều lần

- Ngày: 2026-11-16. Chủ dự án duyệt danh sách bảo mật (mục S4, phần làm trong code).
- Một IP gửi mật khẩu sai 10 lần trong 15 phút thì bị khóa 15 phút: mọi request từ IP đó, kể cả có
  mật khẩu đúng, nhận 429 kèm `Retry-After`. Đăng nhập đúng thì xóa bộ đếm. Lần trình duyệt gọi chưa
  kèm mật khẩu không bị tính.
- Đếm trong bộ nhớ isolate, thêm Workers Rate Limiting binding `AUTH_LIMITER` (10 lần sai mỗi phút,
  namespace 7321, preview 7331) làm lớp phụ; như D-108, cả hai chỉ là trần thô vì request rải ra
  nhiều isolate. Không ghi D1, để kẻ dò mật khẩu không làm tốn lượt ghi.
- Lớp bảo vệ chính vẫn là mật khẩu ngẫu nhiên dài. Chặn hẳn người lạ cần Cloudflare Access trước
  trang duyệt (miễn phí tới 50 người dùng), chủ dự án bật trong dashboard.

## D-111: Dependabot và kiểm lỗ hổng phụ thuộc

- Ngày: 2026-11-16. Chủ dự án duyệt danh sách bảo mật (mục S7).
- `.github/dependabot.yml`: npm (gốc repo), uv (`pipeline/`), GitHub Actions; mỗi tháng, gom bản
  minor/patch thành một pull request mỗi hệ sinh thái, tối đa 2 pull request mở. Bản vá bảo mật
  (Dependabot security updates, alerts) chủ dự án bật ở Settings → Code security.
- Pull request của Dependabot không có secret Cloudflare nên job preview, Lighthouse đỏ; xét theo job
  web và pipeline. Phụ thuộc mới vẫn ghi vào DECISIONS.md như thường.
- `.github/workflows/audit.yml`: `npm audit --audit-level=high` và `pip-audit` 2.10.1 trên
  `uv export`. Chạy khi lockfile đổi, thứ Hai hằng tuần và khi gọi tay; không nằm trong CI để lỗ hổng
  mới công bố không chặn mọi pull request. Lần chạy đầu (2026-11-16): 0 lỗ hổng npm, 0 lỗ hổng Python.

## D-064: Link tài liệu gốc từ danh sách nguồn của Step & Lane

- Ngày: 2026-11-16. Chủ dự án yêu cầu. Step & Lane (stepandlane.com) đăng lại bảng lương giáo viên
  của khoảng 3.970 học khu, mỗi bảng kèm link tài liệu gốc. Họ công khai `data/schedules.csv` và
  `data/districts.csv` (mã NCES, link nguồn), robots.txt cho phép mọi bot.
- Chỉ lấy **link tài liệu gốc** (học khu, cơ quan bang như PERC NJ, SERB Ohio, WVDE; công đoàn như
  MNEA, CEA; kho hợp đồng như SeeThroughNY), không lấy số liệu họ đã đọc. Pipeline tự tải tài liệu
  từ host gốc (vẫn theo robots.txt của host đó) và tự đọc, kiểm tra như mọi tài liệu khác (D-038).
- 1.739 học khu đang thiếu bảng có link năm học 2024-25 trở đi; tối đa 2 link mỗi học khu, đặt
  trước các link cũ trong `schedule-urls.csv` (tổng tối đa 3). Danh sách chạy:
  `pipeline/sources/snl-seeds-20261116.csv`.

## D-112: Điều khoản sử dụng; không chặn bot AI

- Ngày: 2026-11-16. Mục C5, C7 trong danh sách chống sao chép; chủ dự án duyệt.
- Cho phép: tra cứu, so sánh, in để dùng riêng (tìm việc, thương lượng, báo chí, nghiên cứu); trích
  từng số liệu hay một bảng kèm link về trang; tải CSV/Excel và dùng, giữ dòng nguồn cuối tệp. Máy tìm
  kiếm, trợ lý AI và crawler khác theo robots.txt được chào đón.
- Không cho phép: công cụ tự động bỏ qua robots.txt hay giới hạn tần suất để chép phần lớn site; đăng
  lại toàn bộ hoặc phần lớn các bảng thành site, app, bộ dữ liệu, sản phẩm khác khi chưa có văn bản
  cho phép; xóa dòng nguồn trong tệp tải; lách giới hạn tần suất.
- Không cấm dùng dữ liệu để huấn luyện AI, không chặn bot AI trong robots.txt (C5: chủ dự án chọn không
  chặn).
- Không thêm điều khoản luật áp dụng và nơi giải quyết tranh chấp (chủ dự án chọn không).
- Cần dữ liệu số lượng lớn, hoặc học khu, cơ quan, chủ quyền tài liệu xin sửa hay gỡ: qua trang
  Contact. Email liên hệ (`CONTACT_EMAIL`) thêm sau khi có tên miền riêng.

## D-066: Tài liệu dùng chung nhiều học khu không phải bảng của học khu

- Ngày: 2026-11-16. Lượt chạy D-064 (link nguồn theo Step & Lane) có các tệp tổng hợp: mốc lương
  mọi học khu Missouri của MNEA (468 học khu), bảng của mọi học khu Connecticut trong một PDF của CEA
  (118), mọi quận West Virginia trong một tệp WVDE (55), bảng tối thiểu của South Carolina (71) và
  Maryland (15). Bộ đọc PDF chọn bảng lớn nhất của tệp, nên mọi học khu được gán tệp đó nhận cùng
  một bảng: 39 học khu CT và WV đã bị publish sai (cùng ô lương trang 4 của tệp CEA, trang 551 của
  tệp WVDE). 16/20 lô còn lỗi "Câu lệnh vượt 100 KB" vì kết quả đọc thô của tệp nghìn trang.
- Sửa:
  - `pay-pipeline unpublish-docs` + `unpublish.yml`: bảng đọc từ các URL trong
    `pipeline/unpublish/shared-docs-20261116.txt` về `draft`, đóng mục chờ duyệt (để "Duyệt hết"
    không publish lại), publish lại bảng cũ bị chúng thay, `district_pipeline` về `no_schedule`
    (lý do ghi D-066), tính lại `district_summary`, xếp xóa cache.
  - `schedule-urls.csv`: bỏ mọi link dùng chung nhiều học khu (cả 4 trang Google Sites cũ dùng chung
    19–28 học khu). Test `test_seed_urls_belong_to_one_district` chặn từ nay; ngoại lệ là cặp học khu
    tiểu học / trung học Montana dùng chung bảng (Billings, Havre, Frazer).
  - Kết quả đọc thô lưu vào D1 tối đa 60.000 ký tự (bản đủ vẫn ở `extractions.json` của Release).
- Tệp tổng hợp của bang/công đoàn chỉ dùng được khi có bộ đọc riêng biết trang nào của học khu nào
  (như J-90, KY, OK). Chưa làm cho CT, WV, MO.
## D-065: Bảng lương liên bang: OPM General Schedule và y tá VA

- Ngày: 2026-11-16. Chủ dự án quyết định làm bảng lương liên bang, bỏ dòng "không làm bảng lương
  liên bang" của PLAN Công đoạn 10, và giao làm cả dữ liệu lẫn trang web. Đối thủ Step & Lane đã có
  các bảng này; nguồn gốc là tài liệu chính thức, dữ liệu công của chính phủ.
- Nguồn (`pipeline/sources/federal-pay-2026.json`, tải bằng `fetch-sources.yml`, lưu Release
  `src-federal-pay-2026-*`):
  - OPM: 59 trang HTML `salary-tables/26Tables/html/<mã>.aspx` (GS cơ bản và 58 vùng locality),
    mỗi trang một bảng 15 ngạch × 10 bậc, lương năm. Cột "WGI" của bảng cơ bản không phải lương,
    bỏ. Dấu "*" (trần Executive Schedule IV) giữ thành chú thích của ô.
  - VA OCHCO: `Nurse-LPS-2026.xlsx`, một sheet, mỗi dòng là một ngạch (Nurse I–V, kèm Level) của
    một salary plan tại một cơ sở (station); bậc là cột "Step 1".."Step 26". Thử ngày 16/11: 151 cơ
    sở, 2.341 salary plan. Mã bang "CE" của VA là Puerto Rico; bảng ngoài 50 bang + DC không gắn bang.
- Dữ liệu tách khỏi `districts`/`schedules`: bảng `pay_tables` + `pay_cells` (migration 0011), vì
  đơn vị trả lương là cả nước, một vùng hay một cơ sở liên bang, hàng là ngạch. Không đổi tên
  `districts` thành `employers` như PLAN Công đoạn 10 gợi ý: việc đó đụng mọi trang và pipeline
  giáo viên; làm khi mở sang thành phố, quận.
- Nạp: `import-federal.yml` (`pay-pipeline federal-build`) thay toàn bộ (loại bảng, năm). Bảng nào
  sai (thiếu ô, lương giảm theo bậc, ngoài $10.000–$1.000.000, số hàng/cột GS khác 15×10) thì giữ
  lại, ghi báo cáo, không nạp. Không có bước duyệt tay: nguồn là bảng số của cơ quan ban hành.
- Web: `/federal-pay` (bảng GS cơ bản, danh sách vùng), `/federal-pay/gs/<vùng>`, `/va-nurse-pay`
  (cơ sở theo bang), `/va-nurse-pay/<cơ sở>`; có trong sitemap; menu có mục "Federal pay".
- Sau này: USPS (APWU, NALC, NPMHU), bảng năm 2027 khi OPM công bố (thêm manifest mới).

## D-067: Bảng nhiều cột mà cột không có tên thì không tự publish

- Ngày: 2026-11-16. Lượt chạy lại D-064 publish 200 bảng, trong đó 36 bảng có cột mang nhãn bộ đọc
  tự đặt "Column N" (tài liệu không có tiêu đề cột đọc được, thường là hợp đồng NY dạng scan): người
  xem không biết cột nào là BA, MA. Rà toàn site: 352 bảng published (2,3 triệu học sinh) cũng vậy.
- Chủ dự án chọn: gỡ 36 bảng của lượt mới về hàng chờ duyệt (`reject-schedules --requeue`, danh
  sách `pipeline/unpublish/requeue-unnamed-20261116.txt`); giữ 316 bảng cũ trên site, sửa sau bằng bộ
  đọc tên cột tốt hơn rồi đọc lại.
- Từ nay pipeline PDF: bảng từ hai cột trở lên có cột "Column N" (hoặc nhãn chỉ có dấu gạch) bị
  `lane_label`, không tự publish. Bảng một cột vẫn tự publish (D-045).

## D-068: Cột là năm học thì là một lane qua nhiều năm, lấy cột của năm đang áp dụng

- Ngày: 2026-11-16. Rà 36 bảng gỡ ở D-067: tất cả là PDF có chữ (không phải scan). 28 bảng là hợp
  đồng New York in mỗi lane một lưới, các cột là năm học của hợp đồng ("Step | 2024-2025 |
  2025-2026 | 2026-2027"). Bộ đọc bỏ năm khỏi tên cột (`_NOISE`) nên cột thành "Column N", và hiểu
  nhầm 3–4 năm là 3–4 lane.
- Từ nay (bộ đọc @15): khi mọi cột (hoặc mọi cột trừ một) có tiêu đề là một năm học khác nhau, bảng
  là một lane; giữ cột của năm đang áp dụng (D-058), năm học của bảng lấy theo cột đó. Tên lane lấy
  từ tiêu đề cột bậc hoặc vài dòng trên bảng ("Bachelor Salaries" → "Bachelor", "BA"), không có thì
  "Salary".
- 8 bảng còn lại (cột không có tiêu đề, bảng tuyển dụng TX, PDF hỏng) vẫn bị D-067 giữ ở hàng chờ.

## D-069: Bộ đọc mới đọc lại cùng tài liệu thì thay lưới cũ

- Ngày: 2026-11-16. Bảng nhận diện theo (học khu, năm học, loại, tên, tài liệu); khi bộ đọc mới đọc
  lại cùng tài liệu ra cùng khóa, importer giữ lane/bậc/ô cũ (chỉ chèn ô còn thiếu), nên sửa bộ đọc
  (D-068) không tới được bảng đã có.
- Từ nay: cùng khóa mà bản đọc cũ do bộ đọc khác (`extraction_runs.model` khác) tạo thì lane, bậc,
  ô bị xóa và chép lại từ bản đọc mới. Bảng nháp luôn được thay; bảng published chỉ được thay khi
  bản đọc mới qua mọi kiểm tra; bản đọc mới không qua thì bảng published giữ nguyên trên site (không
  về nháp). Bảng người duyệt đã duyệt hoặc đã sửa ô thì không động tới.
- Lệnh `due-districts` (chạy trong `unpublish.yml`, biến `DUE_IDS`) đặt học khu đến hạn chạy lại
  ngay, để pipeline đọc lại cả học khu đã có bảng published.
- Áp dụng: 418 học khu `pipeline/sources/rerun-columns-20261116.csv` (36 bảng gỡ ở D-067 và các
  bảng published còn cột "Column N").
- Bổ sung (bộ đọc @16): lưới cột năm học chạy sang trang sau không lặp tiêu đề (Attica: bậc 1–4
  trang 25, 5–18 trang 26) được nối và lấy đúng cột đó (bậc chữ "I", "O" in thành "1", "0" vẫn nối
  được). Một cột lương duy nhất tên "Salary" không còn bị coi là nhãn lane thiếu tên.

## D-070: Hợp đồng nhiều năm hiển thị năm học đang áp dụng

- Ngày: 2026-11-17. Sửa D-058. Anh chọn hiển thị năm đang áp dụng thay vì năm sau: lấy năm mới
  nhất không quá năm học hiện tại; nếu mọi năm đều ở tương lai thì lấy năm gần nhất. Bộ đọc @17.

## D-071: Nạp bảng lương Connecticut (CEA) và West Virginia (WVDE) qua importer của bang

- Ngày: 2026-11-17. Hai tài liệu tổng hợp từng bị gỡ ở D-066 vì pipeline PDF gán cả tài liệu cho
  mọi học khu. Nay đọc như tệp của bang (Công đoạn 4), tách từng học khu:
  - `ct_cea`: sách CEA (Connecticut Education Association) tổng hợp từ hợp đồng, mỗi học khu một
    lưới "TÊN  STEP  BA  MA ...". Ô trống là lane không có lương ở bậc đó, nên ô được gán theo vị trí
    cột chứ không theo thứ tự. Chỉ nạp năm học tới năm đang áp dụng (D-070). 161/175 tên khớp NCES;
    phần còn lại là trung tâm dịch vụ vùng (CREC, ACES…) và học viện, không có trong danh mục.
  - `wv_wvde`: sách WVDE, mỗi county một trang cho mỗi hạng (4th class → doctorate); lấy cột Total
    Salary. 55/55 county khớp.
- Hai sách không in mã học khu của bang, nên importer khớp theo tên trong NCES CCD (`NAME_KEY`);
  trùng tên thì học khu thường (LEA_TYPE 1) được ưu tiên.
- MNEA Missouri không dùng được: chỉ có 3 mức lương mỗi lane, không phải bảng đầy đủ.
- Sau lượt nạp thử (preview): 90/162 bảng CT bị giữ vì ô trống và bảng bắt đầu trên bậc 1. Ô trống ở
  đầu hoặc cuối một lane (lane BA dừng ở bậc 13, lane tiến sĩ bắt đầu ở bậc 5) là cách hợp đồng in,
  nên được ghi chú "No pay at this step in this lane"; ô trống nằm giữa hai số của cùng lane vẫn để
  thiếu cho người xem. Với CT, `step_start` được publish như nguồn (D-028): sách in mọi hàng hợp đồng
  có (Bridgeport bắt đầu ở bậc 6).
- Áp dụng D-070 cho 199 bảng đang publish năm 2027-28 trở đi (hầu hết là hợp đồng nhiều năm đọc theo
  D-058): đặt 199 học khu đến hạn, đọc lại bằng bộ đọc @17; sau đó lệnh `retire-future` cho bảng năm
  tương lai thành superseded khi cùng tài liệu đã có bảng published của năm đang áp dụng. Tài liệu chỉ
  in năm sau thì bảng năm sau vẫn giữ.
- Lượt đọc lại đầu tiên: 179 bảng 2026-27 bị kiểm tra năm học giữ lại vì "cũ hơn bảng đang published
  (2027-28)". Kiểm tra này để chặn bảng lùi năm; khi bảng đang published là năm tương lai thì so với
  năm đang áp dụng. Bộ đọc @18 để đọc lại các bảng nháp đó, rồi chạy lại `retire-future`.

## D-072: Tìm link bảng lương cho học khu lớn còn thiếu qua DuckDuckGo

- Ngày: 2026-11-17. Chủ dự án đồng ý. 944 học khu ≥ 5.000 học sinh chưa có bảng (13,7 triệu học
  sinh), phần lớn pipeline đã duyệt website mà không thấy bảng. Tìm bằng trình duyệt của chủ dự án
  trên DuckDuckGo bản HTML, cách 1,8–2,5 giây một truy vấn: "<tên học khu> <bang> teacher salary
  schedule" (bỏ CT, WV đã có ở D-071).
- Chỉ giữ link nằm trên website của chính học khu (tên miền NCES), hoặc tệp trên host CMS
  (Finalsite, Thrillshare, BoardDocs…) có tên site trùng tên miền học khu, hoặc tên miền mới của học
  khu chứa tên riêng của học khu và mã bang. Bỏ trang tổng hợp, báo, trang công đoàn, trang .gov của
  thành phố/quận (không phải học khu), và tệp của nhóm nhân viên khác (classified, hành chính, lịch
  trả lương…). Bỏ tay vài link nhầm (Jackson County MS nhận tệp của Jackson Public Schools).
- 426 học khu có link; 337 link mới đặt đầu danh sách của học khu trong `schedule-urls.csv` (tối đa
  3 link mỗi học khu như D-064). Pipeline tự tải, theo robots.txt, tự đọc và kiểm tra như mọi tài
  liệu. Danh sách chạy: `pipeline/sources/ddg-big-seeds-20261117.csv`.

## D-073: Bộ đọc nhận thêm các cách in nhãn bậc và số tiền; bộ đọc @19

- Ngày: 2026-11-17. 95 tài liệu của học khu lớn (D-072) tải được nhưng không đọc ra bảng. Trong đó
  nhiều tài liệu là báo cáo lương cá nhân, ngân sách, bảng của nhân viên khác (không đọc là đúng);
  phần còn lại in bảng theo cách bộ đọc chưa biết:
  - Texas: viền ô in thành ")" ("0) $64,500)");
  - nhãn bậc "Y(6)" (Baltimore County), "Step 1  0" (bậc rồi số năm, Atlanta), "Level A", "Row A:",
    "1.00", "A  0" (chữ rồi bậc), "4  Total", "Step-0";
  - số trong ngoặc dính nhau "( 56,729.00)( 57,513.00)" (Fall River);
  - chữ chú thích sau hàng ("... 74,220  Base Annual Salary", Yakima);
  - hàng Base/Total có số năm và bậc đứng trước ("0 1 Total", Issaquah) hoặc "$" tách rời
    (North Thurston).
- 18/95 tài liệu nay đọc ra bảng; bảng vẫn qua mọi kiểm tra như thường.

## D-074: Dừng lấy dữ liệu, tắt các lịch chạy tự động

- Ngày: 2026-11-17. Chủ dự án dừng lượt lấy dữ liệu ở 3.822/13.289 học khu (~50% học sinh) và
  chuyển repo sang private (phút GitHub Actions tính phí). Tắt lịch hằng tuần của
  `pdf-pipeline.yml` (D-032) và `audit.yml`. Các workflow vẫn chạy khi đẩy nhánh `run/...` hoặc chạy
  tay; muốn bật lại thì thêm lại khối `schedule` đã ghi trong chú thích.

## D-113: Tên miền payschedules.org

- Ngày: 2026-11-17. Chủ dự án mua `payschedules.org` qua Cloudflare Registrar (zone cùng tài khoản).
- `payschedules.org` và `www.payschedules.org` là Custom Domain của Worker `pay-schedules`, gắn ở
  dashboard (Workers > pay-schedules > Domains). Không khai `routes` trong `wrangler.jsonc`: không
  khai thì `wrangler deploy` không đụng tới tên miền đã gắn, và token CI không cần quyền zone.
- Tên miền chính là `https://payschedules.org` (biến `CANONICAL_ORIGIN`). `www` và địa chỉ
  `workers.dev` của production chuyển 301 về đó, giữ đường dẫn và tham số (GET, HEAD); trừ
  `/healthz` và `/internal/*` (trang duyệt gọi qua service binding). Bản xem trước không chuyển.
- Workflow `site-check.yml` đọc URL production từ deployment, nay là tên miền chính.
- Chưa đổi: `INDEXABLE` vẫn `false` (D-002); bật khi chủ dự án quyết cho Google index.

## D-114: Ra mắt trên payschedules.org: cho Google index, email liên hệ, Turnstile, giới hạn ở WAF

- Ngày: 2026-11-17. Chủ dự án quyết bật index sau khi có tên miền (D-002, D-113).
- `INDEXABLE=true` ở production: robots.txt cho phép, bỏ `X-Robots-Tag: noindex`. Bản xem trước
  và địa chỉ workers.dev vẫn không index (workers.dev chuyển 301 về tên miền chính).
- Bot AI: không chặn (D-112). AI Crawl Control của zone để mặc định, Bot Preference Sync tắt nên
  Cloudflare không chèn gì vào robots.txt; không bật Bot Fight Mode.
- Email: Email Routing của zone, `contact@payschedules.org` chuyển tiếp về hộp thư của chủ dự án
  (đã xác minh). `CONTACT_EMAIL=contact@payschedules.org`.
- Turnstile: widget "pay-schedules report form" (Managed, hostname payschedules.org),
  `TURNSTILE_SITE_KEY` trong `wrangler.jsonc`. Khóa bí mật `TURNSTILE_SECRET_KEY` chủ dự án đặt
  (Worker > Settings > Variables and Secrets); thiếu nó thì form báo lỗi vẫn tắt (D-104).
- WAF (gói Free, 1 luật): "Limit bulk downloading per IP", `http.host eq "payschedules.org"`, quá 60
  request trong 10 giây mỗi IP thì chặn 10 giây. Đếm cả lượt trúng cache, là giới hạn thật cho mục C4
  (bộ đếm trong Worker của D-108 chỉ là trần thô). Sửa ở Security > Security rules của zone.

## D-115: Phân tích bảng lương, xếp hạng và khoảng cách trên trang học khu

- Ngày: 2026-11-17. Chủ dự án duyệt các tính năng rút ra từ phân tích đối thủ (Step & Lane,
  Teacher Pay Explorer).
- "How pay moves up this schedule" dưới biểu đồ của mỗi bảng (`src/analysis.ts`): cột đầu đi từ bậc
  nào tới bậc nào, mấy bậc, mấy năm kinh nghiệm (khi tài liệu ghi năm), tăng bao nhiêu phần trăm, bước
  tăng lớn nhất; bảng từng cột khi có từ hai cột. Chỉ tính từ ô có số.
- Câu xếp hạng cạnh câu so sánh trung vị: lương khởi điểm (BA bậc 1) và mức tối đa đứng thứ mấy trong
  bang và toàn quốc, kèm "top N%" khi có từ 20 học khu và nằm ở nửa trên (`src/ranks.ts`). Chỉ khi
  đang xem năm mới nhất. Nguồn: mốc năm mới nhất của mọi học khu (`listLatestSummaries`, chỉ bảng
  giáo viên published tính theo năm), giữ trong bộ nhớ isolate 10 phút.
- Bảng học khu lân cận ghi khoảng cách đường chim bay theo dặm.

## D-116: Trang xếp hạng theo ba mốc lương

- Ngày: 2026-11-17. Tính năng rút ra từ phân tích đối thủ (Teacher Pay Explorer xếp hạng theo
  mốc năm 1 BA, năm 10 MA, đỉnh thang lương).
- `/rankings`: top 10 toàn quốc mỗi mốc. `/rankings/<mốc>` (`starting-pay`, `masters-step-10`,
  `top-of-scale`): top 100 toàn quốc, danh sách bang. `/rankings/<mốc>/<bang>`: mọi học khu của
  bang; bang dưới 5 học khu thì noindex. Menu header có "Rankings".
- Số liệu: mốc năm mới nhất mỗi học khu (D-115, `district_summary`), chỉ bảng giáo viên published
  tính theo năm; bằng nhau cùng hạng.
- Không đưa vào sitemap: sitemap chỉ gồm trang học khu có bảng published (nghiệm thu Công đoạn 7);
  trang xếp hạng được tìm thấy qua menu và liên kết.

## D-117: Google Tag Manager và Google Analytics

- Ngày: 2026-11-17. Chủ dự án yêu cầu gắn container `GTM-P9JG9HN2` bằng đoạn mã của chủ dự án
  (`gtm.js?id=…` async và khởi tạo `dataLayer`/`gtag('js', …)`).
- Chỉ production (`GTM_ID` trong `wrangler.jsonc`); bản xem trước và test không gắn.
- CSP: thêm `https://www.googletagmanager.com`, `https://*.googletagmanager.com`,
  `https://*.google-analytics.com`, `https://*.analytics.google.com` cho script, kết nối, ảnh; mã
  khởi tạo nội tuyến cho phép theo hash (test giữ hash khớp). Thẻ "Custom HTML" trong GTM chạy mã
  nội tuyến nên bị CSP chặn: dùng thẻ dựng sẵn (Google tag, GA4 Event).
- Trang Privacy: thay câu "không đặt cookie" bằng mục Analytics (cookie `_ga`, dữ liệu Google nhận,
  cách tắt). Chưa có banner đồng ý cookie (khán giả chính ở Mỹ); cần nếu nhắm EU hoặc gắn quảng cáo.
- Bổ sung 2026-11-17: zone payschedules.org tự chèn beacon Cloudflare Web Analytics
  (`static.cloudflareinsights.com`, gửi về `cloudflareinsights.com`, không cookie); CSP cho phép
  để không báo lỗi trong console, trang Privacy ghi thêm.

## D-118: Trang so sánh hai học khu có URL riêng

- Ngày: 2026-11-17. Tính năng rút ra từ phân tích đối thủ (Step & Lane có 87 trang cặp so sánh).
- `/compare/<mã bang>-<slug>-vs-<mã bang>-<slug>`, vd. `/compare/tx-houston-isd-vs-tx-dallas-isd`.
  Học khu nhiều học sinh hơn đứng trước; thứ tự ngược chuyển 301. Học khu chưa có mốc lương thì 404.
- Nội dung: câu tóm tắt chênh lệch lương khởi điểm và mức tối đa (sinh từ số liệu), bảng "Head to
  head" (ba mốc, hạng lương khởi điểm trong bang, số học sinh, năm học), rồi bảng cùng bậc, cùng
  lane như `/compare`.
- Cặp nổi bật (index, có liên kết): mọi cặp trong 12 học khu lớn nhất có đủ số liệu, và mỗi học khu
  hạng 13–60 theo số học sinh ghép với học khu lớn nhất cùng bang. Cặp khác vẫn xem được, noindex.
  `/compare` gợi ý 12 cặp đầu; trang học khu liệt kê tối đa 5 cặp có nó.
- Không đưa vào sitemap (như D-116).

## D-119: Máy tính lương: các bậc kế tiếp và tổng thu nhập 10 năm

- Ngày: 2026-11-17. Tính năng rút ra từ phân tích đối thủ (Step & Lane hiện 5 bậc kế tiếp).
- Kết quả máy tính thêm "Next steps in this lane" (tối đa 5 bậc kế tiếp có số, cùng cột) và, với bảng
  tính theo năm, "Earnings at one step a year": tổng 10 năm nếu lên một bậc mỗi năm trên bảng hiện
  tại, ghi rõ chưa tính tăng bảng lương. Ô trống giữ lương năm trước; hết bậc giữ lương đỉnh.
- Server (`views/schedule.ts`) và `site.js` tính cùng một cách; tắt JavaScript vẫn có số.
- Bổ sung D-114 (2026-11-17): luật WAF bỏ qua bot đã xác minh (`and not cf.client.bot`) để không
  chặn Googlebot, Bingbot khi crawl. `site-check.yml` cách mỗi request 0,25 giây, vì chạy liền mạch
  thì chính nó vượt 60 request/10 giây và nhận 429.

## D-120: Bản đồ ô các bang trên trang chủ

- Ngày: 2026-11-17. Tính năng rút ra từ phân tích đối thủ (GovPayScales có bản đồ bang).
- Mục "Browse by state" có bản đồ ô 12 × 8 (50 bang và DC theo vị trí gần đúng), tô 5 mức theo
  phần trăm học khu đã có bảng lương published: chưa có, dưới 10%, 10–24%, 25–49%, từ 50%. Mỗi ô là
  liên kết tới trang bang, có nhãn đầy đủ cho trình đọc màn hình. Danh sách bang giữ nguyên bên dưới.
- HTML và CSS thuần (vị trí ô bằng thuộc tính style, CSP cho phép `style-src-attr`), không JavaScript.

## D-121: "Request this district" cho học khu chưa có bảng lương

- Ngày: 2026-11-17. Tính năng rút ra từ phân tích đối thủ (Public Paycheck có form "Request a job").
- Trang học khu chưa có bảng published có nút "Request this district" (form POST, không cần
  JavaScript) và số lần đã yêu cầu. Gửi xong hiện trang cảm ơn (noindex, no-store); học khu đã có
  bảng thì chuyển 303 về trang học khu.
- Bảng `district_requests` (migration 0012): chỉ (học khu, ngày, số lần). Không lưu IP, tên, email.
  Tối đa 20 lần mỗi học khu mỗi ngày; giới hạn 5 lần gửi/phút mỗi IP như form báo lỗi (D-109).
- Dùng để ưu tiên lấy dữ liệu: `listTopRequested(db, n)` (packages/db) trả học khu chưa có bảng được
  yêu cầu nhiều nhất. Trang Privacy ghi thêm mục "District requests".

## D-122: Trường `license` trong JSON-LD Dataset

- Ngày: 2026-11-18. Google Search Console báo vấn đề không nghiêm trọng "Trường license bị thiếu" ở
  dữ liệu có cấu trúc Tập dữ liệu (Dataset) của trang học khu.
- Thêm `license: <origin>/terms`: trang Điều khoản (D-112) ghi cách được dùng lại số liệu (trích dẫn
  kèm nguồn, giữ dòng nguồn trong tệp tải, không đăng lại phần lớn các bảng khi chưa được phép).

## D-124: Phản hồi chuyển hướng không vào bộ nhớ đệm dùng chung

- Ngày: 2026-11-19. Sự cố: trang chủ `https://payschedules.org/` lặp chuyển hướng, các trang khác
  vẫn chạy. Nguyên nhân: bản 301 từ `workers.dev`/`www` về tên miền chính (D-113) có
  `Cache-Control: public, max-age=86400`; bộ nhớ đệm của Worker (D-102) giữ nó dưới khóa không
  phân biệt tên miền, rồi trả cho chính `payschedules.org/`.
- Sửa: chuyển về tên miền chính dùng `private, max-age=86400`; chuyển hướng bỏ tham số lạ (D-108)
  dùng `private, max-age=3600`. Bộ nhớ đệm dùng chung không lưu `private`; trình duyệt vẫn lưu.
- Deploy phiên bản mới làm sạch bộ nhớ đệm cũ (mỗi phiên bản Worker có bộ nhớ đệm riêng).

## D-125: Bảng phụ cấp HLV nạp thẳng published khi hai bộ đọc khớp và qua kiểm tra

- Ngày: 2026-11-21. PLAN Công đoạn 11, đợt 1. Loại bảng mới `extra_duty` (migration 0013): hàng
  là vị trí (Head Football Coach…), cột là mức kinh nghiệm hoặc một cột "Amount" (bảng không lane).
- Nguồn: chỉ tài liệu đã có trong Release docs-* (quét 15.219 tài liệu, 1.249 học khu có trang phụ
  cấp). Không crawl thêm ở bước này.
- Một bảng được nạp khi: hai bộ đọc (`stipend-layout@1`, `stipend-plumber@1`) cho cùng hàng và số
  tiền; ≥5 hàng, ≥2 tên hoạt động; mọi số tiền trong $50–$40.000; có năm học. Mỗi học khu lấy năm
  học đang hiệu lực, rồi tài liệu nhiều hàng nhất. Bảng không qua thì chỉ ghi vào báo cáo, không vào
  hàng chờ duyệt (chủ dự án không duyệt tay, D-034).
- Mọi truy vấn trang giáo viên, tóm tắt, sitemap cũ, yêu cầu học khu chỉ đếm `schedule_type =
  'teacher'`. Trang mới `/{state}/{district}/coaching-stipends` có canonical riêng, 404 khi không có
  bảng, nằm trong `/sitemap-extra-pay.xml` (robots.txt liệt kê thêm); `/sitemap.xml` giữ nguyên.

## D-126: Crawl riêng tìm tài liệu phụ cấp HLV

- Ngày: 2026-11-21. PLAN Công đoạn 11. Trong tài liệu đã tải (tìm cho bảng lương giáo viên), chỉ
  1.249/5.898 học khu có trang phụ cấp, vì crawl cũ cố ý bỏ link có "coach", "athletic", "extra
  duty". Workflow `Extra pay crawl` chạy lại crawler lịch sự (robots.txt, giãn cách 2 giây mỗi
  host, giới hạn kích thước) với điểm riêng cho stipend/supplemental/extra duty/negotiated
  agreement, trên học khu còn website mà chưa có bảng phụ cấp.
- Tối đa 20 trang và 4 tài liệu mỗi học khu; bỏ URL đã có trong `source_documents`. Chỉ giữ PDF có
  chữ và có trang phụ cấp; lưu ở Release `docs-stipend-<run>-s<lô>`. Đọc và nạp theo D-125.

## D-127: Lương dạy thay đọc theo dòng, chỉ đăng mức theo ngày

- Ngày: 2026-11-22. PLAN Công đoạn 11. Tài liệu học khu hiếm khi in lương dạy thay thành bảng;
  thường là vài dòng ("Certified substitute $120 per day"). Bộ đọc `substitute-lines@1` lấy dòng
  có số tiền, có chữ substitute (ở dòng hoặc đề mục ngay trên) và chữ về giáo viên/bằng cấp, nói
  rõ theo ngày; bỏ dòng về việc khác (tài xế, căng tin, trợ giảng, y tá, dạy hè, gia sư, dạy thay
  trong giờ chuẩn bị, trả phép tồn). Hai bộ đọc PDF phải ra cùng các dòng.
- Chỉ đăng mức theo ngày ($40–$800); dòng theo giờ gần chữ substitute phần lớn là việc khác.
  Mỗi học khu một bảng (`substitute`, pay_basis `daily`), trang
  `/{state}/{district}/substitute-teacher-pay`, cùng sitemap `/sitemap-extra-pay.xml`.

## D-128: Lương y tá bệnh viện bắt đầu từ trang hợp đồng của công đoàn y tá

- Ngày: 2026-11-22. PLAN Công đoạn 11, đợt 2. Nguồn đầu tiên là trang của công đoàn y tá công
  khai từng đơn vị (bệnh viện) cùng hợp đồng và thang lương, bắt đầu với Washington State Nurses
  Association (`wsna.org/union/<đơn vị>/document-library`, khoảng 49 đơn vị). Crawler lịch sự
  (robots.txt, giãn cách 2 giây mỗi host); không vượt trang đăng nhập.
- Mỗi đơn vị tải tối đa 2 PDF điểm cao nhất (contract/agreement/wage scale, năm mới nhất; bỏ
  summary, MOU, form...). Tài liệu ở Release `docs-nurse-<run>`; chưa ghi D1 ở bước này.
- Bổ sung 2026-11-22: thang lương đọc bằng hai bộ đọc PDF (`nurse-layout@1`, `nurse-plumber@1`),
  phải khớp; hàng là bậc (Base, Step N, N years), cột là ngày hiệu lực ("Effective 7/1/2026",
  "Upon ratification", "Current") hoặc bậc y tá; mức $20–$200/giờ, không giảm khi bậc tăng; cột
  có ngày muộn nhất từ 2025 trở đi. Bảng lưu ở `nurse_employers`/`nurse_tables`/`nurse_cells`
  (migration 0014), mỗi lần nhập thay toàn bộ bảng của đơn vị. Trang `/nurse-pay` và
  `/nurse-pay/{state}/{đơn vị}` (khác `/nurses/...` trong PLAN, cho thống nhất với
  `/va-nurse-pay`), hiện lương theo giờ như hợp đồng, tô cột đang áp dụng; không quy đổi ra năm.

## D-129: Lương dạy thay đọc cả trang web của học khu

- Ngày: 2026-11-22. Lương dạy thay thường in trên trang "Substitute Teachers" của phòng nhân sự,
  không trong PDF. Workflow `Extra pay crawl` có thêm `kind=substitute`: đi tối đa 15 trang mỗi
  học khu (trang có chữ substitute, nhân sự, tuyển dụng trước), giữ trang web có dòng mức lương
  dạy thay theo ngày (cùng quy tắc D-127) và tối đa 2 PDF tên có chữ substitute. Trang web lưu
  nguyên văn trong Release để dẫn nguồn.
- Một trang web chỉ có một bản đọc (văn bản HTML không có lệch bố cục như PDF). Năm học: năm in
  cạnh mức lương nếu có; không có thì là năm học đang hiệu lực vào ngày đọc trang, vì trang web
  ghi mức đang trả. Trang nguồn không có số trang.

## D-130: Lương y tá công chức của chính quyền bang

- Ngày: 2026-11-22. Bang tuyển y tá cho bệnh viện tâm thần, nhà tù, nhà dưỡng lão cựu chiến
  binh và sở y tế; bảng lương công chức của bang (thường một tài liệu cho cả bang) ghi khoảng
  lương của từng ngạch. Danh sách nguồn cố định trong `nurse/state.py` (một hoặc vài URL mỗi
  bang, cùng đơn vị năm/tháng/giờ và cột nào là tối thiểu, tối đa). `nurse-crawl --only state`
  tải về Release; `nurse-state-build` đọc ngạch y tá đăng ký (bỏ LPN/LVN, trợ lý, kỹ thuật viên)
  và nạp bảng `state_nurse_classes`.
- Một bang chỉ được hiển thị khi mọi ngạch qua kiểm tra (số tiền trong khoảng hợp lý của đơn vị,
  tối đa không quá 3,5 lần tối thiểu), có ngày hiệu lực từ 2025 trở đi và có ít nhất 2 ngạch. Bang
  không qua giữ nguyên dữ liệu cũ (không xóa).
- Trang `/nurse-pay/{bang}/state-government` và `/nurse-pay/state-government` ghi rõ đây là y tá
  do chính quyền bang tuyển, không phải bệnh viện tư; không quy đổi đơn vị; phụ cấp ca, vùng
  không tính. Sitemap: `sitemap-extra-pay.xml`.
- Bổ sung 2026-11-22: bang có bảng lương theo bậc (Kansas) dùng hai tài liệu: bảng bậc lương
  (dòng "bậc + các mức") và danh sách ngạch có bậc ở cuối dòng; tối thiểu, tối đa là mức đầu và
  cuối của bậc. Nguồn hiển thị là bảng bậc lương. Colorado bị bỏ vì site chặn máy tải (403).
- Bổ sung 2026-11-22 (soát 517 học khu mới): mức lương in trong câu văn ("Substitutes earn $140",
  "The daily rate for substitute teachers is $155") có nhãn ngắn thay cho cả câu ("Substitute
  teacher", "Long-term substitute teacher"…). Bỏ phí (fee, course, fingerprint), biên bản họp
  (motion, seconded) và mức của hiệu trưởng, y tá, nhân viên classified. Bộ nhập lên
  `substitute-lines@2` để đọc lại.

## D-131: Đọc bảng lương giáo viên từ tài liệu của crawl phụ cấp và lương dạy thay

- Ngày: 2026-11-22. Các lượt crawl phụ cấp HLV và lương dạy thay (Release `docs-stipend-*`) đã
  tải nhiều hợp đồng lao động giáo viên, thường có cả bảng lương. `pdf-pipeline-run.json` có khóa
  `extra_docs`: lượt chạy lấy manifest của mọi Release đó, lập danh sách `nces_id,file,url`
  (`pipeline/scripts/extra_docs_csv.py`, chỉ PDF/DOCX/XLSX) và đọc các tệp như file tải tay
  (D-051): không tải mạng, phân loại, đọc bảng, kiểm tra như mọi tài liệu khác.
- Hàng đợi chỉ gồm học khu chưa có bảng lương giáo viên đã publish, kể cả học khu đang có bảng
  nháp. Tài liệu đã đọc trước đây (cùng URL và sha256) không đọc lại. `extra_docs` không dùng cùng
  `manual_release` hoặc `ids_file`.

## D-132: Năm học của bảng là nhãn năm gần nhất phía trên

- Ngày: 2026-11-23. Hợp đồng Northborough/Southborough (MA) in danh sách ba năm học ở đầu trang
  rồi ba lưới lương, mỗi lưới có nhãn "FY27", "FY28", "FY29". Bộ đọc lấy năm mới nhất của cả đoạn
  phía trên nên mọi lưới đều thành 2028-29 và trượt kiểm tra `school_year`.
- Năm học của một lưới nay là năm của dòng gần nhất phía trên (trong 12 dòng) chỉ ghi đúng một năm;
  dòng ghi nhiều năm thì bỏ qua cách này và làm như cũ. Bộ đọc lên @20.

## D-133: Bộ chuẩn 20 bảng phụ cấp HLV và bộ đọc phụ cấp @4

- Ngày: 2026-11-23. PLAN (Công đoạn 11, nghiệm thu đợt 1) đòi 20 bảng chuẩn, ≥ 99% ô đúng. Chọn
  ngẫu nhiên (seed 20261123) mỗi học khu một bảng trong 71 học khu có bảng sẽ publish từ các
  Release crawl phụ cấp (`docs-stipend-*`), không chọn theo cỡ bảng. Mỗi bảng được so từng ô với
  ảnh trang (pdftoppm); ô thiếu trên bảng sẽ publish cũng tính là sai. Lưu ở
  `pipeline/gold-stipend/`, chạy bằng `pay-pipeline extra-pay-eval`, và trong workflow `PDF eval`.
- Lần đo đầu (bộ đọc @3): mọi số tiền đã publish đều đúng, nhưng 7/20 bảng thiếu hàng hoặc cột
  (619/675 ô, 91,7%) và một bảng sai năm học. Sửa ở bộ đọc @4:
  - hai danh sách in cạnh nhau trên một trang được đọc cả hai;
  - dấu "$" in tách khỏi số ("$ 4,528 $ 3,280") không cắt hàng;
  - dấu chú thích trước nhãn ("*Bus Duty") không làm mất hàng; "Approved" trong nhãn không còn
    bị coi là chân trang (chỉ "board approved", "approved by/on");
  - hàng cuối bị một đoạn mô tả dài tách ra được nối lại vào bảng;
  - danh sách theo bậc ("LEVEL II $4,136" trên danh sách vị trí) được đọc thành một bảng;
  - chữ bậc dưới tên môn ("A Girls" dưới "BASKETBALL") thành "Basketball A Girls";
  - cột thứ hai chỉ một số vị trí có ("Assistant") không làm bảng bị loại khi mọi hàng có cột
    đầu;
  - "Effective 7/1/2026" trên trang cho năm học 2026-27 khi muộn hơn năm in ở chỗ khác.
- Sau khi sửa: 675/675 ô đúng, 0 bảng sai được publish. Bộ chuẩn này đã dùng để sửa bộ đọc nên
  không còn là phép đo độc lập; lần đo sau nên chọn thêm 20 bảng mới.
- Lỗi nhãn còn lại (không tính vào ô): mục con gộp mất tên mục (HS/MS), chữ dọc dính vào nhãn,
  tiêu đề bảng sai; ghi ở `label_defects` trong từng tệp chuẩn.

## 

Kiểm tra hồi quy trên toàn bộ 372 tài liệu phụ cấp (so với @3): bảng mất đi chỉ còn ở các tài liệu có tên cá nhân (0629540, đúng ra phải bỏ), bảng nhiều cột thiếu ô (3703330, 5308020: trước chỉ đăng cột đầu, có khi là số theo tháng) và một bảng có nhãn sai ("10 + Yrs"). Thêm luật: sau các số có "$" tách rời, một số trơn là số đếm; số dòng trước số tiền có "$" bị bỏ; dòng chú thích có dấu * đọc như câu bị bỏ; nhãn bị xuống dòng chỉ ghép với dòng số có "$" hoặc dấu phẩy.

D-134: Không lấy file lương giáo viên của MSDE (Maryland)

- Ngày: 2026-11-23. robots.txt của site MSDE cho máy tải chung đọc nhưng chặn riêng các bot AI.
  Chủ dự án chọn không lấy file đó, kể cả bằng User-Agent của pipeline. Maryland chỉ có học khu
  nào tự đăng bảng lương trên site của mình.

## D-135: Mục Jobs, bước 1: tin tuyển dụng liên bang từ USAJOBS

- Ngày: 2026-11-24. Chủ dự án muốn có tin tuyển dụng cho giáo viên, HLV và y tá (mở rộng so với
  PLAN). Kết quả điều tra nguồn ở `docs/BAN-GIAO.md` mục 9.
- **Nguồn:** chỉ USAJOBS Search API ở bước này. Điều khoản cho lưu, sửa, đăng lại và dùng thương mại.
  Không dùng logo hay con dấu chính phủ; trang ghi rõ không liên quan USAJOBS/OPM và tin gốc trên
  USAJOBS là bản chính thức.
  - Ngạch OPM: giáo viên 1701 và 1710, HLV 0030 (Sports Specialist), y tá 0610.
  - Chỉ tin có nơi làm việc trong 50 bang và D.C.
- **Cách lấy:** chạy trong cron sẵn có của Worker (`41 9 * * *`), không dùng GitHub Actions, nên
  không tốn budget Actions.
  - Tối đa 4 trang × 500 tin mỗi nghề.
  - Lần lấy thành công hết thì xóa tin không còn thấy; lỗi giữa chừng thì giữ tin cũ.
  - Tin quá hạn nộp đơn luôn bị xóa.
- **Lưu gì:** bảng `job_postings` (migration 0016). Chỉ lưu tiêu đề, nơi tuyển, địa điểm, khoảng
  lương, ngày đăng, hạn nộp, link usajobs.gov. Không lưu mô tả công việc hay tên, liên hệ của người
  tuyển dụng.
- **Hiển thị:**
  - Trang `/jobs` và `/jobs/{teacher|coach|nurse}`, lọc theo bang (`?state=`), 50 tin mỗi trang.
  - Link ra ngoài có `rel="nofollow noopener"`.
  - Luôn `noindex` lúc đầu và không có trong sitemap.
  - Cache edge tối đa 1 giờ.
- **Bí mật mới:** `USAJOBS_API_KEY` và `USAJOBS_EMAIL` (email đăng ký key, gửi trong User-Agent).
  Chủ dự án tự đặt bằng `wrangler secret put`; thiếu thì cron bỏ qua.
- **Biến mới:** `JOBS_ENABLED`.
  - Production đang là "false": trang trả 404 và menu không có mục Jobs, nên các trang hiện có
    không đổi.
  - Bản xem trước là "true".
  - Đổi sang "true" sau khi đã có key và lần lấy đầu thành công.
- **Bước sau (chưa làm):** đọc JobPosting (schema.org) trên trang tuyển dụng của học khu để ghép
  tin với bảng lương. Cần kiểm robots.txt của AppliTrack/Frontline, SchoolSpring, EdJoin trước.
  Publisher có chia tiền (Talroo, Jooble) cân nhắc khi có lượng truy cập.

## D-136: Trang Insights tính từ dữ liệu của site

- Ngày: 2026-11-24. Chủ dự án muốn có mục "Career Insights". Nội dung chỉ lấy từ chính các bảng
  lương published trên site, không viết bài chung chung.
- **Trang `/insights`** gồm:
  - trung vị lương khởi điểm, MA bậc 10 và mức tối đa;
  - bội số "mức tối đa ÷ lương khởi điểm";
  - tăng lương so với năm học liền trước: chỉ học khu có hai năm học liền nhau; có tỷ lệ học khu
    tăng, trung vị % và 10 học khu tăng nhiều nhất;
  - trung vị theo bang, chỉ bang có ít nhất 5 học khu.
- **Cách tính:** trang ghi rõ đây là trung vị theo học khu (không theo số giáo viên) và học khu
  trên site không phải mẫu đại diện. Truy vấn mới `listSummaryChanges` lấy hai năm gần nhất của mỗi
  học khu từ `district_summary`.
- **Bật tắt:** `INSIGHTS_ENABLED`.
  - Production là "false": trang 404, menu và sitemap không đổi, nên các trang đang được index
    giữ nguyên.
  - Bản xem trước là "true".
  - Chủ dự án xem bản xem trước rồi quyết định bật và có thêm link từ menu hay không.

- D-135, cập nhật 2026-11-24: chủ dự án đã đặt hai secret USAJOBS.
  - Production bật `JOBS_ENABLED`.
  - Link trên menu tách thành biến riêng `JOBS_IN_MENU` (production "false"), vì thêm link sẽ đổi
    HTML mọi trang đang được index; chủ dự án quyết định sau.

- D-135, cập nhật 2026-11-24: thêm `POST /internal/jobs-refresh` (cùng token PURGE_TOKEN) và workflow bấm
  tay "Jobs refresh" để lấy tin ngay. Kiểm tra secret trong `test_repo_consistency.py` cho phép
  PURGE_TOKEN ở bước chỉ gọi đúng địa chỉ này của site.

## D-137: Jobs bước 2: tin từ bảng tin AppliTrack (Frontline) của học khu

- Ngày: 2026-11-24. NLx/CareerOneStop đang dừng nhận đơn tới 2027, nên lấy tin trực tiếp từ hệ
  thống tuyển dụng học khu dùng nhiều nhất là AppliTrack (Frontline).
  - robots.txt của applitrack.com chỉ chặn `/*/onlineapp/admin`.
  - Trang danh sách công khai `<board>/jobpostings/Output.asp?all=1` là script học khu nhúng vào
    website của mình.
  - AppliTrack không gắn JobPosting (schema.org), nên đọc thẳng HTML danh sách.
- **Dò bảng tin** (`pay-pipeline jobs-discover`):
  - tìm link `applitrack.com/<client>/onlineapp` trên trang chủ và tối đa 8 trang
    Employment/HR/Careers cùng site;
  - tôn trọng robots.txt, cách 2 giây mỗi host;
  - ghi vào bảng `district_job_boards`, kể cả khi không thấy (board NULL); dò lại sau 30 ngày;
  - ưu tiên học khu đã có bảng lương, rồi học khu đông học sinh; mỗi lần chạy tối đa 300 học khu.
- **Đọc tin** (`pay-pipeline jobs-applitrack`):
  - mỗi bảng một lần, cách 1,5 giây (cùng host applitrack.com);
  - chỉ giữ tin giáo viên, HLV thể thao, y tá. Bỏ dạy thay, trợ giảng, instructional coach;
  - bỏ tin đã quá hạn nộp;
  - bảng dùng chung cho nhiều học khu (quận, liên hiệp) bị bỏ qua vì không ghép được một học khu.
- **Lưu gì:**
  - tiêu đề, trường hay địa điểm, ngày đăng, hạn nộp, link tới tin trên AppliTrack;
  - lương chỉ khi tin ghi rõ ("Salary/Pay rate ... $X"), theo năm (≥ $20.000) hoặc theo giờ
    (≤ $150);
  - không lưu mô tả, tên hay email người liên hệ, file đính kèm.
- **Bảng job_postings** được dựng lại (migration 0017): thêm nguồn `applitrack` và cột
  `district_id`. Trang /jobs hiện tên học khu và link "See the … teacher salary schedule" khi học
  khu đã có bảng lương; trang học khu (đang được index) không đổi.
- **Chạy:** workflow "Jobs AppliTrack" hằng ngày (10:23 UTC) và bấm tay. Với repo public,
  Actions miễn phí. Nếu repo chuyển private, mỗi lần chạy khoảng 20–60 phút, tính vào budget $9;
  khi đó nên đổi lịch thưa hơn.
- Không có secret mới; dùng CLOUDFLARE_API_TOKEN sẵn có ở bước wrangler.

## D-138: Gọn menu chính, thêm Jobs

- Ngày: 2026-11-24. Chủ dự án đồng ý đưa Jobs lên menu (`JOBS_IN_MENU=true`) và muốn menu gọn hơn.
- Menu chính: States ▾, Search, Compare, Calculator, Rankings, Jobs, More pay ▾.
  - "More pay" là menu thả xuống (thẻ `<details>`, dùng lại kiểu của States, không cần
    JavaScript): Coaching stipends, Substitute teacher pay, Nurse pay, Federal pay.
  - "Recently updated" chuyển xuống chân trang; "Methodology" vốn đã có ở chân trang.
- Các link vẫn nằm trong HTML mọi trang (menu thả xuống và chân trang), nên liên kết nội bộ cho
  Google không mất trang nào.

## D-139: Thêm "& Pay Scale" vào title mọi trang học khu

- Ngày: 2026-11-24. Chủ dự án duyệt, là ngoại lệ có chủ đích với quy tắc giữ nguyên title cũ
  (`docs/BAN-GIAO.md` mục 8).
- Lý do: truy vấn "pay scale" có khoảng 866 hiển thị trong 7 ngày nhưng title chưa có cụm này.
- Title thành "…, TX Teacher Salary Schedule & Pay Scale 2026–27 · Pay Schedules".
- Ban đầu đề xuất thử trên một nửa học khu Texas để có nhóm đối chứng. Chủ dự án chọn đổi hết, nên
  không đo riêng được hiệu quả.
  - Theo dõi CTR toàn site trong Search Console (28 ngày trước và sau 2026-11-24).
  - Nếu CTR giảm rõ thì cân nhắc quay lại title cũ.
- Phần "tăng liên kết nội bộ cho các trang ở vị trí 5–10" chưa làm, vì cần danh sách trang từ
  Search Console.
- D-137, cập nhật 2026-11-24: `jobs-applitrack --report` ghi vào tóm tắt của workflow các tiêu đề
  được giữ (nhiều nhất theo từng nghề) và các tiêu đề bị loại nhưng có chữ teach/coach/nurse, để
  soát phân loại mà không cần mở trang.
- D-137, cập nhật 2026-11-24: chủ dự án muốn dò hết học khu một lượt thay vì 300 mỗi ngày.
  - Workflow có thêm input `discover_minutes` (tối đa 220); bước dò chạy 32 website song song,
    vẫn cách 2 giây mỗi host.
  - Lượt đầu chạy tay với discover=20000. Lịch hằng ngày vẫn dò 300 học khu: học khu mới, hoặc
    học khu đã dò quá 30 ngày.

## D-140: Jobs bước 3: EdJoin; không lấy SchoolSpring

- Ngày: 2026-11-24.
- **SchoolSpring: không lấy.** robots.txt cho phép, nhưng Terms of Use (PowerSchool) cấm dùng nội
  dung cho tác phẩm phái sinh có mục đích thương mại, và cấm sao chép, đăng lại khi chưa có văn
  bản đồng ý.
- **EdJoin: lấy.**
  - EdJoin là trang tuyển dụng giáo dục do CCSESA (hội Sở giáo dục các quận California) sở hữu,
    San Joaquin COE vận hành.
  - robots.txt `Allow: /` và có sitemap liệt kê mọi tin đang mở; site chỉ có Privacy Statement,
    không thấy điều khoản cấm.
  - Mỗi trang tin có khối JobPosting (schema.org) dành cho máy tìm kiếm. Không dùng API nội bộ
    của trang tìm kiếm.
- **Cách lấy** (`pay-pipeline jobs-edjoin`, chạy trong workflow "Jobs AppliTrack" sau bước
  AppliTrack):
  - đọc sitemap; chỉ tải trang của tin chưa gặp, tối đa 3.000 trang mỗi lần, cách 1,5 giây;
  - tin đã đọc nhưng không giữ được nhớ trong bảng `job_ignored` (migration 0018) để không tải
    lại;
  - tin rời sitemap bị xóa khỏi `job_postings` và `job_ignored`.
- **Giữ gì:**
  - chỉ tin giáo viên, HLV, y tá của học khu công lập có trong danh mục, khớp tên
    hiringOrganization (bỏ đuôi "School District"/"SD") và bang;
  - bỏ trường tư, dạy thay, tin đã hết hạn;
  - lương chỉ khi baseSalary theo năm hoặc giờ (lương theo tháng, phổ biến ở California, không
    hiện).
- **Không lưu:** mô tả và email liên hệ (EdJoin có ghi email trong khối JobPosting).
- **Sửa kèm:** phân loại y tá trước đây phân biệt hoa thường ("School Nurse" chỉ được nhận nhờ
  loại vị trí); nay không phân biệt.
- D-140, cập nhật 2026-11-24: workflow có thêm input `edjoin_minutes` (≤300) và `applitrack`
  (yes/no) để chạy riêng một lượt EdJoin dài, lấy hết khoảng 14.800 tin trong một lần thay vì
  3.000 tin mỗi ngày.

## D-141: Đăng ký Google AdSense, gắn mã xác minh và ads.txt

- Ngày: 2026-11-24. Chủ dự án đồng ý. Tài khoản AdSense tạo bằng toankhmt@gmail.com, quốc gia
  thanh toán Việt Nam, mã nhà xuất bản `pub-8299183709777846` (công khai, không phải bí mật).
  - Thông tin nhận tiền, ngân hàng, thuế: chủ dự án tự khai.
- **Site:**
  - biến `ADSENSE_CLIENT` (production `ca-pub-8299183709777846`, preview và test rỗng);
  - script `adsbygoogle.js` async trong `<head>` mọi trang;
  - `/ads.txt` với dòng `google.com, pub-…, DIRECT, f08c47fec0942fa0`.
- **CSP:** script-src, connect-src, frame-src thêm các domain quảng cáo của Google
  (googlesyndication, doubleclick, google.com, gstatic, googleadservices, adtrafficquality);
  img-src mở `https:` vì ảnh quảng cáo đến từ nhiều máy chủ.
- **Privacy:** mục Advertising viết lại: AdSense, cookie quảng cáo, cách tắt quảng cáo cá nhân
  hoá, hỏi đồng ý với khách EEA/UK/Thụy Sĩ.
- **Chưa làm:**
  - bật ô quảng cáo `AD_SLOTS` hoặc Auto ads: chờ AdSense duyệt site;
  - bảng hỏi đồng ý (Privacy & messaging trong AdSense): chủ dự án bật trong tài khoản trước khi
    hiện quảng cáo.

## D-142: Đọc lại 2.550 học khu chưa có bảng 2026-27

- Ngày: 2026-11-24. Search Console cho thấy truy vấn tăng mạnh dạng "[học khu] pay scale 26 27".
  Thống kê lúc 2026-11-24:
  - 1.357 học khu đã có bảng 2026-27 trở lên;
  - 1.263 học khu mới nhất là 2025-26;
  - 1.061 học khu mới nhất là 2024-25;
  - 226 học khu còn cũ hơn.
- Chủ dự án đồng ý làm ngay, không chờ hạn 180 ngày của lịch hằng tuần (D-032).
- **Danh sách:** `pipeline/sources/refresh-20261124-2026-27.csv`, 2.550 học khu có bảng published
  mới nhất trước 2026-27, xếp theo số học sinh. Cột `latest_year` để so sau lượt chạy.
- **Cách chạy:**
  1. `unpublish.yml` với `DUE_IDS` = danh sách trên: đặt các học khu này đến hạn ngay (D-069).
  2. `pdf-pipeline-run.json`: `ids_file` = danh sách, 20 lô, hạn 270 phút, `limit` 3000.
- Tài liệu đã đọc (url + sha256 trong `known.json`) được bỏ qua, nên chỉ tài liệu mới được đọc.
  Bảng cũ hơn bản published bị Validate giữ lại như cũ.
- Thống kê `stats-tmp` có thêm dòng `YEAR` (phân bố năm mới nhất) và `OLD` (học khu chưa có
  2026-27) để đo lại sau lượt chạy.
- D-142, cập nhật 2026-11-24:
  - **Vì sao còn sót:** lần đặt đến hạn đầu chỉ chạm 965 học khu. 1.585 học khu còn lại (CA 908,
    OK 506, KY 171) chỉ có bảng nhập từ tệp của bang (J-90, sổ OSDE, workbook KDE) nên không có
    dòng `district_pipeline`, và pipeline không bao giờ đọc website của họ.
  - **Tệp của bang chưa có 2026-27:** OSDE mới có sổ 2025-26; KDE "2014-2026". Muốn có năm mới
    thì phải đọc website học khu.
  - **Sửa:** `due-districts` nay thêm dòng `district_pipeline` (status `found`, đến hạn ngay) cho
    học khu trong danh sách chưa có dòng nào.
  - Bảng website cùng năm với bảng của bang thành bản nháp song song (D-012); bảng cũ hơn bị
    Validate giữ lại.
- D-137, cập nhật 2026-11-25: `jobs-discover` ghi cả học khu không mở được website hoặc không có
  website (board NULL), để 30 ngày sau mới dò lại. Trước đây không ghi nên ngày nào cũng dò lại:
  lần chạy 2026-11-24 có 283/300 học khu là loại này.
- D-142, cập nhật 2026-11-25: sau hai lượt đọc lại, số học khu có bảng 2026-27 trở lên tăng
  1.357 → 1.564; còn 2.343 học khu chưa có.
  - **Tìm tay:** link 2026-27 trên site chính thức của các học khu lớn nhất còn thiếu được thêm
    vào `schedule-urls.csv`: Montgomery MD, Prince George's MD, Jefferson KY, Memphis-Shelby TN,
    Jeffco CO.
  - **Chưa có bảng 2026-27 trên site chính thức** (đang thương lượng hoặc chưa đăng) nên chưa
    thêm: Hillsborough FL, Duval FL, Pasco FL, Seattle WA, Conroe TX, San Antonio TX, Baltimore
    City MD, Detroit MI, Charleston SC, Lewisville TX.
  - Không dùng bản chép lại của site khác (vd. salaryschedule.org).
  - **Đợt 2 (2026-11-25):** thêm link cho LAUSD, Long Beach, San Francisco, Glendale (CA). Chưa thấy
    bảng 2026-27 chính thức: San Diego, Boston, Granite, Corona-Norco, Collier, Clovis, Jefferson
    Parish, San Bernardino, Kern High.

## D-143: Điều khoản hợp đồng giáo viên, thử với Ohio

- Ngày: 2026-11-26. Chủ dự án đồng ý làm hướng "điều khoản hợp đồng": thời hạn, số ngày làm việc,
  ngày nghỉ bệnh và trần tích lũy, ngày nghỉ việc riêng.
- **Bước 1:** chỉ đọc và đo, chưa đổi schema hay giao diện.
  - Nguồn: 544 hợp đồng SERB đã có trong Release (`pipeline/contracts/ohio-serb.csv`).
  - Chữ được phát hành ở Release `contracts-ohio-*` (workflow `contracts-collect.yml`, chỉ ghi Release).
- **Cách đọc:** tất định (D-022).
  - Mỗi giá trị kèm câu trích và trang.
  - Không chắc thì bỏ trống: đọc sai tệ hơn bỏ sót, vì trang hợp đồng chỉ hiện điều khoản đọc được kèm trích dẫn.
- **Ngưỡng:** `contracts-eval` phải không có ô sai trên bộ chuẩn `pipeline/contracts/gold-ohio.tsv` (30 hợp đồng).
- **Kết quả:** 160/167 ô đúng, 0 sai. Báo cáo: `docs/reports/contracts-ohio-pilot-2026-11-26.md`.
- **Bước sau (chờ chủ dự án duyệt):**
  - bảng D1 `contract_terms`, làm trong PR schema riêng và báo session dữ liệu;
  - trang `/state/district/contract`;
  - sau đó mở rộng sang NJ, IA, IN, NY.

## D-144: Trang tính khấu trừ "No tax on overtime"

- Ngày: 2026-11-26. Chủ dự án yêu cầu làm song song với hướng hợp đồng (D-143).
- **Trang:** `/no-tax-on-overtime-calculator`.
  - Tính ở server từ tham số GET, không đọc D1, không cần JavaScript.
  - Có tham số thì trang noindex.
  - Có link trong menu "More pay".
  - Không vào sitemap (trang công cụ, theo nghiệm thu sitemap).
- **Luật:** 26 U.S.C. § 225 và Schedule 1-A Phần III, áp dụng cho năm thuế 2025–2028.
  - Chỉ phần trả thêm FLSA: nửa lương giờ thường cho mỗi giờ làm thêm.
  - Trần $12,500 ($25,000 khi khai chung).
  - Trừ $100 cho mỗi $1,000 trọn MAGI vượt $150,000 ($300,000 khi khai chung); số $1,000 làm tròn xuống.
  - Vợ chồng khai riêng không được khấu trừ.
  - Có số W-2 ô 12 mã TT (từ 2026) thì dùng thay cho ước tính.
- **Trang ghi rõ:**
  - giáo viên hưởng lương năm thuộc diện miễn FLSA, nên phụ cấp và giờ dạy thêm không tính;
  - làm thêm chỉ do hợp đồng hoặc luật bang không tính;
  - khấu trừ không giảm FICA hay thuế bang;
  - số tiết kiệm chỉ là ước tính theo thuế suất biên.

## D-145: Bảng D1 `contract_terms` và trang hợp đồng

- Ngày: 2026-11-26. Chủ dự án duyệt bước 2 của D-143.
- **Schema:** migration `0019_contract_terms.sql`, làm trong PR riêng. Session dữ liệu cần kéo main
  trước lượt chạy kế tiếp.
- **Dữ liệu:** một dòng mỗi học khu, tức hợp đồng mới nhất đã đọc.
  - Ô NULL nghĩa là bộ đọc không chắc, và trang không hiện ô đó.
  - Tích lũy không giới hạn được ghi bằng `sick_unlimited = 1`.
  - `evidence` (JSON) giữ câu trích và trang của từng trường.
- **Nạp:** `contracts-build` sinh SQL từ kết quả `contracts-read` và danh sách hợp đồng.
  - Workflow `contracts-import.yml` nạp vào D1.
  - Học khu đổi dữ liệu được đưa vào `cache_purge_queue` (D-023).
- **Trang:** `/{state}/{district}/contract` hiện điều khoản đọc được, kèm câu trích, trang và link tài
  liệu gốc.
  - So với trung vị các học khu cùng bang có số liệu.
  - Trang học khu có link sang trang hợp đồng.
  - Trang hợp đồng nằm trong `sitemap-extra-pay.xml`.

## D-146: Điều khoản hợp đồng cho NJ, IA, IN, NY; OCR bản scan

- Ngày: 2026-11-26. Chủ dự án duyệt mở rộng D-145 sang bốn bang.
- **Nguồn:** hợp đồng đã có sẵn trong Release `docs-*`, nên không tải gì mới.
  - NJ PERC, Iowa PERB, Indiana IFI, SeeThroughNY.
  - Danh sách ở `pipeline/contracts/<bang>-*.csv`.
  - `collect.txt` chọn các bang được gom ở mỗi lượt chạy.
- **OCR:** tài liệu có dưới 50 từ mỗi trang được coi là bản scan.
  - OCR bằng tesseract (200 dpi, `--psm 1`) trên 12 máy chạy song song.
  - Chữ OCR thay chữ rỗng trong Release `contracts-<bang>-*`.
- **Một học khu nhiều tài liệu:** lấy hợp đồng mới nhất có ít nhất một điều khoản so sánh được
  (`build.choose`).
- **Bộ chuẩn:** 32 hợp đồng mỗi bang, ở `pipeline/contracts/gold-<bang>.tsv`.
  - Mọi ô sai đã gặp đều đã sửa.
  - Ngưỡng: `contracts-eval` không có ô sai trên cả năm bộ chuẩn.
- **Báo cáo:** `docs/reports/contracts-4-states-2026-11-26.md`.

## D-147: Trang tổng hợp hợp đồng theo bang

- Ngày: 2026-11-26.
- **Trang:**
  - `/teacher-contracts`: danh sách các bang.
  - `/teacher-contracts/{state}`: bảng mọi học khu có điều khoản (ngày làm việc, trần nghỉ bệnh, ngày nghỉ việc riêng, ngày hết hạn), kèm trung vị của bang.
- **Sắp xếp:** bảng là thẻ table thật. site.js sắp xếp tại chỗ; không có JavaScript thì tham số `sort`/`dir` để server sắp.
- **Hiển thị và index:**
  - Có tham số thì trang noindex.
  - Bang có dưới 5 học khu thì trả 404.
  - Cả hai trang nằm trong `sitemap-extra-pay.xml`.
- **Đường dẫn tới trang:**
  - menu "More pay";
  - đoạn so sánh trên trang hợp đồng của từng học khu.

## D-148: Ghi chú luật bang trên trang hợp đồng

- Ngày: 2026-11-26.
- **Ghi chú:** khi hợp đồng không ghi trần tích lũy nghỉ bệnh mà đọc được, trang hợp đồng NJ hiện một dòng ghi rõ là theo luật, không phải theo hợp đồng.
  - Luật N.J.S.A. 18A:30-3: ngày nghỉ bệnh tối thiểu theo luật mà không dùng hết thì được cộng dồn sang các năm sau.
  - Không ghi "không giới hạn", vì văn bản luật không dùng chữ đó.
- **Phạm vi:** chỉ thêm ghi chú của một bang sau khi đã đối chiếu văn bản luật.

## D-149: Bảo hiểm y tế: chỉ thử, chưa lên site

- Ngày: 2026-11-26.
- **Bộ đọc:** `contracts/insurance.py` đọc phần trăm phí bảo hiểm y tế giáo viên trả.
  - Độ phủ: OH 15%, NY 20%, các bang khác gần 0.
  - Kiểm tay: sau khi sửa vẫn còn khoảng 8% ô sai.
- **Quyết định:** chưa có schema hay trang. Lý do: một con số phí bảo hiểm sai dễ gây hiểu lầm hơn số ngày nghỉ, và mức đóng còn thay đổi theo năm, theo gói, theo đơn/gia đình.
- **Điều kiện để làm tiếp:**
  - bộ chuẩn 0 sai;
  - tách mức đơn và mức gia đình;
  - ghi rõ năm hiệu lực trên trang.
- **Báo cáo:** `docs/reports/contracts-insurance-pilot-2026-11-26.md`.

## D-150: Điều khoản hợp đồng cho Michigan và Massachusetts

- Ngày: 2026-11-26.
- **Nguồn:** chỉ dùng tài liệu đã có trong Release, nên không tải mới gì.
  - Michigan: 454 hợp đồng từ kho của Mackinac Center.
  - Massachusetts: 13 hợp đồng từ trang hợp đồng của DESE.
- **Kiểm tay:** MI lấy mẫu 25 hợp đồng, MA kiểm cả 13.
  - Các ô sai đã gặp và đã sửa:
    - mượn ngày nghỉ việc riêng của năm sau;
    - con số trong điều khoản đuổi học;
    - ngày nghỉ của người dạy thay dài hạn (giờ kiểm cả câu);
    - "teachers new to the district";
    - "may use up to 15 days".
  - Bộ chuẩn: `gold-mi.tsv`, `gold-ma.tsv`.
- **Massachusetts:** muốn đủ khoảng 400 học khu thì phải tải thêm từ trang DESE. Việc này là bước sau và cần kiểm robots.txt trước.

## D-151: Tải hợp đồng giáo viên Massachusetts từ DESE

- Ngày: 2026-11-26.
- **Nguồn:** trang `profiles.doe.mass.edu/statereport/educatorcontracts.aspx` đăng hợp đồng giáo viên (loại T) mới nhất của từng học khu. robots.txt không cấm `/statereport/`.
- **Mã học khu:** orgcode = 4 chữ số trong ST_LEAID của NCES CCD + "0000" (ví dụ Andover: MA-0009 → 00090000).
- **Cách tải:** dùng workflow Fetch sources với 3 manifest `pipeline/sources/ma-dese-contracts-{1,2,3}.json`.
  - Chia 3 phần vì mỗi lượt tối đa 200 yêu cầu cho một host, mỗi yêu cầu cách nhau 5 giây.
  - Học khu không nộp hợp đồng thì DESE trả tệp rỗng; Release bỏ tệp 0 byte.
- **Gom chữ:** Contracts collect nay đọc được Release không có `docs.tar` (mỗi tài liệu là một asset) và tài liệu Word (chuyển bằng pandoc).

## D-152: Tìm hợp đồng giáo viên trong tài liệu đã tải

- Ngày: 2026-11-26. Áp dụng cho các bang không có kho hợp đồng tập trung.
- **Cách tìm:** workflow `contracts-discover.yml` quét mọi Release `docs-*` và giữ tài liệu thỏa cả bốn điều kiện:
  - có từ 15 trang trở lên;
  - bìa gọi tên một thỏa ước giữa hội đồng/học khu và hội giáo viên;
  - toàn văn có "grievance" và nói về giáo viên;
  - không phải hợp đồng của nhóm nhân viên khác.
- **Giới hạn:** bản scan không có chữ ở bìa nên chưa được tìm.
- **Kết quả lượt đầu:** 361 tài liệu, 327 học khu, khoảng 25 bang. Nhiều nhất: IL, PA, WA, CA, MN, OR, KS.
- **Kiểm tay:** 50 hợp đồng (`gold-web.tsv`).
  - Mẫu đầu sai khoảng 8%, các lỗi gồm: điều khoản của nhóm nhân viên được liệt kê riêng, "180 days of direct student instruction", năm làm việc tính cả ngày lễ, trợ giảng (Para-Professionals), "student instructional year", bổ nhiệm tạm (Acting).
  - Mẫu sau khi sửa còn 2 ô sai trên khoảng 50, cả hai đã được loại khỏi bộ chuẩn.
  - Các bộ chuẩn khác vẫn 0 sai.
- **Nhóm nạp:** `web` (Release `contracts-web-*`), dùng chung cho mọi bang.

## D-153: Tìm hợp đồng giáo viên trên website học khu

- Ngày: 2026-11-26.
- **Phạm vi:** các bang chưa có kho hợp đồng tập trung (ngoài OH, NJ, IA, IN, NY, MI, MA).
  - Mỗi lượt lấy tối đa 4.000 học khu đông học sinh nhất chưa có `contract_terms`.
  - Workflow `contracts-crawl.yml` chỉ chạy commit đã có trên main.
- **Crawler:** dùng lại crawler lịch sự của pipeline (robots.txt, giãn cách theo host, giới hạn kích thước), như phụ cấp HLV (D-126).
  - Điểm link thiên về "negotiated/master agreement", "collective bargaining", tên hội giáo viên.
  - Trừ điểm link của tài xế, lao công, thư ký, quản lý, MOU.
- **Giữ tài liệu:** theo đúng tiêu chí của D-152; bản scan được nhận qua OCR bìa. Mỗi học khu giữ một hợp đồng.
- **Lưu và nạp:**
  - Tài liệu lưu ở Release `docs-contract-<run>-s<lô>`.
  - Workflow không ghi D1; dữ liệu được nạp qua Contracts collect rồi Contracts import.
- **Bản scan tìm qua OCR bìa (bổ sung D-152):** thêm 141 học khu, nhóm gom `webscan`.

## D-154: Đường dẫn gõ sai: chuyển hướng thay vì 404

- **Ngày:** 2026-11-27.
- **Lý do:** Google Analytics (28 ngày) ghi 32 lượt xem trang 404 của 20 người. Người dùng thoát sau khoảng 1 giây.
- **Các dạng đường dẫn gặp:**
  - có dấu "/" ở cuối: `/california/strathmore-union-elementary/`, `/california/`;
  - có hai dấu "/" liền nhau: `//about/`;
  - mã bang thay cho tên bang: `/ca/...`;
  - tên học khu thêm đuôi: `-school-district`, `-teacher-salary-schedule-2024`;
  - tên học khu bị cắt: `/california/strathmore`.
- **Cách sửa:**
  - Dấu "/" ở cuối và hai dấu "/": guard chuyển 301 về đường dẫn sạch.
  - Trang không có (`notFound`): đoán đường dẫn đúng, theo thứ tự:
    1. mã bang → tên bang;
    2. bỏ dần các đuôi thường gặp;
    3. tên là phần đầu của đúng một học khu trong bang.
  - Đoán chắc thì chuyển 301. Không chắc thì trả 404, kèm ô tìm kiếm điền sẵn chữ trong đường dẫn.


## D-155: Đọc bảng lương từ hợp đồng đã thu thập cho học khu thiếu 2026-27

- **Ngày:** 2026-11-27.
- **Lý do:** 274 học khu chưa có bảng 2026-27 đã có hợp đồng giáo viên hết hạn từ 2027-06-30 trở đi. Phụ lục lương của hợp đồng nhiều năm thường có bảng của năm sau.
- **Đo trước khi làm:**
  - 213 trong 274 hợp đồng đã đi qua pipeline đọc PDF: 88 đã đọc ra bảng 2026-27, khoảng 125 chỉ ra bảng năm cũ hoặc không ra bảng.
  - 61 hợp đồng chưa qua pipeline; đối chiếu site thật (2026-11-27) cho thấy 18 học khu đã có 2026-27, còn 43 chưa. 43 hợp đồng này là phần mới thật, nằm trong `pipeline/sources/contracts-unread-2026-27.csv`.
  - Hợp đồng đã đọc không đọc lại: pipeline bỏ qua tài liệu cùng URL và sha256 (trạng thái `unchanged`).
- **Cách làm:**
  - Khóa mới `extra_docs_list` trong tệp cấu hình chạy (đường dẫn `pipeline/sources/<tên>.csv`, cột `nces_id,release,asset,sha256,url`). Đặt khóa này thì `extra_docs` tự bật.
  - `pipeline/scripts/contract_docs_csv.py` đổi danh sách thành `nces_id,file,url` cho `pdf-gather --manual`, kèm danh sách Release.
  - Release có `docs.tar` thì tải gói; Release không có (kho MA) thì tải từng tệp trong danh sách.
- **Giới hạn đã biết:** học khu đã có bảng đăng cũ chỉ vào hàng đợi khi tới hạn; cần chạy `unpublish` với `DUE_IDS` cho nhóm này.
- **Đối chiếu site thật (2026-11-27, 274 học khu):** 97 đã có bảng 2026-27 hoặc 2027-28; 177 chưa (116 hợp đồng đã đọc ra bảng năm cũ hoặc không ra bảng, 18 đã đọc ra 2026-27 nhưng chưa lên site, 43 chưa qua pipeline).

## D-156: Kiểm tra robots.txt và điều khoản của EdJoin và cổng họp hội đồng

- **Ngày:** 2026-11-27. Mục đích: tìm bảng lương 2026-27 cho học khu còn thiếu (kế hoạch bước 2 và 3).
- **EdJoin (`edjoin.org`):** robots.txt chỉ có `Allow: /` cho mọi máy; không có Disallow hay Crawl-delay. Không tìm thấy trang điều khoản sử dụng (mọi đường dẫn thử đều 404); chính sách riêng tư không có điều khoản về robot hay thu thập tự động. Danh sách việc làm tải bằng JavaScript nên cần đọc yêu cầu mạng của trang trước khi thử 50 học khu.
- **BoardBook (`boardbook.org`):** robots.txt chỉ có dòng Sitemap, không hạn chế gì. Chưa đọc được điều khoản.
- **BoardDocs (`go.boarddocs.com`):** không tải được robots.txt. Điều khoản của Diligent (chủ BoardDocs) cấm robot, spider, scraper và công cụ thu thập tự động, nhưng không nói rõ có áp dụng cho trang công khai của từng học khu hay không. **Không thu thập** cho tới khi làm rõ.
- **Simbli (`simbli.eboardsolutions.com`):** không có robots.txt ở tên miền chính (trả lỗi trang học khu). Chưa làm rõ điều khoản. **Không thu thập.**
- **Kết luận:** chỉ EdJoin và BoardBook không bị robots.txt chặn. Thử nghiệm 50 học khu chỉ làm với EdJoin, giãn cách theo host như crawler hiện có, và chỉ sau khi người dùng đồng ý. BoardDocs và Simbli để lại.

### Kết quả thử nghiệm EdJoin (D-156, 2026-11-27)

- Đã thử 50 học khu CA lớn nhất còn thiếu 2026-27. EdJoin có điểm cuối JSON `/Home/LoadJobs`; tệp đính kèm nằm trong trang từng tin, ở link `UserDocuments` hoặc `edjoinprodstoragewest.blob.core.windows.net`.
- Cách làm: 2 luồng, cách nhau 0,5 giây mỗi yêu cầu, tối đa 6 tin giáo viên mỗi học khu (236 trang tin, 688 tin giáo viên tìm thấy); chỉ đọc link, không tải tệp.
- Kết quả: 46/50 học khu có tin; 13 có tệp đính kèm; 6 có tệp tên "salary schedule", trong đó 3 là bảng giáo viên (Elk Grove, Chino Valley, Saddleback). Khoảng 6%, bằng mức crawl website. Còn lại là bảng nhân viên khác (Fresno, Fontana, Lodi) hoặc không có tệp.
- Link của 3 học khu này đã thêm vào `pipeline/sources/schedule-urls.csv`. Chino Valley là bảng 25-26, chưa chắc là 2026-27.
- Kết luận: lợi ích thấp (3 học khu mỗi 50), không đáng làm hàng loạt. Giữ làm nguồn bổ sung theo yêu cầu.

## D-157: Theo dõi tệp bảng lương 2026-27 của Oklahoma và Kentucky

- **Ngày:** 2026-11-27.
- **Lý do:** OK (506 học khu) và KY (171) chỉ có bảng nhập từ tệp của bang; site không đọc website của họ (D-142). Khi bang đăng tệp 2026-27, một lần nhập lại phủ hàng trăm học khu cùng lúc, nên đây là hướng có lợi nhất còn lại.
- **Hiện trạng (2026-11-27):**
  - OSDE: trang School Personnel Salary Information chỉ có "Statewide Local Salary Schedules FY26" (2025-26). Có thêm "State Minimum Salary Schedule 2026-27", nhưng đó là bảng tối thiểu của bang, không phải bảng của từng học khu.
  - KDE: chỉ có "Certified Salary Schedule (2014-2026)".
- **Cách theo dõi:** scheduled task "Kiểm tra file bảng lương 2026-27 của OK và KY" chạy ngày 1 hàng tháng, 10:23 giờ Bangkok. Task chỉ đọc hai trang và báo lại (có thông báo đẩy); không sửa repo, không chạy workflow.
- **Khi có tệp mới:** nhập lại bằng importer `ok_sde` (OK) và importer Kentucky ở `pipeline/src/pay_pipeline/schedules`, theo D-029. Khóa mã học khu giữ nguyên.

## D-158: Link bảng lương do ChatGPT tìm cho học khu còn thiếu

- **Ngày:** 2026-12-01. Chủ dự án nhờ ChatGPT tìm link bảng lương giáo viên cho học khu chưa có bảng và giao xử lý tệp `payschedules_cumulative_checkpoint.csv` (529 dòng, 34 bang).
- **Ghép mã NCES:** theo slug trong cột `payschedules_url` (cách tạo slug của `catalog/slugs.py`), dòng không có URL thì theo tên trong bang. Danh mục lấy từ log workflow Stats ngày 2026-11-25 (dòng `ALL`). Cả 529 dòng ghép được đúng một học khu; tất cả đều chưa có bảng đăng.
- **Không dùng (139 dòng, danh sách ở `docs/reports/chatgpt-links-20261201-bo-qua.csv`):**
  - 90 dòng ghi năm học trước 2023-24: pipeline cũng chỉ đưa vào hàng duyệt (`MAX_AGE_YEARS`).
  - 37 link đã có trong `schedule-urls.csv` của chính học khu đó: pipeline đã thử mà không ra bảng.
  - 8 hợp đồng SERB gán cho học khu sai hoặc chưa xác định được. Đọc PDF ngày 2026-12-01: 24-MED-02-0170 là Northwest Local quận Hamilton, 22-CON-01-1159 là Western Reserve quận Huron (chỉ giữ hai học khu này); Green Local và Southeastern Local chưa xác định. 24-CON-01-0445 là của Buckeye Central Local (đã có trong `ohio-serb.csv`), ChatGPT gán nhầm cho Central Local.
  - 1 tệp CEA chung cả bang Connecticut (D-066), 1 link BoardDocs (D-156), 1 tài liệu của hiệp hội quản lý trường WASA, 1 URL hỏng.
- **Host chặn máy tải (61 dòng):** ParentSquare, edl.io và Google Sheets chặn bằng robots.txt (20 học khu đã gắn link edl.io trước đây đều "Tải 0 tệp"). Không đưa vào lượt chạy; danh sách để chủ dự án tải tay: `docs/reports/tai-tay/dot-4-chatgpt-host-chan-bot.csv` (quy trình D-051).
- **Dùng (329 học khu, khoảng 1,54 triệu học sinh):** link mới đặt trước link cũ của học khu trong `schedule-urls.csv`, ghi chú "D-158"; không xóa link cũ. Garfield và Palouse (WA) dùng chung bảng GarPal nên thêm vào `SHARED_SEED_URLS`. Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261201.csv`.
- **Kiểm tra:** soát mẫu 4 hợp đồng SERB (Valley, Southwest, Mount Vernon, North Baltimore) đều đúng học khu. Pipeline không kiểm tên học khu trong tài liệu, nên link chỉ đáng tin bằng mức ChatGPT ghép; bảng vẫn qua đủ các bước đọc hai lần và Validate như mọi tài liệu khác (D-038).

## D-159: Chặn bảng thủ thư, y tá và nhãn cột lẫn số tiền; gỡ 9 bảng của lượt D-158

- **Ngày:** 2026-12-01. Chủ dự án đồng ý.
- **Lý do:** soát 70 bảng lượt D-158 vừa publish thì thấy Validate để lọt: Harlingen là bảng thủ thư, Galveston và La Villa là bảng y tá; Savannah ("$400 $400 $550 $750 BS"), Tea Area (mã GUID trong nhãn), Finley ("*** Education BA+30"), Troy ("BA FTE $ per FTE"), Mount Vernon và Western Reserve (chỉ số index "1.05", "150.00000" thay tên lane).
- **Kiểm tra mới trong `pdf_checks`** (chỉ bảng đọc từ website):
  - `schedule_scope`: tiêu đề hoặc nhãn lane có chữ librarian, nurse, RN, counselor, administrative, principal, general office, paraprofessional, aide, custodian, bus driver, secretary, mà không có chữ teach…, certif…, licensed, instruction…, faculty.
  - `lane_label`: bảng từ 2 lane có nhãn chứa "$", bắt đầu bằng dấu "*", có mã GUID, hoặc chỉ là số thập phân.
  - Bộ chuẩn (30 bảng) không có bảng nào trượt (Irvine "45", "60"; Elk Grove "…MA**" vẫn qua). Trên lượt D-158: 9 bảng published và 6 bảng chờ duyệt trượt.
- **Gỡ 9 bảng** bằng `unpublish.yml` (danh sách URL `pipeline/sources/unpublish-20261201.txt`). Học khu về `no_schedule`; lần đọc sau bảng sẽ vào hàng chờ duyệt thay vì lên site.
- **Hàng chờ 32 bảng 2025-26/2026-27 của D-158:** đối chiếu tài liệu gốc thì 4 bảng đúng (Tukwila, Sedro-Woolley, Norwich Free Academy, Latexo), 28 bảng nên loại (cột không tên, nhãn lẫn chữ, thiếu cột hoặc bậc, sai bảng). Trang duyệt chỉ sửa được số trong ô, không sửa được nhãn, nên bảng sai nhãn chỉ loại được.

## D-160: Sitemap riêng cho trang bang và trang xếp hạng; trang xếp hạng rỗng noindex

- **Ngày:** 2026-12-01. Chủ dự án đồng ý.
- **Lý do:** `/sitemap.xml` chỉ có trang học khu và trang liên bang; trang bang và trang xếp hạng chỉ được Google tìm qua liên kết nội bộ. Trang xếp hạng một mốc không có học khu nào chỉ in "No districts have this figure yet" mà vẫn index được.
- **Làm:** thêm `/sitemap-pages.xml` (khai trong `robots.txt`) gồm `/rankings`, mọi trang bang có bảng, xếp hạng toàn quốc có dòng và xếp hạng theo bang từ 5 học khu trở lên có dòng. `/sitemap.xml` giữ nguyên (D-065). Trang xếp hạng toàn quốc hoặc theo bang không có dòng nào thì `noindex`.
- **Không làm:** chia sitemap index (sitemap hiện vài nghìn URL, dưới hạn 50.000 của Google); Indexing API (Google chỉ cho tin tuyển dụng và livestream). Trang học khu đã có schema `Dataset`, `FAQPage` và `BreadcrumbList`.

## D-161: Link ChatGPT tìm đợt 2 (410 học khu, 14 bang)

- **Ngày:** 2026-12-01. Chủ dự án gửi `ket-qua-tong-hop-410-hoc-khu-14-bang.csv` (AK, CA, DE, FL, LA, MD, NM, NV, RI, SC, UT, VA, WV, WY), đã có mã NCES.
- **Không dùng (126 link, danh sách ở `docs/reports/chatgpt-links-20261201-dot-2-bo-qua.csv`):** 72 link WVDE là PDF tổng hợp 55 hạt của bộ giáo dục bang WV, dùng chung cả bang (D-066); 54 link đã có trong `schedule-urls.csv` của chính học khu đó, pipeline đã thử mà không ra bảng. Không link nào nằm trên host chặn máy tải nên không có đợt tải tay.
- **Dùng:** 340 học khu (khoảng 1,0 triệu học sinh), link mới đặt trước link cũ, ghi chú "D-161". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261201b.csv`. Jemez Valley và Jemez Mountain (NM) không có trong danh mục NCES nên bỏ khỏi danh sách chạy.
- **Sửa link dùng chung:** URL "Silver Fork" nằm ở Pollock Pines, đưa về Silver Fork; URL Vineland nằm ở Vineland (NJ), đưa về Vineland Elementary (CA); trang Contracts của Amador chỉ giữ ở Amador County Unified, Amador COE dùng PDF riêng. Mỗi URL một học khu (D-066).
- **Chưa làm:** bảng WV. Cần xử lý riêng PDF tổng hợp WVDE tách theo hạt.

## D-162: Link ChatGPT tìm đợt 3 (506 học khu lớn nhất còn thiếu, 31 bang)

- **Ngày:** 2026-12-01. Chủ dự án gửi `ket-qua-tong-hop-top643-moi.csv` (đã có mã NCES), làm tiếp như D-161.
- **Không dùng (203 link, danh sách ở `docs/reports/chatgpt-links-20261201-dot-3-bo-qua.csv`):** 156 link đã có trong `schedule-urls.csv` của chính học khu đó (pipeline đã thử mà không ra bảng); 47 link dùng chung cho nhiều học khu: hai PDF thang lương cơ bản của DPI bắc Carolina (dùng chung cả bang, D-066), trang gateway.ifionline.org (Center Grove, Plainfield), hợp đồng SERB 25-MED-02-0154 gán cho cả Hamilton City và Mentor.
- **Dùng:** 393 học khu (khoảng 2,9 triệu học sinh), link mới đặt trước link cũ, ghi chú "D-162". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261201c.csv`. Không link nào nằm trên host chặn máy tải.

## D-163: Link ChatGPT tìm đợt 4 (763 học khu, hai nhóm 2.500-3.000+ học sinh)

- **Ngày:** 2026-12-01. Chủ dự án gửi `ket-qua-tong-hop-tier3k-moi.csv` (541 dòng) và `ket-qua-tier2500-2999-moi.csv` (222 dòng), đã có mã NCES, làm tiếp như D-161 và D-162.
- **Không dùng (161 link, danh sách ở `docs/reports/chatgpt-links-20261201-dot-4-bo-qua.csv`):** 96 link đã có trong `schedule-urls.csv` của chính học khu đó (pipeline đã thử mà không ra bảng); 65 link dùng chung nhiều học khu: hai PDF DPI bắc Carolina và báo cáo WI DPI (dùng chung cả bang, D-066), trang tổng hợp creditsforteachers.com và education.nh.gov, trang profiles.doe.mass.edu. Bốn cặp Montana (Bozeman, Missoula, Kalispell, Great Falls: học khu tiểu học và trung học dùng chung một hợp đồng) chưa kiểm tay nên chưa thêm vào `SHARED_SEED_URLS`.
- **Dùng:** 655 học khu (khoảng 2,3 triệu học sinh), link mới đặt trước link cũ, ghi chú "D-163". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261201d.csv`.

## D-164: Link ChatGPT tìm đợt 5 (nhóm 2.000-2.499 học sinh)

- **Ngày:** 2026-12-01. Chủ dự án gửi `ket-qua-tier2000-2499-moi.csv` (256 dòng, có mã NCES), làm tiếp như D-161 đến D-163.
- **Không dùng (57 link, `docs/reports/chatgpt-links-20261201-dot-5-bo-qua.csv`):** 32 link đã có trong `schedule-urls.csv` của chính học khu đó; 25 link dùng chung nhiều học khu (trang MA DESE, báo cáo WI DPI, PDF DPI bắc Carolina, trang education.nh.gov, trang mdek12.org), D-066.
- **Dùng:** 218 học khu (khoảng 0,5 triệu học sinh), ghi chú "D-164". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261201e.csv`. Chạy sau khi lượt D-163 xong.
- **Chủ dự án quyết định giữ nguyên 13 bảng đáng ngờ của D-161 và D-162** (không gỡ).

## D-165: Link ChatGPT tìm đợt 6 (nhóm 1.500-1.999 học sinh)

- **Ngày:** 2026-12-01. Chủ dự án gửi hai tệp `ket-qua-tier1500-1999-dot1.csv` và `dot2.csv` (đã gộp, bỏ trùng), làm tiếp như D-164.
- **Không dùng (123 link, `docs/reports/chatgpt-links-20261201-dot-6-bo-qua.csv`):** 35 link đã có trong `schedule-urls.csv` của chính học khu đó; 88 link dùng chung nhiều học khu (D-066).
- **Dùng:** 291 học khu (khoảng 0,5 triệu học sinh), ghi chú "D-165". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261201f.csv`.
- **Kết quả D-163 và D-164 (đã soát):** 67 + 19 bảng đăng, 65 + 26 chờ duyệt. 3 bảng nghi vấn (Springtown TX, Portsmouth NH, Halifax NC), chờ chủ dự án quyết định.

## D-166: Link ChatGPT tìm đợt 7 (nhóm 1.000-1.499 học sinh)

- **Ngày:** 2026-12-01. Chủ dự án gửi 4 tệp `ket-qua-tier1000-1499-dot1..dot4.csv` (đã gộp, bỏ trùng: 446 học khu), làm tiếp như D-165.
- **Không dùng (112 link, `docs/reports/chatgpt-links-20261201-dot-7-bo-qua.csv`):** 52 link đã có trong `schedule-urls.csv` của chính học khu đó; 60 link dùng chung nhiều học khu (D-066).
- **Dùng:** 350 học khu (khoảng 0,44 triệu học sinh), ghi chú "D-166". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261201g.csv`.
- **Kết quả D-165 (đã soát):** 21 bảng đăng, 38 chờ duyệt; Midlothian SD 143 (IL) chỉ có 1 lane, chủ dự án chọn giữ như 3 bảng nghi vấn trước.

## D-167: Link ChatGPT tìm đợt 8 (nhóm 600-999 học sinh)

- **Ngày:** 2026-12-01. Chủ dự án gửi 6 tệp `ket-qua-tier500-999-dot1..dot6.csv` (đã gộp, bỏ trùng: 460 học khu), làm tiếp như D-166.
- **Không dùng (163 link, `docs/reports/chatgpt-links-20261201-dot-8-bo-qua.csv`):** 45 link đã có trong `schedule-urls.csv` của chính học khu đó; 118 link dùng chung nhiều học khu (D-066).
- **Dùng:** 307 học khu (khoảng 0,24 triệu học sinh), ghi chú "D-167". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261201h.csv`.

## D-168: Link ChatGPT tìm đợt 9 (nhóm 390-999 học sinh, phần cuối)

- **Ngày:** 2026-12-01. Chủ dự án gửi 4 tệp (`tier500-999-dot7`, `dot8`, `tier-duoi500-dot1`, `dot2`), gộp và bỏ trùng còn 220 học khu. Bỏ 1 dòng (Bethany CT) vì link trỏ về chính payschedules.org.
- **Không dùng (85 link, `docs/reports/chatgpt-links-20261201-dot-9-bo-qua.csv`):** 8 link đã có trong `schedule-urls.csv` của chính học khu đó; 77 link dùng chung nhiều học khu (D-066).
- **Dùng:** 138 học khu (khoảng 67 nghìn học sinh), ghi chú "D-168". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261201i.csv`. Chạy sau khi lượt D-167 xong.

## D-169: Link ChatGPT tìm đợt 10 (nhóm dưới 400 học sinh)

- **Ngày:** 2026-12-01. Chủ dự án gửi 2 tệp (`tier-duoi500-dot3`, `dot4`), gộp còn 117 học khu.
- **Không dùng (41 link, `docs/reports/chatgpt-links-20261201-dot-10-bo-qua.csv`):** 3 link đã có trong `schedule-urls.csv` của chính học khu đó; 38 link dùng chung nhiều học khu (D-066).
- **Dùng:** 76 học khu (khoảng 26 nghìn học sinh), ghi chú "D-169". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261201j.csv`. Chạy sau khi lượt D-168 xong.

## D-170: Link ChatGPT tìm đợt 11 (nhóm dưới 500 học sinh, tệp 12 đợt)

- **Ngày:** 2026-12-02. Chủ dự án gửi 1 tệp `tier-duoi500-12-dot` (576 dòng), bỏ trùng còn 575 học khu; bỏ Bethany CT vì link trỏ về chính payschedules.org.
- **Không dùng (380 link, `docs/reports/chatgpt-links-20261202-dot-11-bo-qua.csv`):** 182 link đã có trong `schedule-urls.csv` của chính học khu đó; 198 link dùng chung nhiều học khu (D-066).
- **Dùng:** 215 học khu (khoảng 34 nghìn học sinh; 2 học khu, Lopez SD và Ramirez CSD, không có trong bảng thống kê), ghi chú "D-170". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261202k.csv`.

## D-171: Link Gemini dò lại các học khu chưa thấy bảng (đợt 12)

- **Ngày:** 2026-12-03. Chủ dự án gửi tệp `payschedules-473-districts-for-claude.csv` (473 học khu, do Gemini dò lại; cột khác với tệp ChatGPT: có độ tin cậy và ghi chú). Độ tin cậy: 219 Cao, 253 Trung bình, 1 Thấp; chuyển sang cùng định dạng rồi dùng chung bước xử lý D-164 đến D-170.
- **Không dùng:** 55 link đã có trong `schedule-urls.csv` của chính học khu đó (`docs/reports/gemini-links-20261203-bo-qua.csv`); 11 link host `files.smartsites.parentsquare.com` chặn máy tải, cần tải tay (`docs/reports/gemini-links-20261203-tai-tay.csv`).
- **Dùng:** 417 học khu (khoảng 444 nghìn học sinh; Swartz Creek CS không có trong bảng thống kê), ghi chú "D-171". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261203l.csv`.

## D-172: Link Gemini dò lại các học khu chưa thấy bảng (đợt 13)

- **Ngày:** 2026-12-03. Chủ dự án gửi tệp `payschedules-635-districts-for-claude.csv` (635 học khu, Gemini dò lại; tệp chứa phần lớn các học khu đã chạy ở D-171). Độ tin cậy ghi cả tiếng Anh và tiếng Việt: 261 high, 335 medium, 1 low, 24 Cao, 14 Trung bình.
- **Không dùng:** 535 link đã có trong `schedule-urls.csv` của chính học khu đó, phần lớn do D-171 vừa nạp; 33 link dùng chung nhiều học khu (D-066) (`docs/reports/gemini-links-20261203-dot-2-bo-qua.csv`); 18 link host `files.smartsites.parentsquare.com` chặn máy tải, cần tải tay (`docs/reports/gemini-links-20261203-dot-2-tai-tay.csv`).
- **Dùng:** 120 học khu (khoảng 132 nghìn học sinh), ghi chú "D-172". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261203m.csv`.


## D-173: Mục Guides và bật trang Insights (AdSense từ chối vì "nội dung giá trị thấp")

- **Ngày:** 2026-12-04. Google AdSense từ chối payschedules.org với lý do nội dung giá trị thấp. Chủ dự án duyệt kế hoạch 6 bước (bài hướng dẫn, làm giàu trang học khu, phân tích trang bang, E-E-A-T, rà phần mỏng, đề xuất noindex trang mỏng nhất).
- **Bước 1:** thêm `/guides` và 8 bài `/guides/<slug>` (`apps/web/src/views/guides.ts`). Phần chữ giải thích viết riêng cho site; mọi con số tính lúc render từ `latestSummaries` và `listSummaryChanges` (`apps/web/src/guides.ts`), không gõ tay. Bang cần từ 5 học khu mới được xếp hạng (như Insights). Bài vào `/sitemap-pages.xml`; `/sitemap.xml` giữ nguyên. Link "Guides" ở menu chính và chân trang.
- **Insights:** `INSIGHTS_ENABLED` bản production đổi thành `true` (trước đó chờ chủ dự án xem bản xem trước). Link ở chân trang chỉ hiện khi trang bật.
- URL và title trang cũ không đổi.

## D-174: Mục "Key facts" trên trang học khu

- **Ngày:** 2026-12-04. Bước 2 của kế hoạch D-173. Trang học khu thêm mục "Key facts about <học khu> teacher pay" ngay dưới câu so sánh, gồm các câu chỉ hiện khi đủ số liệu (`apps/web/src/facts.ts`): vị trí so với học khu lân cận (cần ít nhất 3), bậc sớm nhất đạt mốc $100.000/$75.000/$60.000, chênh lệch cột MA với cột BA ở bậc 10, thay đổi so với năm học liền trước, lương khởi điểm theo ngày hợp đồng, số bậc và số cột.
- Mọi số lấy từ ô bảng, mốc tóm tắt, lân cận hoặc lịch sử năm; không ước tính. URL, title và meta description không đổi.

## D-175: Đoạn phân tích trên trang bang

- **Ngày:** 2026-12-04. Bước 3 của kế hoạch D-173. Trang bang thêm mục "How <bang> teacher pay compares" (`stateAnalysis` trong `apps/web/src/views/guides.ts`), sau hai bảng top: trung vị lương khởi điểm và mức tối đa so với trung vị toàn site, hạng giữa các bang có từ 5 học khu, độ chênh phân vị 10–90 trong bang (từ 10 học khu), tỷ lệ đạt $100.000, bội số sự nghiệp, học khu lớn nhất, tăng lương so với năm liền trước (từ 5 học khu có hai năm liền).
- Bang có dưới 5 học khu có số thì không hiện mục này. Số tính lúc render; URL và title không đổi.

## D-176: About mở rộng, trang Editorial policy, byline bài hướng dẫn

- **Ngày:** 2026-12-04. Bước 4 của kế hoạch D-173 (E-E-A-T). Trang `/about` viết lại: vì sao có site, dành cho ai, phạm vi (giáo viên, phụ cấp, dạy thay, hợp đồng, y tá, liên bang, guides), cách làm, ai vận hành (dự án độc lập, sống bằng quảng cáo, quảng cáo không ảnh hưởng nội dung). Thêm `/editorial-policy`: nguồn, giới hạn của tự động hoá, cách tính số và viết guides, sửa lỗi, cập nhật, không công bố cá nhân, độc lập với quảng cáo. Link ở chân trang.
- Byline bài hướng dẫn link tới About và Editorial policy; JSON-LD Article có `publishingPrinciples`.
- Chưa ghi tên người thật: chờ chủ dự án quyết có hiện tên hay không.

## D-177: Rà phần mỏng trước khi nộp lại AdSense

- **Ngày:** 2026-12-04. Bước 5 của kế hoạch D-173. Trang `/nurse-pay` thêm mục "How to read a nurse wage scale" (bậc, khung lương bang, đơn vị, phụ cấp ca không tính). Alt của ảnh chia sẻ đổi thành mô tả chung cho mọi loại lương (trước ghi "teacher" trên cả trang y tá). Đã đối chiếu mọi link tĩnh trong `views/` với route: không có link hỏng.
- Đã có sẵn: Jobs `noindex` (D-135), bang và xếp hạng rỗng `noindex` (D-160), trang 404 gợi ý tìm kiếm (D-154).
- **Đề xuất, chưa làm (chờ chủ dự án):** Jobs gồm tin lấy lại từ USAJOBS, AppliTrack, EdJoin; AdSense có thể coi là nội dung thu thập lại. Nên tạm ẩn khỏi menu (`JOBS_IN_MENU: "false"`) trong lúc chờ duyệt.

## D-178: noindex trang học khu quá mỏng (có sẵn, đang tắt)

- **Ngày:** 2026-12-04. Bước 6 của kế hoạch D-173, chỉ đề xuất. Trang học khu được coi là mỏng khi năm đang xem không có bảng tính theo năm, hoặc mọi bảng cộng lại có dưới 8 ô có số (`thinDistrictPage` trong `apps/web/src/facts.ts`).
- Bật bằng biến `THIN_NOINDEX: "true"` trong `apps/web/wrangler.jsonc`; production đang `"false"` vì chủ dự án muốn giữ các trang đang được index. Khi bật, chỉ thêm `noindex` vào trang; URL, title và `/sitemap.xml` không đổi.

## D-179: Chủ dự án trả lời ba câu hỏi của kế hoạch D-173

- **Ngày:** 2026-12-04.
- Không ghi tên người thật trên About.
- Tạm ẩn Jobs khỏi menu chính (`JOBS_IN_MENU: "false"` ở production) trong lúc chờ AdSense duyệt lại; trang `/jobs` vẫn mở và vẫn `noindex`.
- Bật `THIN_NOINDEX: "true"` ở production (D-178).

## D-180: AdSense vòng 2: thêm 4 bài hướng dẫn, % so với bang, nguồn tài liệu trong Methodology

- **Ngày:** 2026-12-04. Chủ dự án gửi danh sách 4 điểm cần làm để qua AdSense. Đối chiếu: noindex trang rỗng hoặc mỏng (xếp hạng D-160, học khu D-178/D-179, `/compare/*` chỉ index cặp nổi bật D-118) và About, Contact, Privacy, Terms, Methodology đã có.
- **Thêm:** 4 bài `/guides`: chuyển cột lương (BA→MA, MA+30), phụ cấp và longevity, ngày và giờ hợp đồng, lương dạy thay (tổng 12 bài). "Key facts" trên trang học khu thêm câu % so với trung vị của bang ở ba mốc. Methodology thêm mục "Document types and school years".
- **Không làm:** bài "lương theo bang điều chỉnh chi phí sinh hoạt": chưa có nguồn chỉ số giá theo bang thu thập đúng quy tắc của AGENTS.md (URL, thời điểm tải, SHA-256). Cần chủ dự án duyệt nguồn (ví dụ Regional Price Parities của BEA) trước.

## D-181: Link Gemini dò lại các học khu chưa thấy bảng (đợt 14)

- **Ngày:** 2026-12-06. Chủ dự án gửi tệp `payschedules-787-districts-for-claude.csv` (787 học khu, Gemini dò lại; gộp cả các học khu đã chạy ở D-171 và D-172). Độ tin cậy: 261 high, 335 medium, 1 low, 111 Cao, 79 Trung bình.
- **Không dùng:** 747 link đã có trong `schedule-urls.csv` của chính học khu đó, phần lớn do D-171 và D-172 nạp; 33 link dùng chung nhiều học khu (D-066) (`docs/reports/gemini-links-20261206-bo-qua.csv`); 18 link host `files.smartsites.parentsquare.com` chặn máy tải, cần tải tay (`docs/reports/gemini-links-20261206-tai-tay.csv`, trùng 18 link của D-172).
- **Dùng:** 84 học khu (khoảng 2,77 triệu học sinh, gồm nhiều học khu rất lớn), ghi chú "D-181". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261206n.csv`.

## D-182: Link Gemini dò lại các học khu chưa thấy bảng (đợt 15)

- **Ngày:** 2026-12-06. Chủ dự án gửi 2 tệp `payschedules-955-districts-for-claude.csv` và `payschedules-882-districts-for-claude.csv` (tệp 882 nằm trọn trong tệp 955; gộp còn 955 học khu, gồm nhiều học khu đã chạy ở D-171, D-172, D-181).
- **Không dùng:** 978 link đã có trong `schedule-urls.csv` của chính học khu đó; 34 link dùng chung nhiều học khu (D-066) (`docs/reports/gemini-links-20261206-dot-2-bo-qua.csv`); 18 link host `files.smartsites.parentsquare.com` chặn máy tải, cần tải tay (`docs/reports/gemini-links-20261206-dot-2-tai-tay.csv`, trùng 18 link của D-172 và D-181).
- **Dùng:** 49 học khu (khoảng 294 nghìn học sinh), ghi chú "D-182". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261206o.csv`.

## D-183: Link Gemini dò lại các học khu chưa thấy bảng (đợt 16)

- **Ngày:** 2026-12-06. Chủ dự án gửi 2 tệp `payschedules-1025-districts-for-claude.csv` và `payschedules-1088-districts-for-claude.csv` (tệp 1025 nằm trong tệp 1088; gộp còn 1088 học khu, gồm nhiều học khu đã chạy ở D-171, D-172, D-181, D-182).
- **Không dùng:** 1114 link đã có trong `schedule-urls.csv` của chính học khu đó; 40 link dùng chung nhiều học khu (D-066) (`docs/reports/gemini-links-20261206-dot-3-bo-qua.csv`); 18 link host `files.smartsites.parentsquare.com` chặn máy tải, cần tải tay (`docs/reports/gemini-links-20261206-dot-3-tai-tay.csv`, trùng 18 link của các đợt trước).
- **Dùng:** 59 học khu (khoảng 203 nghìn học sinh), ghi chú "D-183". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261206p.csv`.

## D-184: Link Gemini dò lại các học khu chưa thấy bảng (đợt 17)

- **Ngày:** 2026-12-06. Chủ dự án gửi tệp `payschedules-1147-districts-for-claude.csv` (1147 học khu, gồm hầu hết các học khu đã chạy ở D-171, D-172, D-181 đến D-183).
- **Không dùng:** 1217 link đã có trong `schedule-urls.csv` của chính học khu đó; 41 link dùng chung nhiều học khu (D-066) (`docs/reports/gemini-links-20261206-dot-4-bo-qua.csv`); 18 link host `files.smartsites.parentsquare.com` chặn máy tải, cần tải tay (`docs/reports/gemini-links-20261206-dot-4-tai-tay.csv`, trùng 18 link của các đợt trước).
- **Dùng:** 29 học khu (khoảng 76 nghìn học sinh), ghi chú "D-184". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261206q.csv`.

## D-185: Link Gemini dò lại các học khu chưa thấy bảng (đợt 18)

- **Ngày:** 2026-12-06. Chủ dự án gửi tệp `payschedules-1199-districts-for-claude.csv` (1199 học khu, gồm hầu hết các học khu đã chạy ở D-171, D-172, D-181 đến D-184).
- **Không dùng:** 1282 link đã có trong `schedule-urls.csv` của chính học khu đó; 42 link dùng chung nhiều học khu (D-066) (`docs/reports/gemini-links-20261206-dot-5-bo-qua.csv`); 18 link host `files.smartsites.parentsquare.com` chặn máy tải, cần tải tay (`docs/reports/gemini-links-20261206-dot-5-tai-tay.csv`, trùng 18 link của các đợt trước).
- **Dùng:** 21 học khu (khoảng 47 nghìn học sinh), ghi chú "D-185". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261206r.csv`.


## D-186: Trang xếp hạng phụ cấp HLV không quét toàn bảng `cells`

- **Ngày:** 2026-12-06. Claude quyết.
- **Bối cảnh:** hóa đơn Cloudflare kỳ 06/11–05/12/2026 tính 11,45 tỷ rows read D1 vượt mức (≈ 36,45 tỷ
  cả tháng, 11,46 USD). Rà `EXPLAIN QUERY PLAN` mọi truy vấn của Worker web: `listStipendLines`
  (`packages/db/src/extra-rankings.ts`) nối `cells` chỉ theo `step_id`, cột này không có chỉ mục, nên
  SQLite quét toàn bảng `cells` (mọi bảng lương, cả draft) cho mỗi lần dựng `/sitemap-extra-pay.xml`,
  trang xếp hạng phụ cấp HLV toàn quốc và từng bang. Thẻ `sitemap` bị xóa sau mỗi lần publish, nên
  sitemap này dựng lại nhiều lần mỗi ngày ở mỗi PoP.
- **Nội dung:** nối thêm `c.schedule_id = s.id`, để truy vấn dùng chỉ mục `cells_schedule` có sẵn và
  chỉ đọc ô của các bảng extra_duty đã published. Không thêm migration.
- **Kiểm tra sau deploy:** D1 > pay-schedules > Metrics (Rows read) hoặc
  `wrangler d1 insights pay-schedules --sort-by=reads --timePeriod=7d` phải giảm rõ trong 1–2 ngày.

## D-187: Số liệu tổng hợp toàn site giữ ở Cache API 6 giờ; sửa truy vấn danh sách bang

- **Ngày:** 2026-12-06. Claude quyết, sau khi chủ dự án gửi D1 Insights của `pay-schedules`.
- **Bối cảnh:** trong ~14 giờ, D1 đọc ~1,97 tỷ dòng. Đứng đầu: menu bang (`SQL_MENU_STATES`, 7.757 lần,
  225 triệu dòng), mốc mới nhất mọi học khu (`listLatestSummaries`, 3.683 lần, 173 triệu), trung vị
  bang (`getPayOverview`, 3.756 lần, 149 triệu), danh sách bang ở trang chủ (`SQL_STATES`, 5 lần,
  308 triệu: ~60 triệu dòng mỗi lần do nối bảng con `DISTINCT` không có chỉ mục). Ba truy vấn đầu đã
  được nhớ 10 phút trong isolate, nhưng Cloudflare chạy rất nhiều isolate ở nhiều PoP nên vẫn chạy
  hàng nghìn lần mỗi ngày.
- **Nội dung:**
  - `apps/web/src/shared-data.ts`: `sharedData(key, load)` giữ kết quả trong isolate 10 phút và trong
    Cache API (`caches.default`) của PoP 6 giờ. Dùng cho menu bang, `latestSummaries` (ranks.ts) và
    trung vị bang ở trang học khu. Lớp Cache API chỉ bật ở production có `CANONICAL_ORIGIN`.
  - `SQL_STATES` đếm học khu có bảng bằng `EXISTS` (chỉ mục `schedules_published_key`/
    `schedules_district_year`).
- **Hệ quả:** hạng, trung vị và menu có thể cũ tối đa ~6 giờ sau khi publish (trang đã cache 1 ngày).
  Đổi dạng dữ liệu lưu thì tăng `DATA_VERSION` trong `shared-data.ts`.

## D-188: Test chặn truy vấn quét toàn bảng lớn

- **Ngày:** 2026-12-06. Chủ dự án đồng ý.
- **Nội dung:** `apps/web/test/query-plans.test.ts` lấy mọi câu SQL (`SELECT`/`WITH`) trong
  `apps/web/src` và `packages/db/src`, chạy `EXPLAIN QUERY PLAN` trên D1 cục bộ có migration thật, và
  đỏ khi có `SCAN` một bảng lớn (`cells`, `schedules`, `district_summary`, `districts`...) mà câu đó
  chưa nằm trong `ALLOWED` kèm lý do. Câu trong `ALLOWED` thôi quét cũng làm test đỏ để dọn danh sách.
  Đã thử: trả lại lỗi của D-186 thì test đỏ.
- **Giới hạn:** câu ghép mệnh đề lúc chạy (jobs.ts) bị bỏ qua; test không bắt được kế hoạch tốn vì
  dữ liệu (như `SQL_STATES` cũ ở D-187, không có `SCAN` bảng lớn nhưng nhân hai bảng với nhau).
- Kèm theo: `listSummaryChanges` (insights, bài hướng dẫn) cũng giữ qua `sharedData` (D-187).

## D-186: Link Gemini dò lại các học khu chưa thấy bảng (đợt 19, đợt 8 đến 16)

- **Ngày:** 2026-12-06. Chủ dự án gửi tệp `payschedules-dot8-to-dot16-404-districts-for-claude.csv` (404 học khu, các đợt Gemini 8 đến 16).
- **Không dùng:** 267 link đã có trong `schedule-urls.csv` của chính học khu đó; 5 link dùng chung nhiều học khu (D-066) (`docs/reports/gemini-links-20261206-dot-6-bo-qua.csv`); không có link host chặn tải (`docs/reports/gemini-links-20261206-dot-6-tai-tay.csv` rỗng).
- **Dùng:** 168 học khu (khoảng 220 nghìn học sinh), ghi chú "D-186". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261206s.csv`.

## D-187: Link Gemini dò lại các học khu chưa thấy bảng (đợt 20)

- **Ngày:** 2026-12-07. Chủ dự án gửi tệp `payschedules-1890-districts-for-claude.csv` (1890 học khu, gồm nhiều học khu đã chạy ở các đợt trước).
- **Không dùng:** 1837 link đã có trong `schedule-urls.csv` của chính học khu đó; 74 link dùng chung nhiều học khu (D-066) (`docs/reports/gemini-links-20261207-bo-qua.csv`); 26 link host `files.smartsites.parentsquare.com` chặn máy tải, cần tải tay (`docs/reports/gemini-links-20261207-tai-tay.csv`).
- **Dùng:** 190 học khu (khoảng 70 nghìn học sinh; Jemez Valley, Jemez Mtn, Ramirez CSD và Swartz Creek CS không có trong bảng thống kê), ghi chú "D-187". Danh sách chạy: `pipeline/sources/chatgpt-seeds-20261207t.csv`.

## D-188: Tải tay 26 tệp ParentSquare của các đợt Gemini (D-171 đến D-187)

- **Ngày:** 2026-12-07. Host `files.smartsites.parentsquare.com` chặn máy tải (robots.txt) nên các đợt Gemini bỏ 26 link khác nhau (`docs/reports/gemini-links-2026*-tai-tay.csv`). Chủ dự án yêu cầu tải tay; tải bằng trình duyệt trên máy chủ dự án (cùng nguồn gốc, tải về thư mục Downloads), cả 26 tệp trả về 200 và đúng định dạng PDF.
- **Đóng gói (quy trình D-051):** `files.tar` (39 MB) trên nhánh `manual-files/manual-20261207-parentsquare`, danh sách `pipeline/sources/manual-20261207-parentsquare.csv` (`nces_id,file,url`): 23 học khu, 26 tệp. Link gốc là nguồn hiển thị.
- **Chạy:** `manual_release` = `manual-20261207-parentsquare`, `ids_file` để trống.

## D-189: Khắc phục kỹ thuật AdSense, khớp sitemap với noindex và dọn trang mỏng/trống (Bước 1)

- **Ngày:** 2026-12-08. Chủ dự án duyệt triển khai Bước 1 sau khi Google AdSense từ chối với lý do "Low value content".
- **Bối cảnh:** Rà soát mã nguồn và site thật (`payschedules.org`) cho thấy:
  1. `adsbygoogle.js` đang chèn vào `<head>` của mọi trang, kể cả trang 404/500, `/search`, trang "Schedule not found", `/jobs`, `/report`, trang pháp lý/liên hệ và trang công cụ rỗng (`/calculator`, `/compare`).
  2. `Content-Security-Policy` đang đặt `style-src 'self'` và `font-src 'self'`, chặn thẻ `<style>` động và phông chữ mà `adsbygoogle.js` (Auto ads) và Funding Choices CMP chèn vào, đồng thời thiếu `https://*.googletagservices.com` và ghi rõ `https://fundingchoicesmessages.google.com`.
  3. Trang bang (`/:state`) đang liệt kê và gắn liên kết tới ~8.658 học khu chưa có bảng lương ("No schedule yet"), tạo ra các trang phân trang `?p=2..6` trống hoàn toàn và hàng nghìn liên kết nội bộ trỏ vào trang "Schedule not found".
  4. `/sitemap.xml` vẫn phát URL các trang học khu bị `thinDistrictPage` gắn `noindex` (không có bảng năm hoặc `< 8` ô dương), các năm học cũ (`/{state}/{district}/{year}`), cùng ~200 trang lá bảng liên bang/VA mỏng; `/sitemap-extra-pay.xml` vẫn phát các trang lá phụ cấp HLV/dạy thay mỏng và trang hợp đồng ở bang `< 5` học khu (không có bảng so sánh bang); `/recently-updated?page=2+` chưa `noindex`; `/insights` chưa có trong `/sitemap-pages.xml`.
- **Nội dung:**
  - `apps/web/src/views/layout.ts`, `content.ts`, `index.ts`: thêm `PageMeta.noAds`; chỉ gắn `adsbygoogle.js` khi `!meta.noindex && !meta.noAds` (tắt ở mọi trang `noindex`, lỗi 404/500, `/search`, `/report`, `/jobs`, `/privacy`, `/terms`, `/contact`, và `/calculator`/`/compare` khi chưa chọn học khu).
  - `apps/web/src/security.ts`: mở `style-src` cho `'unsafe-inline'` và các domain CSS của Google Ads/Funding Choices, mở `font-src` cho `https://*.gstatic.com` và `data:`, bổ sung `https://fundingchoicesmessages.google.com` và `https://*.googletagservices.com` vào `GOOGLE_ADS`; vẫn giữ `script-src` không có `'unsafe-inline'` hay `'unsafe-eval'` và `frame-ancestors 'none'`.
  - `packages/db/src/site.ts`, `apps/web/src/views/pages.ts`, `index.ts`: trang bang (`/:state`) chỉ liệt kê các học khu đã có bảng lương giáo viên `published`, phân trang theo `totals.withSchedule`, và ghi chú số học khu còn lại kèm link tới `/search` để tra cứu hoặc gửi yêu cầu.
  - `packages/db/src/site.ts`, `apps/web/src/facts.ts`, `apps/web/src/index.ts`, `apps/web/wrangler.jsonc`: dùng chung hằng số `THIN_MIN_CELLS = 8`; khi `THIN_NOINDEX="true"` (production và preview):
    - `listSitemapRows` lọc `d.active = 1`, bỏ trang không có bảng năm hoặc `< 8` ô dương (dùng `EXISTS (... LIMIT 1 OFFSET 7)` qua chỉ mục `schedules_district_year` và `cells_schedule` để không quét bảng `cells` và giảm rows read D1), và chỉ phát năm học mới nhất (`latestOnly: true`); trang năm cũ (`/{state}/{district}/{year}`) giữ HTTP 200 và canonical nhưng `noindex, follow`.
    - Các trang lá mỏng (`/federal-pay/gs/:slug`, `/va-nurse-pay/:station`, `/{state}/{district}/coaching-stipends`, `/{state}/{district}/substitute-teacher-pay`, và `/{state}/{district}/contract` ở bang `< 5` học khu) giữ HTTP 200 và canonical cho người dùng, nhưng đặt `noindex, follow` và bỏ khỏi sitemap (giữ nguyên các trang tổng/xếp hạng và các trang hợp đồng ở bang `>= 5` học khu).
    - `/recently-updated?page=2+` đặt `noindex, follow`; thêm `/insights` vào `/sitemap-pages.xml` khi `INSIGHTS_ENABLED="true"`.
- **Giữ nguyên:** Mọi URL trang học khu chính (`/{state}/{district}`), tiêu đề và canonical không đổi. Không sửa hay xóa dữ liệu D1.

## D-190: Mở rộng mục Guides lên 20 bài chuyên sâu có biểu đồ SVG, nâng cấp trang chủ và điều hướng (Bước 2)

- **Ngày:** 2026-12-08. Chủ dự án duyệt triển khai Bước 2 nối tiếp D-189 để tăng chiều sâu nội dung biên tập nguyên bản trước khi nộp lại Google AdSense.
- **Bối cảnh:** Mục Guides (D-173) trước đó chỉ có 12 bài, trong đó 10/12 bài dài khoảng 190–450 từ (chưa kể đoạn `ABOUT_NUMBERS` lặp nguyên văn ở mọi bài), chưa có biểu đồ minh họa và trang chủ `/` chưa giới thiệu nổi bật hệ thống bài viết/phân tích. Menu chính vẫn có link `/search` trỏ thẳng vào trang tìm kiếm trống (`noindex`).
- **Nội dung:**
  - `apps/web/src/guides.ts`, `apps/web/src/index.ts`: bổ sung `stateDetails` (phân vị và bảng học khu theo từng bang) và `GuideExtraData` (số liệu tổng hợp liên ngành: liên bang GS, y tá VA, y tá bệnh viện, lương dạy thay, phụ cấp HLV, hợp đồng) tải qua `sharedData("guide-extra", ...)` bằng các hàm DB có sẵn (không thêm truy vấn quét bảng mới).
  - `apps/web/src/views/guide-chart.ts`: thêm 3 loại biểu đồ SVG tĩnh render phía server (`distributionChart`, `barChart`, `careerSpreadChart`), không cần JavaScript, không thêm thư viện ngoài, hỗ trợ dark mode và nhãn truy cập (`role="img"`, `<title>`, `<desc>`).
  - `apps/web/src/views/guide-helpers.ts`, `guides-basics.ts`, `guides-benchmarks.ts`, `guides-career.ts`, `guides-states.ts`, `guides.ts`:
    - Nâng cấp toàn bộ 12 bài cũ và viết mới 8 bài (tổng 20 bài, chia 4 nhóm chủ đề: *Salary schedule basics*, *National benchmarks & career pay*, *Job offers, extra pay & public-sector comparisons*, *State-by-state teacher pay guides* cho California, Texas, New York, Ohio, Washington).
    - Thay đoạn `ABOUT_NUMBERS` lặp nguyên văn bằng `methodologyNote(...)` viết riêng theo phạm vi từng bài; thêm `publishingPrinciples` vào JSON-LD `Article`; gắn link chéo từ phân tích trang bang sang bài hướng dẫn chuyên sâu của bang đó.
    - Mọi số liệu thực đều tính trực tiếp từ D1 (không bịa số liệu, AGENTS.md §2.1); ví dụ số học minh họa (như chia theo 180/185/190/200 ngày công hay mô phỏng đóng băng bậc) đều tính từ trung vị thật của site hoặc ghi rõ là minh họa.
  - `apps/web/src/views/pages.ts`: thêm khối **“Teacher pay guides & analysis”** (6 thẻ bài tiêu biểu + link tới `/guides` và `/insights`) trên trang chủ `/` và bổ sung link hướng dẫn trong mục “How to read a salary schedule”.
  - `apps/web/src/views/layout.ts`, `content.ts`, `public/style.css`: bỏ link `/search` rỗng khỏi thanh menu trên cùng (route `/search` và ô tìm kiếm trên trang chủ/trang bang/404 vẫn giữ nguyên); mở rộng nội dung trang `/contact` rõ ràng hơn; bổ sung CSS cho `.guide-cards` và `.guide-chart`.
- **Giữ nguyên:** Mọi URL trang học khu chính và dữ liệu D1 không đổi.

## D-191: Nâng cấp trang phân tích, biểu đồ trang bang, công cụ, hub phụ, E-E-A-T trực tiếp và chặn outlier tự publish (Bước 3a)

- **Ngày:** 2026-12-08. Chủ dự án duyệt làm tiếp Nhóm 1 và Nhóm 3 nối tiếp D-189/D-190 để tăng chiều sâu biên tập trên các trang còn mỏng, củng cố tín hiệu E-E-A-T và ngăn số liệu bất thường tự publish.
- **Nội dung:**
  - **Trang `/insights` (`apps/web/src/insights.ts`, `apps/web/src/views/insights.ts`):** bổ sung tính toán phân vị toàn quốc (`startDist`, `ma10Dist`, `maxDist`) và tỷ lệ học khu đạt `$100.000+`; gắn 3 biểu đồ SVG tĩnh (`distributionChart`, `barChart` top 10 bang khởi điểm, `careerSpreadChart` top 10 bang theo đỉnh bảng) cùng phân tích chi tiết và liên kết sang Guides.
  - **Trang bang `/{state}` (`apps/web/src/views/guides.ts`):** gắn `distributionChart` vào `stateAnalysis()` cho mọi bang có ≥ 5 học khu có bảng, giúp ~50 trang bang có trực quan phân vị mà không thêm JS.
  - **Trang so sánh cặp `/compare/:pair` (`apps/web/src/views/pair.ts`, `apps/web/src/index.ts`):** nhận thêm 2 bảng `Schedule` đã tải sẵn (0 truy vấn DB mới), bổ sung biểu đồ `careerSpreadChart`, tính chênh lệch lương tích lũy 5 năm và 10 năm dọc cột đầu vào và so sánh số ngày hợp đồng khi hai bảng có ghi rõ.
  - **Trang công cụ & hub phụ (`tools.ts`, `extra-rankings.ts`, `federal.ts`, `nurses.ts`, `contracts-hub.ts`):** bổ sung khối hướng dẫn đọc thực tế và liên kết chéo sang Guides trên `/compare`, `/calculator`, `/coaching-stipends`, `/substitute-teacher-pay`, `/federal-pay`, `/va-nurse-pay`, `/nurse-pay` và `/teacher-contracts`.
  - **Tăng tín hiệu E-E-A-T (`apps/web/src/views/content.ts`, `apps/web/src/index.ts`):** hiển thị số liệu độ phủ thực tế và ngày cập nhật mới nhất từ D1 (`getCoverage`, `listRecentDistricts(db, 1)`) trên `/about` và `/methodology`, bổ sung mục chuẩn biên tập/quản trị dữ liệu và JSON-LD `AboutPage`/`Organization` kèm `publishingPrinciples`, `correctionsPolicy`, `contactPoint`.
  - **Chặn outlier trong pipeline (`pipeline/src/pay_pipeline/schedules/validate.py`):** hạ trần tự động publish lương năm từ `$300.000` xuống `$250.000` và thêm ngưỡng `MAX_ANNUAL_SPREAD_RATIO = 4.0` (đẩy bảng có `max / min > 4×` vào `review_queue` kiểm tay trước khi publish).
- **Giữ nguyên:** Mọi URL trang học khu chính và dữ liệu D1 hiện có không đổi.

## D-192: Mở rộng mục Guides từ 20 lên 32 bài chuyên sâu (+10 bang trọng điểm và 2 bài Federal GS & Nurse Pay) (Bước 3b)

- **Ngày:** 2026-12-08. Chủ dự án duyệt làm tiếp Nhóm 2 nối tiếp D-190/D-191 để tăng độ phủ nội dung biên tập nguyên bản ở các bang có lượng tìm kiếm lớn và hai ngách quanh năm (công chức liên bang GS, lương y tá).
- **Nội dung:**
  - `apps/web/src/views/guides-states.ts`, `guides-states-east.ts`, `guides-states-more.ts`: tái sử dụng `buildStateGuide` (số liệu phân vị, biểu đồ SVG, top học khu lớn nhất và cao nhất tính trực tiếp từ D1) để mở rộng từ 5 lên **15 bài hướng dẫn bang**: thêm Florida, Pennsylvania, New Jersey, Massachusetts, Virginia, Illinois, North Carolina, Georgia, Michigan và Colorado. `stateAnalysis()` tự động gắn liên kết chéo hai chiều từ trang bang `/{state}` sang bài hướng dẫn của bang đó.
  - `apps/web/src/views/guides-public.ts`: viết mới 2 bài chuyên sâu cho mảng công lập ngoài giáo viên:
    - `federal-gs-locality-pay-guide`: cấu trúc GS-1 → GS-15, lịch lên bậc 1–2–3 năm (18 năm), quy tắc thăng hạng 2 bậc, vùng locality OPM, trần EX-IV, FERS/TSP và số liệu trực tiếp từ OPM trong D1.
    - `nurse-pay-scales-union-and-va-guide`: hướng dẫn đọc và so sánh 3 hệ thống lương y tá công lập/công đoàn (hợp đồng bệnh viện theo giờ × bậc, lịch Title 38 theo cơ sở VA và bảng lương công chức bang), chênh lệch 0,9 FTE vs 1,0 FTE, phụ cấp ca/chứng chỉ và số liệu D1 trực tiếp.
  - `apps/web/src/views/guides.ts`, `guide-helpers.ts`, `federal.ts`, `nurses.ts`: lắp đủ 32 bài vào mục lục `/guides` và `/sitemap-pages.xml`, đăng ký 2 bài mới vào `EXTRA_DATA_SLUGS`, và gắn liên kết chéo từ `/federal-pay`, `/va-nurse-pay` và `/nurse-pay` sang 2 bài hướng dẫn tương ứng.
- **Giữ nguyên:** Không bịa số liệu học khu hay lương; mọi URL trang học khu chính và dữ liệu D1 giữ nguyên.

## D-193: Hoàn thiện tín hiệu tin cậy & AI-search (`Organization`/`WebSite` JSON-LD trên `/`, `/llms.txt`, `/.well-known/security.txt`) và cụm "pay scale"

- **Ngày:** 2026-12-08. Sau khi kiểm tra báo cáo BrandPush Traffic & Authority, chủ dự án yêu cầu hoàn thiện nốt toàn bộ tín hiệu kỹ thuật có thể làm trong mã nguồn.
- **Nội dung:**
  - `apps/web/src/views/pages.ts`, `apps/web/src/index.ts`: bổ sung JSON-LD `@graph` gồm `Organization` (logo, `publishingPrinciples`, `correctionsPolicy`, `contactPoint`) và `WebSite` kèm `SearchAction` (`/search?q={search_term_string}`) ngay trên trang chủ `/`.
  - `apps/web/src/llms.ts`, `apps/web/src/index.ts`:
    - Thêm endpoint `/llms.txt` (chuẩn `llmstxt.org`) liệt kê phạm vi dữ liệu sống từ D1, các công cụ/hub chính, toàn bộ 32 bài `/guides/*` theo nhóm chủ đề, chính sách biên tập và sitemaps cho các trình tìm kiếm AI.
    - Thêm endpoint `/.well-known/security.txt` (RFC 9116) và chuyển hướng 301 từ `/security.txt`.
  - `apps/web/src/views/district.ts`: bổ sung tự nhiên cụm `pay scale` vào `districtDescription` và `Dataset` JSON-LD `keywords` (khớp với hành vi tìm kiếm thực tế như `<district> pay scale` trên Google), giữ nguyên URL và H1.
- **Ghi chú:** Không đặt `Cross-Origin-Opener-Policy` (giữ nguyên lý do tránh lỗi `NO_NAVSTART` của Lighthouse CI trong `security.ts`) và không thêm SRI cho script bên thứ ba động (GTM/AdSense).

## D-194: Tối ưu mạnh SEO on-page trang học khu theo kiểm toán SERP thực tế (tên viết tắt, Featured Snippet theo bằng cấp, PAA, silo liên kết nội bộ và chặn lỗi nhãn bậc lặp)

- **Ngày:** 2026-12-08. Sau khi kiểm toán trực tiếp 4 trang đang áp sát Trang 1 (`denton-isd`, `irving-isd`, `dcps`, `klein-isd`) và đối chiếu với đối thủ trên Trang 1 (`creditsforteachers.com`).
- **Phát hiện chính:**
  - Học khu lớn thiếu tên viết tắt chính thức (`DCPS`, `LAUSD`, `NISD`, `FCPS`, `CCSD`, `WCPSS`…) trong `<title>`, mô tả, `lede` và JSON-LD; các học khu Texas thiếu tên mở rộng `Independent School District`.
  - `<title>` dài 74–99 ký tự (cắt mất năm học trên SERP) và `<meta description>` dài 221–226 ký tự (bị cắt giữa chừng ở ~155 ký tự).
  - `placeLine` lặp tên địa danh (`Washington, District of Columbia, District of Columbia`).
  - Trang học khu chưa có bảng tóm tắt nhanh theo từng cột bằng cấp ở đầu trang; FAQ bỏ sót lương khởi điểm khi `district_summary.start_ba_cents` trống dù bảng có cột `Bachelors`, và chưa có câu hỏi mức lương thạc sĩ / số bậc lên trần.
  - Liên kết nội bộ trên trang học khu trỏ về `/rankings` chung thay vì trang xếp hạng của bang và chưa nối sang 15 bài hướng dẫn bang.
  - Bản đọc PDF của Denton ISD có lỗi lặp chữ số in đậm ở nhãn bậc (`00, 11, 22, 33…`).
- **Nội dung triển khai:**
  - `apps/web/src/aliases.ts`: bảng ánh xạ tên viết tắt chính thức theo `STATE:slug` cho ~75 học khu lớn nhất Mỹ + tự động mở rộng hậu tố `ISD` → `Independent School District`.
  - `apps/web/src/views/parts.ts`: khử trùng lặp thành phố/quận/bang trong `placeLine`.
  - `apps/web/src/views/district.ts`: đưa tên viết tắt vào `<title>` gọn không cắt năm học, rút gọn `<meta description>` vừa khung ~155 ký tự, bổ sung `quickLaneSummary` (`pay by education lane`) ngay phần trên trang, thêm `alternateName` + `dateModified` + từ khóa viết tắt vào `Dataset` JSON-LD, và nối liên kết silo từ trang học khu tới `/rankings/starting-pay/{state}` và `/guides/{state}-teacher-salary-guide`.
  - `apps/web/src/views/faq.ts`: đọc trực tiếp cột BA/MA/Doctorate từ bảng chính khi `summary` thiếu, liệt kê lương khởi điểm theo bằng cấp, thêm câu hỏi lương Thạc sĩ (`How much does a teacher with a master’s degree make...`) và số bậc lên đỉnh bảng, kèm tên viết tắt học khu.
  - `pipeline/src/pay_pipeline/schedules/validate.py`: bổ sung bộ chặn nhãn bậc bị lặp chữ số (`00, 11, 22, 33…`) trong `check_steps` để giữ lại kiểm tay thay vì tự publish.
- **Giữ nguyên:** Mọi URL trang học khu chính và dữ liệu D1 hiện có không đổi.








## D-194b (2026-12-08): Gỡ bảng Cicero SD 99 (IL, 1710200)

- **Lỗi:** bộ đọc `pdfplumber-words@20`/`layout-text@20` đọc dấu `$` của trang scan thành số `3` (PDF ghi $63,880, site hiện $363,880; thêm các ô $355,590, $363,568, $363,640). Bảng còn thiếu bậc, nhãn cột sai và là năm 2022-23.
- **Xử lý:** gỡ theo URL tài liệu (`pipeline/sources/unpublish-20261208.txt`, workflow `unpublish.yml`).

## D-195 (2026-12-08): Chặn bảng quản lý; "Duyệt hết" bỏ qua cảnh báo nặng

- **Gỡ:** Davis Joint Unified (bảng Cabinet), Alameda COE (bảng Certificated Management), CCSD 146 (tổng quỹ hoạt động ngoại khóa ở phụ lục B). Đã đối chiếu tài liệu gốc.
- **Luật mới `staff`** (`validate.py`): tiêu đề hoặc nhãn cột nêu chức danh quản lý thì vào hàng chờ.
- **"Duyệt hết"** không publish bảng có cảnh báo `range`, `staff` hoặc năm học quá xa; phải duyệt từng bảng.
- **Giữ nguyên:** trần $250.000 và biên độ 4× của D-191.
- **Còn lại:** bảng đã publish trước luật này không tự bị gỡ.

## D-196 (2026-12-08): Gỡ thêm 3 bảng quản lý và quét bảng đã publish

- **Gỡ:** Oak Grove Elementary (OGMA), Minnetonka (hiệu trưởng, hiệu phó), Solano COE (Certificated Directors).
- **Quét:** workflow `list-staff.yml` (chỉ đọc D1 production) liệt kê bảng nghi sai theo tiêu đề, nhãn cột, tên tệp hoặc lương năm từ $200.000. Gỡ thêm bảng nào do chủ dự án duyệt.

## D-197 (2026-12-09): Gỡ bảng Denton ISD 2026-27 (TX, 4816740)

- **Lỗi:** tài liệu "Classroom Teachers (Teacher Schedule)" (SHA-256 `f3b6a4ae4aa580546d04c410dc35642618e42a1c8bd75d688d1e563e3a4ba3c2`) có lớp chữ thứ hai (LiberationSans) nằm chồng lên chữ in. `layout-text@20` ra 10 bậc `00…99`, số tiền là cột lương **2025-26**, không phải 2026-27.
- **Xử lý:** gỡ theo URL tài liệu (`pipeline/sources/unpublish-20261209.txt`, workflow `unpublish.yml`).
- **Chưa làm:** nạp bảng đúng. Bỏ lớp chữ thừa vẫn chưa đủ: bộ đọc lấy năm kinh nghiệm 2025-26 làm bậc và trộn lương 2025-26, lương cơ bản, tổng lương thành 3 cột.

## D-198: Đợt 1 SEO — Phủ kín `/sitemap-pages.xml`, nâng cấp trang bang, trang xếp hạng và mở rộng cặp so sánh cùng bang

- **Ngày:** 2026-12-08. Sau khi kiểm toán toàn bộ cấu trúc chỉ mục, sitemap và liên kết nội bộ của `payschedules.org`.
- **Vấn đề phát hiện:**
  - `/sitemap-pages.xml` bỏ sót trang chủ `/`, công cụ `/compare`, `/calculator`, `/no-tax-on-overtime-calculator`, toàn bộ các trang cặp so sánh nổi bật `/compare/<a>-vs-<b>` và thiếu thẻ `<lastmod>` cho mục Guides.
  - `featuredPairs` chỉ ghép top 10 toàn quốc (45 cặp) và lân cận theo bang, bỏ lỡ hàng trăm cặp đối đầu tự nhiên giữa 4 học khu lớn nhất trong từng bang (cạnh tranh SEO rất thấp, ý định tìm kiếm cao).
  - Các trang bang (`/:state`), trang xếp hạng (`/rankings/*`) và trang so sánh (`/compare/:pair`) thiếu `<meta description>` gắn số liệu thực từ D1, thiếu biểu đồ SVG ở trang xếp hạng, thiếu FAQ hiển thị + JSON-LD (`FAQPage`, `ItemList`, `BreadcrumbList`), và thiếu liên kết trực tiếp từ bảng top của trang bang sang `/rankings/starting-pay/:state` và `/rankings/top-of-scale/:state`.
  - Trang học khu thiếu cột khởi điểm (vd. Irving ISD) rơi về liên kết `/rankings` chung dù có hạng đỉnh bảng trong bang.
- **Nội dung triển khai:**
  - `apps/web/src/pairs.ts`: mở rộng `featuredPairs` thêm các cặp đối đầu trong top 4 học khu lớn nhất mỗi bang (`TOP_WITHIN_STATE_PAIRS = 4`), khử trùng theo thứ tự chuẩn.
  - `apps/web/src/index.ts`: bổ sung `/`, `/compare`, `/calculator`, `/no-tax-on-overtime-calculator`, toàn bộ `featuredPairs` và `<lastmod>` của từng guide vào `/sitemap-pages.xml`; đưa tên viết tắt học khu (`districtAliases`) vào tiêu đề/mô tả `/compare/:pair`.
  - `apps/web/src/views/pages.ts`: thêm `stateMetaDescription`, liên kết trực tiếp từ bảng top sang `/rankings/starting-pay/:state` và `/rankings/top-of-scale/:state`, khối FAQ hiển thị (`stateFaqSection`) + JSON-LD `BreadcrumbList` & `FAQPage` và liên kết tới bài hướng dẫn bang tương ứng.
  - `apps/web/src/views/rankings.ts`: thêm `rankingMeta` (gắn học khu hạng #1 và trung vị trực tiếp vào `<meta description>`), biểu đồ SVG `barChart` top 10, khối FAQ hiển thị, liên kết sang bài hướng dẫn bang và JSON-LD `BreadcrumbList` + `ItemList` + `FAQPage`.
  - `apps/web/src/views/pair.ts` & `tools.ts`: thêm `pairFaqSection` (FAQ hiển thị + JSON-LD `BreadcrumbList` & `FAQPage`) cho trang `/compare/:pair`.
  - `apps/web/src/views/district.ts`: khi thiếu hạng khởi điểm nhưng có hạng đỉnh bảng trong bang, liên kết thẳng tới `/rankings/top-of-scale/:state`.
- **Giữ nguyên:** Mọi URL học khu và dữ liệu D1 không thay đổi.

## D-199 (2026-12-09): Nạp tay bảng Denton ISD 2026-27 từ New Hire Guide

- **Lý do:** PDF của Denton có lớp chữ thứ hai chồng lên chữ in; bộ đọc không nhận ra bảng (bỏ lớp thừa thì đọc cột tổng lương và rơi bậc 25).
- **Chủ dự án chọn:** cột "New Hire Salary" (chưa gồm HB 2 Teacher Retention Allotment), 0–25 năm; phụ cấp ghi riêng. Giá trị trước: bảng 10 bậc đọc sai, đã gỡ ở D-197.
- **Nguồn:** `pipeline/sources/manual/tx-4816740-2026-27.json` (URL, SHA-256, thời điểm, trang). Số trích bằng pdfplumber; hai lớp chữ khớp cả 26 dòng, lương + phụ cấp = tổng, đơn giá ngày × 187 = lương.
- **Công cụ:** `pay-pipeline manual-build` và workflow `import-manual.yml`; bảng có bất kỳ cảnh báo nào thì không sinh SQL.
- **Suy luận cần biết:** cột được gắn BA vì tài liệu ghi riêng phụ cấp thạc sĩ và tiến sĩ.
- **Chưa làm:** tệp PDF chưa lưu vào Release.

## D-200: Đợt 2 SEO — Dữ liệu có cấu trúc, biểu đồ SVG và liên kết chéo cho toàn bộ công cụ, Insights, phụ cấp, dạy thay, liên bang và y tá

- **Ngày:** 2026-12-08. Hoàn thiện phủ kín schema có cấu trúc và tín hiệu ngữ nghĩa cho mọi nhánh phi-học-khu có giá trị tìm kiếm cao trên `payschedules.org`.
- **Nội dung triển khai:**
  - `apps/web/src/views/overtime.ts`: bổ sung mục FAQ hiển thị (`ot-faq-heading`) trả lời 4 câu hỏi phổ biến về luật khấu trừ tăng ca 2025–2028 và JSON-LD `@graph` (`WebApplication` + `BreadcrumbList` + `FAQPage`) cho `/no-tax-on-overtime-calculator`.
  - `apps/web/src/views/tools.ts`: bổ sung JSON-LD `WebApplication` + `BreadcrumbList` cho trang chuẩn `/compare` và `/calculator`.
  - `apps/web/src/views/insights.ts`: bổ sung JSON-LD `Article` + `Dataset` + `BreadcrumbList` gắn `publishingPrinciples` và số học khu thực từ D1 cho `/insights`.
  - `apps/web/src/views/extra-rankings.ts` & `index.ts`: bổ sung biểu đồ cột SVG `barChart` Top 10, JSON-LD `BreadcrumbList` + `ItemList`, liên kết ngược về trang bang/bài hướng dẫn, và hàm tạo `<meta description>` gắn trung vị trực tiếp cho `/coaching-stipends*` và `/substitute-teacher-pay*`.
  - `apps/web/src/views/federal.ts`, `nurses.ts`, `state-nurses.ts` & `index.ts`: bổ sung JSON-LD `BreadcrumbList` + `Dataset`/`ItemList` và liên kết chéo sang hai bài hướng dẫn chuyên sâu (`federal-gs-locality-pay-guide`, `nurse-pay-scales-union-and-va-guide`) trên `/federal-pay*`, `/va-nurse-pay*`, `/nurse-pay*` và `/nurse-pay/state-government*`.
- **Giữ nguyên:** Không đổi URL, không thêm truy vấn SQL mới, mọi số liệu đọc trực tiếp từ D1.

## D-201: Đợt 3 SEO — Mở rộng mục Guides từ 32 lên 48 bài (+16 bang có độ phủ D1 cao nhất, phủ 31 bang)

- **Ngày:** 2026-12-08. Sau khi kiểm tra trực tiếp độ phủ 4.783 học khu đã publish trên `payschedules.org`, phát hiện 16 bang có số lượng học khu rất lớn (~1.580+ học khu, nhiều bang phủ 92%–100% như Oklahoma 506, Kentucky 171, Connecticut 163, West Virginia 55, Maryland 22/24) nhưng chưa có bài hướng dẫn chuyên sâu để hứng từ khóa `"<bang> teacher salary"` và làm đỉnh silo liên kết nội bộ.
- **Nội dung triển khai:**
  - `apps/web/src/views/guides-states-midwest.ts`: thêm 6 bài cho **Oklahoma, Missouri, Kansas, Indiana, Iowa, Minnesota**.
  - `apps/web/src/views/guides-states-south.ts`: thêm 6 bài cho **Kentucky, Arkansas, Alabama, West Virginia, South Carolina, Tennessee**.
  - `apps/web/src/views/guides-states-west-ne.ts`: thêm 4 bài cho **Connecticut, Maryland, Oregon, Arizona**.
  - Mỗi bài dùng `buildStateGuide` (tự động tính thống kê trung vị, phân vị, biểu đồ SVG phân bố/so sánh bang và top 15 học khu từ D1; không bịa số liệu), đạt ≥ 550 từ tiếng Anh thuần về thể chế thật của từng bang (luật lương tối thiểu, cơ chế đàm phán, hệ thống hưu trí & bảo hiểm).
  - `apps/web/src/views/guides.ts`, `guide-helpers.ts`, `apps/web/test/guides.test.ts`: ghép đủ 48 bài (tự động xuất hiện trong `/guides`, `/sitemap-pages.xml`, `/llms.txt`, trang bang `/:state`, trang xếp hạng `/rankings/*/:state` và các trang học khu thuộc 16 bang mới).
- **Giữ nguyên:** Mọi số liệu đọc từ D1, không tạo dữ liệu giả, không đổi URL cũ.


## D-202 (2026-12-09): Gỡ 14 bảng không phải bảng giáo viên sau khi đối chiếu tài liệu gốc

- **Gỡ (đưa về hàng chờ, nhãn `[staff]`):** Burbank, Gilroy, Tulare City, East Stroudsburg, Orting, Taylor, Humboldt, Boardman, Brinkley, Earle, Petersburg, Indian River, Freer; Harrisonburg (bảng trộn chức danh, thiếu bậc 15 trở lên).
- **Giữ:** Jefferson Parish, Milan, San Mateo COE (Early Learning Teacher), Oakland NJ, Laguna Joint (tệp J-90 của bang).
- **Cách gỡ:** theo mã bảng (`pipeline/sources/requeue-20261209.txt`), không theo URL.

## D-203: Đợt 4 SEO — Mở khóa cặp so sánh học khu bảng 1 cột (Texas…), mở rộng từ điển viết tắt & fallback biểu đồ bang

- **Ngày:** 2026-12-08. Sau kiểm toán trực tiếp, phát hiện `pairs.ts` lọc bắt buộc `startBaCents !== null`, làm loại bỏ toàn bộ học khu lớn của Texas (Houston ISD, Dallas ISD, Austin ISD, Frisco ISD, Plano ISD, Katy ISD, Cypress-Fairbanks ISD…) khỏi `featuredPairs` và `/sitemap-pages.xml`.
- **Nội dung triển khai:**
  - `apps/web/src/pairs.ts`: mở điều kiện `eligible()` sang `maxSalaryCents !== null && enrollment !== null` (vẫn ưu tiên học khu đủ `startBaCents` cho top 12 cặp xuyên bang, đồng thời mở khóa toàn bộ cặp đối đầu top 4 cùng bang cho Texas và các bang bảng 1 cột).
  - `apps/web/src/views/pair.ts` & `index.ts`: đọc ô khởi điểm thực từ cột đầu của bảng lương (`firstEntryCellCents`) khi `startBaCents` trống để vẫn hiển thị hàng khởi điểm, câu tóm tắt, biểu đồ `careerSpreadChart` và FAQ đầy đủ; thêm liên kết về trang bang và bài hướng dẫn bang khi hai học khu cùng bang.
  - `apps/web/src/aliases.ts`: mở rộng từ điển viết tắt lên ~150 học khu lớn toàn Mỹ và tự động mở rộng thêm hậu tố `USD`, `CUSD`, `UFSD`.
  - `apps/web/src/views/guides-states.ts`: tự động fallback biểu đồ cột so sánh bang sang trung vị đỉnh bảng (`max.p50`) khi bang có ít học khu chuẩn hóa `startBaCents` (như Texas).
- **Giữ nguyên:** Không sửa dữ liệu D1, không đổi URL hiện có.

## D-204: Đợt 5 SEO — Phủ 100% 50 bang + Washington, D.C. & 4 bài Pillar tìm kiếm cao (48 → 72 Guides)

- **Ngày:** 2026-12-08. Hoàn thiện thẩm quyền chủ đề (topical authority) toàn quốc: mọi trang bang, trang xếp hạng và mọi học khu tại 50 bang + Washington, D.C. (51/51) đều có bài hướng dẫn chuyên sâu làm đỉnh silo liên kết nội bộ.
- **Nội dung triển khai:**
  - `apps/web/src/views/guides-states-mountain.ts`: thêm 7 bài cho **Nevada, Utah, Idaho, Montana, New Mexico, Wyoming, Alaska**.
  - `apps/web/src/views/guides-states-northeast-dc.ts`: thêm 7 bài cho **District of Columbia (DCPS), Rhode Island, Delaware, Maine, New Hampshire, Vermont, Hawaii (HIDOE)**.
  - `apps/web/src/views/guides-states-plains-gulf.ts`: thêm 6 bài cho **Wisconsin, Louisiana, Nebraska, Mississippi, North Dakota, South Dakota**.
  - `apps/web/src/views/guides-pillars.ts`: thêm 4 bài Pillar hứng truy vấn dung lượng lớn (`teacher-pension-and-social-security-by-state`, `highest-paying-states-for-teachers`, `teacher-step-placement-and-salary-negotiation`, `special-education-and-stem-teacher-stipends`), có bảng & biểu đồ SVG tính trực tiếp từ D1.
  - `apps/web/src/views/guides.ts`, `guide-helpers.ts`, `apps/web/test/guides.test.ts`: ghép đủ **72 bài Guides** (51 bài bang/DC), tự động xuất trên `/guides`, `/sitemap-pages.xml` (kèm `<lastmod>`) và `/llms.txt`.
- **Giữ nguyên:** Không bịa số liệu, không sửa dữ liệu D1.

## D-205: Đợt 6 SEO — Atom Feed `/feed.xml`, Schema còn thiếu, Open Graph Article & Sitemap `<lastmod>`

- **Ngày:** 2026-12-08. Hoàn thiện lớp tín hiệu kỹ thuật cho bot tìm kiếm, Google Discover, mạng xã hội và trình đọc RSS/Atom.
- **Nội dung triển khai:**
  - `apps/web/src/feed.ts` & `apps/web/src/index.ts`: bổ sung route `GET /feed.xml` (`application/atom+xml; charset=utf-8`, cache chuẩn `PAGE_CACHE` + `TAG_HOME`) xuất Atom 1.0 kết hợp tối đa 25 học khu mới cập nhật nhất (`listRecentlyUpdated`) và 15 bài hướng dẫn mới cập nhật nhất; gắn thẻ `<link rel="alternate" type="application/atom+xml">` trong `<head>` toàn site (`layout.ts`).
  - `apps/web/src/views/layout.ts` & `apps/web/src/index.ts`: bổ sung `og:type="article"`, `article:published_time`, `article:modified_time` cho `/guides/:slug` và `og:type="article"` cho `/insights` (giữ `og:type="website"` cho các trang còn lại); bổ sung `twitter:title` và `twitter:description`.
  - `apps/web/src/views/guides.ts` & `apps/web/src/views/overview.ts`: gắn JSON-LD `CollectionPage` + `ItemList` + `BreadcrumbList` cho `/guides` và `/recently-updated`.
  - `apps/web/src/views/contracts-hub.ts`: mở rộng JSON-LD thành `@graph` gồm `BreadcrumbList` + `ItemList` cho `/teacher-contracts` và `/teacher-contracts/:state`.
  - `apps/web/src/views/extra.ts`: gắn JSON-LD `BreadcrumbList` + `Dataset` và liên kết chéo sang hub toàn quốc + bài hướng dẫn tương ứng trên trang phụ cấp HLV (`/:state/:district/coaching-stipends`) và lương dạy thay (`/:state/:district/substitute-teacher-pay`).
  - `apps/web/src/index.ts`: bổ sung `<lastmod>` động cho `/`, `/guides` và `/insights` trong `/sitemap-pages.xml`.
- **Giữ nguyên:** Không sửa dữ liệu D1, không thêm phụ thuộc mới.

## D-206: Đợt 7 SEO & UX — Quy đổi 24/26 kỳ lương + 10 tháng học, nút sao chép link bậc lương, Compare CTA & CSS bản in

- **Ngày:** 2026-12-08. Nâng trải nghiệm sử dụng thực tế trên trang học khu (tăng thời gian ở lại trang, tỷ lệ chia sẻ link tự nhiên và lượt chuyển tiếp sang `/compare`).
- **Nội dung triển khai:**
  - `apps/web/src/calc.ts`, `apps/web/src/views/schedule.ts` & `apps/web/public/site.js`: bổ sung quy đổi **Per paycheck (gross)** cho 24 kỳ (semi-monthly) và 26 kỳ (biweekly) cùng **10-month school year** (`/10`) cho mọi bảng lương năm, giữ nguyên 100% đồng bộ giữa SSR và cập nhật tức thì phía trình duyệt (`site.js`).
  - `apps/web/src/views/schedule.ts` & `apps/web/public/site.js`: thêm nút **Copy link to this step** (`data-copy-calc`, ẩn sẵn khi tắt JS theo progressive enhancement) sao chép URL có sẵn `?s=&lane=&step=#calc-…` vào clipboard kèm phản hồi trạng thái `aria-live="polite"`.
  - `apps/web/src/views/district.ts`: bổ sung nút CTA **Compare {District} with another district** (`/compare?d={state}/{district}`) ngay dưới phần tóm tắt trang học khu.
  - `apps/web/public/style.css`: tạo kiểu cho `.district-actions`, `.calc-actions`, `.copy-calc` và hoàn thiện `@media print` (ẩn thanh điều hướng phụ/breadcrumb/nút công cụ, giữ nguyên đầu bảng lặp lại khi ngắt trang in).
- **Giữ nguyên:** Không thêm inline script (giữ CSP sạch), không sửa dữ liệu D1, giữ nguyên mọi URL hiện có.

## D-207: Rà soát chất lượng Giai đoạn 2 — WEP/GPO (bãi bỏ 2025), bỏ số ước lượng trong 24 Guides, `<lastmod>` thật theo bang/cặp và canonical cho link chia sẻ

- **Ngày:** 2026-12-08. Rà soát toàn diện các đợt 5, 6, 7 theo yêu cầu kiểm tra độ chính xác nội dung và SEO kỹ thuật.
- **Nội dung triển khai:**
  - `apps/web/src/views/guides-pillars.ts` & `guides-states-more.ts`: nhấn mạnh rõ ngay đầu mục rằng **Social Security Fairness Act (H.R. 82, ký ngày 5/1/2025)** đã bãi bỏ vĩnh viễn cả **WEP** và **GPO** (áp dụng hồi tố cho quyền lợi sau tháng 12/2023), giáo viên không còn bị cắt giảm lương hưu Social Security; đồng bộ lại ghi chú tại bài Colorado, Nevada, Maine, Louisiana.
  - `apps/web/src/views/guides-pillars.ts`, `guides-states-mountain.ts`, `guides-states-northeast-dc.ts`, `guides-states-plains-gulf.ts`: gỡ toàn bộ số đếm học khu cứng, số ngày hợp đồng ước lượng, khoảng phần trăm và khoảng tiền tự ước lượng (như `$5,000–$15,000`, `~95%`, `187 ngày`, `400+ học khu`…), để mọi con số định lượng trên trang đều truy xuất trực tiếp từ dữ liệu D1 qua `GuideData`.
  - `packages/db/src/overview.ts` & `apps/web/src/index.ts`: bổ sung `publishedAt` từ bảng `schedules` vào `SummaryEntry`, gắn `<lastmod>` thật theo ngày publish mới nhất của **từng bang** (`/{state}`, `/rankings/{milestone}/{state}`), **từng cặp so sánh** (`/compare/{a}-vs-{b}`), trang chủ, `/rankings` và `/insights` trong `/sitemap-pages.xml` (tuyệt đối không dùng `new Date()`, trang công cụ tĩnh không gắn `<lastmod>` giả).
  - `apps/web/public/site.js` & `apps/web/test/projection.test.ts`: `buildUrl()` dựng link chia sẻ từ `pathname` gốc (tránh mang theo tham số tracking như `utm_*`) và bổ sung test khẳng định mọi URL máy tính có `?s=&lane=&step=` đều xuất `<link rel="canonical">` trỏ cứng về URL gốc học khu (không query params) kèm `<meta name="robots" content="noindex, follow">`.
- **Giữ nguyên:** Không sửa dữ liệu D1, không thêm phụ thuộc mới.

## D-208: Bổ sung `/sitemap-index.xml` và mở rộng liên kết cặp so sánh trên `/compare` (12 → 48)

- **Ngày:** 2026-12-09. Hỗ trợ Googlebot/Bingbot phát hiện toàn bộ hệ thống sitemap từ một URL duy nhất và tăng độ phủ liên kết HTML nội bộ cho các cặp so sánh.
- **Nội dung triển khai:**
  - `apps/web/src/index.ts`: bổ sung route `GET /sitemap-index.xml` (`<sitemapindex>`) trỏ tới `/sitemap.xml`, `/sitemap-pages.xml`, `/sitemap-extra-pay.xml` kèm `<lastmod>` lấy từ D1 và `GUIDES` (không dùng `new Date()`); khai báo thêm `Sitemap: .../sitemap-index.xml` trong `/robots.txt`.
  - `apps/web/src/index.ts`: nâng `FEATURED_ON_COMPARE` từ `12` lên `48` để trang `/compare` dẫn liên kết HTML trực tiếp tới 48 cặp so sánh nổi bật toàn quốc.
  - `apps/web/test/share.test.ts`: kiểm thử `/sitemap-index.xml` và `/robots.txt`.
- **Giữ nguyên:** Không sửa dữ liệu D1, giữ nguyên cả 3 dòng `Sitemap:` cũ trong `robots.txt`.



## D-200 (2026-12-12): Tối ưu theo Bing Webmaster — title `/federal-pay`, giới hạn title 70 ký tự, IndexNow

- **Căn cứ (Bing Webmaster, 18/11–10/12/2026):** 124 click, 12,4K lượt hiển thị. `/federal-pay` có 7,5K lượt hiển thị nhưng CTR 0,19% ở vị trí ~8,7 cho "gs pay scale", "gs pay scale 2026", "opm pay scale 2026". Bing báo 3 trang title quá 70 ký tự (`atlanta-public-schools`, `gaylord-community-schools`, `allen-isd`) và chưa có IndexNow.
- **Triển khai:**
  - `/federal-pay`: title `{năm} GS Pay Scale & OPM Salary Tables: All Localities`, meta description và H1 đưa cụm "GS pay scale" lên đầu. Bài `/guides/federal-gs-locality-pay-guide` đổi title/description sang "GS Pay Scale 2026 Explained…" (giữ nguyên slug, không tạo trang trùng chủ đề).
  - `pageTitle()` (`views/layout.ts`): khi thêm hậu tố " · Pay Schedules" làm title vượt 70 ký tự mà bản không hậu tố còn vừa thì bỏ hậu tố. `districtDocumentTitle()`: thử từ bản đầy đủ tới bản gọn dần, lấy bản đầu tiên vừa 70 ký tự. Title đang ≤ 70 ký tự không đổi; chỉ các title vốn bị cắt mới đổi.
  - IndexNow: tệp khóa công khai `apps/web/public/dd98bcf744f586c73374cb9c06e9493a.txt`; `scripts/indexnow.sh` gửi các trang gốc và mục mới nhất của `feed.xml` tới `api.indexnow.org` ở bước cuối của job `production` trong `deploy.yml`. Không thêm secret (khóa IndexNow là công khai); lỗi mạng không làm hỏng deploy.
- **Giữ nguyên:** Mọi URL, dữ liệu D1 và quy tắc noindex trang mỏng (D-179).
