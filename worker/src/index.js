// Cổng vào của worker trên Cloudflare:
// 1) tự chạy mỗi 15 phút (scheduled) để cập nhật giá,
// 2) trả giá hiện tại cho trang web ở địa chỉ /api/prices.
// Trang web (thư mục site/) được Cloudflare phục vụ chung nên không cần cấu hình CORS.

import { refreshPrices, fetchPage, KEY } from './refresh.js';

const API_CACHE_SECONDS = 60;

// Bọc kho Cloudflare KV thành kho đọc/ghi đối tượng JSON.
export function kvStore(kv) {
  return {
    async get(key) {
      const raw = await kv.get(key);
      return raw ? JSON.parse(raw) : null;
    },
    async put(key, value) {
      await kv.put(key, JSON.stringify(value));
    },
  };
}

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${API_CACHE_SECONDS}`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'Referrer-Policy': 'no-referrer',
      ...extra,
    },
  });
}

// Bộ nhớ đệm của Cloudflare: nhiều người xem cùng lúc chỉ tốn một lượt đọc kho mỗi phút.
// Lỗi ở bộ đệm không được làm hỏng việc trả giá.
async function cacheMatch(cache, key) {
  try {
    return (await cache.match(key)) ?? null;
  } catch {
    return null;
  }
}

export async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);

  if (url.pathname !== '/api/prices') {
    return json({ error: 'Không tìm thấy' }, 404, { 'Cache-Control': 'no-store' });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ error: 'Phương thức không được hỗ trợ' }, 405, {
      Allow: 'GET, HEAD',
      'Cache-Control': 'no-store',
    });
  }

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(url.origin + '/api/prices');
  const canCache = cache !== null && request.method === 'GET';

  if (canCache) {
    const hit = await cacheMatch(cache, cacheKey);
    if (hit) return hit;
  }

  try {
    const record = await kvStore(env.PRICES).get(KEY);
    if (!record) {
      return json({ status: 'empty', items: [] }, 503, {
        'Retry-After': '60',
        'Cache-Control': 'no-store',
      });
    }
    // Nội dung lỗi chỉ để người quản trị xem trong nhật ký, không công khai ra ngoài.
    const { error: _error, ...publicRecord } = record;
    const res = json(publicRecord);
    if (canCache && ctx) {
      ctx.waitUntil(Promise.resolve(cache.put(cacheKey, res.clone())).catch(() => {}));
    }
    return res;
  } catch {
    // Không lộ chi tiết lỗi ra ngoài.
    return json({ error: 'Lỗi máy chủ' }, 500, { 'Cache-Control': 'no-store' });
  }
}

export default {
  fetch: handleRequest,
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(refreshPrices({ fetchPage, store: kvStore(env.PRICES) }));
  },
};
