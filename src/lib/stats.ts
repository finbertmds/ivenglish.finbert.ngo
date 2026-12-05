import type { Mode } from '../types';
import { MODES } from '../types';
import { addDays, type DateStr } from './date';
import { cardKey, clampThink, type CardState, type Grade } from './scheduler';
import type { Cards } from './session';

/** Nhật ký một phiên học, cập nhật sau mỗi lượt trả lời (thoát giữa chừng vẫn được ghi). */
export interface SessionLog {
  id: string;
  date: DateStr;
  mode: Mode;
  startedAt: number;
  endedAt: number;
  /** Tổng thời gian trả lời, mỗi lượt tối đa MAX_THINK_MS. */
  activeMs: number;
  answers: number;
  good: number;
  hard: number;
  again: number;
}

export const MAX_HISTORY = 500;

export function logAnswer(
  history: SessionLog[],
  meta: { id: string; date: DateStr; mode: Mode; startedAt: number },
  grade: Grade,
  elapsedMs: number,
  now: number,
): SessionLog[] {
  const i = history.findIndex((h) => h.id === meta.id);
  const prev: SessionLog =
    i >= 0 ? history[i] : { ...meta, endedAt: meta.startedAt, activeMs: 0, answers: 0, good: 0, hard: 0, again: 0 };
  const next: SessionLog = {
    ...prev,
    endedAt: now,
    activeMs: prev.activeMs + clampThink(elapsedMs),
    answers: prev.answers + 1,
    [grade]: prev[grade] + 1,
  };
  const out = i >= 0 ? history.map((h, j) => (j === i ? next : h)) : [...history, next];
  return out.slice(-MAX_HISTORY);
}

export interface Overview {
  met: number;
  total: number;
  /** Số động từ đã lên bậc ≥ 3 (mốc 7 ngày) ở ít nhất một chế độ. */
  solid: number;
  answers: number;
  good: number;
  hard: number;
  again: number;
  accuracy: number | null;
  totalMs: number;
  todayMs: number;
  daysStudied: number;
  streak: number;
}

export function overview(cards: Cards, history: SessionLog[], verbIds: string[], today: DateStr): Overview {
  let met = 0;
  let solid = 0;
  let good = 0;
  let hard = 0;
  let again = 0;
  for (const id of verbIds) {
    const cs = MODES.map((m) => cards[cardKey(id, m)]).filter((c): c is CardState => !!c);
    if (cs.length) met++;
    if (cs.some((c) => c.step >= 3)) solid++;
    for (const c of cs) {
      good += c.good ?? 0;
      hard += c.hard ?? 0;
      again += c.lapses;
    }
  }
  const answers = good + hard + again;
  const days = new Set(history.filter((h) => h.answers > 0).map((h) => h.date));
  let streak = 0;
  // Chuỗi ngày học liên tiếp tính đến hôm nay (hoặc hôm qua nếu hôm nay chưa học).
  let d = days.has(today) ? today : addDays(today, -1);
  while (days.has(d)) {
    streak++;
    d = addDays(d, -1);
  }
  return {
    met,
    total: verbIds.length,
    solid,
    answers,
    good,
    hard,
    again,
    accuracy: answers ? (good + hard) / answers : null,
    totalMs: history.reduce((s, h) => s + h.activeMs, 0),
    todayMs: history.filter((h) => h.date === today).reduce((s, h) => s + h.activeMs, 0),
    daysStudied: days.size,
    streak,
  };
}

export interface VerbModeStat {
  step: number;
  due: DateStr;
  retry: boolean;
  good: number;
  hard: number;
  again: number;
  timeMs: number;
  last: DateStr;
}

export interface VerbRow {
  id: string;
  modes: Partial<Record<Mode, VerbModeStat>>;
  good: number;
  hard: number;
  again: number;
  timeMs: number;
  last: DateStr | null;
}

/** Một dòng cho mỗi động từ đã học (ít nhất một chế độ). */
export function verbRows(cards: Cards, verbIds: string[]): VerbRow[] {
  const rows: VerbRow[] = [];
  for (const id of verbIds) {
    const row: VerbRow = { id, modes: {}, good: 0, hard: 0, again: 0, timeMs: 0, last: null };
    for (const m of MODES) {
      const c = cards[cardKey(id, m)];
      if (!c) continue;
      const st: VerbModeStat = {
        step: c.step,
        due: c.due,
        retry: c.retry,
        good: c.good ?? 0,
        hard: c.hard ?? 0,
        again: c.lapses,
        timeMs: c.timeMs ?? 0,
        last: c.last,
      };
      row.modes[m] = st;
      row.good += st.good;
      row.hard += st.hard;
      row.again += st.again;
      row.timeMs += st.timeMs;
      if (!row.last || st.last > row.last) row.last = st.last;
    }
    if (row.last) rows.push(row);
  }
  return rows;
}

export function formatDuration(ms: number): string {
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 60) return `${totalSec} giây`;
  const min = Math.floor(totalSec / 60);
  if (min < 60) return `${min} phút ${totalSec % 60 ? `${totalSec % 60} giây` : ''}`.trim();
  return `${Math.floor(min / 60)} giờ ${min % 60} phút`;
}
