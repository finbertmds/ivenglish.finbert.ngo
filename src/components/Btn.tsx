import { forwardRef, useEffect, useImperativeHandle, useRef, type ButtonHTMLAttributes } from 'react';
import { focusFromHotkey, hotkeyLabel, shouldTrigger } from '../lib/hotkeys';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Một hoặc nhiều phím tắt; phím đầu tiên được hiển thị trên nút. */
  hotkey?: string | string[];
  /** Chuyển focus khi dùng phím tắt; tắt cho nút nghe để giữ focus hiện tại. */
  focusOnHotkey?: boolean;
  /** Ẩn nhãn phím (vẫn hoạt động), dùng cho nút nhỏ như nút nghe. */
  hideKbd?: boolean;
}

/** Nút có phím tắt toàn cục: bấm phím ở bất kỳ đâu trên trang (trừ khi đang gõ) là bấm nút. */
export const Btn = forwardRef<HTMLButtonElement, Props>(function Btn(
  { hotkey, focusOnHotkey = true, hideKbd, children, type = 'button', ...rest },
  outerRef,
) {
  const ref = useRef<HTMLButtonElement>(null);
  useImperativeHandle(outerRef, () => ref.current!);
  const keys = hotkey === undefined ? [] : Array.isArray(hotkey) ? hotkey : [hotkey];
  const keySig = keys.join('|');

  useEffect(() => {
    if (!keySig) return;
    const list = keySig.split('|');
    const onKey = (e: KeyboardEvent) => {
      const el = ref.current;
      if (e.defaultPrevented || e.repeat || !el || el.disabled || !el.isConnected) return;
      if (!list.some((k) => shouldTrigger(e, k))) return;
      e.preventDefault();
      // Chuyển vòng focus sang nút vừa bấm bằng phím tắt; focus trước khi click
      // để handler của nút vẫn có thể chuyển focus đi nơi khác (vd. ô nhập).
      if (focusOnHotkey) focusFromHotkey(el);
      el.click();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keySig, focusOnHotkey]);

  return (
    <button
      ref={ref}
      type={type}
      aria-keyshortcuts={keys.length ? keys.map(hotkeyLabel).join(' ') : undefined}
      {...rest}
    >
      {children}
      {keys.length > 0 && !hideKbd && <kbd>{hotkeyLabel(keys[0])}</kbd>}
    </button>
  );
});
