import { beforeEach, describe, expect, it } from "vitest";
import { page, reset, seed } from "./helpers";

describe("máy tính: bậc kế tiếp và dự báo (D-119)", () => {
  let scheduleId = 0;
  beforeEach(async () => {
    await reset();
    scheduleId = (await seed()).a.scheduleId;
  });

  it("bậc đầu cột BA: bốn bậc kế tiếp, tổng 10 năm giữ lương đỉnh khi hết bậc", async () => {
    const html = await page("/test-state/test-valley-unified");
    expect(html).toContain(
      '<dd data-out="next">Step 2 $51,500 · Step 3 $53,000 · Step 4 $54,500 · Step 5 $56,000</dd>',
    );
    // 50,000 + 51,500 + 53,000 + 54,500 + 56,000 × 6
    expect(html).toContain('<span data-out="projection">$545,000 over 10 years</span>');
  });

  it("đang ở đỉnh: báo đỉnh; tổng là lương đỉnh × 10", async () => {
    const html = await page(`/test-state/test-valley-unified?s=${scheduleId}&lane=4&step=5`);
    expect(html).toContain("This is the top of the lane");
    expect(html).toContain("$620,000 over 10 years");
  });

  it("hiện lương theo kỳ 24/26 checks, 10 tháng học, nút Copy link và nút Compare CTA (D-206)", async () => {
    // MA bậc 5 = $60,000 -> 24 checks = $2,500; 26 checks = $2,307.69; 10 tháng = $6,000/mo.
    const html = await page(`/test-state/test-valley-unified?s=${scheduleId}&lane=3&step=5`, {
      INDEXABLE: "true",
    });
    expect(html).toContain(
      '<dd data-out="per-paycheck">$2,500 (24 checks) · $2,307.69 (26 checks)</dd>',
    );
    expect(html).toContain('<dd data-out="ten-month">$6,000/mo (10 school months)</dd>');
    expect(html).toContain(`data-calc-actions="calc-${scheduleId}" hidden`);
    expect(html).toContain(`data-copy-calc="${scheduleId}">Copy link to this step</button>`);
    expect(html).toContain(
      '<p class="district-actions"><a class="button" href="/compare?d=test-state/test-valley-unified">Compare Test Valley Unified School District with another district</a></p>',
    );
    // D-207: URL chia sẻ có query params luôn trỏ canonical cứng về URL gốc và gắn noindex.
    expect(html).toContain(
      '<link rel="canonical" href="https://example.invalid/test-state/test-valley-unified">',
    );
    expect(html).toContain('<meta name="robots" content="noindex, follow">');
  });
});
