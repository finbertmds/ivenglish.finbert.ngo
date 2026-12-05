import { useEffect, useRef, useState } from 'react';
import { Btn } from './Btn';
import { Flashcard } from './Flashcard';
import { Cloze } from './Cloze';
import { Typing } from './Typing';
import { Intro } from './Intro';
import { VERB_BY_ID } from '../data/verbs';
import { MODE_INFO } from '../labels';
import type { NewGroupId } from '../types';
import type { Grade } from '../lib/scheduler';
import { currentItem, remainingDue, type Session } from '../lib/session';

interface Props {
  session: Session;
  remainingByGroup: Record<NewGroupId, number>;
  onGrade: (g: Grade, elapsedMs: number) => void;
  onNext: () => void;
  onChangeGroup: (g: NewGroupId) => void;
  onExit: () => void;
}

export function SessionView({ session, remainingByGroup, onGrade, onNext, onChangeGroup, onExit }: Props) {
  const [introDone, setIntroDone] = useState(false);
  const item = currentItem(session);
  const startedNew = session.results.some((r) => r.kind === 'new');
  const showIntro = !!item && item.kind === 'new' && !startedNew && !introDone && !!session.newGroupId;

  // Thời điểm câu hỏi hiện ra, để tính thời gian trả lời.
  const shownAt = useRef(Date.now());
  useEffect(() => {
    shownAt.current = Date.now();
  }, [item?.uid, showIntro]);

  if (!item) return null;
  const verb = VERB_BY_ID[item.verbId];
  const left = session.queue.length - session.pos;
  const phase = item.kind === 'new' ? 'Từ mới' : item.kind === 'retry' ? 'Thử lại' : 'Ôn bài đến hạn';
  const pct = Math.round((session.pos / session.queue.length) * 100);
  const Exercise = session.mode === 'flashcard' ? Flashcard : session.mode === 'cloze' ? Cloze : Typing;

  return (
    <main id="main-content" className="session">
      <header className="session-head">
        <Btn hotkey="escape" className="btn ghost small" onClick={onExit} aria-label="Thoát phiên, về trang luyện tập">
          ← Thoát
        </Btn>
        <div className="session-meta">
          <span>
            {MODE_INFO[session.mode].name} · {phase}
          </span>
          <span className="muted">
            Còn {left} · {remainingDue(session)} ôn · đã làm {session.results.length}
          </span>
        </div>
      </header>
      <div
        className="progress"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Tiến độ phiên"
      >
        <div style={{ width: `${pct}%` }} />
      </div>
      {showIntro ? (
        <Intro
          groupId={session.newGroupId!}
          newVerbIds={session.queue.filter((q) => q.kind === 'new').map((q) => q.verbId)}
          remainingByGroup={remainingByGroup}
          onChangeGroup={onChangeGroup}
          onStart={() => setIntroDone(true)}
        />
      ) : verb ? (
        <Exercise
          key={item.uid}
          verb={verb}
          item={item}
          onGrade={(g) => onGrade(g, Date.now() - shownAt.current)}
          onNext={onNext}
        />
      ) : null}
    </main>
  );
}
