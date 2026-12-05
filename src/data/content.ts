import sentencesJson from './sentences.json';
import ipaJson from './ipa.json';
import type { Form, Sentence, VerbIpa } from '../types';

export const SENTENCES: Sentence[] = sentencesJson as Sentence[];
export const IPA: Record<string, VerbIpa> = ipaJson as Record<string, VerbIpa>;

const byKey = new Map(SENTENCES.map((s) => [`${s.verbId}:${s.form}`, s]));

export function sentenceFor(verbId: string, form: Form): Sentence | undefined {
  return byKey.get(`${verbId}:${form}`);
}

export function ipaFor(verbId: string, form: Form): string[] {
  return IPA[verbId]?.[form] ?? [];
}
