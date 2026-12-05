import type { Mode } from '../types';
import { addDays, type DateStr } from './date';

/** Các mốc ôn (ngày) theo PLAN.md. Bậc 1..5 tương ứng 1, 3, 7, 14, 30 ngày. */
export const INTERVALS = [1, 3, 7, 14, 30] as const;
export const MAX_STEP = INTERVALS.length;

/** again = Quên/sai, hard = Đúng nhưng Khó, good = Nhớ/đúng. */
export type Grade = 'again' | 'hard' | 'good';

export interface CardState {
  /** 0 = vừa sai/chưa có lần thành công; 1..5 = bậc ôn hiện tại. */
  step: number;
  /** Ngày đến hạn (lịch địa phương). */
  due: DateStr;
  /** Đang chờ lượt thử lại sau lỗi. Nếu thoát giữa chừng, bài vẫn đến hạn. */
  retry: boolean;
  /** Chỉ số xoay vòng dạng V1/V2/V3 cho lượt luyện kế tiếp. */
  rot: number;
  introduced: DateStr;
  last: DateStr;
  reps: number;
  /** Số lần Quên/sai. */
  lapses: number;
  /** Số lần Nhớ/đúng và Khó (thêm sau; dữ liệu cũ có thể thiếu). */
  good?: number;
  hard?: number;
  /** Tổng thời gian trả lời (ms), mỗi lượt tối đa MAX_THINK_MS. */
  timeMs?: number;
}

/** Giới hạn thời gian tính cho một lượt để lúc rời máy không bị tính là thời gian học. */
export const MAX_THINK_MS = 120_000;

export function clampThink(ms: number): number {
  return Number.isFinite(ms) ? Math.min(Math.max(ms, 0), MAX_THINK_MS) : 0;
}

export function cardKey(verbId: string, mode: Mode): string {
  return `${verbId}::${mode}`;
}

export function intervalForStep(step: number): number {
  return INTERVALS[Math.min(Math.max(step, 1), MAX_STEP) - 1];
}

/**
 * Áp dụng một kết quả trả lời. `usedRot` là chỉ số dạng đã dùng ở lượt này để xoay vòng lượt sau.
 */
export function applyGrade(
  prev: CardState | undefined,
  grade: Grade,
  on: DateStr,
  usedRot: number,
  elapsedMs = 0,
): CardState {
  const base: CardState = prev ?? {
    step: 0,
    due: on,
    retry: false,
    rot: usedRot,
    introduced: on,
    last: on,
    reps: 0,
    lapses: 0,
  };
  const common = {
    ...base,
    last: on,
    reps: base.reps + 1,
    rot: (usedRot + 1) % 3,
    good: (base.good ?? 0) + (grade === 'good' ? 1 : 0),
    hard: (base.hard ?? 0) + (grade === 'hard' ? 1 : 0),
    timeMs: (base.timeMs ?? 0) + clampThink(elapsedMs),
  };

  if (grade === 'again') {
    return { ...common, step: 0, due: on, retry: true, lapses: base.lapses + 1 };
  }
  if (grade === 'hard') {
    return { ...common, step: 1, due: addDays(on, 1), retry: false };
  }
  // good
  const firstSuccess = !prev || prev.retry || prev.step === 0;
  const step = firstSuccess ? 1 : Math.min(prev.step + 1, MAX_STEP);
  return { ...common, step, due: addDays(on, intervalForStep(step)), retry: false };
}
