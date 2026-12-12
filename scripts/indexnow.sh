#!/usr/bin/env bash
# Báo cho Bing và các công cụ tìm kiếm dùng IndexNow biết các URL vừa đổi (D-200).
# Không cần secret: khóa IndexNow là công khai, nằm ở apps/web/public/<khóa>.txt và được kiểm chứng
# qua chính tệp đó. Gửi các trang gốc cộng 40 mục mới nhất của feed.xml, không gửi cả sitemap.
# Lỗi mạng không làm hỏng lượt deploy (luôn thoát 0).
set -uo pipefail

ORIGIN="${ORIGIN:-https://payschedules.org}"
HOST="${ORIGIN#https://}"
KEY_FILE="$(cd "$(dirname "$0")/.." && ls apps/web/public/*.txt | head -1)"
KEY="$(basename "$KEY_FILE" .txt)"

urls=$(
  {
    for p in / /federal-pay /guides /rankings /recently-updated /substitute-teacher-pay /coaching-stipends; do
      echo "${ORIGIN}${p}"
    done
    curl -fsS --max-time 30 "${ORIGIN}/feed.xml" 2>/dev/null \
      | grep -oE '<link[^>]*href="[^"]+"|<link>[^<]+</link>' \
      | sed -E 's#<link[^>]*href="##; s#"$##; s#</?link>##g' \
      | grep -E "^${ORIGIN}/" || true
  } | sort -u | head -200
)

payload=$(printf '%s\n' "$urls" | jq -R . | jq -s --arg host "$HOST" --arg key "$KEY" \
  --arg loc "${ORIGIN}/${KEY}.txt" '{host: $host, key: $key, keyLocation: $loc, urlList: .}')

echo "IndexNow: gửi $(printf '%s\n' "$urls" | wc -l) URL"
code=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 30 -X POST \
  -H 'Content-Type: application/json; charset=utf-8' -d "$payload" \
  "https://api.indexnow.org/indexnow") || code="lỗi mạng"
echo "IndexNow: phản hồi ${code} (200 hoặc 202 là thành công)"
exit 0
