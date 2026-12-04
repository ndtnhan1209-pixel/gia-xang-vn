// Trang tính tiền xăng: lấy giá từ /api/prices rồi tính ngay trên trình duyệt.
// Chữ lấy từ máy chủ chỉ đưa vào trang bằng textContent (không dùng innerHTML).

import { formatPrice, formatTime, isValidRecord } from '/format.js';
import {
  parseMoney,
  parseDecimal,
  litersForMoney,
  moneyForLiters,
  kmForLiters,
  formatLiters,
  formatKm,
  MAX_LITERS,
  MAX_CONSUMPTION,
} from '/calc.js';

const $ = (id) => document.getElementById(id);
let record = null;

function currentPrice() {
  if (!record) return null;
  const item = record.items[Number($('fuel').value)];
  return item ? item[$('region').value] : null;
}

function kmText(liters) {
  const c = parseDecimal($('consumption').value, MAX_CONSUMPTION);
  return c === null ? '' : `Đi được khoảng ${formatKm(kmForLiters(liters, c))} km.`;
}

function update() {
  const price = currentPrice();
  const fuelName = record ? record.items[Number($('fuel').value)]?.name : '';
  $('price-line').textContent = price ? `Giá áp dụng: ${formatPrice(price)} đồng/lít (${fuelName})` : '';

  const money = parseMoney($('money').value);
  if (price && money !== null) {
    const l = litersForMoney(money, price);
    $('out-liters').textContent = `${formatPrice(money)} đồng đổ được khoảng ${formatLiters(l)} lít.`;
    $('out-km1').textContent = kmText(l);
  } else {
    $('out-liters').textContent = price && $('money').value.trim() ? 'Số tiền chưa hợp lệ.' : '';
    $('out-km1').textContent = '';
  }

  const liters = parseDecimal($('liters').value, MAX_LITERS);
  if (price && liters !== null) {
    $('out-money').textContent = `${formatLiters(liters)} lít hết khoảng ${formatPrice(moneyForLiters(liters, price))} đồng.`;
    $('out-km2').textContent = kmText(liters);
  } else {
    $('out-money').textContent = price && $('liters').value.trim() ? 'Số lít chưa hợp lệ.' : '';
    $('out-km2').textContent = '';
  }
}

function fillFuels(items) {
  const sel = $('fuel');
  const keep = sel.value;
  sel.replaceChildren();
  items.forEach((item, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = item.name;
    sel.appendChild(o);
  });
  if (keep && Number(keep) < items.length) sel.value = keep;
  sel.disabled = false;
  $('region').disabled = false;
}

async function load() {
  try {
    const res = await fetch('/api/prices', { cache: 'no-store' });
    if (res.status === 503) throw new Error('empty');
    if (!res.ok) throw new Error('bad status');
    const data = await res.json();
    if (!isValidRecord(data) || data.items.length === 0) throw new Error('bad data');
    record = data;
    fillFuels(data.items);
    $('notice').hidden = true;
    $('source-line').textContent = `Giá lấy từ trang nguồn, kiểm tra lần cuối ${formatTime(data.checkedAt)}.`;
  } catch {
    const msg = record
      ? 'Không tải được giá mới. Đang dùng giá của lần tải trước.'
      : 'Chưa tải được giá xăng. Vui lòng thử lại sau ít phút.';
    $('notice').textContent = msg;
    $('notice').hidden = false;
  }
  update();
}

for (const id of ['fuel', 'region', 'money', 'liters', 'consumption']) {
  $(id).addEventListener('input', update);
}
load();
setInterval(load, 5 * 60 * 1000);
