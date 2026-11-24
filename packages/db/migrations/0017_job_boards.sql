-- Migration 0017: tin tuyển dụng từ bảng tin AppliTrack của học khu (docs/DECISIONS.md D-137).
-- job_postings nhận thêm nguồn 'applitrack' và cột district_id (SQLite không sửa được CHECK nên
-- dựng lại bảng; dữ liệu USAJOBS được chép sang).

CREATE TABLE job_postings_new (
  source TEXT NOT NULL CHECK (source IN ('usajobs', 'applitrack')),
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
  -- Học khu đăng tin (nguồn applitrack); NULL với tin liên bang.
  district_id INTEGER REFERENCES districts (id),
  PRIMARY KEY (source, source_id)
);

INSERT INTO job_postings_new (source, source_id, occupation, title, employer, state, location,
  pay_min_cents, pay_max_cents, pay_period, posted_on, closes_on, url, fetched_at)
SELECT source, source_id, occupation, title, employer, state, location, pay_min_cents,
  pay_max_cents, pay_period, posted_on, closes_on, url, fetched_at
FROM job_postings;

DROP TABLE job_postings;
ALTER TABLE job_postings_new RENAME TO job_postings;
CREATE INDEX job_postings_list ON job_postings (occupation, state, posted_on);
CREATE INDEX job_postings_district ON job_postings (district_id);

-- Bảng tin tuyển dụng của học khu tìm thấy trên website (board NULL: đã dò, không thấy).
CREATE TABLE district_job_boards (
  district_id INTEGER PRIMARY KEY REFERENCES districts (id),
  provider TEXT CHECK (provider IS NULL OR provider IN ('applitrack')),
  board TEXT CHECK (board IS NULL OR board LIKE 'https://%applitrack.com/%/onlineapp'),
  found_on TEXT,
  checked_at TEXT NOT NULL
);
