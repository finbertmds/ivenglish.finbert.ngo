import type { Form, Mode, NewGroupId, VerbGroup } from '../types';
import { ALL_GROUP, FORMS } from '../types';
import { isDue, type DateStr } from './date';
import { applyGrade, cardKey, type CardState, type Grade } from './scheduler';

export const DEFAULT_NEW_LIMIT = 10;

export type Cards = Record<string, CardState>;

export interface SessionItem {
  uid: string;
  verbId: string;
  kind: 'due' | 'new' | 'retry';
  /** Chỉ số xoay vòng: dạng = FORMS[rot]; flashcard dùng tính chẵn lẻ để đổi mặt trước. */
  rot: number;
}

export interface SessionResult {
  verbId: string;
  kind: SessionItem['kind'];
  grade: Grade;
}

export interface Session {
  mode: Mode;
  date: DateStr;
  queue: SessionItem[];
  pos: number;
  newGroupId: NewGroupId | null;
  results: SessionResult[];
  /** uid của các mục đã ghi kết quả, để mỗi lượt trả lời chỉ được ghi một lần. */
  answered: string[];
}

export interface BuildOptions {
  newLimit?: number;
  groupId?: NewGroupId | null;
  rng?: () => number;
}

export function formOf(item: SessionItem): Form {
  return FORMS[((item.rot % 3) + 3) % 3];
}

/** Giá trị khởi đầu ổn định cho từ mới để các từ không cùng bắt đầu bằng V1. */
export function seedRot(verbId: string): number {
  let h = 0;
  for (const ch of verbId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 3;
}

export function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Các ID đến hạn trong chế độ, chỉ tính ID còn trong dữ liệu. */
export function dueVerbIds(cards: Cards, mode: Mode, verbIds: string[], on: DateStr): string[] {
  return verbIds.filter((id) => {
    const c = cards[cardKey(id, mode)];
    return c !== undefined && (c.retry || isDue(c.due, on));
  });
}

/** Các ID chưa được giới thiệu trong chế độ này, theo thứ tự thành viên của nhóm. */
export function unseenInGroup(cards: Cards, mode: Mode, group: Pick<VerbGroup, 'members'>, verbIds: Set<string>): string[] {
  return group.members.filter((id) => verbIds.has(id) && cards[cardKey(id, mode)] === undefined);
}

/** Nhóm cho từ mới; `id` là 'all' khi học mọi động từ còn lại. */
export interface NewGroup {
  id: NewGroupId;
  members: string[];
}

/**
 * Nhóm ảo "Tất cả động từ": thành viên của sáu nhóm theo thứ tự mặc định, rồi các ID chưa thuộc nhóm nào.
 * Không giới hạn số từ mới.
 */
export function allGroup(groups: VerbGroup[], verbIds: Set<string>): NewGroup {
  const ordered = groups.flatMap((g) => g.members);
  const seen = new Set(ordered);
  return { id: ALL_GROUP, members: [...ordered, ...[...verbIds].filter((id) => !seen.has(id))] };
}

/** Nhóm cho từ mới: nhóm được chọn nếu còn từ, nếu không thì nhóm đầu tiên theo thứ tự mặc định còn từ. */
export function pickNewGroup(
  cards: Cards,
  mode: Mode,
  groups: VerbGroup[],
  verbIds: Set<string>,
  preferred?: NewGroupId | null,
): NewGroup | null {
  if (preferred === ALL_GROUP) {
    const all = allGroup(groups, verbIds);
    if (unseenInGroup(cards, mode, all, verbIds).length > 0) return all;
  }
  const pref = groups.find((g) => g.id === preferred);
  if (pref && unseenInGroup(cards, mode, pref, verbIds).length > 0) return pref;
  return groups.find((g) => unseenInGroup(cards, mode, g, verbIds).length > 0) ?? null;
}

/**
 * Tạo phiên: toàn bộ bài đến hạn (trộn nhóm) đứng trước, sau đó tối đa `newLimit` động từ mới của một nhóm.
 */
export function buildSession(
  mode: Mode,
  cards: Cards,
  verbIds: string[],
  groups: VerbGroup[],
  on: DateStr,
  opts: BuildOptions = {},
): Session {
  const rng = opts.rng ?? Math.random;
  const due = shuffle(dueVerbIds(cards, mode, verbIds, on), rng).map<SessionItem>((id) => ({
    uid: `due:${id}`,
    verbId: id,
    kind: 'due',
    rot: cards[cardKey(id, mode)].rot,
  }));
  const session: Session = { mode, date: on, queue: due, pos: 0, newGroupId: null, results: [], answered: [] };
  return withNewItems(session, cards, verbIds, groups, opts.groupId ?? null, opts.newLimit ?? DEFAULT_NEW_LIMIT);
}

/** Thay phần bài mới (chưa trả lời) bằng các từ của nhóm khác. */
export function withNewItems(
  session: Session,
  cards: Cards,
  verbIds: string[],
  groups: VerbGroup[],
  groupId: NewGroupId | null,
  newLimit: number = DEFAULT_NEW_LIMIT,
): Session {
  const ids = new Set(verbIds);
  const kept = session.queue.filter((it, i) => it.kind !== 'new' || i < session.pos);
  const alreadyNew = new Set(kept.filter((it) => it.kind === 'new').map((it) => it.verbId));
  const group = pickNewGroup(cards, session.mode, groups, ids, groupId);
  const limit = group?.id === ALL_GROUP ? Infinity : Math.max(0, newLimit - alreadyNew.size);
  const fresh = group
    ? unseenInGroup(cards, session.mode, group, ids)
        .filter((id) => !alreadyNew.has(id))
        .slice(0, limit)
        .map<SessionItem>((id) => ({ uid: `new:${id}`, verbId: id, kind: 'new', rot: seedRot(id) }))
    : [];
  // Bài đến hạn và lượt thử lại luôn đứng trước bài mới.
  const before = kept.slice(session.pos);
  const reviewRest = before.filter((it) => it.kind !== 'new');
  const newRest = before.filter((it) => it.kind === 'new');
  return {
    ...session,
    newGroupId: fresh.length > 0 || newRest.length > 0 ? (group?.id ?? session.newGroupId) : null,
    queue: [...kept.slice(0, session.pos), ...reviewRest, ...newRest, ...fresh],
  };
}

export function currentItem(session: Session): SessionItem | undefined {
  return session.queue[session.pos];
}

export function isFinished(session: Session): boolean {
  return session.pos >= session.queue.length;
}

export function remainingDue(session: Session): number {
  return session.queue.slice(session.pos).filter((it) => it.kind !== 'new').length;
}

/**
 * Ghi kết quả cho mục hiện tại: cập nhật thẻ và (nếu sai) đưa lượt thử lại về cuối hàng đợi.
 * Không chuyển sang mục kế tiếp; gọi `advance` khi người học bấm Tiếp.
 */
export function recordAnswer(
  session: Session,
  cards: Cards,
  grade: Grade,
  elapsedMs = 0,
): { session: Session; cards: Cards; recorded: boolean } {
  const item = currentItem(session);
  if (!item || session.answered.includes(item.uid)) return { session, cards, recorded: false };
  const key = cardKey(item.verbId, session.mode);
  const next = applyGrade(cards[key], grade, session.date, item.rot, elapsedMs);
  const queue = session.queue.slice();
  if (grade === 'again') {
    const n = queue.filter((q) => q.verbId === item.verbId).length;
    queue.push({ uid: `retry:${item.verbId}:${n}`, verbId: item.verbId, kind: 'retry', rot: item.rot });
  }
  return {
    session: {
      ...session,
      queue: reorderRetryBeforeNew(queue, session.pos + 1),
      results: [...session.results, { verbId: item.verbId, kind: item.kind, grade }],
      answered: [...session.answered, item.uid],
    },
    cards: { ...cards, [key]: next },
    recorded: true,
  };
}

/**
 * Lượt thử lại của bài đến hạn phải xong trước khi giới thiệu từ mới; lượt thử lại của từ mới
 * đi cuối hàng đợi. Giữ nguyên thứ tự tương đối trong từng phần.
 */
function reorderRetryBeforeNew(queue: SessionItem[], from: number): SessionItem[] {
  const head = queue.slice(0, from);
  const rest = queue.slice(from);
  const newIds = new Set(queue.filter((q) => q.kind === 'new').map((q) => q.verbId));
  const reviewPart = rest.filter((q) => q.kind === 'due' || (q.kind === 'retry' && !newIds.has(q.verbId)));
  const newPart = rest.filter((q) => !reviewPart.includes(q));
  return [...head, ...reviewPart, ...newPart];
}

export function advance(session: Session): Session {
  return { ...session, pos: Math.min(session.pos + 1, session.queue.length) };
}

export interface SessionSummary {
  total: number;
  correct: number;
  wrong: number;
  hard: number;
  newCount: number;
}

export function summarize(session: Session): SessionSummary {
  const r = session.results;
  return {
    total: r.length,
    correct: r.filter((x) => x.grade === 'good').length,
    hard: r.filter((x) => x.grade === 'hard').length,
    wrong: r.filter((x) => x.grade === 'again').length,
    newCount: new Set(r.filter((x) => x.kind === 'new').map((x) => x.verbId)).size,
  };
}
