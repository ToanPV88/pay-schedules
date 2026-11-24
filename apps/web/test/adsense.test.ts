import { describe, expect, it } from "vitest";
import { CONTENT_SECURITY_POLICY } from "../src/security";
import { page, request } from "./helpers";

const ON = { ADSENSE_CLIENT: "ca-pub-8299183709777846" };

describe("AdSense (D-141)", () => {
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

  it("CSP cho phép domain quảng cáo của Google", () => {
    expect(CONTENT_SECURITY_POLICY).toMatch(/script-src[^;]*https:\/\/\*\.googlesyndication\.com/);
    expect(CONTENT_SECURITY_POLICY).toMatch(/frame-src[^;]*https:\/\/\*\.doubleclick\.net/);
  });
});
