import { useEffect, useRef } from 'react';
import type { Verb } from '../types';
import type { Grade } from '../lib/scheduler';
import type { SessionItem } from '../lib/session';
import { groupOf } from '../data/groups';
import { Btn } from './Btn';

export interface ExerciseProps {
  verb: Verb;
  item: SessionItem;
  onGrade: (g: Grade) => void;
  onNext: () => void;
}

/** Mẹo nhớ theo nhóm, chỉ hiện sau khi chấm. */
export function GroupTip({ verbId }: { verbId: string }) {
  const g = groupOf(verbId);
  if (!g) return null;
  return (
    <p className="tip">
      <strong>Quy luật: {g.name}.</strong> {g.tip}
    </p>
  );
}

export function Verdict({ correct, children }: { correct: boolean; children?: React.ReactNode }) {
  return (
    <p className={`verdict ${correct ? 'ok' : 'bad'}`} role="status">
      <span aria-hidden="true">{correct ? '✓' : '✗'}</span> {correct ? 'Đúng' : 'Chưa đúng'}
      {children}
    </p>
  );
}

/** Nút Tiếp, tự nhận focus để Enter chuyển câu. */
export function NextButton({ onNext }: { onNext: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <Btn ref={ref} hotkey={['enter', 'n']} className="btn primary" onClick={onNext}>
      Tiếp
    </Btn>
  );
}
