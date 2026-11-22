-- Migration 0015 (D-130): lương y tá công chức của chính quyền bang. Mỗi dòng là một ngạch
-- (class) y tá đăng ký trong bảng lương công chức của bang, với mức tối thiểu và tối đa như tài
-- liệu in (năm, tháng hoặc giờ). Mỗi lần nhập thay toàn bộ dòng của bang có trong lần nhập.
-- Quy ước như 0002: tiền là cents, thời điểm ISO 8601 UTC.

CREATE TABLE state_nurse_classes (
  id INTEGER PRIMARY KEY,
  state TEXT NOT NULL REFERENCES states (code),
  employer TEXT NOT NULL,                    -- "State of Minnesota"
  position INTEGER NOT NULL CHECK (position >= 1),
  class_title TEXT NOT NULL,
  pay_basis TEXT NOT NULL CHECK (pay_basis IN ('annual', 'monthly', 'hourly')),
  min_cents INTEGER NOT NULL CHECK (min_cents > 0),
  max_cents INTEGER NOT NULL CHECK (max_cents >= min_cents),
  effective TEXT,                            -- như tài liệu ghi ("July 1, 2026")
  source_url TEXT NOT NULL,
  source_sha256 TEXT NOT NULL CHECK (length(source_sha256) = 64),
  release_tag TEXT,
  asset_name TEXT,
  fetched_at TEXT NOT NULL,
  imported_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (state, position)
);
