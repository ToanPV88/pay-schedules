import { beforeEach, describe, expect, it } from "vitest";
import { CONTENT_SECURITY_POLICY } from "../src/security";
import { page, request, reset, seed } from "./helpers";

const ON = { ADSENSE_CLIENT: "ca-pub-8299183709777846", INDEXABLE: "true", THIN_NOINDEX: "true" };

describe("AdSense (D-141, D-189)", () => {
  beforeEach(async () => {
    await reset();
  });

  it("không có mã thì không gắn script và ads.txt 404", async () => {
    expect(await page("/about")).not.toContain("adsbygoogle.js");
    expect((await request("/ads.txt")).status).toBe(404);
  });

  it("có mã: script trong head, ads.txt đúng dòng của Google", async () => {
    const html = await page("/about", ON);
    expect(html).toContain(
      'src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8299183709777846" crossorigin="anonymous"',
    );
    const res = await request("/ads.txt", {}, ON);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("google.com, pub-8299183709777846, DIRECT, f08c47fec0942fa0\n");
  });

  it("mã sai dạng thì bỏ qua", async () => {
    expect(await page("/about", { ADSENSE_CLIENT: 'ca-pub-1"><script>' })).not.toContain(
      "adsbygoogle",
    );
  });

  it("không gắn adsbygoogle.js ở trang noindex, lỗi, tìm kiếm, pháp lý và công cụ trống (D-189)", async () => {
    await seed();
    const suppressed = [
      "/khong-co-trang-nay",
      "/search",
      "/search?q=valley",
      "/test-state/test-ridge",
      "/privacy",
      "/terms",
      "/contact",
      "/calculator",
      "/compare",
      "/test-state/test-valley-unified?step=2",
    ];
    for (const path of suppressed) {
      expect(await page(path, ON), path).not.toContain("adsbygoogle.js");
    }
    expect(await page("/jobs", { ...ON, JOBS_ENABLED: "true" })).not.toContain("adsbygoogle.js");
    const allowed = [
      "/",
      "/about",
      "/methodology",
      "/editorial-policy",
      "/test-state",
      "/test-state/test-valley-unified",
      "/guides",
      "/guides/how-to-read-a-teacher-salary-schedule",
      "/no-tax-on-overtime-calculator",
    ];
    for (const path of allowed) {
      expect(await page(path, ON), path).toContain("adsbygoogle.js");
    }
  });

  it("CSP cho phép domain quảng cáo và Funding Choices của Google (D-189)", () => {
    expect(CONTENT_SECURITY_POLICY).toMatch(/script-src[^;]*https:\/\/\*\.googlesyndication\.com/);
    expect(CONTENT_SECURITY_POLICY).toMatch(
      /script-src[^;]*https:\/\/fundingchoicesmessages\.google\.com/,
    );
    expect(CONTENT_SECURITY_POLICY).toMatch(/style-src [^;]*'unsafe-inline'/);
    expect(CONTENT_SECURITY_POLICY).toMatch(/font-src [^;]*https:\/\/\*\.gstatic\.com/);
    expect(CONTENT_SECURITY_POLICY).toMatch(/frame-src[^;]*https:\/\/\*\.doubleclick\.net/);
  });
});
