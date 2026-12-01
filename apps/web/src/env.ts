/** Workers Rate Limiting binding (kiểu viết tay, chỉ phần guard.ts dùng). */
export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

/** Binding và biến của Worker. Biến khai trong wrangler.jsonc; bí mật đặt bằng `wrangler secret put`. */
export type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  ENVIRONMENT: string;
  INDEXABLE: string;
  /** "true": chừa chỗ cho khung quảng cáo. Mã quảng cáo gắn ở Công đoạn 8. */
  AD_SLOTS?: string;
  /** Khóa công khai của Turnstile. Rỗng thì form báo lỗi tắt (DECISIONS.md D-104). */
  TURNSTILE_SITE_KEY?: string;
  /** Bí mật: khóa bí mật của Turnstile. */
  TURNSTILE_SECRET_KEY?: string;
  /** Bí mật: cho phép pipeline gọi POST /internal/purge (DECISIONS.md D-102). */
  PURGE_TOKEN?: string;
  /** Mã container Google Tag Manager (GTM-…); rỗng thì không gắn (D-117). */
  GTM_ID?: string;
  /** Tên miền chính, vd. https://payschedules.org; địa chỉ khác chuyển 301 về đây (D-113). */
  CANONICAL_ORIGIN?: string;
  /** Địa chỉ liên hệ hiện ở trang /contact. Rỗng cho tới khi chủ dự án chọn. */
  CONTACT_EMAIL?: string;
  /** "true": bật trang /jobs (D-135). */
  JOBS_ENABLED?: string;
  /** "true": có link Jobs trên menu (đổi HTML mọi trang, nên tách khỏi JOBS_ENABLED). */
  JOBS_IN_MENU?: string;
  /** Mã AdSense dạng ca-pub-… (D-141); rỗng thì không gắn mã và không có ads.txt. */
  ADSENSE_CLIENT?: string;
  /** "true": bật trang /insights (D-136). */
  INSIGHTS_ENABLED?: string;
  /**
   * "true": bật route đa ngành: /teachers, /police, /firefighters, /employers/... và
   * /sitemap-occupations.xml (D-166). Production để tắt tới khi chủ dự án duyệt; tắt thì các đường
   * dẫn này trả 404 như trước.
   */
  OCCUPATION_ROUTES?: string;
  /** "true": menu mới theo nhóm ngành (Education, Public Safety...). Đổi HTML mọi trang (D-166). */
  NAV_V2?: string;
  /** Bí mật: key USAJOBS Search API và email đã đăng ký key (gửi trong User-Agent). */
  USAJOBS_API_KEY?: string;
  USAJOBS_EMAIL?: string;
  /** Giới hạn tần suất theo IP (guard.ts, D-108): trang, API, file tải. */
  PAGE_LIMITER?: RateLimiter;
  API_LIMITER?: RateLimiter;
  DOWNLOAD_LIMITER?: RateLimiter;
};

export type AppEnv = { Bindings: Env };

/** Tên tạm cho tới khi chủ dự án chọn tên site (DECISIONS.md D-002). */
export const SITE_NAME = "Pay Schedules";

export function isIndexable(env: Env): boolean {
  return env.INDEXABLE === "true";
}

export function isProduction(env: Env): boolean {
  return env.ENVIRONMENT === "production";
}

export function adSlotsEnabled(env: Env): boolean {
  return env.AD_SLOTS === "true";
}

/** Form báo lỗi chỉ bật khi có đủ hai khóa Turnstile. */
export function reportsEnabled(env: Env): boolean {
  return Boolean(env.TURNSTILE_SITE_KEY) && Boolean(env.TURNSTILE_SECRET_KEY);
}

export function jobsEnabled(env: Env): boolean {
  return env.JOBS_ENABLED === "true";
}

export function occupationRoutesEnabled(env: Env): boolean {
  return env.OCCUPATION_ROUTES === "true";
}

export function navV2Enabled(env: Env): boolean {
  return env.NAV_V2 === "true";
}

export function insightsEnabled(env: Env): boolean {
  return env.INSIGHTS_ENABLED === "true";
}
