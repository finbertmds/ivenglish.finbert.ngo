/** Ngày theo lịch địa phương, dạng YYYY-MM-DD. */
export type DateStr = string;

export function toDateStr(d: Date): DateStr {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function today(now: Date = new Date()): DateStr {
  return toDateStr(now);
}

export function addDays(date: DateStr, days: number): DateStr {
  const [y, m, d] = date.split('-').map(Number);
  // Dùng giờ trưa địa phương để tránh lệch ngày khi đổi giờ mùa hè.
  return toDateStr(new Date(y, m - 1, d + days, 12));
}

export function isDue(due: DateStr, on: DateStr): boolean {
  return due <= on;
}
