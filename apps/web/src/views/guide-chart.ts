/**
 * Biểu đồ SVG tĩnh vẽ phía server cho mục Guides (D-190): không thư viện, không cần JavaScript,
 * đủ nhãn truy cập (`role="img"`, `<title>`, `<desc>`) và dùng đúng token màu sáng/tối của site.
 */
import { html, raw } from "hono/html";
import { formatCents } from "../format";
import type { Distribution } from "../guides";
import { axisMoney, niceStep } from "./chart";
import type { Html } from "./layout";

function escapeText(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function roundMoney(cents: number): string {
  return formatCents(Math.round(cents / 10_000) * 10_000);
}

const r = (n: number) => Math.round(n * 10) / 10;

/**
 * Biểu đồ phân bố phân vị ngang (p10–p90 đường mỏng, p25–p75 hộp, p50 chấm đậm + nhãn số).
 * Dùng cho so sánh phân bố lương khởi điểm, MA bậc 10 và mức tối đa.
 */
export function distributionChart(
  id: string,
  title: string,
  caption: string,
  items: { label: string; d: Distribution | null }[],
): Html {
  const rows = items.filter((it): it is { label: string; d: Distribution } => it.d !== null);
  if (rows.length === 0) {
    return html``;
  }
  const W = 540;
  const rowH = 44;
  const M = { top: 18, right: 64, bottom: 30, left: 132 };
  const H = M.top + rows.length * rowH + M.bottom;
  const lo = Math.min(...rows.map((it) => it.d.p10));
  const hi = Math.max(...rows.map((it) => it.d.p90));
  const tick = niceStep(Math.max(hi - lo, 500_000), 4);
  const xMin = Math.max(0, Math.floor(lo / tick) * tick);
  const xMax = Math.max(Math.ceil(hi / tick) * tick, xMin + tick);
  const plotW = W - M.left - M.right;
  const xAt = (cents: number) => M.left + ((cents - xMin) / (xMax - xMin)) * plotW;

  const grid: string[] = [];
  for (let v = xMin; v <= xMax + tick / 2; v += tick) {
    const x = r(xAt(v));
    grid.push(
      `<line x1="${x}" x2="${x}" y1="${M.top}" y2="${H - M.bottom}"/>` +
        `<text x="${x}" y="${H - M.bottom + 16}" text-anchor="middle">${axisMoney(v)}</text>`,
    );
  }
  const bars: string[] = [];
  const descParts: string[] = [];
  for (const [i, row] of rows.entries()) {
    const cy = M.top + i * rowH + rowH / 2;
    const x10 = r(xAt(row.d.p10));
    const x25 = r(xAt(row.d.p25));
    const x50 = r(xAt(row.d.p50));
    const x75 = r(xAt(row.d.p75));
    const x90 = r(xAt(row.d.p90));
    const boxW = Math.max(2, r(x75 - x25));
    bars.push(
      `<text class="row-label" x="${M.left - 10}" y="${cy}" dy="0.35em" text-anchor="end">${escapeText(truncate(row.label, 18))}</text>` +
        `<line class="whisker" x1="${x10}" x2="${x90}" y1="${cy}" y2="${cy}"/>` +
        `<rect class="iqr" x="${x25}" y="${cy - 7}" width="${boxW}" height="14" rx="3"/>` +
        `<circle class="median-dot" cx="${x50}" cy="${cy}" r="5"/>` +
        `<text class="val-label" x="${x90 + 8}" y="${cy}" dy="0.35em">${roundMoney(row.d.p50)}</text>`,
    );
    descParts.push(
      `${row.label}: median ${roundMoney(row.d.p50)}, middle half ${roundMoney(row.d.p25)} to ${roundMoney(row.d.p75)}`,
    );
  }
  const svg = raw(
    `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-title ${id}-desc" focusable="false">` +
      `<title id="${id}-title">${escapeText(title)}</title>` +
      `<desc id="${id}-desc">${escapeText(descParts.join("; "))}.</desc>` +
      `<g class="grid">${grid.join("")}</g>` +
      `<g class="bars">${bars.join("")}</g></svg>`,
  );
  return html`<figure class="guide-chart">
<ul class="chart-legend"><li><span class="key dist-whisker"></span>10th–90th percentile</li><li><span class="key dist-iqr"></span>Middle 50% (25th–75th)</li><li><span class="key dist-dot"></span>Median (label at right)</li></ul>
${svg}
<figcaption>${caption}</figcaption>
</figure>`;
}

/**
 * Biểu đồ cột ngang so sánh các bang hoặc mốc lương; mục `highlight` tô bằng màu nhấn chính.
 */
export function barChart(
  id: string,
  title: string,
  caption: string,
  rows: { label: string; cents: number; highlight?: boolean }[],
): Html {
  const valid = rows.filter((row) => row.cents > 0);
  if (valid.length < 2) {
    return html``;
  }
  const W = 540;
  const rowH = 28;
  const M = { top: 10, right: 70, bottom: 28, left: 132 };
  const H = M.top + valid.length * rowH + M.bottom;
  const hi = Math.max(...valid.map((row) => row.cents));
  const tick = niceStep(hi, 4);
  const xMax = Math.max(Math.ceil(hi / tick) * tick, tick);
  const plotW = W - M.left - M.right;
  const xAt = (cents: number) => M.left + (cents / xMax) * plotW;

  const grid: string[] = [];
  for (let v = 0; v <= xMax + tick / 2; v += tick) {
    const x = r(xAt(v));
    grid.push(
      `<line x1="${x}" x2="${x}" y1="${M.top}" y2="${H - M.bottom}"/>` +
        `<text x="${x}" y="${H - M.bottom + 16}" text-anchor="middle">${axisMoney(v)}</text>`,
    );
  }
  const bars: string[] = [];
  for (const [i, row] of valid.entries()) {
    const y = M.top + i * rowH + 5;
    const cy = y + 9;
    const w = Math.max(2, r(xAt(row.cents) - M.left));
    const cls = row.highlight ? "bar-fill is-highlight" : "bar-fill";
    bars.push(
      `<text class="row-label" x="${M.left - 10}" y="${cy}" dy="0.32em" text-anchor="end">${escapeText(truncate(row.label, 18))}</text>` +
        `<rect class="${cls}" x="${M.left}" y="${y}" width="${w}" height="18" rx="3"/>` +
        `<text class="val-label" x="${r(M.left + w + 6)}" y="${cy}" dy="0.32em">${roundMoney(row.cents)}</text>`,
    );
  }
  const first = valid[0] as { label: string; cents: number };
  const last = valid[valid.length - 1] as { label: string; cents: number };
  const desc = `Horizontal bar chart of ${valid.length} items, from ${first.label} (${roundMoney(first.cents)}) to ${last.label} (${roundMoney(last.cents)}).`;
  const svg = raw(
    `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-title ${id}-desc" focusable="false">` +
      `<title id="${id}-title">${escapeText(title)}</title>` +
      `<desc id="${id}-desc">${escapeText(desc)}</desc>` +
      `<g class="grid">${grid.join("")}</g>` +
      `<g class="bars">${bars.join("")}</g></svg>`,
  );
  return html`<figure class="guide-chart">
${svg}
<figcaption>${caption}</figcaption>
</figure>`;
}

/**
 * Biểu đồ hai chấm nối (dumbbell) cho khoảng lương từ khởi điểm tới đỉnh bảng của các bang/học khu.
 */
export function careerSpreadChart(
  id: string,
  title: string,
  caption: string,
  rows: { label: string; startCents: number; maxCents: number }[],
): Html {
  const valid = rows.filter((row) => row.startCents > 0 && row.maxCents > row.startCents);
  if (valid.length < 2) {
    return html``;
  }
  const W = 540;
  const rowH = 30;
  const M = { top: 12, right: 64, bottom: 28, left: 142 };
  const H = M.top + valid.length * rowH + M.bottom;
  const lo = Math.min(...valid.map((row) => row.startCents));
  const hi = Math.max(...valid.map((row) => row.maxCents));
  const tick = niceStep(hi - lo, 4);
  const xMin = Math.max(0, Math.floor(lo / tick) * tick);
  const xMax = Math.max(Math.ceil(hi / tick) * tick, xMin + tick);
  const plotW = W - M.left - M.right;
  const xAt = (cents: number) => M.left + ((cents - xMin) / (xMax - xMin)) * plotW;

  const grid: string[] = [];
  for (let v = xMin; v <= xMax + tick / 2; v += tick) {
    const x = r(xAt(v));
    grid.push(
      `<line x1="${x}" x2="${x}" y1="${M.top}" y2="${H - M.bottom}"/>` +
        `<text x="${x}" y="${H - M.bottom + 16}" text-anchor="middle">${axisMoney(v)}</text>`,
    );
  }
  const items: string[] = [];
  for (const [i, row] of valid.entries()) {
    const cy = M.top + i * rowH + rowH / 2;
    const x1 = r(xAt(row.startCents));
    const x2 = r(xAt(row.maxCents));
    items.push(
      `<text class="row-label" x="${M.left - 10}" y="${cy}" dy="0.32em" text-anchor="end">${escapeText(truncate(row.label, 20))}</text>` +
        `<line class="spread-line" x1="${x1}" x2="${x2}" y1="${cy}" y2="${cy}"/>` +
        `<circle class="dot-start" cx="${x1}" cy="${cy}" r="4.5"/>` +
        `<circle class="dot-max" cx="${x2}" cy="${cy}" r="4.5"/>` +
        `<text class="val-label" x="${x2 + 8}" y="${cy}" dy="0.32em">${roundMoney(row.maxCents)}</text>`,
    );
  }
  const first = valid[0] as { label: string; startCents: number; maxCents: number };
  const desc = `Range chart showing starting pay to top of scale for ${valid.length} entries, led by ${first.label} (${roundMoney(first.startCents)} to ${roundMoney(first.maxCents)}).`;
  const svg = raw(
    `<svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${id}-title ${id}-desc" focusable="false">` +
      `<title id="${id}-title">${escapeText(title)}</title>` +
      `<desc id="${id}-desc">${escapeText(desc)}</desc>` +
      `<g class="grid">${grid.join("")}</g>` +
      `<g class="bars">${items.join("")}</g></svg>`,
  );
  return html`<figure class="guide-chart">
<ul class="chart-legend"><li><span class="key dot-start-key"></span>Starting pay (BA, step 1)</li><li><span class="key dot-max-key"></span>Top of scale (label at right)</li></ul>
${svg}
<figcaption>${caption}</figcaption>
</figure>`;
}
