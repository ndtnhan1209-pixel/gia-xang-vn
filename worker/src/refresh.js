// Một lượt cập nhật giá: tải trang nguồn, đọc bảng giá, so với giá đang lưu, rồi ghi vào kho.
// Nếu có lỗi ở bất kỳ bước nào thì GIỮ NGUYÊN giá cũ và chỉ ghi trạng thái "lỗi".
//
// Hàm nhận trang và kho từ bên ngoài (fetchPage, store) để thử được mà không cần mạng.
// Kho thật (Cloudflare KV) sẽ được nối ở bước triển khai.

import { parseFuelTable } from './parse.js';

export const SOURCE = {
  name: 'PVOIL',
  url: 'https://www.pvoil.com.vn/tin-gia-xang-dau',
};

export const KEY = 'prices';
const TIMEOUT_MS = 10000;
const MAX_PAGE_CHARS = 2_000_000; // trang lớn bất thường thì bỏ, không đọc

export async function fetchPage(url, fetchImpl = fetch) {
  const res = await fetchImpl(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`Nguồn trả mã lỗi ${res.status}`);
  }
  const text = await res.text();
  if (text.length > MAX_PAGE_CHARS) {
    throw new Error('Trang nguồn lớn bất thường');
  }
  return text;
}

function sameItems(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export async function refreshPrices({
  fetchPage: getPage,
  store,
  now = () => new Date(),
  log = console.error,
}) {
  const checkedAt = now().toISOString();
  const old = await store.get(KEY);

  try {
    const html = await getPage(SOURCE.url);
    const parsed = parseFuelTable(html);
    const changed = !old || !sameItems(old.items, parsed.items);

    await store.put(KEY, {
      items: parsed.items,
      unit: parsed.unit,
      sourceUpdatedAtText: parsed.updatedAtText,
      sourceUpdatedAt: parsed.updatedAtIso,
      priceChangedAt: changed ? checkedAt : old.priceChangedAt,
      checkedAt,
      source: SOURCE.name,
      status: 'ok',
      error: null,
    });
    return { status: 'ok', changed };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    log('Cập nhật giá lỗi:', error); // người quản trị xem trong nhật ký Cloudflare
    const base = old ?? {
      items: [],
      unit: 'đồng/lít',
      sourceUpdatedAtText: null,
      sourceUpdatedAt: null,
      priceChangedAt: null,
      source: SOURCE.name,
    };
    await store.put(KEY, { ...base, checkedAt, status: 'error', error });
    return { status: 'error', changed: false, error };
  }
}
