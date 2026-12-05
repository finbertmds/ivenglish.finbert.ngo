import { ipaFor, sentenceFor } from '../data/content';
import { GROUPS, groupOf } from '../data/groups';
import { VERBS } from '../data/verbs';
import { FORMS, type Verb, type VerbGroup } from '../types';

// Publish only entries with complete pronunciation and three explained examples.
export const LEARNING_VERBS = VERBS.filter((verb) => FORMS.every((form) => {
  const sentence = sentenceFor(verb.id, form);
  return ipaFor(verb.id, form).length > 0 && sentence?.answers.length && sentence.translation && sentence.explanation;
}));

export const verbPath = (id: string) => `/verbs/${id}/`;
export const patternPath = (id: string) => `/patterns/${id}/`;
export const LEARNING_PATHS = ['/', '/verbs/', '/patterns/', ...LEARNING_VERBS.map((v) => verbPath(v.id)), ...GROUPS.map((g) => patternPath(g.id))];

export function normalizePath(path: string): string {
  const clean = path.split(/[?#]/)[0];
  return clean === '/' ? '/' : `${clean.replace(/\/$/, '')}/`;
}

export interface LearningMeta {
  title: string;
  description: string;
  kind: 'home' | 'verbs' | 'patterns' | 'verb' | 'pattern' | 'not-found';
  verb?: Verb;
  group?: VerbGroup;
  breadcrumbs: { name: string; path: string }[];
}

export function pageMeta(input: string): LearningMeta {
  const path = normalizePath(input);
  const home = { name: 'Trang chủ', path: '/' };
  const verbs = { name: 'Bảng động từ', path: '/verbs/' };
  const patterns = { name: 'Nhóm động từ', path: '/patterns/' };
  if (path === '/') return {
    title: 'Động từ bất quy tắc: bảng V1 V2 V3 và luyện tập',
    description: `Tra cứu ${LEARNING_VERBS.length} động từ bất quy tắc với nghĩa tiếng Việt, IPA, ví dụ và 6 nhóm ghi nhớ. Luyện flashcard, điền từ và gõ đáp án theo tiến độ.`,
    kind: 'home', breadcrumbs: [home],
  };
  if (path === '/verbs/') return {
    title: `Bảng ${LEARNING_VERBS.length} động từ bất quy tắc V1 V2 V3`,
    description: 'Tra cứu các dạng nguyên mẫu, quá khứ và quá khứ phân từ cùng nghĩa tiếng Việt. Mở từng động từ để xem IPA, câu ví dụ và cách dùng.',
    kind: 'verbs', breadcrumbs: [home, verbs],
  };
  if (path === '/patterns/') return {
    title: '6 nhóm động từ bất quy tắc và cách ghi nhớ',
    description: 'Học động từ theo 6 nhóm: ba dạng giống nhau, V2 = V3, V1 = V3, i–a–u, đuôi -en/-n và dạng đặc biệt. Xem bảng từ và ngoại lệ từng nhóm.',
    kind: 'patterns', breadcrumbs: [home, patterns],
  };
  const verb = LEARNING_VERBS.find((v) => verbPath(v.id) === path);
  if (verb) return {
    title: `${verb.id}: ${verb.v2.join('/')} – ${verb.v3.join('/')} | V1 V2 V3`,
    description: `${verb.id} nghĩa là “${verb.meaning}”. V2: ${verb.v2.join(' / ')}; V3: ${verb.v3.join(' / ')}. Xem phiên âm IPA, 3 câu ví dụ có bản dịch và cách ghi nhớ.`,
    kind: 'verb', verb, group: groupOf(verb.id), breadcrumbs: [home, verbs, { name: verb.id, path }],
  };
  const group = GROUPS.find((g) => patternPath(g.id) === path);
  if (group) return {
    title: `${group.name}: bảng từ, ví dụ và cách nhớ`,
    description: `${group.rule} Tra cứu ${group.members.length} động từ trong nhóm, xem các dạng V1 V2 V3, ví dụ và lưu ý: ${group.examples.join('; ')}.`,
    kind: 'pattern', group, breadcrumbs: [home, patterns, { name: group.name, path }],
  };
  return { title: 'Không tìm thấy trang', description: 'Trang học này không tồn tại. Trở về bảng động từ bất quy tắc hoặc chọn một nhóm để tiếp tục học.', kind: 'not-found', breadcrumbs: [home] };
}

export const VERB_NOTES: Record<string, string> = {
  read: 'Read giữ nguyên chính tả ở cả ba dạng nhưng đổi cách đọc: V1 /riːd/, V2 và V3 /red/. Hãy dựa vào ngữ cảnh thời gian và trợ động từ để chọn cách phát âm.',
  be: 'V2 của be có hai dạng: was với I/he/she/it và were với you/we/they trong câu quá khứ đơn thông thường. V3 là been; sau have/has/had không dùng was hoặc were.',
  get: 'Got và gotten đều có trong dữ liệu. Got thường dùng trong tiếng Anh Anh; gotten thường gặp trong tiếng Anh Mỹ khi diễn tả việc nhận được hoặc trở nên. Không thay thế máy móc trong mọi cụm từ.',
  learn: 'Learned và learnt là hai biến thể hợp lệ cho cả V2 lẫn V3. Learned thường gặp trong tiếng Anh Mỹ; learnt cũng được dùng trong tiếng Anh Anh. Chọn một biến thể nhất quán khi viết.',
};
