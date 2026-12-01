#!/usr/bin/env bash
# Sao lưu D1 trước khi áp dụng migration hoặc rollback (D-166).
# Dùng: CLOUDFLARE_API_TOKEN=... scripts/d1-backup.sh pay-schedules [thư-mục-đích]
# Xuất toàn bộ schema + dữ liệu bằng `wrangler d1 export`, ghi SHA-256 để kiểm tra khi khôi phục.
# Khôi phục: tạo CSDL mới rồi `wrangler d1 execute <DB mới> --remote --file <tệp .sql>`; sau đó
# trỏ binding trong wrangler.jsonc sang CSDL mới (hoặc chạy lại từ đầu 0001..00NN nếu chỉ cần schema).
set -euo pipefail
db="${1:?usage: d1-backup.sh <database-name> [out-dir]}"
out="${2:-backups}"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$out"
file="$out/${db}-${stamp}.sql"
npx wrangler d1 export "$db" --remote --output "$file"
sha256sum "$file" | tee "$file.sha256"
# Đếm dòng bảng quan trọng ngay sau khi xuất, để so lại sau migration.
npx wrangler d1 execute "$db" --remote --json --command \
  "SELECT (SELECT count(*) FROM districts) AS districts, (SELECT count(*) FROM schedules) AS schedules, (SELECT count(*) FROM cells) AS cells, (SELECT count(*) FROM lanes) AS lanes, (SELECT count(*) FROM steps) AS steps" \
  > "$out/${db}-${stamp}.counts.json"
echo "backup: $file"
