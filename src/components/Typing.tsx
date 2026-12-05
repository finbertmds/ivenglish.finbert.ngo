import { useState } from 'react';
import { Btn } from './Btn';
import { FormsTable } from './FormsTable';
import { GroupTip, NextButton, Verdict, type ExerciseProps } from './common';
import { FORMS, FORM_LABEL, type Form } from '../types';
import { gradeTyping, type TypingResult } from '../lib/grading';
import { formOf } from '../lib/session';

export function Typing({ verb, item, onGrade, onNext }: ExerciseProps) {
  const given = formOf(item);
  const asked = FORMS.filter((f) => f !== given);
  const [inputs, setInputs] = useState<Partial<Record<Form, string>>>({});
  const [result, setResult] = useState<TypingResult | null>(null);
  const [empty, setEmpty] = useState(false);

  const check = (giveUp = false) => {
    if (result) return;
    if (!giveUp && asked.some((f) => !(inputs[f] ?? '').trim())) {
      setEmpty(true);
      return;
    }
    const r = gradeTyping(verb, given, giveUp ? {} : inputs);
    setResult(r);
    onGrade(r.correct ? 'good' : 'again');
  };

  return (
    <form
      className="card exercise"
      onSubmit={(e) => {
        e.preventDefault();
        check();
      }}
    >
      <p className="prompt-label">Gõ hai dạng còn lại — {verb.meaning}</p>
      <p className="given">
        <span className="badge">{FORM_LABEL[given]}</span>
        <span className="prompt-main" lang="en">
          {verb[given].join(' / ')}
        </span>
      </p>
      <div className="typing-fields">
        {asked.map((f, i) => {
          const ok = result?.fields[f];
          return (
            <label key={f} className={`field${result ? (ok ? ' ok' : ' bad') : ''}`}>
              <span className="field-label">{FORM_LABEL[f]}</span>
              <input
                autoFocus={i === 0}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                lang="en"
                readOnly={!!result}
                value={inputs[f] ?? ''}
                aria-invalid={result ? !ok : undefined}
                onChange={(e) => {
                  setInputs({ ...inputs, [f]: e.target.value });
                  setEmpty(false);
                }}
                placeholder={`Dạng ${FORM_LABEL[f]}`}
              />
              {result && (
                <span className={`field-result ${ok ? 'ok' : 'bad'}`}>
                  {ok ? '✓ Đúng' : `✗ Sai — đáp án: ${verb[f].join(' / ')}`}
                </span>
              )}
            </label>
          );
        })}
      </div>
      {!result ? (
        <>
          {empty && <p className="field-msg">Hãy điền cả hai ô hoặc chọn “Không nhớ”.</p>}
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
          <Verdict correct={result.correct}>{!result.correct && ' — cần đúng cả hai ô'}</Verdict>
          <FormsTable verb={verb} />
          <GroupTip verbId={verb.id} />
          <div className="actions">
            <NextButton onNext={onNext} />
          </div>
        </div>
      )}
    </form>
  );
}
