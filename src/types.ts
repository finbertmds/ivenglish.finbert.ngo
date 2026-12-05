// Hợp đồng dữ liệu dùng chung giữa dữ liệu, logic và giao diện.

export type Form = 'v1' | 'v2' | 'v3';
export const FORMS: Form[] = ['v1', 'v2', 'v3'];
export const FORM_LABEL: Record<Form, string> = { v1: 'V1', v2: 'V2', v3: 'V3' };

export type Mode = 'flashcard' | 'cloze' | 'typing';
export const MODES: Mode[] = ['flashcard', 'cloze', 'typing'];

/** Một động từ đọc từ irregular-verbs.csv. Mỗi dạng có thể có nhiều biến thể hợp lệ. */
export interface Verb {
  id: string;
  v1: string[];
  v2: string[];
  v3: string[];
  meaning: string;
}

/** Câu mẫu: một chỗ trống `___`, đáp án đúng theo ngữ cảnh của câu. */
export interface Sentence {
  verbId: string;
  form: Form;
  /** Câu tiếng Anh có đúng một chỗ trống `___`. */
  text: string;
  /** Các đáp án được chấp nhận trong câu này (đã viết thường). */
  answers: string[];
  /** Bản dịch tiếng Việt của câu hoàn chỉnh. */
  translation: string;
  /** Giải thích ngắn bằng tiếng Việt về dấu hiệu ngữ pháp. */
  explanation: string;
}

export type GroupId = 'same3' | 'v2eqv3' | 'v1eqv3' | 'iau' | 'en' | 'special';

/** Lựa chọn nhóm cho từ mới: một trong sáu nhóm, hoặc 'all' = mọi động từ còn lại. */
export const ALL_GROUP = 'all' as const;
export type NewGroupId = GroupId | typeof ALL_GROUP;

export interface VerbGroup {
  id: GroupId;
  name: string;
  rule: string;
  examples: [string, string];
  exception: string;
  tip: string;
  members: string[];
}

/** IPA cho từng dạng, theo cùng thứ tự biến thể với Verb. */
export type VerbIpa = Record<Form, string[]>;
