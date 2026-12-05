import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { VERBS, parseVerbsCsv } from '../verbs';
import { GROUPS, validateGroups } from '../groups';
import { IPA, SENTENCES, sentenceFor } from '../content';
import { AUDIO_MANIFEST as FORM_AUDIO } from '../../lib/speech';
import { gradeCloze, gradeTyping } from '../../lib/grading';
import { FORMS } from '../../types';

const ids = VERBS.map((v) => v.id);

describe('dữ liệu động từ', () => {
  it('68 ID duy nhất, đủ ba dạng và nghĩa', () => {
    expect(VERBS).toHaveLength(68);
    expect(new Set(ids).size).toBe(68);
    for (const v of VERBS) {
      for (const f of FORMS) expect(v[f].length, `${v.id} ${f}`).toBeGreaterThan(0);
      expect(v.meaning).not.toBe('');
    }
  });
  it('phân tích biến thể bằng dấu |', () => {
    const [be] = parseVerbsCsv('id,v1,v2,v3,meaning_vi\nbe,be,was|were,been,là hoặc ở\n');
    expect(be.v2).toEqual(['was', 'were']);
  });
  it('mỗi ID thuộc đúng một trong sáu nhóm', () => {
    expect(GROUPS).toHaveLength(6);
    expect(validateGroups(ids)).toEqual([]);
    expect(validateGroups([...ids, 'swear'])).toEqual(['swear thuộc 0 nhóm']);
  });
});

describe('204 câu mẫu', () => {
  it('mỗi động từ có một câu cho mỗi dạng', () => {
    expect(SENTENCES).toHaveLength(204);
    for (const id of ids) for (const f of FORMS) expect(sentenceFor(id, f), `${id} ${f}`).toBeDefined();
  });
  it('mỗi câu có một chỗ trống, đáp án hợp lệ, bản dịch và giải thích', () => {
    const byId = Object.fromEntries(VERBS.map((v) => [v.id, v]));
    for (const s of SENTENCES) {
      expect(s.text.split('___').length, s.text).toBe(2);
      expect(s.answers.length).toBeGreaterThan(0);
      for (const a of s.answers) expect(byId[s.verbId][s.form], `${s.verbId} ${s.form}`).toContain(a);
      expect(s.translation.trim()).not.toBe('');
      expect(s.explanation.trim()).not.toBe('');
    }
  });
  it('biến thể được chấm theo câu: be V2 trong câu chỉ nhận was, bài gõ nhận was hoặc were', () => {
    const s = sentenceFor('be', 'v2')!;
    expect(s.text).toBe('Last night, she ___ at home.');
    expect(gradeCloze(s, 'Was')).toBe(true);
    expect(gradeCloze(s, 'were')).toBe(false);
    const be = VERBS.find((v) => v.id === 'be')!;
    expect(gradeTyping(be, 'v1', { v2: 'were', v3: 'been' }).correct).toBe(true);
  });
});

describe('phát âm', () => {
  it('IPA cho mọi dạng và biến thể; read đọc khác nhau', () => {
    for (const v of VERBS) for (const f of FORMS) expect(IPA[v.id]?.[f]?.length, `${v.id} ${f}`).toBe(v[f].length);
    expect(IPA.read).toEqual({ v1: ['/riːd/'], v2: ['/red/'], v3: ['/red/'] });
  });
  it('manifest audio phủ mọi dạng và biến thể (chạy npm run audio nếu thiếu)', () => {
    for (const v of VERBS)
      for (const f of FORMS)
        for (const w of v[f]) expect(FORM_AUDIO[v.id]?.[f]?.[w], `${v.id} ${f} ${w}`).toBeDefined();
  });
  // Tệp audio không nằm trong git; chỉ kiểm tra khi máy đã chạy npm run audio.
  it.skipIf(!existsSync(resolve('public/audio/words')))('tệp audio local tồn tại', () => {
    for (const forms of Object.values(FORM_AUDIO))
      for (const words of Object.values(forms))
        for (const url of Object.values(words!)) expect(existsSync(resolve('public', url)), url).toBe(true);
  });
  it('read: V1 đọc khác V2/V3', () => {
    const r = FORM_AUDIO.read;
    expect(r.v1!.read).not.toBe(r.v2!.read);
    expect(r.v2!.read).toBe(r.v3!.read);
  });
});
