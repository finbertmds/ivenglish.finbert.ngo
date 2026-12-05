import { Btn } from './Btn';
import { GroupSelect, groupName } from './GroupSelect';
import { MODE_INFO } from '../labels';
import { ALL_GROUP, MODES, type Mode, type NewGroupId } from '../types';

export interface ModeStats {
  due: number;
  newGroupId: NewGroupId | null;
  newCount: number;
  remainingByGroup: Record<NewGroupId, number>;
}

interface Props {
  mode: Mode;
  stats: Record<Mode, ModeStats>;
  preferredGroup: NewGroupId | undefined;
  newLimit: number;
  learnedCount: number;
  totalVerbs: number;
  onMode: (m: Mode) => void;
  onGroup: (g: NewGroupId) => void;
  onNewLimit: (n: number) => void;
  onStart: () => void;
  onReset: () => void;
}

export function Today(p: Props) {
  const s = p.stats[p.mode];
  const nothing = s.due === 0 && s.newCount === 0;
  const isAll = s.newGroupId === ALL_GROUP;
  return (
    <main className="today" id="main-content">
      <div className="mode-tabs" role="group" aria-label="Chế độ học">
        {MODES.map((m, i) => {
          const st = p.stats[m];
          return (
            <Btn
              key={m}
              hotkey={String(i + 1)}
              hideKbd
              aria-pressed={p.mode === m}
              className={`mode-tab${p.mode === m ? ' active' : ''}`}
              onClick={() => p.onMode(m)}
            >
              <span className="mode-name">
                {MODE_INFO[m].name} <kbd>{i + 1}</kbd>
              </span>
              <span className="mode-count">
                {st.due} đến hạn · {st.newCount} mới
              </span>
            </Btn>
          );
        })}
      </div>

      <section className="card plan" aria-live="polite">
        <p className="muted">{MODE_INFO[p.mode].desc}</p>
        <div className="stat-row">
          <div className="stat">
            <span className="stat-num">{s.due}</span>
            <span className="stat-label">bài đến hạn</span>
          </div>
          <div className="stat">
            <span className="stat-num">{s.newCount}</span>
            <span className="stat-label">từ mới</span>
          </div>
        </div>
        <p>
          {s.due > 0 && <>Ôn hết {s.due} bài đến hạn (trộn nhóm) trước. </>}
          {s.newCount > 0 ? (
            isAll ? (
              <>
                {s.due > 0 ? 'Sau đó luyện' : 'Luyện'} toàn bộ {s.newCount} động từ còn lại (không giới hạn số từ mới).
              </>
            ) : (
              <>
                {s.due > 0 ? 'Sau đó học' : 'Học'} {s.newCount} từ mới nhóm <strong>{groupName(s.newGroupId)}</strong>.
              </>
            )
          ) : s.due > 0 ? (
            'Không còn từ mới trong chế độ này.'
          ) : (
            'Bạn đã xong bài hôm nay trong chế độ này.'
          )}
        </p>
        <div className="settings-row">
          <GroupSelect
            value={s.newGroupId ?? p.preferredGroup ?? ''}
            remaining={s.remainingByGroup}
            onChange={p.onGroup}
          />
          <label className="select-field small">
            <span>Tối đa từ mới</span>
            <select value={p.newLimit} disabled={isAll} onChange={(e) => p.onNewLimit(Number(e.target.value))}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Btn hotkey="enter" className="btn primary wide" disabled={nothing} onClick={p.onStart}>
          {nothing ? 'Không có bài' : `Bắt đầu ${MODE_INFO[p.mode].name}`}
        </Btn>
      </section>

      <footer className="foot muted">
        <span>
          Đã gặp {p.learnedCount}/{p.totalVerbs} động từ
        </span>
        <Btn hotkey="x" className="link" onClick={p.onReset}>
          Xóa tiến độ
        </Btn>
      </footer>
    </main>
  );
}
