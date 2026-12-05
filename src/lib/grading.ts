import type { Form, Sentence, Verb } from '../types';
import { FORMS } from '../types';

/** Chuẩn hóa: Unicode NFC, chữ thường, gộp khoảng trắng, bỏ khoảng trắng đầu/cuối, đổi dấu nháy cong. */
export function normalize(input: string): string {
  return input.normalize('NFC').replace(/[‘’]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim();
}

export function matchesAny(input: string, accepted: string[]): boolean {
  const n = normalize(input);
  return n !== '' && accepted.some((a) => normalize(a) === n);
}

/** Điền câu: chỉ chấp nhận đáp án đã định cho riêng câu đó. */
export function gradeCloze(sentence: Sentence, input: string): boolean {
  return matchesAny(input, sentence.answers);
}

export interface TypingResult {
  fields: Partial<Record<Form, boolean>>;
  correct: boolean;
}

/** Gõ hai dạng: cho sẵn `given`, chấm từng ô còn lại so với mọi biến thể hợp lệ của dạng đó. */
export function gradeTyping(verb: Verb, given: Form, inputs: Partial<Record<Form, string>>): TypingResult {
  const fields: Partial<Record<Form, boolean>> = {};
  for (const f of FORMS) {
    if (f === given) continue;
    fields[f] = matchesAny(inputs[f] ?? '', verb[f]);
  }
  return { fields, correct: Object.values(fields).every(Boolean) };
}

/** Điền chỗ trống bằng đáp án để hiện câu hoàn chỉnh. */
export function fillBlank(text: string, word: string): string {
  return text.replace('___', word);
}
