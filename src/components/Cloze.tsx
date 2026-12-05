import { useState } from 'react';
import { Btn } from './Btn';
import { FormsTable } from './FormsTable';
import { GroupTip, NextButton, Verdict, type ExerciseProps } from './common';
import { sentenceFor } from '../data/content';
import { fillBlank, gradeCloze } from '../lib/grading';
import { formOf } from '../lib/session';

export function Cloze({ verb, item, onGrade, onNext }: ExerciseProps) {
  const form = formOf(item);
  const sentence = sentenceFor(verb.id, form);
  const [value, setValue] = useState('');
  const [result, setResult] = useState<null | { correct: boolean; given: string }>(null);
  const [empty, setEmpty] = useState(false);

  if (!sentence) return <div className="card exercise">Thiếu câu mẫu cho {verb.id} ({form}).</div>;
  const [before, after] = sentence.text.split('___');

  const check = (giveUp = false) => {
    if (result) return;
    if (!giveUp && value.trim() === '') {
      setEmpty(true);
      return;
    }
    const correct = !giveUp && gradeCloze(sentence, value);
    setResult({ correct, given: value.trim() });
    onGrade(correct ? 'good' : 'again');
  };

  return (
    <form
      className="card exercise"
      onSubmit={(e) => {
        e.preventDefault();
        check();
      }}
    >
      <p className="prompt-label">Điền dạng đúng của động từ vào chỗ trống</p>
      <p className="sentence" lang="en">
        {before}
        {result ? (
          <mark className={result.correct ? 'ok' : 'bad'}>{sentence.answers[0]}</mark>
        ) : (
          <span className="blank" aria-label="chỗ trống">
            ____
          </span>
        )}
        {after}
      </p>
      <p className="hint">
        Gợi ý: <strong lang="en">{verb.v1.join(' / ')}</strong> — {verb.meaning}
      </p>
      {!result ? (
        <>
          <label className="field">
            <span className="sr-only">Câu trả lời</span>
            <input
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              lang="en"
              value={value}
              aria-invalid={empty || undefined}
              aria-describedby={empty ? 'cloze-empty' : undefined}
              onChange={(e) => {
                setValue(e.target.value);
                setEmpty(false);
              }}
              placeholder="Gõ từ còn thiếu"
            />
          </label>
          {empty && (
            <p id="cloze-empty" className="field-msg">
              Hãy nhập câu trả lời hoặc chọn “Không nhớ”.
            </p>
          )}
          <div className="actions">
            <Btn type="submit" hotkey="enter" className="btn primary">
              Kiểm tra
            </Btn>
            <Btn hotkey="k" className="btn ghost" onClick={() => check(true)} title="Phím K (Alt+K khi đang gõ)">
              Không nhớ
            </Btn>
          </div>
        </>
      ) : (
        <div className="feedback">
          <Verdict correct={result.correct}>
            {!result.correct && result.given && (
              <>
                {' '}
                — bạn gõ <s lang="en">{result.given}</s>
              </>
            )}
          </Verdict>
          <p>
            Đáp án: <strong lang="en">{sentence.answers.join(' / ')}</strong>
          </p>
          <p className="full-sentence" lang="en">
            {fillBlank(sentence.text, sentence.answers[0])}
          </p>
          <p className="translation">{sentence.translation}</p>
          <p className="explain">{sentence.explanation}</p>
          <GroupTip verbId={verb.id} />
          <FormsTable verb={verb} highlight={form} />
          <div className="actions">
            <NextButton onNext={onNext} />
          </div>
        </div>
      )}
    </form>
  );
}
