import { describe, expect, it } from 'vitest';
import { eventKey, setHotkeyFocused, shouldTrigger, type HotkeyEventLike } from '../hotkeys';
import { applyGrade, cardKey, MAX_THINK_MS } from '../scheduler';
import { allGroup, buildSession, recordAnswer, withNewItems, type Cards } from '../session';
import { formatDuration, logAnswer, overview, verbRows } from '../stats';
import { loadProgress, STORAGE_KEY } from '../storage';
import type { VerbGroup } from '../../types';

const el = (tagName: string, type?: string) => ({ tagName: tagName.toUpperCase(), type }) as unknown as EventTarget;
const ev = (key: string, code: string, target: EventTarget | null, extra: Partial<HotkeyEventLike> = {}): HotkeyEventLike => ({
  key,
  code,
  target,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  ...extra,
});

describe('phím tắt toàn cục', () => {
  const body = el('body');
  it('bấm nút khi không focus vào nút nào', () => {
    expect(shouldTrigger(ev('k', 'KeyK', body), 'k')).toBe(true);
    expect(shouldTrigger(ev('K', 'KeyK', body), 'k')).toBe(true);
    expect(shouldTrigger(ev('Enter', 'Enter', body), 'enter')).toBe(true);
    expect(shouldTrigger(ev('1', 'Digit1', body), '1')).toBe(true);
    expect(shouldTrigger(ev('j', 'KeyJ', body), 'k')).toBe(false);
  });
  it('trong ô nhập thì gõ bình thường; chỉ Esc và Alt + phím được dùng', () => {
    const input = el('input', 'text');
    expect(shouldTrigger(ev('k', 'KeyK', input), 'k')).toBe(false);
    expect(shouldTrigger(ev('Enter', 'Enter', input), 'enter')).toBe(false);
    expect(shouldTrigger(ev('1', 'Digit1', el('select')), '1')).toBe(false);
    expect(shouldTrigger(ev('Escape', 'Escape', input), 'escape')).toBe(true);
    // Alt+K trên macOS cho ra ký tự "˚" nhưng `code` vẫn là KeyK.
    expect(shouldTrigger(ev('˚', 'KeyK', input, { altKey: true }), 'k')).toBe(true);
  });
  it('Enter/Space khi đang focus nút khác để trình duyệt xử lý; bỏ qua Ctrl/Cmd', () => {
    expect(shouldTrigger(ev('Enter', 'Enter', el('button')), 'enter')).toBe(false);
    expect(shouldTrigger(ev(' ', 'Space', el('button')), 'space')).toBe(false);
    expect(shouldTrigger(ev('k', 'KeyK', el('button')), 'k')).toBe(true);
    expect(shouldTrigger(ev('p', 'KeyP', body, { metaKey: true }), 'p')).toBe(false);
    expect(eventKey({ key: ' ', code: 'Space' })).toBe('space');
  });
  it('nút được focus do phím tắt không chặn Enter/Space của nút khác', () => {
    const btn = el('button');
    setHotkeyFocused(btn, true);
    expect(shouldTrigger(ev('Enter', 'Enter', btn), 'enter')).toBe(true);
    expect(shouldTrigger(ev(' ', 'Space', btn), 'space')).toBe(true);
    setHotkeyFocused(btn, false);
    expect(shouldTrigger(ev('Enter', 'Enter', btn), 'enter')).toBe(false);
  });
});

const groups: VerbGroup[] = [
  { id: 'same3', name: 'A', rule: '', examples: ['', ''], exception: '', tip: '', members: ['cut', 'put', 'set'] },
  { id: 'v2eqv3', name: 'B', rule: '', examples: ['', ''], exception: '', tip: '', members: ['buy', 'bring', 'think', 'teach'] },
  { id: 'special', name: 'C', rule: '', examples: ['', ''], exception: '', tip: '', members: ['be', 'go'] },
];
const ids = [...groups.flatMap((g) => g.members), 'swear'];
const D0 = '2026-01-10';

describe('nhóm "Tất cả động từ còn lại"', () => {
  it('lấy mọi động từ chưa học theo thứ tự nhóm, không giới hạn 5', () => {
    const cards: Cards = { [cardKey('put', 'cloze')]: applyGrade(undefined, 'good', D0, 0) };
    const s = buildSession('cloze', cards, ids, groups, '2026-01-01', { groupId: 'all' });
    expect(s.newGroupId).toBe('all');
    expect(s.queue.map((q) => q.verbId)).toEqual(['cut', 'set', 'buy', 'bring', 'think', 'teach', 'be', 'go', 'swear']);
    expect(allGroup(groups, new Set(ids)).members.at(-1)).toBe('swear');
  });
  it('bài đến hạn vẫn đứng trước; chọn lại nhóm thường thì quay về giới hạn', () => {
    const cards: Cards = { [cardKey('put', 'cloze')]: applyGrade(undefined, 'good', '2026-01-09', 0) };
    let s = buildSession('cloze', cards, ids, groups, D0, { groupId: 'all' });
    expect(s.queue[0]).toMatchObject({ verbId: 'put', kind: 'due' });
    expect(s.queue).toHaveLength(10);
    s = withNewItems(s, cards, ids, groups, 'v2eqv3', 2);
    expect(s.queue.map((q) => q.verbId)).toEqual(['put', 'buy', 'bring']);
  });
});

describe('thống kê tiến độ', () => {
  it('đếm đúng/khó/sai và thời gian trả lời cho từng cặp từ/chế độ', () => {
    let s = buildSession('typing', {}, ids, groups, D0, { newLimit: 1 });
    let c: Cards = {};
    ({ session: s, cards: c } = recordAnswer(s, c, 'again', 5000));
    const card = c[cardKey('cut', 'typing')];
    expect(card).toMatchObject({ good: 0, hard: 0, lapses: 1, timeMs: 5000 });
    // Thời gian một lượt bị giới hạn.
    const later = applyGrade(card, 'good', D0, 0, 10 * 60_000);
    expect(later).toMatchObject({ good: 1, timeMs: 5000 + MAX_THINK_MS });
    const rows = verbRows({ [cardKey('cut', 'typing')]: later }, ids);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 'cut', good: 1, again: 1, last: D0 });
    expect(rows[0].modes.cloze).toBeUndefined();
  });

  it('nhật ký phiên cập nhật sau mỗi lượt; tổng quan tính chuỗi ngày và độ chính xác', () => {
    const meta = { id: 's1', date: '2026-01-09', mode: 'cloze' as const, startedAt: 1000 };
    let h = logAnswer([], meta, 'good', 3000, 4000);
    h = logAnswer(h, meta, 'again', 200_000, 9000);
    expect(h).toEqual([
      { ...meta, endedAt: 9000, activeMs: 3000 + MAX_THINK_MS, answers: 2, good: 1, hard: 0, again: 1 },
    ]);
    h = logAnswer(h, { ...meta, id: 's2', date: D0 }, 'hard', 1000, 10000);
    const cards: Cards = {
      [cardKey('cut', 'cloze')]: { ...applyGrade(undefined, 'good', D0, 0), lapses: 1, good: 3 },
      [cardKey('go', 'typing')]: { ...applyGrade(undefined, 'hard', D0, 0), step: 3 },
    };
    const ov = overview(cards, h, ids, D0);
    expect(ov).toMatchObject({ met: 2, solid: 1, good: 3, hard: 1, again: 1, streak: 2, daysStudied: 2 });
    expect(ov.accuracy).toBeCloseTo(4 / 5);
    expect(ov.todayMs).toBe(1000);
    expect(formatDuration(65_000)).toBe('1 phút 5 giây');
  });

  it('dữ liệu cũ không có history vẫn đọc được', () => {
    const m = new Map([[STORAGE_KEY, JSON.stringify({ version: 1, cards: {}, settings: { newLimit: 3, groupByMode: {} } })]]);
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: () => {}, removeItem: () => {} };
    const { data, status } = loadProgress(st);
    expect(status).toBe('ok');
    expect(data.history).toEqual([]);
    expect(data.settings.newLimit).toBe(3);
  });
});
