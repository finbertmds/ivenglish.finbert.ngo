import type { Mode, NewGroupId } from '../types';
import type { SessionLog } from './stats';
import type { Cards } from './session';
import { DEFAULT_NEW_LIMIT } from './session';

export const STORAGE_KEY = 'irregular-verbs:progress';
export const STORAGE_VERSION = 1;

export interface Settings {
  newLimit: number;
  groupByMode: Partial<Record<Mode, NewGroupId>>;
  lastMode?: Mode;
}

/** Trạng thái học, tách riêng khỏi dữ liệu từ vựng. Khóa thẻ là `${verbId}::${mode}`. */
export interface ProgressData {
  version: typeof STORAGE_VERSION;
  cards: Cards;
  settings: Settings;
  /** Nhật ký phiên học (thêm sau; dữ liệu cũ không có thì coi là rỗng). */
  history: SessionLog[];
}

export type StorageStatus = 'ok' | 'unavailable' | 'reset-corrupt';

export function emptyProgress(): ProgressData {
  return { version: STORAGE_VERSION, cards: {}, settings: { newLimit: DEFAULT_NEW_LIMIT, groupByMode: {} }, history: [] };
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function getBrowserStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    const probe = `${STORAGE_KEY}:probe`;
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

/** Chuyển dữ liệu cũ sang phiên bản hiện tại. Thêm nhánh khi tăng STORAGE_VERSION. */
export function migrate(raw: unknown): ProgressData | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<ProgressData> & { version?: number };
  if (r.version !== STORAGE_VERSION || typeof r.cards !== 'object' || r.cards === null) return null;
  const base = emptyProgress();
  return {
    version: STORAGE_VERSION,
    cards: r.cards as Cards,
    settings: { ...base.settings, ...(r.settings ?? {}) },
    history: Array.isArray(r.history) ? r.history : [],
  };
}

export function loadProgress(storage: StorageLike | null): { data: ProgressData; status: StorageStatus } {
  if (!storage) return { data: emptyProgress(), status: 'unavailable' };
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (text === null) return { data: emptyProgress(), status: 'ok' };
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    const data = migrate(parsed);
    if (!data) {
      // Giữ bản sao dữ liệu không đọc được trước khi ghi đè.
      storage.setItem(`${STORAGE_KEY}:backup`, text);
      return { data: emptyProgress(), status: 'reset-corrupt' };
    }
    return { data, status: 'ok' };
  } catch {
    return { data: emptyProgress(), status: 'unavailable' };
  }
}

export function saveProgress(storage: StorageLike | null, data: ProgressData): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
