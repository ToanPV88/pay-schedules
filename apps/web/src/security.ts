/**
 * Header bảo mật cho mọi phản hồi của Worker (trang, API, tệp tải).
 *
 * CSP: chỉ chạy script của chính site (site.js), script menu nội tuyến theo hash, và Turnstile của
 * Cloudflare ở trang báo lỗi. Thuộc tính style="" được phép (thanh tỉ lệ, biểu đồ); thẻ <style> và
 * script nội tuyến khác thì không. JSON-LD (type="application/ld+json") là khối dữ liệu, CSP không chặn.
 * Google Tag Manager và Google Analytics (D-117): script, kết nối, ảnh từ các domain của Google; mã
 * khởi tạo nội tuyến theo hash. Thẻ "Custom HTML" trong GTM chạy mã nội tuyến nên sẽ bị CSP chặn.
 * AdSense (D-141): script, khung quảng cáo, kết nối từ các domain quảng cáo của Google; ảnh quảng
 * cáo có thể từ bất kỳ máy chủ https nào nên img-src mở cho https:.
 */

/** sha256 (base64) của NAV_SCRIPT_BODY trong views/layout.ts. Test kiểm tra giá trị này còn khớp. */
export const NAV_SCRIPT_HASH = "sha256-S7agJCkbCA9eBnby9jOW+MzEngAlMEbHJuXU3HWXxy8=";

/** sha256 (base64) của GTM_SCRIPT_BODY trong views/layout.ts. Test kiểm tra giá trị này còn khớp. */
export const GTM_SCRIPT_HASH = "sha256-o3XbuMEMZBLa0wiDnS6Ueklm+7HhiQcocv7yJdGQKLE=";

const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";
const GOOGLE_TAG = "https://www.googletagmanager.com https://*.googletagmanager.com";
const GOOGLE_ANALYTICS = "https://*.google-analytics.com https://*.analytics.google.com";
/** Cloudflare Web Analytics: zone tự chèn beacon vào trang (không cookie). */
const CF_INSIGHTS_SCRIPT = "https://static.cloudflareinsights.com";
const CF_INSIGHTS_REPORT = "https://cloudflareinsights.com";
/** Google AdSense và bảng hỏi đồng ý (Funding Choices) của Google (D-141, D-189). */
const GOOGLE_ADS = [
  "https://*.googlesyndication.com",
  "https://*.doubleclick.net",
  "https://*.google.com",
  "https://*.gstatic.com",
  "https://*.googleadservices.com",
  "https://*.googletagservices.com",
  "https://*.adtrafficquality.google",
  "https://fundingchoicesmessages.google.com",
].join(" ");

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' '${NAV_SCRIPT_HASH}' '${GTM_SCRIPT_HASH}' ${TURNSTILE_ORIGIN} ${GOOGLE_TAG} ${CF_INSIGHTS_SCRIPT} ${GOOGLE_ADS}`,
  // AdSense Auto ads và Funding Choices chèn thẻ <style> động và nạp CSS từ các domain của Google (D-189).
  "style-src 'self' 'unsafe-inline' https://*.gstatic.com https://fundingchoicesmessages.google.com https://*.googlesyndication.com https://fonts.googleapis.com",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' https://*.gstatic.com data:",
  `connect-src 'self' ${TURNSTILE_ORIGIN} ${GOOGLE_TAG} ${GOOGLE_ANALYTICS} ${CF_INSIGHTS_REPORT} ${GOOGLE_ADS}`,
  `frame-src ${TURNSTILE_ORIGIN} ${GOOGLE_ADS}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** Header đặt cho mọi phản hồi động. HSTS bản đầy đủ (includeSubDomains, preload) chờ tên miền riêng. */
export const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy": CONTENT_SECURITY_POLICY,
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  // Không đặt Cross-Origin-Opener-Policy: với COOP, Lighthouse trong CI lỗi NO_NAVSTART (Chrome đổi
  // tiến trình khi điều hướng từ about:blank). Site không có cửa sổ bật lên hay đăng nhập nên COOP
  // gần như không thêm gì.
};
