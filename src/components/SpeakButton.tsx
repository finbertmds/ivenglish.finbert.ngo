import { useState } from 'react';
import type { Form } from '../types';
import { FORM_LABEL } from '../types';
import { playForm } from '../lib/speech';
import { Btn } from './Btn';

interface Props {
  verbId: string;
  form: Form;
  word: string;
  hotkey?: string;
}

/** Nút nghe riêng cho một dạng (một biến thể). */
export function SpeakButton({ verbId, form, word, hotkey }: Props) {
  const [state, setState] = useState<'idle' | 'playing' | 'failed'>('idle');
  const play = async () => {
    setState('playing');
    const res = await playForm(verbId, form, word);
    setState(res === 'failed' ? 'failed' : 'idle');
  };
  return (
    <Btn
      hotkey={hotkey}
      focusOnHotkey={false}
      className={`speak ${state}`}
      onClick={play}
      aria-label={`Nghe ${FORM_LABEL[form]}: ${word}`}
      title={state === 'failed' ? 'Không phát được trên thiết bị này' : `Nghe ${FORM_LABEL[form]}: ${word}`}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
        <path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      {state === 'failed' && <span className="speak-fail">Không phát được</span>}
    </Btn>
  );
}
