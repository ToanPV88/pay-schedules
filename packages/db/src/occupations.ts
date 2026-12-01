/**
 * Ngành nghề và đường dẫn dành riêng (D-166).
 *
 * Employer là trung tâm của pipeline thu thập; Occupation là trung tâm của điều hướng, tìm kiếm và
 * SEO theo ngành. Danh sách ở đây là nguồn sự thật cho code (đăng ký route trước khi có request, nên
 * không đọc được từ D1); bảng `occupations` trong migration 0020 phải khớp (test kiểm tra).
 */

export type OccupationGroupCode = "education" | "public_safety" | "healthcare" | "government";

export interface OccupationGroup {
  code: OccupationGroupCode;
  label: string;
}

export const OCCUPATION_GROUPS: readonly OccupationGroup[] = [
  { code: "education", label: "Education" },
  { code: "public_safety", label: "Public Safety" },
  { code: "healthcare", label: "Healthcare" },
  { code: "government", label: "Government" },
];

export interface OccupationDef {
  /** Slug trong URL: /{slug}, /{slug}/{state}/{employer}. */
  slug: string;
  label: string;
  labelSingular: string;
  group: OccupationGroupCode;
  /** Mã SOC của BLS để đối chiếu; null khi ngành gom nhiều mã. */
  soc: string | null;
  /**
   * true: trang do bộ route chung phục vụ (`/{slug}/{state}/{employer}`, đọc rate_schedules).
   * false: ngành đã có route riêng từ trước (teachers: /{state}/{district}; nurses: /nurse-pay) và
   * route đó giữ nguyên, không đổi URL (yêu cầu 8).
   */
  generic: boolean;
}

export const OCCUPATIONS: readonly OccupationDef[] = [
  {
    slug: "teachers",
    label: "Teachers",
    labelSingular: "Teacher",
    group: "education",
    soc: null,
    generic: false,
  },
  {
    slug: "police",
    label: "Police officers",
    labelSingular: "Police officer",
    group: "public_safety",
    soc: "33-3051",
    generic: true,
  },
  {
    slug: "firefighters",
    label: "Firefighters",
    labelSingular: "Firefighter",
    group: "public_safety",
    soc: "33-2011",
    generic: true,
  },
  {
    slug: "nurses",
    label: "Nurses",
    labelSingular: "Nurse",
    group: "healthcare",
    soc: "29-1141",
    generic: false,
  },
];

export function occupationBySlugDef(slug: string): OccupationDef | undefined {
  return OCCUPATIONS.find((o) => o.slug === slug);
}

/** Ngành do bộ route chung phục vụ. */
export function genericOccupations(): OccupationDef[] {
  return OCCUPATIONS.filter((o) => o.generic);
}

/** Tên đường dẫn của trang Employer Hub: /employers/{state}/{employer}. */
export const EMPLOYERS_PATH = "/employers";

/**
 * Mọi đoạn đầu tiên của URL đã có nghĩa riêng. Route `/:state` nằm ở gốc, nên một ngành hay trang
 * mới trùng tên với bang, hoặc ngược lại, sẽ làm hỏng trang đang có thứ hạng. Test
 * (`apps/web/test/routes.test.ts`) kiểm: không bang nào trùng tên ở đây, mọi route tĩnh ở gốc phải có
 * trong danh sách này, và slug ngành đều có mặt.
 */
export const RESERVED_TOP_LEVEL_SLUGS: readonly string[] = [
  // vận hành, tệp kỹ thuật
  "healthz",
  "ads.txt",
  "robots.txt",
  "sitemap.xml",
  "sitemap-pages.xml",
  "sitemap-extra-pay.xml",
  "sitemap-teachers.xml",
  "sitemap-occupations.xml",
  "sitemap-index.xml",
  "internal",
  "api",
  "schedules",
  // công cụ và trang nội dung
  "search",
  "compare",
  "calculator",
  "no-tax-on-overtime-calculator",
  "rankings",
  "recently-updated",
  "report",
  "demo",
  "insights",
  "jobs",
  "about",
  "methodology",
  "privacy",
  "terms",
  "contact",
  // loại lương đã có
  "federal-pay",
  "va-nurse-pay",
  "nurse-pay",
  "coaching-stipends",
  "substitute-teacher-pay",
  "teacher-contracts",
  // mới (D-166)
  "employers",
  ...OCCUPATIONS.map((o) => o.slug),
];

export function isReservedSlug(slug: string): boolean {
  return RESERVED_TOP_LEVEL_SLUGS.includes(slug.toLowerCase());
}
