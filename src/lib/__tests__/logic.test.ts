import { describe, expect, it } from 'vitest';
import { addDays, toDateStr } from '../date';
import { fillBlank, gradeCloze, gradeTyping, normalize } from '../grading';
import { applyGrade, cardKey, INTERVALS, type CardState } from '../scheduler';
import {
  advance,
  buildSession,
  currentItem,
  formOf,
  isFinished,
  recordAnswer,
  withNewItems,
  type Cards,
} from '../session';
import { emptyProgress, loadProgress, saveProgress, STORAGE_KEY } from '../storage';
import type { Sentence, Verb, VerbGroup } from '../../types';

const D0 = '2026-01-10';
const be: Verb = { id: 'be', v1: ['be'], v2: ['was', 'were'], v3: ['been'], meaning: 'là' };
const cut: Verb = { id: 'cut', v1: ['cut'], v2: ['cut'], v3: ['cut'], meaning: 'cắt' };
const get: Verb = { id: 'get', v1: ['get'], v2: ['got'], v3: ['got', 'gotten'], meaning: 'nhận' };

const groups: VerbGroup[] = [
  { id: 'same3', name: 'A', rule: '', examples: ['', ''], exception: '', tip: '', members: ['cut', 'put', 'set', 'hit', 'let', 'shut', 'hurt'] },
  { id: 'v2eqv3', name: 'B', rule: '', examples: ['', ''], exception: '', tip: '', members: ['buy', 'bring'] },
  { id: 'special', name: 'C', rule: '', examples: ['', ''], exception: '', tip: '', members: ['be', 'go'] },
];
const ids = groups.flatMap((g) => g.members);
const fixedRng = () => 0.42;

/** Mô phỏng ôn đúng hạn nhiều lần với cùng một kết quả. */
function reviewChain(grades: ('good' | 'hard' | 'again')[], start = D0): { card: CardState; dates: string[] } {
  let card: CardState | undefined;
  let on = start;
  const dates: string[] = [];
  for (const g of grades) {
    card = applyGrade(card, g, on, 0);
    dates.push(card.due);
    on = card.due;
  }
  return { card: card!, dates };
}

describe('ngày theo lịch địa phương', () => {
  it('cộng ngày qua tháng và năm', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-28', 3)).toBe('2026-03-31');
  });
  it('dùng ngày địa phương', () => {
    expect(toDateStr(new Date(2026, 4, 9, 23, 59))).toBe('2026-05-09');
  });
});

describe('mốc ôn 1/3/7/14/30', () => {
  it('Nhớ liên tiếp đúng hạn tăng qua các mốc và giữ 30 ngày', () => {
    const { dates } = reviewChain(['good', 'good', 'good', 'good', 'good', 'good', 'good']);
    const gaps = [D0, ...dates].slice(1).map((d, i, arr) => {
      const prev = i === 0 ? D0 : arr[i - 1];
      return (Date.parse(d) - Date.parse(prev)) / 86400000;
    });
    expect(gaps).toEqual([1, 3, 7, 14, 30, 30, 30]);
    expect(INTERVALS).toEqual([1, 3, 7, 14, 30]);
  });
  it('Khó hẹn sau 1 ngày', () => {
    const c = reviewChain(['good', 'good', 'good']).card;
    const h = applyGrade(c, 'hard', c.due, 0);
    expect(h.due).toBe(addDays(c.due, 1));
    expect(applyGrade(h, 'good', h.due, 0).due).toBe(addDays(h.due, 3));
  });
  it('Quên đặt lại bậc, đến hạn ngay; thử lại đúng hẹn 1 ngày rồi mới lên 3 ngày', () => {
    const c = reviewChain(['good', 'good', 'good']).card; // bậc 3 (7 ngày)
    const failed = applyGrade(c, 'again', c.due, 0);
    expect(failed).toMatchObject({ step: 0, retry: true, due: c.due });
    const retried = applyGrade(failed, 'good', c.due, 0);
    expect(retried).toMatchObject({ step: 1, retry: false, due: addDays(c.due, 1) });
    expect(applyGrade(retried, 'good', retried.due, 0).due).toBe(addDays(retried.due, 3));
  });
});

describe('chấm bài', () => {
  it('chuẩn hóa hoa thường và khoảng trắng', () => {
    expect(normalize('  WaS  ')).toBe('was');
    expect(normalize('got  ten')).toBe('got ten');
  });
  it('bài gõ V2 của be chấp nhận was hoặc were', () => {
    expect(gradeTyping(be, 'v1', { v2: 'were', v3: 'Been' }).correct).toBe(true);
    expect(gradeTyping(be, 'v1', { v2: 'WAS ', v3: 'been' }).correct).toBe(true);
    expect(gradeTyping(be, 'v1', { v2: 'is', v3: 'been' })).toEqual({ fields: { v2: false, v3: true }, correct: false });
  });
  it('bài điền câu chấm theo đáp án của từng câu', () => {
    const s: Sentence = {
      verbId: 'be',
      form: 'v2',
      text: 'Last night, she ___ at home.',
      answers: ['was'],
      translation: '',
      explanation: '',
    };
    expect(gradeCloze(s, 'was')).toBe(true);
    expect(gradeCloze(s, 'were')).toBe(false);
    expect(fillBlank(s.text, 'was')).toBe('Last night, she was at home.');
  });
  it('biến thể got/gotten', () => {
    expect(gradeTyping(get, 'v1', { v2: 'got', v3: 'gotten' }).correct).toBe(true);
    expect(gradeTyping(get, 'v3', { v1: 'get', v2: 'gotten' }).correct).toBe(false);
  });
  it('bộ dạng giống nhau cut / cut / cut với mọi dạng cho sẵn', () => {
    for (const given of ['v1', 'v2', 'v3'] as const) {
      const inputs = { v1: 'cut', v2: 'cut', v3: 'cut' };
      expect(gradeTyping(cut, given, inputs).correct).toBe(true);
    }
    expect(gradeTyping(cut, 'v2', { v1: 'cut', v3: '' }).correct).toBe(false);
  });
});

describe('phiên học', () => {
  it('bài đến hạn đứng trước bài mới và đủ tối đa 5 động từ mới theo ID của một nhóm', () => {
    const cards: Cards = {
      [cardKey('be', 'typing')]: applyGrade(undefined, 'good', '2026-01-09', 0),
      [cardKey('buy', 'typing')]: applyGrade(undefined, 'good', '2026-01-09', 0),
    };
    const s = buildSession('typing', cards, ids, groups, D0, { rng: fixedRng, newLimit: 5 });
    const kinds = s.queue.map((q) => q.kind);
    expect(kinds).toEqual(['due', 'due', 'new', 'new', 'new', 'new', 'new']);
    expect(new Set(s.queue.slice(0, 2).map((q) => q.verbId))).toEqual(new Set(['be', 'buy']));
    // Hai bài đến hạn thuộc hai nhóm khác nhau: ôn trộn nhóm.
    expect(s.queue.slice(2).map((q) => q.verbId)).toEqual(['cut', 'put', 'set', 'hit', 'let']);
    expect(s.newGroupId).toBe('same3');
  });

  it('lượt thử lại của bài đến hạn phải xong trước bài mới; bài sai xuất hiện lại', () => {
    const cards: Cards = { [cardKey('be', 'cloze')]: applyGrade(undefined, 'good', '2026-01-09', 0) };
    let s = buildSession('cloze', cards, ids, groups, D0, { rng: fixedRng, newLimit: 2 });
    let c = cards;
    expect(currentItem(s)!.verbId).toBe('be');
    ({ session: s, cards: c } = recordAnswer(s, c, 'again'));
    // Ghi một lần cho mỗi lượt trả lời.
    expect(recordAnswer(s, c, 'good').recorded).toBe(false);
    s = advance(s);
    expect(currentItem(s)).toMatchObject({ verbId: 'be', kind: 'retry' });
    expect(c[cardKey('be', 'cloze')]).toMatchObject({ retry: true, due: D0 });
    ({ session: s, cards: c } = recordAnswer(s, c, 'good'));
    s = advance(s);
    expect(c[cardKey('be', 'cloze')]).toMatchObject({ retry: false, step: 1, due: addDays(D0, 1) });
    expect(currentItem(s)!.kind).toBe('new');
  });

  it('bài mới sai được đưa về cuối hàng đợi', () => {
    let s = buildSession('typing', {}, ids, groups, D0, { newLimit: 2 });
    let c: Cards = {};
    ({ session: s, cards: c } = recordAnswer(s, c, 'again'));
    s = advance(s);
    expect(s.queue.map((q) => `${q.kind}:${q.verbId}`)).toEqual(['new:cut', 'new:put', 'retry:cut']);
    ({ session: s, cards: c } = recordAnswer(s, c, 'good'));
    s = advance(s);
    ({ session: s, cards: c } = recordAnswer(s, c, 'good'));
    s = advance(s);
    expect(isFinished(s)).toBe(true);
  });

  it('thoát trước khi thử lại thì bài vẫn đến hạn ở phiên sau', () => {
    let s = buildSession('flashcard', {}, ids, groups, D0, { newLimit: 1 });
    const r = recordAnswer(s, {}, 'again');
    s = buildSession('flashcard', r.cards, ids, groups, addDays(D0, 2), { newLimit: 0 });
    expect(s.queue).toHaveLength(1);
    expect(s.queue[0]).toMatchObject({ verbId: 'cut', kind: 'due' });
  });

  it('mỗi cặp từ/chế độ có lịch riêng', () => {
    let c: Cards = {};
    let s = buildSession('typing', c, ids, groups, D0, { newLimit: 1 });
    ({ cards: c } = recordAnswer(s, c, 'good'));
    expect(c[cardKey('cut', 'typing')].due).toBe(addDays(D0, 1));
    expect(c[cardKey('cut', 'cloze')]).toBeUndefined();
    // cut vẫn là bài mới trong chế độ điền câu và flashcard.
    s = buildSession('cloze', c, ids, groups, D0, { newLimit: 1 });
    expect(s.queue[0]).toMatchObject({ verbId: 'cut', kind: 'new' });
    expect(buildSession('typing', c, ids, groups, D0, { newLimit: 1 }).queue[0].verbId).toBe('put');
    // Ngày mai: chỉ typing có cut đến hạn.
    const tomorrow = addDays(D0, 1);
    expect(buildSession('typing', c, ids, groups, tomorrow, { newLimit: 0 }).queue).toHaveLength(1);
    expect(buildSession('flashcard', c, ids, groups, tomorrow, { newLimit: 0 }).queue).toHaveLength(0);
  });

  it('nhóm ít hơn 5 từ dùng số từ còn lại; đổi nhóm thay phần bài mới', () => {
    let s = buildSession('typing', {}, ids, groups, D0, { groupId: 'special' });
    expect(s.queue.map((q) => q.verbId)).toEqual(['be', 'go']);
    s = withNewItems(s, {}, ids, groups, 'v2eqv3');
    expect(s.queue.map((q) => q.verbId)).toEqual(['buy', 'bring']);
    expect(s.newGroupId).toBe('v2eqv3');
  });

  it('xoay vòng dạng V1, V2, V3 giữa các lượt luyện', () => {
    let c: Cards = {};
    const forms: string[] = [];
    let on = D0;
    for (let i = 0; i < 4; i++) {
      const s = buildSession('cloze', c, ['cut'], groups, on, { newLimit: 1 });
      forms.push(formOf(s.queue[0]));
      c = recordAnswer(s, c, 'good').cards;
      on = c[cardKey('cut', 'cloze')].due;
    }
    expect(new Set(forms.slice(0, 3)).size).toBe(3);
    expect(forms[3]).toBe(forms[0]);
  });
});

describe('lưu trữ', () => {
  function memStorage() {
    const m = new Map<string, string>();
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
      m,
    };
  }
  it('khôi phục tiến độ sau khi tải lại', () => {
    const st = memStorage();
    const data = emptyProgress();
    data.cards[cardKey('be', 'typing')] = applyGrade(undefined, 'good', D0, 0);
    expect(saveProgress(st, data)).toBe(true);
    expect(loadProgress(st)).toEqual({ data, status: 'ok' });
  });
  it('báo trạng thái khi không lưu được và giữ bản sao dữ liệu hỏng', () => {
    expect(loadProgress(null).status).toBe('unavailable');
    expect(saveProgress(null, emptyProgress())).toBe(false);
    const throwing = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
    expect(saveProgress(throwing, emptyProgress())).toBe(false);
    const st = memStorage();
    st.setItem(STORAGE_KEY, '{oops');
    expect(loadProgress(st).status).toBe('reset-corrupt');
    expect(st.m.get(`${STORAGE_KEY}:backup`)).toBe('{oops');
  });
});
