-- Migration 0014 (PLAN Công đoạn 11, đợt 2, D-128): thang lương y tá theo đơn vị (bệnh viện,
-- sở y tế...) đọc từ hợp đồng của công đoàn y tá. Tách khỏi `pay_tables` (bảng liên bang) và
-- `schedules` (học khu). Mỗi lần nhập thay toàn bộ bảng của đơn vị có trong lần nhập.
-- Quy ước như 0002: tiền là cents, thời điểm ISO 8601 UTC.

CREATE TABLE nurse_employers (
  id INTEGER PRIMARY KEY,
  state TEXT NOT NULL REFERENCES states (code),
  slug TEXT NOT NULL,                        -- URL: /nurses/{state}/{slug}
  name TEXT NOT NULL,                        -- tên đơn vị, như trang công đoàn ghi
  union_code TEXT NOT NULL,                  -- 'wsna'
  union_name TEXT NOT NULL,
  unit_url TEXT NOT NULL,                    -- trang đơn vị trên site công đoàn
  ccn TEXT,                                  -- mã CMS của bệnh viện, khi đã khớp
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (state, slug)
);

CREATE TABLE nurse_tables (
  id INTEGER PRIMARY KEY,
  employer_id INTEGER NOT NULL REFERENCES nurse_employers (id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 1),  -- thứ tự trên trang
  title TEXT NOT NULL,
  pay_basis TEXT NOT NULL DEFAULT 'hourly' CHECK (pay_basis IN ('hourly')),
  row_header TEXT NOT NULL DEFAULT 'Step',
  latest_effective TEXT,                     -- YYYY-MM-DD: ngày hiệu lực muộn nhất trong cột
  source_url TEXT NOT NULL,
  source_page INTEGER,
  source_sha256 TEXT NOT NULL CHECK (length(source_sha256) = 64),
  release_tag TEXT,
  asset_name TEXT,
  fetched_at TEXT NOT NULL,
  imported_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE (employer_id, position)
);

CREATE TABLE nurse_cells (
  table_id INTEGER NOT NULL REFERENCES nurse_tables (id) ON DELETE CASCADE,
  row_pos INTEGER NOT NULL CHECK (row_pos >= 1),
  row_label TEXT NOT NULL,
  col_pos INTEGER NOT NULL CHECK (col_pos >= 1),
  col_label TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  PRIMARY KEY (table_id, row_pos, col_pos)
);
