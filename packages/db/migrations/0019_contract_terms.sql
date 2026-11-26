-- Migration 0019: điều khoản hợp đồng lao động giáo viên (docs/DECISIONS.md D-143, D-145).
-- Một dòng mỗi học khu: hợp đồng mới nhất đã đọc. Ô NULL = bộ đọc không chắc, trang không hiện.
-- `evidence` giữ câu trích nguyên văn và số trang của từng trường (JSON), để người xem tự kiểm.

CREATE TABLE contract_terms (
  district_id INTEGER PRIMARY KEY REFERENCES districts (id),
  source_url TEXT NOT NULL CHECK (source_url LIKE 'https://%'),
  sha256 TEXT NOT NULL CHECK (length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*'),
  release_tag TEXT,
  asset_name TEXT,
  term_start TEXT CHECK (term_start IS NULL OR term_start GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  term_end TEXT CHECK (term_end IS NULL OR term_end GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  work_days INTEGER CHECK (work_days IS NULL OR work_days BETWEEN 150 AND 260),
  sick_days_per_year INTEGER CHECK (sick_days_per_year IS NULL OR sick_days_per_year BETWEEN 1 AND 60),
  sick_days_max INTEGER CHECK (sick_days_max IS NULL OR sick_days_max BETWEEN 1 AND 1000),
  -- 1 = tích lũy không giới hạn (khi đó sick_days_max là NULL).
  sick_unlimited INTEGER NOT NULL DEFAULT 0 CHECK (sick_unlimited IN (0, 1)),
  personal_days INTEGER CHECK (personal_days IS NULL OR personal_days BETWEEN 0 AND 30),
  evidence TEXT NOT NULL CHECK (json_valid(evidence)),
  extractor TEXT NOT NULL,                   -- tên bộ đọc @ phiên bản
  read_at TEXT NOT NULL,
  CHECK (sick_unlimited = 0 OR sick_days_max IS NULL),
  CHECK (term_start IS NULL OR term_end IS NULL OR term_start < term_end)
);
