-- Migration 0016: tin tuyển dụng (docs/DECISIONS.md D-135). Chỉ lưu phần tóm tắt của tin và link
-- gốc; không lưu mô tả công việc, tên hay liên hệ của người tuyển dụng.

CREATE TABLE job_postings (
  source TEXT NOT NULL CHECK (source IN ('usajobs')),
  source_id TEXT NOT NULL,
  occupation TEXT NOT NULL CHECK (occupation IN ('teacher', 'coach', 'nurse')),
  title TEXT NOT NULL,
  employer TEXT NOT NULL,
  -- Mã bang của nơi làm việc đầu tiên; NULL khi không ở trong 50 bang và D.C.
  state TEXT REFERENCES states (code),
  location TEXT NOT NULL,
  pay_min_cents INTEGER CHECK (pay_min_cents IS NULL OR pay_min_cents >= 0),
  pay_max_cents INTEGER CHECK (pay_max_cents IS NULL OR pay_max_cents >= 0),
  pay_period TEXT CHECK (pay_period IS NULL OR pay_period IN ('year', 'hour', 'other')),
  posted_on TEXT NOT NULL CHECK (posted_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  closes_on TEXT CHECK (closes_on IS NULL OR closes_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  url TEXT NOT NULL CHECK (url LIKE 'https://%'),
  fetched_at TEXT NOT NULL,
  PRIMARY KEY (source, source_id)
);

CREATE INDEX job_postings_list ON job_postings (occupation, state, posted_on);
