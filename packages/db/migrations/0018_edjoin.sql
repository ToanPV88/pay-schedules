-- Migration 0018: tin tuyển dụng từ EdJoin (docs/DECISIONS.md D-140).
-- job_postings nhận thêm nguồn 'edjoin' (dựng lại bảng vì SQLite không sửa được CHECK).
-- job_ignored nhớ tin đã đọc nhưng không giữ (không phải GV/HLV/y tá của học khu công lập), để
-- lần sau không tải lại trang.

CREATE TABLE job_postings_new (
  source TEXT NOT NULL CHECK (source IN ('usajobs', 'applitrack', 'edjoin')),
  source_id TEXT NOT NULL,
  occupation TEXT NOT NULL CHECK (occupation IN ('teacher', 'coach', 'nurse')),
  title TEXT NOT NULL,
  employer TEXT NOT NULL,
  state TEXT REFERENCES states (code),
  location TEXT NOT NULL,
  pay_min_cents INTEGER CHECK (pay_min_cents IS NULL OR pay_min_cents >= 0),
  pay_max_cents INTEGER CHECK (pay_max_cents IS NULL OR pay_max_cents >= 0),
  pay_period TEXT CHECK (pay_period IS NULL OR pay_period IN ('year', 'hour', 'other')),
  posted_on TEXT NOT NULL CHECK (posted_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  closes_on TEXT CHECK (closes_on IS NULL OR closes_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  url TEXT NOT NULL CHECK (url LIKE 'https://%'),
  fetched_at TEXT NOT NULL,
  district_id INTEGER REFERENCES districts (id),
  PRIMARY KEY (source, source_id)
);

INSERT INTO job_postings_new SELECT source, source_id, occupation, title, employer, state, location,
  pay_min_cents, pay_max_cents, pay_period, posted_on, closes_on, url, fetched_at, district_id
FROM job_postings;

DROP TABLE job_postings;
ALTER TABLE job_postings_new RENAME TO job_postings;
CREATE INDEX job_postings_list ON job_postings (occupation, state, posted_on);
CREATE INDEX job_postings_district ON job_postings (district_id);

CREATE TABLE job_ignored (
  source TEXT NOT NULL CHECK (source IN ('edjoin')),
  source_id TEXT NOT NULL,
  seen_at TEXT NOT NULL,
  PRIMARY KEY (source, source_id)
);
