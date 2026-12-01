# Bàn giao — 2026-11-24 (cập nhật 2026-11-26: hợp đồng giáo viên)

Tệp này ghi trạng thái dự án để một phiên Claude khác làm tiếp. Đọc thêm `AGENTS.md`,
`docs/PLAN.md` và `docs/DECISIONS.md` (mới nhất là D-134).

## 1. Ràng buộc chủ dự án đã đặt

- **Bí mật:** không tự nhập token, mật khẩu hay API key vào bất kỳ đâu; chủ dự án tự làm. Secret
  chỉ nằm trong GitHub Secrets, và chỉ đặt vào `env` của đúng bước dùng nó.
- **Dữ liệu cá nhân:** không thu thập hay hiển thị tên, lương của cá nhân. Không lấy lương
  superintendent. Bảng lương hiệu trưởng và quản lý thì được lấy (D-039, chưa làm).
- **Nguồn:** repo travienphi chỉ được đọc. Tôn trọng robots.txt. Không dùng API AI trả phí (D-022).
- **Cách làm:** không tự tạo subagent khi chưa được yêu cầu. Mỗi công đoạn kết thúc bằng PR, và
  chỉ squash-merge khi mọi check xanh. Production chỉ chạy commit đã có trên `main`.
- **Phút GitHub Actions:** repo đang public nên không tính phút. Khi repo private, báo trước số
  phút ước tính và chờ đồng ý nếu một việc dùng từ 15 phút trở lên. Nhắc chủ dự án chuyển về
  private khi xong.
- **SEO (Công đoạn 11):** chỉ thêm, không sửa URL, title của trang cũ; `/sitemap.xml` giữ nguyên,
  trang mới vào `/sitemap-extra-pay.xml`; trang không có dữ liệu trả 404 hoặc noindex.
- **Ngôn ngữ:** trả lời và viết tài liệu bằng tiếng Việt; giao diện site bằng tiếng Anh.

## 2. Số liệu hiện tại

Bảng lương giáo viên, theo trang chủ payschedules.org lúc 2026-11-22: **3.891 học khu** ở 51 bang,
phủ **24,0 triệu học sinh** (khoảng 52%). Các mốc trước: 2.686 (15/11), 3.822 (17/11, D-074).

Các loại lương khác (Công đoạn 11), lúc 2026-11-24:

| Loại | Số đơn vị | Trang |
|---|---|---|
| Phụ cấp HLV | 463 học khu (bộ đọc @4, D-133) | `/{state}/{district}/coaching-stipends`, `/coaching-stipends` |
| Lương dạy thay | 664 học khu | `/{state}/{district}/substitute-teacher-pay`, `/substitute-teacher-pay` |
| Y tá theo hợp đồng công đoàn | 16 đơn vị (WA, NJ) | `/nurse-pay/{state}/{employer}` |
| Y tá công chức bang | 10 bang (CA, DE, GA, IA, KS, MD, MN, NE, TX, WA) | `/nurse-pay/{state}/state-government` |

## 3. Cách chạy

### Pipeline PDF

1. Sửa `pipeline/pdf-pipeline-run.json` qua một PR rồi merge. Các khóa:
   - `limit`, `state`;
   - `rerun`: danh sách trạng thái được chạy lại;
   - `shards` (tối đa 20), `deadline_minutes` (tối đa 270);
   - `seeded_only`, `ids_file` (`pipeline/sources/*.csv`);
   - `manual_release`, `reread_drafts`.
2. Đẩy commit trên main lên nhánh chạy:
   `git push origin origin/main:refs/heads/run/pdf-pipeline-production` (fast-forward; phiên làm
   việc không được force push). Nhánh này phải trỏ vào commit đã có trên main.
3. Lượt chạy mới xếp hàng sau lượt đang chạy. Chỉ một lượt được chờ; lượt mới hơn thay thế nó.
4. Kết quả của mỗi lô nằm ở Release `docs-production-<ngày>-<run id>-s<N>`, gồm `report.md`,
   `docs.tar`, `work.json` và `extractions.json`.

### Phụ cấp HLV, lương dạy thay (D-125 đến D-129)

- `Extra pay crawl` (workflow_dispatch): input `kind` = `stipend` hoặc `substitute`, `target`,
  `load`, `limit`. Chỉ quét học khu chưa có loại đó. Tài liệu vào Release `docs-stipend-<run>-s<N>`.
- `Extra pay import`: đọc lại mọi Release `docs-*` cho cả hai loại và nạp D1. Đổi tên bộ nhập
  (`IMPORTER` trong `extra_pay/build.py`) để buộc đọc lại; học khu không còn qua thì bị gỡ
  (`unpublish_sql`).

### Y tá (D-128, D-130)

- `Nurse crawl`: input `only` (mã công đoàn, hoặc `state` cho bảng lương bang), `target`, `load`.
- Nguồn bảng lương bang khai trong `SOURCES` của `pipeline/src/pay_pipeline/nurse/state.py`: URL,
  đơn vị (năm/tháng/giờ), cột tối thiểu/tối đa, hoặc `grades` cho bang tính theo bậc (Kansas).
  Bang không qua kiểm tra thì giữ dữ liệu cũ. Colorado chặn máy tải (403). Georgia đọc từ Job Code Catalog Healthcare của DOAS.
  Iowa (`grade_first=True`): danh sách ngạch là Appendix A của hợp đồng AFSCME (`das.iowa.gov/media/5575`,
  dòng "mã bậc tên đơn vị"), bảng bậc là pay plan 014 FY27 (`das.iowa.gov/media/5720`).

### Bảng lương giáo viên từ tài liệu crawl phụ cấp (D-131)

- Đặt `extra_docs: true` trong `pdf-pipeline-run.json` rồi đẩy nhánh chạy như trên. Lượt chạy chỉ
  đọc tài liệu trong Release `docs-stipend-*` của học khu chưa có bảng.

### Bảng lương từ hợp đồng đã thu thập (D-155)

- Dành cho session dữ liệu; session hợp đồng không sửa `pdf-pipeline-run.json` và không đẩy nhánh chạy.
- Danh sách 43 hợp đồng chưa đọc: `pipeline/sources/contracts-unread-2026-27.csv` (danh sách đầy đủ 274 học khu: `contracts-2026-27.csv`).
- Cách chạy: đặt `"extra_docs_list": "pipeline/sources/contracts-unread-2026-27.csv"` trong `pdf-pipeline-run.json`
  rồi đẩy nhánh chạy như thường lệ. Học khu đã có bảng đăng cũ cần `unpublish` với `DUE_IDS` trước để vào hàng đợi.

### Thống kê

Nhánh `stats-tmp` có workflow thống kê đã sửa: dòng `ALL` có thêm quận và thành phố, dòng `MISS`
in mọi học khu còn thiếu. **Không ghi đè nhánh này bằng main.**

- Chạy:
  `git checkout stats-tmp && git commit --allow-empty -m stats && git push -f origin stats-tmp:run/stats`.
- Đọc log của job: các dòng `ALL` (nces, bang, tên, học sinh, số bảng publish, quận, thành phố),
  các dòng `MISS` (nces, bang, tên, học sinh, website, trạng thái, chi tiết) và dòng
  `open_review (bảng)`.

### Merge PR trong phiên này

- `gh pr create` lỗi (GraphQL bị chặn). Dùng
  `gh api repos/ToanPV88/pay-schedules/pulls -f title=… -f head=… -f base=main -f body=…`.
- Chờ `commits/<sha>/check-runs` có danh sách không rỗng và không còn kết quả `null`, rồi
  `gh api -X PUT …/pulls/<n>/merge -f merge_method=squash`.

### Kiểm tra trước khi merge

- Từ thư mục `pipeline/`: `ruff format`, `ruff check`, `mypy src`, `pytest`.
- Không có Node cục bộ: biome và tsc chỉ chạy trong CI. Biome xếp import theo từng ký tự, chữ hoa
  đứng trước chữ thường của cùng chữ cái (`DISTRICT_SORTS` trước `deleteOldErrorReports`).
- Bộ chuẩn: `python -m pay_pipeline.cli pdf-eval --gold gold --docs <thư mục tài liệu gold> --report …`
  phải giữ 24 publish, 2.560/2.560 ô đúng, 0 bảng sai.
- Bộ chuẩn phụ cấp HLV (D-133): `python -m pay_pipeline.cli extra-pay-eval --gold gold-stipend --docs <thư mục>
  --report …` phải giữ 675/675 ô, 0 bảng sai. Tài liệu gold là asset trong `docs.tar` của các Release
  `docs-stipend-*` (tên asset ghi trong từng file JSON). Workflow `pdf-eval.yml` chạy cả hai bộ chuẩn.
- Đổi bộ đọc phụ cấp thì so lại toàn bộ tài liệu với bản cũ trước khi merge (cách làm ở D-133):
  bảng mất đi phải giải thích được.

### Điều khoản hợp đồng giáo viên (D-143 đến D-150)

- **Bảng D1:** `contract_terms` (migration 0019), một dòng cho mỗi học khu.
- **Trang:**
  - `/{state}/{district}/contract`;
  - `/teacher-contracts` và `/teacher-contracts/{state}`;
  - tất cả nằm trong `sitemap-extra-pay.xml`.
- **Đã có (2026-11-26): khoảng 3.030 học khu.** Chia theo nhóm gom:

  | Nhóm | Học khu | Nguồn |
  | --- | ---: | --- |
  | ohio | 544 | SERB |
  | mi | 403 | Mackinac |
  | ma | 312 | DESE (D-151) |
  | web | 307 | lọc từ tài liệu đã tải (D-152) |
  | ny | 257 | SeeThroughNY |
  | in | 234 | IEERB/IFI |
  | crawl | 234 | crawl website lượt 1 (D-153) |
  | ia | 216 | PERB |
  | nj | 212 | PERC |
  | crawlb | 180 | crawl website lượt 2 |
  | webscan | 132 | bản scan, nhận qua OCR bìa |
- **Gom chữ:**
  1. Ghi các bang cần gom vào `pipeline/contracts/collect.txt`, mỗi dòng `<bang> <tệp danh sách>`.
  2. Đẩy commit lên nhánh `run/contracts-collect`.
  3. Workflow lấy PDF trong Release `docs-*`, kiểm sha256, chạy pdftotext, OCR bản scan trên 12 máy,
     rồi tạo Release `contracts-<bang>-<ngày>-<run>`.
- **Nạp lên D1:** đẩy main lên `run/contracts-import`. Workflow lấy Release mới nhất của từng bang,
  chạy `contracts-read` rồi `contracts-build`, và nạp vào D1 production.
- **Tìm thêm:**
  - `contracts-discover.yml` (đẩy lên `run/contracts-discover`): quét tài liệu đã tải.
  - `contracts-crawl.yml` (đẩy main lên `run/contracts-crawl`): crawl website học khu; lượt kế tiếp đặt
    trong `pipeline/contracts/crawl.txt` ("offset limit"). Lượt 1 và 2 đã phủ khoảng 7.700 học khu
    lớn nhất ở các bang không có kho tập trung, mỗi lượt được khoảng 5%.
- **Đo trước khi merge:** chạy
  `pay-pipeline contracts-eval --gold contracts/gold-<bang>.tsv --text <thư mục chữ>` cho mọi bang.
  Ngưỡng: 0 ô sai.
- **Bảo hiểm y tế:** mới có bộ đọc thử (`contracts/insurance.py`), chưa lên site (D-149).

## 4. File chủ dự án tải tay (D-051)

Danh sách đã giao nằm trong `docs/reports/tai-tay/`. Chủ dự án cũng có bản Sheet trong tài khoản
Claude cũ, nhưng tài khoản mới có thể không mở được.

| Tệp | Nội dung | Trạng thái |
|---|---|---|
| `dot-1-150-hoc-khu.csv` | 150 học khu | Đã nhận và chạy: 26/129 học khu lên site |
| `dot-2-120-hoc-khu-lon.csv` | 120 học khu lớn nhất còn thiếu (8,4 triệu học sinh) | Đã nhận 2026-11-15 (36 file, 35 học khu, `manual-20261115-tai-tay-2`): 6 lên site, 8 chờ duyệt; 4 đã có bảng từ trước |
| `dot-3-229-hoc-khu.csv` | 229 học khu kế tiếp (4,1 triệu học sinh) | Chưa tải |
| `dot-4-chatgpt-host-chan-bot.csv` | 61 link ChatGPT tìm (D-158) nằm trên ParentSquare, edl.io, Google Sheets: máy không tải được | Claude tải bằng trình duyệt của chủ dự án 2026-12-01 (60 file, `manual-20261201-dot-4`; Gause ISD trả 403) |
| (đợt 5, từ danh sách bỏ qua D-158) | 6 link ChatGPT nằm trên host chặn máy tải (finalsite, parentsquare, edl.io, myconnectsuite): Chandler, Hamilton, Columbia, Houston, Lake Washington, Tooele | Claude tải bằng trình duyệt 2026-12-01 (`manual-20261201-dot-5`); Gause ISD vẫn 403 |
| `tat-ca-con-thieu-9737.csv` | Mọi học khu còn thiếu, xếp theo số học sinh | Tên file có tiền tố `T`, ví dụ `T0001_…` |

Đợt 2 không kèm `download_report.csv`: nguồn trên site trỏ về website học khu (cột trong danh
sách). Bỏ ra: `103_northside-isd.pdf` (Northside ISD, không phải Northwest #103), hai file
`2026-27 Teacher Website Salary Scale.pdf` (Texas, chưa rõ học khu), bản trùng của CMS. File
`119_lincoln-ne_hop-dong.pdf` là Lincoln NE (#71). Các file Florida dạng "placement"/khoảng
lương (Brevard, Orange, Palm Beach, Lake, Marion) không có lưới bậc × lane nên không lên site.

Khi nhận một file .zip:

1. Giải nén vào một thư mục mới. Ghép STT trong tên file với mã NCES theo danh sách của đợt đó.
2. Gói các file thành `files.tar` và đẩy lên một nhánh riêng
   `manual-files/manual-<YYYYMMDD>-<tên>`. Nhánh này chỉ chứa `files.tar` và không merge vào main.
   Xem nhánh mẫu `manual-files/manual-20261114-tai-tay-1`.
3. Thêm `pipeline/sources/manual-<YYYYMMDD>-<tên>.csv` với các cột `nces_id,file,url`. `file` là
   đường dẫn trong tar; `url` là link gốc của file, tức nguồn hiển thị trên site. Nếu chủ dự án
   gửi `download_report.csv` thì lấy link từ đó.
4. Qua PR, đặt `manual_release` bằng `manual-<YYYYMMDD>-<tên>` (khớp
   `^manual-[0-9]{8}-[a-z0-9-]+$`), merge, rồi đẩy nhánh chạy.

## 5. Việc vừa làm (2026-11-21 đến 22)

- **Phụ cấp HLV:** bộ đọc hai bản phải khớp (D-125), crawl riêng tìm tài liệu phụ cấp (D-126),
  chặn tên người trong nhãn.
- **Lương dạy thay:** đọc theo dòng, chỉ mức theo ngày (D-127); đọc cả trang web nhân sự (D-129),
  tăng từ 148 lên 665 học khu. Soát 517 học khu mới: nhãn câu văn được rút gọn; bỏ phí, biên
  bản họp, mức của nghề khác (`substitute-lines@2`, đã nạp lại, còn 663 học khu).
- **Y tá:** hợp đồng công đoàn (D-128); bảng lương công chức bang (D-130), 9 bang.
- **Trang xếp hạng** phụ cấp và dạy thay theo bang; **menu chính** có 3 mục mới.
- **D-131:** khóa `extra_docs` cho pipeline PDF. Lượt đầu (run 45039552278): 98 học khu chưa có
  bảng, 6 lên site. **D-132:** năm học theo nhãn gần nhất; lượt sau (run 45047606553) thêm
  Northborough và Southborough (MA).

- **2026-11-23 đến 24:** bộ chuẩn 20 bảng phụ cấp HLV và bộ đọc `stipend-*@4` (PR #207, D-133):
  phụ cấp tăng 433 → 463 học khu; bảng của Palermo (0629540) có tên giáo viên đã bị gỡ.
  Y tá Iowa (PR #206). D-134: không lấy MSDE Maryland (chủ dự án quyết).

## 6. Nguồn đã xem nhưng chưa dùng

- **New York — SeeThroughNY:** danh sách hợp đồng lấy qua `/tools/...`, bị robots.txt chặn.
- **Pennsylvania:** chưa tìm thấy kho hợp đồng công khai nào còn hoạt động.
- **Connecticut — ConnCAN:** dữ liệu chỉ có tới năm 2015-16, quá cũ.
- **Maryland — MSDE:** robots.txt chặn bot AI. Chủ dự án quyết **không lấy** (D-134).
- **Y tá bang chưa làm được:**
  - Ohio: ngạch RN thuộc SEIU/1199 range 13, Nurse Supervisor thuộc E1 range 15 (theo tin tuyển dụng).
    Có bảng OCSEA FY27 (`dam.assets.ohio.gov/.../OCSEA_Pay_Table_-_FY27.pdf`) nhưng chưa thấy bảng 1199
    FY27 và không có tài liệu chính thức ghép ngạch với bậc.
  - Oregon: lương theo từng hợp đồng công đoàn, có chênh lệch PERS; chưa ghép tin cậy.
  - Bắc Carolina, Michigan: chưa tìm.
- **Michigan, 66 học khu:** hợp đồng Mackinac không kèm bảng lương (ví dụ Hartland), nên phải lấy
  bảng từ site học khu hoặc tải tay.

## 7. Việc nên làm tiếp

1. **Xử lý file tải tay** đợt 2 và đợt 3 khi chủ dự án gửi (mục 4).
2. **Hàng chờ duyệt:** lúc 2026-11-23 còn 11 bảng mở (workflow `Review queue report` in danh
   sách; trước đó 385). Nhóm `school_year` đã sửa (D-132). Phần còn lại là ca lẻ: cột không có
   tên trong tài liệu, hai bộ đọc ra lưới khác nhau, nhãn cột lẫn chữ đoạn văn bên cạnh.
3. **OCR bản scan Michigan:** nhiều bảng vẫn chỉ có 1/3 lượt OCR khớp. Bảng lớn đọc ra các mảnh
   khác nhau ở mỗi lượt, ví dụ Swan Valley.
4. **D-039:** bảng lương hiệu trưởng và quản lý (không lấy superintendent).
5. **Bảng trải nhiều trang.** Maryland (MSDE): không lấy (D-134).
6. **Công đoạn 11:**
   - bộ chuẩn 20 bảng cho lương dạy thay (phụ cấp HLV đã có, D-133; lần đo sau nên chọn 20 bảng
     mới vì bộ hiện tại đã dùng để sửa bộ đọc);
   - thêm bang cho y tá công chức: Iowa đã xong; Ohio, Bắc Carolina, Michigan, Oregon còn lại (mục 6).
     Virginia chỉ có dải lương theo band, rất rộng.
7. **Mục Jobs** (mục 9) và **thử nghiệm title** (mục 8), khi chủ dự án duyệt.
8. **Hợp đồng giáo viên:**
   - Crawl lượt 3 (`crawl.txt`: `7400 4000`) nếu muốn thêm; hiệu quả giảm dần.
   - Nhiều hợp đồng MA trên DESE đã hết hạn (2019–2022); kiểm lại khi DESE cập nhật.
   - Bảo hiểm y tế: điều kiện để lên site ghi ở D-149.
   - Tăng độ phủ ngày làm việc ở IN và trần tích lũy ở NJ.

## 8. SEO và CTR (phân tích Search Console 2026-11-23)

Chủ dự án gửi dữ liệu 7 ngày (17–20/11): 597 lượt nhấp, khoảng 15.000 hiển thị, CTR 3,1%, vị trí
trung bình 6,8. Kết luận đã báo:

- Chưa sửa title hàng loạt: dữ liệu mới vài ngày. Title đã có năm học từ dữ liệu
  (`districtDocumentTitle` trong `apps/web/src/views/district.ts`); description đã có lương thấp
  nhất, cao nhất và so với trung vị bang (`districtDescription`).
- CTR theo vị trí: 1–3 là 45%, 3–5 là 10%, 5–10 là 2,7% (chiếm khoảng 75% hiển thị). Vấn đề chính là thứ hạng.
- Truy vấn: "salary schedule" 1.666 hiển thị, "pay scale" 866, "pay schedule" 431, "26 27" 640.
- Đề xuất, **chưa được duyệt**: khoảng 10/12 thử thêm "Pay Scale" vào title cho một nửa học khu
  Texas (nửa kia làm đối chứng). Việc này trái quy tắc "title cũ giữ nguyên", nên cần chủ dự án
  đồng ý và ghi thành một D mới. Song song, tăng liên kết nội bộ cho khoảng 28 trang nhiều hiển thị ở
  vị trí 5–10 (Forsyth County GA, Northwest ISD, Loudoun, Fairfax…).

## 9. Mục "Jobs" (USAJOBS D-135 và AppliTrack D-137 đã chạy; trang /jobs bật, chưa có trên menu)

Chủ dự án muốn menu có tin tuyển dụng giáo viên, HLV, y tá. Kết quả kiểm tra điều khoản:

- **USAJOBS (làm trước):** API miễn phí, cần key (xin tại developer.usajobs.gov; header
  `Authorization-Key` và `User-Agent` là email đăng ký). Điều khoản cho phép lưu, sửa, đăng lại,
  dùng thương mại; không được giả là thông tin chính thức hay dùng logo chính phủ.
- **Adzuna:** dùng thử 14 ngày; site có doanh thu phải mua licence → bỏ.
- **Publisher có chia tiền:**
  - Talroo: chỉ tin Mỹ, có API và XML.
  - Jooble: xin key qua form.
  - Talent.com: phải liên hệ.
  - Careerjet: bắt buộc IP của người xem, nên phải gọi trực tiếp khi có người xem; không hợp với
    cách lấy tin theo lịch.
- **Không lấy:** NEOGOV/governmentjobs.com (robots.txt chặn), Indeed, LinkedIn.
- **AppliTrack (Frontline):** robots.txt cho phép, đã làm (D-137). **EdJoin:** đã làm (D-140).
  **SchoolSpring:** không lấy (điều khoản cấm dùng thương mại).
- **CareerOneStop/NLx:** NLx Research Hub dừng nhận đơn tới 2027; trang đăng ký CareerOneStop chặn IP Việt Nam.
- **Tiền:** publisher thường nhận $0,05–0,35 mỗi lượt nhấp. Ước tính với lượng truy cập hiện tại là
  $12–75 mỗi tháng.
- **Thiết kế đề xuất:**
  - trang Jobs để noindex lúc đầu, lọc theo nghề và bang;
  - cập nhật mỗi ngày một lần;
  - chỉ lưu tiêu đề, nơi tuyển, lương, ngày đăng, link gốc; không lưu tên người.
- **Chủ dự án tự xin key.** Key chạy trong cron của Worker, nên đặt bằng `wrangler secret put
  USAJOBS_API_KEY` và `USAJOBS_EMAIL` (không phải GitHub Secrets). Sau lần lấy đầu thành công, đổi
  `JOBS_ENABLED` thành "true" trong `apps/web/wrangler.jsonc`.

## 10. Dọn dẹp khi xong

- **Xóa các nhánh tạm** (cần chủ dự án đồng ý): `manual-files/*`, `tmp/coverage-compare`,
  `stats-tmp` (giữ lại nếu còn cần thống kê), các nhánh `feat/*`, `fix/*` đã merge và `run/*` cũ.
- **PR #170 (Pinterest):** chờ chủ dự án quyết.
- **Chuyển repo về private.**
