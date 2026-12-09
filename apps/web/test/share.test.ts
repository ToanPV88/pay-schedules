import { beforeEach, describe, expect, it } from "vitest";
import { page, request, reset, seed } from "./helpers";

beforeEach(async () => {
  await reset();
});

describe("thẻ chia sẻ mạng xã hội, Atom feed và schema kỹ thuật (D-205)", () => {
  it("trang học khu có Open Graph theo tiêu đề, mô tả và địa chỉ chuẩn của trang", async () => {
    await seed();
    const html = await page("/test-state/test-valley-unified");
    expect(html).toContain('<meta property="og:type" content="website">');
    expect(html).toContain(
      '<meta property="og:url" content="https://example.invalid/test-state/test-valley-unified">',
    );
    expect(html).toContain(
      '<meta property="og:image" content="https://example.invalid/og-image.png">',
    );
    expect(html).toMatch(
      /<meta property="og:title" content="Test Valley Unified School District, ZZ/,
    );
    expect(html).toMatch(
      /<meta property="og:description" content="Test Valley Unified School District \(/,
    );
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(html).toMatch(
      /<meta name="twitter:title" content="Test Valley Unified School District, ZZ/,
    );
    expect(html).toMatch(
      /<meta name="twitter:description" content="Test Valley Unified School District \(/,
    );
    expect(html).toContain(
      '<link rel="alternate" type="application/atom+xml" title="Pay Schedules updates" href="https://example.invalid/feed.xml">',
    );
    expect(html).toContain('<meta name="theme-color" content="#9f224e">');
    expect(html).toContain('<link rel="manifest" href="/site.webmanifest">');
  });

  it("bài hướng dẫn và insights dùng og:type=article kèm ngày xuất bản/cập nhật", async () => {
    await seed();
    const guideHtml = await page("/guides/how-to-read-a-teacher-salary-schedule");
    expect(guideHtml).toContain('<meta property="og:type" content="article">');
    expect(guideHtml).toMatch(
      /<meta property="article:published_time" content="\d{4}-\d{2}-\d{2}">/,
    );
    expect(guideHtml).toMatch(
      /<meta property="article:modified_time" content="\d{4}-\d{2}-\d{2}">/,
    );

    const insightsHtml = await page("/insights", { INSIGHTS_ENABLED: "true" });
    expect(insightsHtml).toContain('<meta property="og:type" content="article">');
  });

  it("trang /guides và /recently-updated có CollectionPage, ItemList và BreadcrumbList JSON-LD", async () => {
    await seed();
    const guidesHtml = await page("/guides");
    expect(guidesHtml).toContain('"@type":"CollectionPage"');
    expect(guidesHtml).toContain('"@type":"ItemList"');
    expect(guidesHtml).toContain('"@type":"BreadcrumbList"');

    const recentHtml = await page("/recently-updated");
    expect(recentHtml).toContain('"@type":"CollectionPage"');
    expect(recentHtml).toContain('"@type":"ItemList"');
    expect(recentHtml).toContain('"@type":"BreadcrumbList"');
  });

  it("/feed.xml trả Atom 1.0 hợp lệ kèm học khu mới cập nhật và bài hướng dẫn", async () => {
    await seed();
    const res = await request("/feed.xml");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/atom+xml");
    const xml = await res.text();
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');
    expect(xml).toContain("https://example.invalid/test-state/test-valley-unified");
    expect(xml).toContain("https://example.invalid/guides/");
    expect(xml).toMatch(/<updated>\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z<\/updated>/);
  });

  it("/sitemap-pages.xml gắn <lastmod> thật từ D1 cho trang chủ, bang, xếp hạng, /guides và /insights", async () => {
    await seed();
    const xml = await page("/sitemap-pages.xml", { INSIGHTS_ENABLED: "true" });
    expect(xml).toMatch(
      /<url><loc>https:\/\/example\.invalid\/<\/loc><lastmod>\d{4}-\d{2}-\d{2}<\/lastmod><\/url>/,
    );
    expect(xml).toMatch(
      /<url><loc>https:\/\/example\.invalid\/test-state<\/loc><lastmod>\d{4}-\d{2}-\d{2}<\/lastmod><\/url>/,
    );
    expect(xml).toMatch(
      /<url><loc>https:\/\/example\.invalid\/rankings<\/loc><lastmod>\d{4}-\d{2}-\d{2}<\/lastmod><\/url>/,
    );
    expect(xml).toMatch(
      /<url><loc>https:\/\/example\.invalid\/guides<\/loc><lastmod>\d{4}-\d{2}-\d{2}<\/lastmod><\/url>/,
    );
    expect(xml).toMatch(
      /<url><loc>https:\/\/example\.invalid\/insights<\/loc><lastmod>\d{4}-\d{2}-\d{2}<\/lastmod><\/url>/,
    );
    expect(xml).toContain("<url><loc>https://example.invalid/compare</loc></url>");
    expect(xml).toContain("<url><loc>https://example.invalid/calculator</loc></url>");
  });

  it("/sitemap-index.xml gộp đủ 3 sitemap và xuất hiện trong robots.txt (D-208)", async () => {
    await seed();
    const res = await request("/sitemap-index.xml");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/xml");
    const xml = await res.text();
    expect(xml).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain("<loc>https://example.invalid/sitemap.xml</loc>");
    expect(xml).toContain("<loc>https://example.invalid/sitemap-pages.xml</loc>");
    expect(xml).toContain("<loc>https://example.invalid/sitemap-extra-pay.xml</loc>");
    expect(xml).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);

    const robots = await page("/robots.txt", { INDEXABLE: "true" });
    expect(robots).toContain("Sitemap: https://example.invalid/sitemap-index.xml");
  });

  it("có thẻ xác nhận tên miền Pinterest", async () => {
    const html = await page("/");
    expect(html).toContain(
      '<meta name="p:domain_verify" content="a98caed311428dc5d23c416d6312b599">',
    );
  });

  it("trang không có địa chỉ chuẩn thì không có og:url", async () => {
    const html = await page("/search?q=x");
    expect(html).not.toContain('property="og:url"');
    expect(html).toContain('<meta property="og:image"');
  });
});
