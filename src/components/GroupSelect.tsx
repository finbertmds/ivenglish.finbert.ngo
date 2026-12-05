import { GROUPS } from '../data/groups';
import { ALL_GROUP, type NewGroupId } from '../types';

export const ALL_GROUP_NAME = 'Tất cả động từ còn lại';

export function groupName(id: NewGroupId | null | undefined): string {
  if (id === ALL_GROUP) return ALL_GROUP_NAME;
  return GROUPS.find((g) => g.id === id)?.name ?? '';
}

interface Props {
  value: NewGroupId | '';
  remaining: Record<NewGroupId, number>;
  onChange: (g: NewGroupId) => void;
  label?: string;
}

/** Ô chọn nhóm từ mới: sáu nhóm và lựa chọn "Tất cả động từ còn lại". */
export function GroupSelect({ value, remaining, onChange, label = 'Nhóm từ mới' }: Props) {
  return (
    <label className="select-field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as NewGroupId)}>
        {GROUPS.map((g) => (
          <option key={g.id} value={g.id} disabled={remaining[g.id] === 0}>
            {g.name} (còn {remaining[g.id]})
          </option>
        ))}
        <option value={ALL_GROUP} disabled={remaining[ALL_GROUP] === 0}>
          {ALL_GROUP_NAME} (còn {remaining[ALL_GROUP]})
        </option>
      </select>
    </label>
  );
}
