-- Migration 0020 (D-166): nền tảng đa ngành (Phase 0). CHỈ THÊM: không ALTER, DROP hay dựng lại
-- bảng nào đã có. Lý do: `schedules` là cha của lanes, steps, cells, stipends bằng khóa ngoại
-- ON DELETE CASCADE; dựng lại `schedules` để đổi `district_id`, CHECK `pay_basis` hay `school_year`
-- sẽ xóa sạch ô lương (đã thử trên SQLite: DROP TABLE schedules xóa cells kể cả khi
-- defer_foreign_keys = ON). Vì vậy employer ngoài học khu có bảng riêng (rate_schedules, pay_rates),
-- học khu giữ nguyên `districts` + `schedules`.
-- Hoàn tác: packages/db/rollback/0020_down.sql (không nằm trong thư mục migrations).
-- Quy ước như 0002: tiền là cents, thời điểm ISO 8601 UTC, bảng mã thay cho CHECK khi giá trị còn mở rộng.

-- ---------------------------------------------------------------- ngành nghề

CREATE TABLE occupation_groups (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  position INTEGER NOT NULL UNIQUE
);
INSERT INTO occupation_groups (code, label, position) VALUES
  ('education', 'Education', 1),
  ('public_safety', 'Public Safety', 2),
  ('healthcare', 'Healthcare', 3),
  ('government', 'Government', 4);

-- Slug và mã ở đây phải khớp packages/db/src/occupations.ts (test kiểm tra).
CREATE TABLE occupations (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE CHECK (length(slug) BETWEEN 2 AND 40 AND slug NOT GLOB '*[^a-z0-9-]*'),
  label TEXT NOT NULL,
  label_singular TEXT NOT NULL,
  group_code TEXT NOT NULL REFERENCES occupation_groups (code),
  soc_code TEXT CHECK (soc_code IS NULL OR soc_code GLOB '[0-9][0-9]-[0-9][0-9][0-9][0-9]'),
  position INTEGER NOT NULL UNIQUE
);
INSERT INTO occupations (slug, label, label_singular, group_code, soc_code, position) VALUES
  ('teachers', 'Teachers', 'Teacher', 'education', NULL, 1),
  ('police', 'Police officers', 'Police officer', 'public_safety', '33-3051', 2),
  ('firefighters', 'Firefighters', 'Firefighter', 'public_safety', '33-2011', 3),
  ('nurses', 'Nurses', 'Nurse', 'healthcare', '29-1141', 4);

-- ---------------------------------------------------------------- cách trả lương

-- Bảng mã thay cho CHECK: thêm cách trả bằng INSERT, không dựng lại bảng.
-- periods_per_year là quy ước danh nghĩa, chỉ để hiện "≈ năm" có nhãn "tính từ"; không phải số của
-- tài liệu. hourly, daily, stipend không quy đổi được nếu tài liệu không nêu số giờ/ngày/kỳ.
CREATE TABLE pay_bases (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  periods_per_year INTEGER CHECK (periods_per_year IS NULL OR periods_per_year > 0),
  position INTEGER NOT NULL UNIQUE
);
INSERT INTO pay_bases (code, label, periods_per_year, position) VALUES
  ('hourly', 'Hourly', NULL, 1),
  ('daily', 'Daily', NULL, 2),
  ('weekly', 'Weekly', 52, 3),
  ('biweekly', 'Biweekly', 26, 4),
  ('semimonthly', 'Semimonthly', 24, 5),
  ('monthly', 'Monthly', 12, 6),
  ('annual', 'Annual', 1, 7),
  ('stipend', 'Stipend', NULL, 8);

-- ---------------------------------------------------------------- đơn vị trả lương (employer)

INSERT OR IGNORE INTO employer_types (code, label) VALUES
  ('city', 'City'),
  ('county', 'County'),
  ('consolidated_city_county', 'Consolidated city-county'),
  ('special_district', 'Special district'),
  ('state', 'State government'),
  ('federal', 'Federal agency'),
  ('hospital', 'Hospital or health system'),
  ('other', 'Other');

-- Thực thể trung tâm của pipeline và của trang Employer Hub. `id` không bao giờ dùng lại
-- (AUTOINCREMENT); `uid` là mã công khai, bất biến (trigger bên dưới):
--   emp-sd-<mã NCES>  học khu (backfill từ districts);  emp-<loại>-<mã nguồn>  đơn vị khác.
-- Đơn vị ngừng hoạt động thì đặt active = 0, không xóa.
CREATE TABLE employers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  uid TEXT NOT NULL UNIQUE CHECK (uid GLOB 'emp-*' AND length(uid) BETWEEN 8 AND 64
    AND uid NOT GLOB '*[^a-z0-9-]*'),
  kind TEXT NOT NULL REFERENCES employer_types (code),
  state TEXT REFERENCES states (code),                   -- NULL: đơn vị toàn quốc (liên bang)
  slug TEXT NOT NULL CHECK (length(slug) >= 1 AND slug NOT GLOB '*[^a-z0-9-]*'),
  name TEXT NOT NULL,
  external_scheme TEXT CHECK (external_scheme IS NULL OR external_scheme IN
    ('nces', 'census', 'fips', 'cms', 'other')),
  external_id TEXT,
  city TEXT,
  county TEXT,
  website TEXT,
  population INTEGER CHECK (population IS NULL OR population >= 0),
  lat REAL CHECK (lat IS NULL OR lat BETWEEN -90 AND 90),
  lng REAL CHECK (lng IS NULL OR lng BETWEEN -180 AND 180),
  district_id INTEGER UNIQUE REFERENCES districts (id),  -- liên kết 1:1 với học khu
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (state, slug),
  CHECK ((external_scheme IS NULL) = (external_id IS NULL)),
  CHECK (state IS NOT NULL OR kind IN ('federal', 'other'))
);
CREATE UNIQUE INDEX employers_national_slug ON employers (slug) WHERE state IS NULL;
CREATE UNIQUE INDEX employers_external ON employers (external_scheme, external_id)
  WHERE external_id IS NOT NULL;
CREATE INDEX employers_state_kind ON employers (state, kind, active);

CREATE TRIGGER employers_uid_immutable BEFORE UPDATE ON employers
WHEN new.id IS NOT old.id OR new.uid IS NOT old.uid OR new.kind IS NOT old.kind
BEGIN
  SELECT RAISE(ABORT, 'employers.id, uid and kind are immutable');
END;

-- Backfill: mỗi học khu hiện có một employer. Cột của districts không đổi.
INSERT INTO employers (uid, kind, state, slug, name, external_scheme, external_id, city, county,
                       website, lat, lng, district_id, active, created_at, updated_at)
SELECT 'emp-sd-' || COALESCE(lower(nces_id), 'x' || id), employer_type, state, slug, name,
       CASE WHEN nces_id IS NULL THEN NULL ELSE 'nces' END, nces_id, city, county, website, lat, lng,
       id, active, created_at, updated_at
FROM districts
ORDER BY id;

-- Giữ employers đồng bộ với districts khi pipeline NCES (import-districts) ghi districts.
-- Các câu SQL của pipeline hiện tại (INSERT ... ON CONFLICT DO UPDATE, UPDATE active) không đổi.
CREATE TRIGGER districts_to_employers_insert AFTER INSERT ON districts
BEGIN
  INSERT INTO employers (uid, kind, state, slug, name, external_scheme, external_id, city, county,
                         website, lat, lng, district_id, active, created_at, updated_at)
  VALUES ('emp-sd-' || COALESCE(lower(new.nces_id), 'x' || new.id), new.employer_type, new.state,
          new.slug, new.name, CASE WHEN new.nces_id IS NULL THEN NULL ELSE 'nces' END, new.nces_id,
          new.city, new.county, new.website, new.lat, new.lng, new.id, new.active, new.created_at,
          new.updated_at);
END;

CREATE TRIGGER districts_to_employers_update AFTER UPDATE ON districts
BEGIN
  UPDATE employers
     SET state = new.state, slug = new.slug, name = new.name, city = new.city,
         county = new.county, website = new.website, lat = new.lat, lng = new.lng,
         active = new.active, updated_at = new.updated_at
   WHERE district_id = new.id;
END;

-- districts không bị xóa ở production (D-015: active = 0). Xóa học khu thì xóa employer đi kèm;
-- nếu employer đã có dữ liệu (khóa ngoại) thì việc xóa bị chặn, đúng ý.
CREATE TRIGGER districts_to_employers_delete BEFORE DELETE ON districts
BEGIN
  DELETE FROM employers WHERE district_id = old.id;
END;

-- ---------------------------------------------------------------- chức danh (job classification)

-- Một chức danh của một employer, như tài liệu in. Định danh = (employer, chức danh, grade, lane):
-- `lane_raw` chỉ điền khi lane quyết định ngành (vd. "Sworn" / "Civilian"); lane chỉ là bậc học vấn
-- hay mức thâm niên thì để trống và nằm ở pay_rates.lane_label.
CREATE TABLE job_classifications (
  id INTEGER PRIMARY KEY,
  employer_id INTEGER NOT NULL REFERENCES employers (id),
  title_raw TEXT NOT NULL CHECK (length(trim(title_raw)) > 0),
  title_key TEXT NOT NULL CHECK (length(title_key) > 0),   -- title_raw viết thường, gộp khoảng trắng
  code_raw TEXT,                                            -- mã chức danh của employer
  grade_raw TEXT,                                           -- grade, range, band như in
  lane_raw TEXT,
  bargaining_unit TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (id, employer_id)
);
CREATE UNIQUE INDEX job_classifications_key ON job_classifications
  (employer_id, title_key, COALESCE(grade_raw, ''), COALESCE(lane_raw, ''));

-- Ánh xạ chức danh → ngành. Máy chỉ đề xuất; trang ngành chỉ dùng dòng `confirmed`.
-- `confirmed` bằng quy tắc (method = 'rule') chỉ cho tên chức danh khớp tuyệt đối danh sách cho phép
-- (pipeline/.../classify), không dùng mô hình AI (D-022).
CREATE TABLE classification_occupations (
  classification_id INTEGER NOT NULL REFERENCES job_classifications (id) ON DELETE CASCADE,
  occupation_id INTEGER NOT NULL REFERENCES occupations (id),
  method TEXT NOT NULL CHECK (method IN ('rule', 'manual', 'import')),
  rule TEXT,
  confidence REAL CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
  review_state TEXT NOT NULL DEFAULT 'proposed' CHECK (review_state IN
    ('proposed', 'confirmed', 'rejected')),
  reviewed_at TEXT,
  PRIMARY KEY (classification_id, occupation_id),
  CHECK (review_state = 'proposed' OR reviewed_at IS NOT NULL)
);
CREATE INDEX classification_occupations_occupation ON classification_occupations
  (occupation_id, review_state);

-- ---------------------------------------------------------------- bảng lương của employer

-- Một bảng lương trích từ một tài liệu (một tài liệu có thể cho nhiều bảng và nhiều ngành).
-- `status` là trạng thái của lần trích; việc publish quyết định theo từng ngành ở schedule_occupations.
CREATE TABLE rate_schedules (
  id INTEGER PRIMARY KEY,
  employer_id INTEGER NOT NULL REFERENCES employers (id),
  source_document_id INTEGER NOT NULL REFERENCES source_documents (id),
  source_page INTEGER CHECK (source_page IS NULL OR source_page > 0),
  source_sheet TEXT,
  extraction_run_id INTEGER REFERENCES extraction_runs (id),
  title TEXT NOT NULL DEFAULT '',
  period_label TEXT NOT NULL,                 -- kỳ như tài liệu in: "FY2026-27", "Eff. July 1, 2026"
  effective_from TEXT NOT NULL CHECK (effective_from GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  effective_to TEXT CHECK (effective_to IS NULL OR
    effective_to GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  pay_basis TEXT NOT NULL REFERENCES pay_bases (code),  -- cách trả chính của bảng; mỗi dòng có cách riêng
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'validated', 'superseded', 'rejected')),
  confidence REAL CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
  notes TEXT,
  superseded_by INTEGER REFERENCES rate_schedules (id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  CHECK (effective_to IS NULL OR effective_to > effective_from),
  CHECK (status <> 'superseded' OR superseded_by IS NOT NULL),
  UNIQUE (id, employer_id)
);
CREATE UNIQUE INDEX rate_schedules_key ON rate_schedules
  (employer_id, source_document_id, title, effective_from, COALESCE(source_page, 0));
CREATE INDEX rate_schedules_employer ON rate_schedules (employer_id, effective_from);

-- Một dòng lương. pay_basis ở cấp dòng (bảng có thể trộn giờ và năm, hay có khoản phụ cấp).
-- Quy đổi chỉ khi tài liệu nêu điều kiện: `conversion_hours_per_year` (vd. 2.080, hoặc 2.912 giờ cho
-- lính cứu hỏa ca 24 giờ) hoặc `conversion_days_per_year`, kèm `conversion_note` chép nguyên văn.
-- Không có điều kiện thì không quy đổi (AGENTS.md §2.1: không bịa).
CREATE TABLE pay_rates (
  id INTEGER PRIMARY KEY,
  schedule_id INTEGER NOT NULL,
  employer_id INTEGER NOT NULL,
  classification_id INTEGER NOT NULL,
  grade_label TEXT,
  step_pos INTEGER NOT NULL CHECK (step_pos >= 1),
  step_label TEXT NOT NULL,
  lane_label TEXT,
  pay_basis TEXT NOT NULL REFERENCES pay_bases (code),
  amount_cents INTEGER CHECK (amount_cents IS NULL OR amount_cents > 0),
  note TEXT,
  effective_from TEXT CHECK (effective_from IS NULL OR
    effective_from GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),  -- NULL = theo bảng lương
  stipend_period TEXT CHECK (stipend_period IS NULL OR stipend_period IN
    ('year', 'month', 'pay_period', 'one_time', 'other')),
  conversion_hours_per_year REAL CHECK (conversion_hours_per_year IS NULL OR
    conversion_hours_per_year BETWEEN 100 AND 8784),
  conversion_days_per_year REAL CHECK (conversion_days_per_year IS NULL OR
    conversion_days_per_year BETWEEN 1 AND 366),
  conversion_note TEXT,
  CHECK (amount_cents IS NOT NULL OR note IS NOT NULL),
  CHECK (pay_basis <> 'stipend' OR stipend_period IS NOT NULL),
  CHECK (pay_basis = 'stipend' OR stipend_period IS NULL),
  CHECK ((conversion_hours_per_year IS NULL AND conversion_days_per_year IS NULL)
    OR conversion_note IS NOT NULL),
  -- Khóa ngoại kép: bảng lương và chức danh phải cùng employer với dòng lương.
  FOREIGN KEY (schedule_id, employer_id) REFERENCES rate_schedules (id, employer_id) ON DELETE CASCADE,
  FOREIGN KEY (classification_id, employer_id) REFERENCES job_classifications (id, employer_id)
);
CREATE UNIQUE INDEX pay_rates_key ON pay_rates
  (schedule_id, classification_id, COALESCE(lane_label, ''), step_pos, pay_basis,
   COALESCE(effective_from, ''));
CREATE INDEX pay_rates_schedule ON pay_rates (schedule_id);
CREATE INDEX pay_rates_classification ON pay_rates (classification_id);

-- Publish theo từng ngành: cùng một bảng có thể publish cho police mà còn draft cho dispatchers.
CREATE TABLE schedule_occupations (
  schedule_id INTEGER NOT NULL REFERENCES rate_schedules (id) ON DELETE CASCADE,
  occupation_id INTEGER NOT NULL REFERENCES occupations (id),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN
    ('draft', 'validated', 'published', 'superseded', 'rejected')),
  rate_count INTEGER NOT NULL DEFAULT 0 CHECK (rate_count >= 0),
  validation TEXT CHECK (validation IS NULL OR json_valid(validation)),  -- kết quả từng kiểm tra
  published_at TEXT,
  reason TEXT,                                                           -- lý do rejected/superseded
  PRIMARY KEY (schedule_id, occupation_id),
  CHECK (status <> 'published' OR (published_at IS NOT NULL AND validation IS NOT NULL
    AND rate_count >= 1)),
  CHECK (status NOT IN ('rejected', 'superseded') OR reason IS NOT NULL)
);
CREATE INDEX schedule_occupations_published ON schedule_occupations (occupation_id, status);

-- Cổng publish: chỉ bảng đã `validated` mới publish được cho một ngành; bảng đang có ngành published
-- không được hạ về draft/rejected.
CREATE TRIGGER schedule_occupations_publish_gate BEFORE INSERT ON schedule_occupations
WHEN new.status = 'published'
  AND (SELECT status FROM rate_schedules WHERE id = new.schedule_id) IS NOT 'validated'
BEGIN
  SELECT RAISE(ABORT, 'a schedule must be validated before it is published for an occupation');
END;
CREATE TRIGGER schedule_occupations_publish_gate_update BEFORE UPDATE OF status ON schedule_occupations
WHEN new.status = 'published'
  AND (SELECT status FROM rate_schedules WHERE id = new.schedule_id) IS NOT 'validated'
BEGIN
  SELECT RAISE(ABORT, 'a schedule must be validated before it is published for an occupation');
END;
CREATE TRIGGER rate_schedules_no_demote BEFORE UPDATE OF status ON rate_schedules
WHEN new.status IN ('draft', 'rejected')
  AND EXISTS (SELECT 1 FROM schedule_occupations WHERE schedule_id = new.id AND status = 'published')
BEGIN
  SELECT RAISE(ABORT, 'unpublish the occupations before demoting the schedule');
END;

-- ---------------------------------------------------------------- tài liệu nguồn, pipeline

-- Tài liệu phủ nhiều employer (hoặc một employer nhiều ngành) dùng chung một source_documents.
-- Bảng nối thay cho cột mới ở source_documents (thêm cột có khóa ngoại không hoàn tác được).
CREATE TABLE source_document_employers (
  source_document_id INTEGER NOT NULL REFERENCES source_documents (id),
  employer_id INTEGER NOT NULL REFERENCES employers (id),
  role TEXT NOT NULL DEFAULT 'primary' CHECK (role IN ('primary', 'shared')),
  PRIMARY KEY (source_document_id, employer_id)
);
CREATE INDEX source_document_employers_employer ON source_document_employers (employer_id);

-- Điểm lưu của pipeline theo employer (song song district_pipeline, không thay nó).
CREATE TABLE employer_pipeline (
  employer_id INTEGER PRIMARY KEY REFERENCES employers (id),
  status TEXT NOT NULL CHECK (status IN (
    'no_website', 'unreachable', 'no_candidates', 'no_schedule', 'found', 'unchanged',
    'review', 'published', 'error')),
  detail TEXT,
  attempts INTEGER NOT NULL DEFAULT 1 CHECK (attempts >= 1),
  last_run_key TEXT NOT NULL,
  last_run_at TEXT NOT NULL,
  next_run_at TEXT
);
CREATE INDEX employer_pipeline_status ON employer_pipeline (status);
CREATE INDEX employer_pipeline_next ON employer_pipeline (next_run_at);

CREATE TABLE employer_document_candidates (
  id INTEGER PRIMARY KEY,
  employer_id INTEGER NOT NULL REFERENCES employers (id),
  occupation_id INTEGER REFERENCES occupations (id),   -- ngành mà nguồn gợi ý; NULL = chưa rõ
  url TEXT NOT NULL CHECK (url LIKE 'https://%' OR url LIKE 'http://%'),
  found_on TEXT,
  anchor_text TEXT,
  method TEXT NOT NULL CHECK (method IN ('crawl', 'sitemap', 'search', 'manual', 'seed')),
  score REAL NOT NULL,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  UNIQUE (employer_id, url)
);
