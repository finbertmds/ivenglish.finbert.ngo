import { Btn } from './Btn';
import { GroupSelect, ALL_GROUP_NAME } from './GroupSelect';
import { GROUPS, GROUP_BY_ID } from '../data/groups';
import { VERB_BY_ID } from '../data/verbs';
import { ALL_GROUP, type NewGroupId } from '../types';

interface Props {
  groupId: NewGroupId;
  newVerbIds: string[];
  remainingByGroup: Record<NewGroupId, number>;
  onChangeGroup: (g: NewGroupId) => void;
  onStart: () => void;
}

/** Giới thiệu quy luật trước khi học từ mới của một nhóm. */
export function Intro({ groupId, newVerbIds, remainingByGroup, onChangeGroup, onStart }: Props) {
  const words = newVerbIds.map((id) => VERB_BY_ID[id]?.v1[0] ?? id).join(', ');
  return (
    <section className="card intro" aria-labelledby="intro-title">
      <p className="prompt-label">Từ mới theo quy luật</p>
      {groupId === ALL_GROUP ? (
        <>
          <h2 id="intro-title">{ALL_GROUP_NAME}</h2>
          <p>
            Luyện toàn bộ {newVerbIds.length} động từ còn lại, lần lượt theo thứ tự các nhóm. Sau mỗi câu sẽ hiện mẹo nhớ
            của nhóm tương ứng.
          </p>
          <ul className="examples">
            {GROUPS.map((g) => (
              <li key={g.id}>{g.name}</li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <h2 id="intro-title">{GROUP_BY_ID[groupId].name}</h2>
          <p>{GROUP_BY_ID[groupId].rule}</p>
          <ul className="examples" lang="en">
            {GROUP_BY_ID[groupId].examples.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
          <p className="exception">
            <strong>Lưu ý:</strong> {GROUP_BY_ID[groupId].exception}
          </p>
        </>
      )}
      <p>
        Phiên này: <span lang="en">{words}</span>
      </p>
      <GroupSelect label="Đổi nhóm từ mới" value={groupId} remaining={remainingByGroup} onChange={onChangeGroup} />
      <div className="actions">
        <Btn hotkey="enter" className="btn primary" autoFocus onClick={onStart}>
          Bắt đầu học
        </Btn>
      </div>
    </section>
  );
}
