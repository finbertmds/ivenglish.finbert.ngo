import { useMemo, useState } from 'react';
import { Btn } from './Btn';
import { VERB_BY_ID } from '../data/verbs';
import { groupOf } from '../data/groups';
import { MODE_INFO } from '../labels';
import { MODES, type Mode } from '../types';
import { INTERVALS } from '../lib/scheduler';
import type { Cards } from '../lib/session';
import { formatDuration, overview, verbRows, type SessionLog, type VerbModeStat, type VerbRow } from '../lib/stats';

type SortKey = 'recent' | 'wrong' | 'due' | 'az';
type ModeFilter = Mode | 'all';

interface Props {
  cards: Cards;
  history: SessionLog[];
  verbIds: string[];
  today: string;
  onBack: () => void;
}

function shortDate(d: string): string {
  const [, m, day] = d.split('-');
  return `${Number(day)}/${Number(m)}`;
}

function stepLabel(s: VerbModeStat, today: string): string {
  if (s.retry || s.step === 0) return 'Cần học lại';
  const due = s.due <= today ? 'đến hạn' : `hạn ${shortDate(s.due)}`;
  return `Mốc ${INTERVALS[s.step - 1]} ngày · ${due}`;
}

function sortRows(rows: VerbRow[], key: SortKey, mode: ModeFilter): VerbRow[] {
  const pick = (r: VerbRow) => (mode === 'all' ? r : (r.modes[mode] ?? null));
  const nextDue = (r: VerbRow) => {
    const ds = (mode === 'all' ? Object.values(r.modes) : [r.modes[mode]]).filter(Boolean).map((s) => s!.due);
    return ds.sort()[0] ?? '9999';
  };
  const out = rows.slice();
  if (key === 'az') out.sort((a, b) => a.id.localeCompare(b.id));
  if (key === 'recent') out.sort((a, b) => ((pick(b)?.last ?? '') > (pick(a)?.last ?? '') ? 1 : -1) || a.id.localeCompare(b.id));
  if (key === 'wrong') out.sort((a, b) => (pick(b)?.again ?? 0) - (pick(a)?.again ?? 0) || a.id.localeCompare(b.id));
  if (key === 'due') out.sort((a, b) => nextDue(a).localeCompare(nextDue(b)) || a.id.localeCompare(b.id));
  return out;
}

export function Progress({ cards, history, verbIds, today, onBack }: Props) {
  const [mode, setMode] = useState<ModeFilter>('all');
  const [sort, setSort] = useState<SortKey>('recent');
  const ov = useMemo(() => overview(cards, history, verbIds, today), [cards, history, verbIds, today]);
  const rows = useMemo(() => {
    const all = verbRows(cards, verbIds).filter((r) => mode === 'all' || r.modes[mode]);
    return sortRows(all, sort, mode);
  }, [cards, verbIds, mode, sort]);
  const sessions = history.slice().reverse().slice(0, 20);
  const shownModes = mode === 'all' ? MODES : [mode];

  return (
    <main id="main-content" className="progress-page">
      <header className="page-head row">
        <div>
          <h2>Tiến độ</h2>
          <p className="muted">Lưu trên trình duyệt này</p>
        </div>
        <Btn hotkey={['escape', 'b']} className="btn small" onClick={onBack} autoFocus>
          ← Luyện tập
        </Btn>
      </header>

      <section className="card" aria-labelledby="ov-title">
        <h2 id="ov-title">Tổng quan</h2>
        <div className="stat-grid">
          <div className="stat">
            <span className="stat-num">
              {ov.met}/{ov.total}
            </span>
            <span className="stat-label">động từ đã học</span>
          </div>
          <div className="stat">
            <span className="stat-num">{ov.solid}</span>
            <span className="stat-label">đã nhớ ≥ 7 ngày</span>
          </div>
          <div className="stat">
            <span className="stat-num">{ov.accuracy === null ? '–' : `${Math.round(ov.accuracy * 100)}%`}</span>
            <span className="stat-label">
              đúng ({ov.good + ov.hard}/{ov.answers} lượt)
            </span>
          </div>
          <div className="stat bad">
            <span className="stat-num">{ov.again}</span>
            <span className="stat-label">lượt quên / sai</span>
          </div>
          <div className="stat">
            <span className="stat-num small">{formatDuration(ov.totalMs)}</span>
            <span className="stat-label">tổng thời gian học</span>
          </div>
          <div className="stat">
            <span className="stat-num small">{formatDuration(ov.todayMs)}</span>
            <span className="stat-label">
              hôm nay · chuỗi {ov.streak} ngày · {ov.daysStudied} ngày đã học
            </span>
          </div>
        </div>
        <p className="muted note">Thời gian học tính từ lúc câu hỏi hiện ra đến lúc trả lời, tối đa 2 phút mỗi câu.</p>
      </section>

      <section className="card" aria-labelledby="hist-title">
        <h2 id="hist-title">Phiên gần đây</h2>
        {sessions.length === 0 ? (
          <p className="muted">Chưa có phiên nào.</p>
        ) : (
          <ul className="history">
            {sessions.map((h) => (
              <li key={h.id}>
                <span className="h-when">
                  {shortDate(h.date)}{' '}
                  {new Date(h.startedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="h-mode">{MODE_INFO[h.mode].name}</span>
                <span className="h-score">
                  {h.answers} câu · <span className="ok">✓ {h.good}</span>
                  {h.hard > 0 && <span className="warn"> · khó {h.hard}</span>} · <span className="bad">✗ {h.again}</span>
                </span>
                <span className="h-time muted">{formatDuration(h.activeMs)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" aria-labelledby="words-title">
        <h2 id="words-title">Từ đã học ({rows.length})</h2>
        <div className="settings-row">
          <label className="select-field">
            <span>Chế độ</span>
            <select value={mode} onChange={(e) => setMode(e.target.value as ModeFilter)}>
              <option value="all">Tất cả chế độ</option>
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {MODE_INFO[m].name}
                </option>
              ))}
            </select>
          </label>
          <label className="select-field">
            <span>Sắp xếp</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="recent">Học gần nhất</option>
              <option value="wrong">Sai nhiều nhất</option>
              <option value="due">Sắp đến hạn</option>
              <option value="az">A → Z</option>
            </select>
          </label>
        </div>
        {rows.length === 0 ? (
          <p className="muted">Chưa học từ nào{mode === 'all' ? '' : ' trong chế độ này'}.</p>
        ) : (
          <ul className="word-list">
            {rows.map((r) => {
              const v = VERB_BY_ID[r.id];
              const totals = mode === 'all' ? r : r.modes[mode]!;
              return (
                <li key={r.id} className="word-row">
                  <div className="w-head">
                    <span className="w-forms" lang="en">
                      {v ? [v.v1, v.v2, v.v3].map((f) => f.join('/')).join(' – ') : r.id}
                    </span>
                    <span className="w-meaning muted">
                      {v?.meaning} · {groupOf(r.id)?.name}
                    </span>
                  </div>
                  <div className="w-totals">
                    <span className="ok">✓ {totals.good + totals.hard}</span>
                    <span className="bad">✗ {totals.again}</span>
                    <span className="muted">{formatDuration(totals.timeMs)}</span>
                  </div>
                  <div className="w-modes">
                    {shownModes.map((m) => {
                      const st = r.modes[m];
                      return (
                        <span key={m} className={`w-mode${st ? '' : ' none'}${st && (st.retry || st.step === 0) ? ' bad' : ''}`}>
                          <strong>{MODE_INFO[m].name}:</strong>{' '}
                          {st ? `${stepLabel(st, today)} · ✓${st.good + st.hard} ✗${st.again}` : 'chưa học'}
                        </span>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
