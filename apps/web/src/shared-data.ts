/**
 * Số liệu tổng hợp của toàn site (menu bang, mốc lương mới nhất mọi học khu, trung vị theo bang),
 * giữ hai lớp để D1 không phải đọc lại hàng chục nghìn dòng mỗi lần dựng trang (D-187):
 *
 * 1. Bộ nhớ isolate 10 phút (như trước).
 * 2. Cache API (`caches.default`) của từng PoP 6 giờ. Cloudflare chạy rất nhiều isolate song song ở
 *    nhiều PoP, nên riêng lớp 1 vẫn để các truy vấn này chạy vài nghìn lần mỗi ngày (D1 Insights
 *    2026-12-06: khoảng 40 nghìn dòng mỗi lần, hơn 500 triệu dòng mỗi ngày).
 *
 * Số liệu có thể cũ tối đa ~6 giờ sau khi publish; chấp nhận được vì trang đã cache ở edge 1 ngày và
 * đây chỉ là số tham khảo (hạng, trung vị, menu), không phải bảng lương. Lớp 2 chỉ bật ở production
 * (`configureSharedData`), để test và bản xem trước luôn đọc D1.
 */

/** Đổi số này khi đổi dạng dữ liệu được lưu, để bỏ qua bản cũ còn trong cache. */
const DATA_VERSION = 3;
const ISOLATE_TTL_MS = 10 * 60 * 1000;
export const EDGE_TTL_S = 6 * 60 * 60;

const memory = new Map<string, { at: number; value: Promise<unknown> }>();
let edgeOrigin: string | null = null;

/** Gọi ở mỗi request: `origin` của site khi ở production, null để tắt lớp Cache API. */
export function configureSharedData(origin: string | null): void {
  edgeOrigin = origin;
}

/** Chỉ dùng trong test: bỏ mọi số liệu đã nhớ trong isolate. */
export function resetSharedData(key?: string): void {
  if (key === undefined) {
    memory.clear();
  } else {
    memory.delete(key);
  }
}

export function sharedData<T>(key: string, load: () => Promise<T>, now = Date.now()): Promise<T> {
  const hit = memory.get(key);
  if (hit && now - hit.at < ISOLATE_TTL_MS) {
    return hit.value as Promise<T>;
  }
  const value = fromEdge(key, load);
  memory.set(key, { at: now, value });
  value.catch(() => {
    if (memory.get(key)?.value === value) {
      memory.delete(key);
    }
  });
  return value;
}

function edgeCache(): Cache | null {
  const storage = (globalThis as { caches?: { default?: Cache } }).caches;
  return storage?.default ?? null;
}

async function fromEdge<T>(key: string, load: () => Promise<T>): Promise<T> {
  const cache = edgeOrigin === null ? null : edgeCache();
  if (cache === null || edgeOrigin === null) {
    return await load();
  }
  const request = new Request(
    `${edgeOrigin}/__shared-data/${encodeURIComponent(key)}?v=${DATA_VERSION}`,
  );
  try {
    const cached = await cache.match(request);
    if (cached) {
      return (await cached.json()) as T;
    }
  } catch (e) {
    console.warn("shared-data match", key, e);
  }
  const value = await load();
  try {
    await cache.put(
      request,
      new Response(JSON.stringify(value), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": `public, max-age=${EDGE_TTL_S}`,
        },
      }),
    );
  } catch (e) {
    console.warn("shared-data put", key, e);
  }
  return value;
}
