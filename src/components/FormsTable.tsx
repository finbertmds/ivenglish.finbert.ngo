import type { Form, Verb } from '../types';
import { FORMS, FORM_LABEL } from '../types';
import { ipaFor } from '../data/content';
import { SpeakButton } from './SpeakButton';

/** Phím nghe: Q/W/E cho biến thể đầu của V1/V2/V3, A/S/D cho biến thể thứ hai. */
const SPEAK_KEYS: Record<Form, string>[] = [
  { v1: 'q', v2: 'w', v3: 'e' },
  { v1: 'a', v2: 's', v3: 'd' },
];

interface Props {
  verb: Verb;
  highlight?: Form;
}

/** Ba dạng của động từ, mỗi biến thể có IPA và nút nghe riêng. */
export function FormsTable({ verb, highlight }: Props) {
  return (
    <dl className="forms">
      {FORMS.map((f) => {
        const ipa = ipaFor(verb.id, f);
        return (
          <div key={f} className={`form-row${highlight === f ? ' hl' : ''}`}>
            <dt>{FORM_LABEL[f]}</dt>
            <dd>
              {verb[f].map((w, i) => (
                <span key={w} className="variant">
                  <span className="word" lang="en">{w}</span>
                  {ipa[i] && <span className="ipa">{ipa[i]}</span>}
                  <SpeakButton verbId={verb.id} form={f} word={w} hotkey={SPEAK_KEYS[i]?.[f]} />
                </span>
              ))}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
