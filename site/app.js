// Phần chạm vào trang: tải giá từ /api/prices, vẽ bảng, tự làm mới mỗi 5 phút.
// Mọi chữ lấy từ máy chủ đều được đưa vào bằng textContent (không dùng innerHTML),
// vì dữ liệu gốc đến từ trang bên thứ ba.

import { formatPrice, formatTime, isValidRecord, viewState } from './format.js';

const REFRESH_MS = 5 * 60 * 1000; // giá chỉ đổi vài ngày một lần, không cần hỏi dồn dập
const $ = (id) => document.getElementById(id);

let shownRecord = null;
let shownKey = '';

function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

function priceCell(label, value, extraClass, delay) {
  const cell = el('div', 'price ' + extraClass);
  cell.appendChild(el('span', 'sr-only', label + ': '));
  const digits = el('span', 'digits', formatPrice(value));
  digits.style.animationDelay = delay + 's';
  cell.appendChild(digits);
  cell.appendChild(el('span', 'sr-only', ' đồng một lít'));
  return cell;
}

function renderRows(items) {
  const list = $('rows');
  list.replaceChildren();
  items.forEach((item, i) => {
    const row = el('li', 'row');
    row.appendChild(el('div', 'name', item.name));
    row.appendChild(priceCell('Vùng 1', item.region1, 'r1', 0.1 + i * 0.12));
    row.appendChild(priceCell('Vùng 2', item.region2, 'r2', 0.2 + i * 0.12));
    list.appendChild(row);
  });
}

function render(record, fetchFailed) {
  const state = viewState({ record, fetchFailed });

  const notice = $('notice');
  notice.textContent = state.message;
  notice.hidden = state.kind === 'ok';

  if (record && record.items.length > 0) {
    const key = JSON.stringify(record.items);
    if (key !== shownKey) {
      renderRows(record.items);
      shownKey = key;
    }
    $('checked').textContent = 'Kiểm tra lần cuối ' + formatTime(record.checkedAt);
    const t = record.sourceUpdatedAtText;
    $('source-time').textContent = t
      ? 'Trang nguồn ghi: ' + t.charAt(0).toLowerCase() + t.slice(1)
      : '';
    $('changed').textContent = record.priceChangedAt
      ? 'Giá hiện tại được hệ thống ghi nhận từ ' + formatTime(record.priceChangedAt)
      : '';
  } else if (!shownRecord) {
    $('rows').replaceChildren();
    $('checked').textContent = '';
    $('source-time').textContent = '';
    $('changed').textContent = '';
  }
}

async function load() {
  try {
    const res = await fetch('/api/prices', { cache: 'no-store' });
    if (res.status === 503) {
      render(null, false);
      return;
    }
    if (!res.ok) throw new Error('bad status');
    const record = await res.json();
    if (!isValidRecord(record)) throw new Error('bad data');
    render(record, false);
    shownRecord = record;
  } catch {
    render(shownRecord, true);
  }
}

load();
setInterval(load, REFRESH_MS);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) load();
});
