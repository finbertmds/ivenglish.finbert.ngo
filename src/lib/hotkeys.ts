/**
 * Phím tắt toàn cục cho nút. Quy tắc:
 * - Ngoài ô nhập: nhấn phím là bấm nút tương ứng, dù nút không có focus.
 * - Trong ô nhập/ô chọn: gõ bình thường; chỉ Esc và Alt + phím mới kích hoạt nút.
 * - Enter/Space khi đang focus một nút khác (do Tab/chuột) thì để trình duyệt bấm nút đó.
 *   Nút chỉ được focus vì vừa bấm bằng phím tắt thì không tính: Enter/Space vẫn là phím tắt.
 */

/** Các phần tử đang giữ focus chỉ vì vừa được kích hoạt bằng phím tắt. */
const hotkeyFocused = new WeakSet<EventTarget>();

/** Đánh dấu/bỏ dấu phần tử đang giữ focus do phím tắt. */
export function setHotkeyFocused(t: EventTarget, on: boolean): void {
  if (on) hotkeyFocused.add(t);
  else hotkeyFocused.delete(t);
}

/** Focus nút vừa bấm bằng phím tắt; dấu này mất khi nút rời focus. */
export function focusFromHotkey(el: HTMLElement): void {
  el.focus({ preventScroll: true });
  if (document.activeElement !== el) return;
  setHotkeyFocused(el, true);
  el.addEventListener('blur', () => setHotkeyFocused(el, false), { once: true });
}

export interface HotkeyEventLike {
  key: string;
  code: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  target: EventTarget | null;
}

/** Chuẩn hóa tên phím: 'enter', 'escape', 'space', 'k', '1'. */
export function normalizeHotkey(k: string): string {
  const l = k.toLowerCase();
  return l === ' ' ? 'space' : l === 'esc' ? 'escape' : l;
}

/** Tên phím của sự kiện; dùng `code` cho chữ/số để Alt + phím trên macOS vẫn khớp. */
export function eventKey(e: Pick<HotkeyEventLike, 'key' | 'code'>): string {
  const m = /^(?:Key([A-Z])|Digit(\d)|Numpad(\d))$/.exec(e.code);
  if (m) return (m[1] ?? m[2] ?? m[3]).toLowerCase();
  return normalizeHotkey(e.key);
}

function tagOf(t: EventTarget | null): string {
  return t && typeof (t as Element).tagName === 'string' ? (t as Element).tagName.toLowerCase() : '';
}

const NON_TEXT_INPUTS = new Set(['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'color', 'file']);

export function isTextField(t: EventTarget | null): boolean {
  const tag = tagOf(t);
  if (tag === 'textarea' || tag === 'select') return true;
  if (tag === 'input') return !NON_TEXT_INPUTS.has(((t as HTMLInputElement).type || 'text').toLowerCase());
  return !!(t as HTMLElement | null)?.isContentEditable;
}

/** Sự kiện này có nên kích hoạt nút gắn phím `hotkey` không. */
export function shouldTrigger(e: HotkeyEventLike, hotkey: string): boolean {
  if (e.ctrlKey || e.metaKey) return false;
  const key = eventKey(e);
  if (key !== normalizeHotkey(hotkey)) return false;
  const inText = isTextField(e.target);
  if (inText) return key === 'escape' || (e.altKey && key !== 'enter' && key !== 'space');
  if (
    (key === 'enter' || key === 'space') &&
    ['button', 'a', 'summary'].includes(tagOf(e.target)) &&
    !(e.target && hotkeyFocused.has(e.target))
  )
    return false;
  return true;
}

/** Nhãn hiển thị trên nút. */
export function hotkeyLabel(k: string): string {
  const n = normalizeHotkey(k);
  if (n === 'enter') return 'Enter';
  if (n === 'escape') return 'Esc';
  if (n === 'space') return 'Space';
  return n.length === 1 ? n.toUpperCase() : n;
}
