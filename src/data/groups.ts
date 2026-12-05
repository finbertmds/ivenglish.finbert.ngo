import type { GroupId, VerbGroup } from '../types';

/** Sáu nhóm theo irregular-verb-groups.md, theo thứ tự học mặc định. */
export const GROUPS: VerbGroup[] = [
  {
    id: 'same3',
    name: 'V1 = V2 = V3',
    rule: 'Ba dạng giống nhau về chính tả.',
    examples: ['cut → cut → cut', 'put → put → put'],
    exception: 'read viết giống nhau nhưng V1 đọc /riːd/, V2 và V3 đọc /red/.',
    tip: 'Ba dạng giống hệt nhau: chỉ cần nhớ V1.',
    members: ['cut', 'put', 'set', 'hurt', 'hit', 'let', 'cost', 'shut', 'read'],
  },
  {
    id: 'v2eqv3',
    name: 'V2 = V3',
    rule: 'Ghi nhớ V2 một lần rồi dùng lại cho V3.',
    examples: ['buy → bought → bought', 'think → thought → thought'],
    exception: 'learn có hai cách viết: learned hoặc learnt cho cả V2 và V3.',
    tip: 'V2 và V3 giống nhau: nhớ V2 là có luôn V3.',
    members: [
      'buy', 'bring', 'think', 'fight', 'teach', 'catch', 'find', 'have', 'make', 'say', 'sell', 'tell', 'keep',
      'sleep', 'feel', 'leave', 'meet', 'send', 'spend', 'build', 'hear', 'lead', 'learn', 'lose', 'pay', 'sit',
    ],
  },
  {
    id: 'v1eqv3',
    name: 'V1 = V3',
    rule: 'Chỉ V2 khác hai dạng còn lại.',
    examples: ['come → came → come', 'run → ran → run'],
    exception: 'become và overcome đổi giống come: became, overcame.',
    tip: 'V3 quay về giống V1, chỉ V2 đổi nguyên âm.',
    members: ['come', 'become', 'run', 'overcome'],
  },
  {
    id: 'iau',
    name: 'Nguyên âm i → a → u',
    rule: 'Đọc liền ba dạng để nhớ nhịp i → a → u.',
    examples: ['sing → sang → sung', 'drink → drank → drunk'],
    exception: 'begin giữ phần be- và chỉ đổi nguyên âm cuối: began, begun.',
    tip: 'Nhịp i → a → u: V2 có a, V3 có u.',
    members: ['sing', 'drink', 'swim', 'begin', 'ring', 'sink', 'shrink'],
  },
  {
    id: 'en',
    name: 'V3 thường kết thúc bằng -en hoặc -n',
    rule: 'V3 thêm -en hoặc -n, thường kèm đổi nguyên âm.',
    examples: ['speak → spoke → spoken', 'know → knew → known'],
    exception: 'write, ride, forget gấp đôi phụ âm: written, ridden, forgotten.',
    tip: 'V3 kết thúc bằng -en hoặc -n.',
    members: [
      'speak', 'break', 'choose', 'steal', 'write', 'drive', 'ride', 'take', 'give', 'eat', 'see', 'fall', 'know',
      'grow', 'throw', 'fly', 'draw', 'forget',
    ],
  },
  {
    id: 'special',
    name: 'Dạng đặc biệt',
    rule: 'Học từng bộ cùng câu ngắn vì không theo mẫu chung.',
    examples: ['go → went → gone', 'do → did → done'],
    exception: 'was/were phụ thuộc chủ ngữ; got/gotten phụ thuộc ngữ cảnh và biến thể tiếng Anh.',
    tip: 'Dạng đặc biệt: học thuộc cả bộ ba.',
    members: ['be', 'go', 'do', 'get'],
  },
];

export const GROUP_BY_ID: Record<GroupId, VerbGroup> = Object.fromEntries(GROUPS.map((g) => [g.id, g])) as Record<
  GroupId,
  VerbGroup
>;

const verbToGroup = new Map<string, GroupId>();
for (const g of GROUPS) for (const id of g.members) verbToGroup.set(id, g.id);

export function groupOf(verbId: string): VerbGroup | undefined {
  const gid = verbToGroup.get(verbId);
  return gid ? GROUP_BY_ID[gid] : undefined;
}

/** Trả về danh sách lỗi; rỗng nghĩa là mỗi ID thuộc đúng một nhóm và không có ID lạ. */
export function validateGroups(verbIds: string[], groups: VerbGroup[] = GROUPS): string[] {
  const errors: string[] = [];
  const count = new Map<string, number>();
  for (const g of groups) for (const id of g.members) count.set(id, (count.get(id) ?? 0) + 1);
  const known = new Set(verbIds);
  for (const id of verbIds) {
    const c = count.get(id) ?? 0;
    if (c !== 1) errors.push(`${id} thuộc ${c} nhóm`);
  }
  for (const id of count.keys()) if (!known.has(id)) errors.push(`${id} không có trong CSV`);
  return errors;
}
