import csvText from '../../docs/irregular-verbs.csv?raw';
import type { Verb } from '../types';

/** Phân tích CSV (id,v1,v2,v3,meaning_vi). Dấu `|` tách các biến thể trong một ô. */
export function parseVerbsCsv(text: string): Verb[] {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  const [header, ...rows] = lines;
  const cols = header.split(',').map((c) => c.trim());
  const idx = (name: string) => {
    const i = cols.indexOf(name);
    if (i < 0) throw new Error(`CSV thiếu cột ${name}`);
    return i;
  };
  const [iId, i1, i2, i3, iM] = ['id', 'v1', 'v2', 'v3', 'meaning_vi'].map(idx);
  const variants = (cell: string) => cell.split('|').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return rows.map((row) => {
    const c = row.split(',');
    // Nghĩa tiếng Việt là cột cuối và có thể chứa dấu phẩy.
    const meaning = c.slice(iM).join(',').trim();
    return { id: c[iId].trim(), v1: variants(c[i1]), v2: variants(c[i2]), v3: variants(c[i3]), meaning };
  });
}

export const VERBS: Verb[] = parseVerbsCsv(csvText);
export const VERB_BY_ID: Record<string, Verb> = Object.fromEntries(VERBS.map((v) => [v.id, v]));
