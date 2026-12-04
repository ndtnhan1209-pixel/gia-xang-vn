// Các phép tính cho công cụ tính tiền xăng. Hàm thuần túy, không chạm vào trang, thử được bằng máy.

export const MAX_MONEY = 1_000_000_000; // 1 tỷ đồng, lớn hơn coi là gõ nhầm
export const MAX_LITERS = 10_000;
export const MAX_CONSUMPTION = 100; // lít/100 km

// "50.000" hoặc "50 000" hoặc "50000đ" -> 50000. Chỉ lấy chữ số; rỗng hoặc vượt giới hạn -> null.
export function parseMoney(text) {
  const digits = String(text ?? '').replace(/\D/g, '');
  if (digits === '') return null;
  const n = Number(digits);
  return n > 0 && n <= MAX_MONEY ? n : null;
}

// "2,5" hoặc "2.5" -> 2.5. Số không hợp lệ, <= 0 hoặc quá lớn -> null.
export function parseDecimal(text, max) {
  const t = String(text ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return n > 0 && n <= max ? n : null;
}

export const litersForMoney = (money, price) => money / price;
export const moneyForLiters = (liters, price) => Math.round(liters * price);
// Quãng đường đi được (km) với số lít và mức tiêu hao (lít/100 km).
export const kmForLiters = (liters, litersPer100km) => (liters / litersPer100km) * 100;

const vi = (digits) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
export const formatLiters = (n) => vi(2).format(n); // 2,37
export const formatKm = (n) => vi(1).format(n); // 94,7
