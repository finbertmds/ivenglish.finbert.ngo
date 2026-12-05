import { useState } from 'react';
import { Btn } from './Btn';
import { FormsTable } from './FormsTable';
import { GroupTip, type ExerciseProps } from './common';
import type { Grade } from '../lib/scheduler';

const GRADES: { g: Grade; label: string; key: string; cls: string }[] = [
  { g: 'again', label: 'Quên', key: '1', cls: 'bad' },
  { g: 'hard', label: 'Khó', key: '2', cls: 'warn' },
  { g: 'good', label: 'Nhớ', key: '3', cls: 'ok' },
];

export function Flashcard({ verb, item, onGrade, onNext }: ExerciseProps) {
  const [flipped, setFlipped] = useState(false);
  const showWord = item.rot % 2 === 0;

  const grade = (g: Grade) => {
    onGrade(g);
    onNext();
  };

  return (
    <div className="card exercise">
      <p className="prompt-label">{showWord ? 'Nhớ ba dạng và nghĩa của:' : 'Động từ nào có nghĩa:'}</p>
      <p className={`prompt-main${showWord ? '' : ' vi'}`} lang={showWord ? 'en' : 'vi'}>
        {showWord ? verb.v1.join(' / ') : verb.meaning}
      </p>
      {!flipped ? (
        <Btn hotkey={['space', 'enter', 'l']} className="btn primary" autoFocus onClick={() => setFlipped(true)}>
          Lật thẻ
        </Btn>
      ) : (
        <div className="feedback">
          <p className="meaning">{verb.meaning}</p>
          <FormsTable verb={verb} />
          <GroupTip verbId={verb.id} />
          <div className="grade-row" role="group" aria-label="Tự đánh giá">
            {GRADES.map((x, i) => (
              <Btn key={x.g} hotkey={x.key} className={`btn grade ${x.cls}`} onClick={() => grade(x.g)} autoFocus={i === 2}>
                {x.label}
              </Btn>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
