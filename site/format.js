// Các hàm thuần túy cho trang web: định dạng số, giờ và chọn thông báo trạng thái.
// Tách riêng khỏi phần chạm vào trang để thử được bằng máy.

export const STALE_AFTER_MS = 60 * 60 * 1000; // quá 60 phút chưa kiểm tra lại thì cảnh báo

// 21050 -> "21.050"
export function formatPrice(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// "2026-12-02T11:15:00.000Z" -> "18:15 02.12.2026" (giờ Việt Nam)
export function formatTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(d);
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return `${p.hour}:${p.minute} ${p.day}.${p.month}.${p.year}`;
}

// Kiểm tra dữ liệu nhận từ máy chủ trước khi vẽ lên trang.
export function isValidRecord(r) {
  return (
    !!r &&
    typeof r === 'object' &&
    Array.isArray(r.items) &&
    r.items.every(
      (i) =>
        i &&
        typeof i.name === 'string' &&
        Number.isFinite(i.region1) &&
        Number.isFinite(i.region2)
    )
  );
}

// Chọn kiểu hiển thị và câu thông báo cho người xem.
export function viewState({ record, fetchFailed = false, now = Date.now() }) {
  if (fetchFailed) {
    return {
      kind: 'offline',
      message: 'Không tải được dữ liệu mới. Trang đang hiển thị lần tải trước (nếu có).',
    };
  }
  if (!record || record.items.length === 0) {
    return { kind: 'empty', message: 'Chưa có dữ liệu giá. Vui lòng quay lại sau ít phút.' };
  }
  if (record.status === 'error') {
    return {
      kind: 'stale',
      message: 'Đang không lấy được giá mới từ nguồn. Hiển thị giá của lần cập nhật gần nhất.',
    };
  }
  const checked = new Date(record.checkedAt).getTime();
  if (Number.isFinite(checked) && now - checked > STALE_AFTER_MS) {
    return {
      kind: 'stale',
      message: `Giá chưa được kiểm tra lại từ ${formatTime(record.checkedAt)}.`,
    };
  }
  return { kind: 'ok', message: '' };
}
