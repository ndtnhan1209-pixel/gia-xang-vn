// Đọc bảng giá xăng dầu từ nội dung HTML của trang nguồn (webgia.com, mục Petrolimex).
// Hàm này chỉ đọc và kiểm tra dữ liệu, không tự tải trang và không ghi gì.
// Nếu nội dung lạ hoặc số liệu vô lý thì báo lỗi, để nơi gọi giữ giá cũ.

const ENTITIES = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
};

const MIN_PRICE = 5000; // đồng/lít, thấp hơn mức này coi là vô lý
const MAX_PRICE = 100000; // đồng/lít, cao hơn mức này coi là vô lý
const MAX_REGION_GAP = 1.1; // vùng 2 không được cao hơn vùng 1 quá 10%
const MIN_ITEMS = 3; // ít hơn số loại này thì nghi là đọc sai trang
const MAX_ITEMS = 30; // nhiều hơn số loại này thì nghi là đọc sai trang
const FUEL_NAME = /(xăng|dầu|ron|e5|e10)/i; // loại bỏ các bảng khác (tỷ giá...)

function cleanText(html) {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (m) => ENTITIES[m])
    .replace(/\s+/g, ' ')
    .trim();
}

// "21.050" -> 21050. Chỉ nhận số có dấu chấm ngăn nghìn; ngoài ra trả null.
function parsePrice(text) {
  const m = text.match(/^(\d{1,3}(?:[.,]\d{3})+)$/);
  if (!m) return null;
  return Number(m[1].replace(/[.,]/g, ''));
}

// "Cập nhật lúc 00:00:12 02/12/2026" -> giờ Việt Nam (+07:00).
function parseUpdatedAt(text) {
  const m = text.match(
    /Cập nhật lúc\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s+(\d{1,2})\/(\d{1,2})\/(\d{4})/i
  );
  if (!m) return { updatedAtText: null, updatedAtIso: null };
  const [, hh, mi, ss = '00', dd, mo, yyyy] = m;
  const pad = (v) => String(v).padStart(2, '0');
  return {
    updatedAtText: m[0],
    updatedAtIso: `${yyyy}-${pad(mo)}-${pad(dd)}T${pad(hh)}:${mi}:${pad(ss)}+07:00`,
  };
}

function validate(items) {
  if (items.length < MIN_ITEMS) {
    throw new Error(`Chỉ đọc được ${items.length} loại, ít hơn ${MIN_ITEMS}: nghi là sai trang`);
  }
  if (items.length > MAX_ITEMS) {
    throw new Error(`Đọc được ${items.length} loại, nhiều hơn ${MAX_ITEMS}: nghi là sai trang`);
  }
  for (const it of items) {
    for (const v of [it.region1, it.region2]) {
      if (v < MIN_PRICE || v > MAX_PRICE) {
        throw new Error(`Giá vô lý (${v}) ở "${it.name}"`);
      }
    }
    if (it.region2 < it.region1) {
      throw new Error(`Giá vùng 2 thấp hơn vùng 1 ở "${it.name}"`);
    }
    if (it.region2 > it.region1 * MAX_REGION_GAP) {
      throw new Error(`Giá vùng 2 cao hơn vùng 1 quá nhiều ở "${it.name}"`);
    }
  }
}

export function parseFuelTable(html) {
  if (typeof html !== 'string' || html.trim() === '') {
    throw new Error('Nội dung trang rỗng');
  }

  const items = [];
  for (const row of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) =>
      cleanText(c[1])
    );
    if (cells.length < 3) continue;
    const [name, a, b] = cells;
    const region1 = parsePrice(a);
    const region2 = parsePrice(b);
    if (region1 === null || region2 === null) continue; // dòng tiêu đề hoặc dòng khác
    if (!name || name.length > 80 || !FUEL_NAME.test(name)) continue;
    items.push({ name, region1, region2 });
  }

  validate(items);
  return { items, unit: 'đồng/lít', ...parseUpdatedAt(cleanText(html)) };
}
