import type { Mode } from './types';

export const MODE_INFO: Record<Mode, { name: string; desc: string }> = {
  flashcard: { name: 'Flashcard', desc: 'Nhớ ba dạng rồi lật thẻ, tự đánh giá Quên / Khó / Nhớ.' },
  cloze: { name: 'Điền câu', desc: 'Điền dạng đúng vào chỗ trống trong câu tiếng Anh.' },
  typing: { name: 'Gõ hai dạng', desc: 'Cho sẵn một dạng, gõ hai dạng còn lại.' },
};
