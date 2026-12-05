#!/usr/bin/env node
// Tạo audio cho mọi dạng (V1/V2/V3) và mọi biến thể trong irregular-verbs.csv.
//
//   npm run audio              chỉ tạo tệp còn thiếu hoặc đã đổi văn bản/giọng, xóa tệp không còn dùng
//   npm run audio -- --force   tạo lại toàn bộ
//   npm run audio -- --check   chỉ kiểm tra manifest và tệp có đủ không (không cần macOS)
//
// Cấu hình ở audio.config.json (giọng, tốc độ, chính tả gợi âm). Kết quả:
//   - tệp .m4a trong outDir, mỗi văn bản đọc một tệp (cut/cut/cut dùng chung một tệp);
//   - manifest JSON mà src/lib/speech.ts đọc làm FORM_AUDIO.
// Cần macOS: dùng lệnh `say` (giọng tổng hợp hệ thống) và `afconvert` để xuất AAC.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const FORCE = args.has('--force');
const CHECK = args.has('--check');
const FORMS = ['v1', 'v2', 'v3'];

const config = JSON.parse(readFileSync(join(root, 'audio.config.json'), 'utf8'));
const outDir = join(root, config.outDir);
const manifestPath = join(root, config.manifest);
const publicDir = join(root, 'public');

/** Đọc CSV giống src/data/verbs.ts: id,v1,v2,v3,meaning_vi, biến thể tách bằng `|`. */
function readVerbs() {
  const lines = readFileSync(join(root, 'docs/irregular-verbs.csv'), 'utf8')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim());
  const cols = lines[0].split(',').map((c) => c.trim());
  const at = (name) => cols.indexOf(name);
  return lines.slice(1).map((row) => {
    const c = row.split(',');
    const variants = (cell) => cell.split('|').map((s) => s.trim().toLowerCase()).filter(Boolean);
    return { id: c[at('id')].trim(), v1: variants(c[at('v1')]), v2: variants(c[at('v2')]), v3: variants(c[at('v3')]) };
  });
}

const slug = (text) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Lập kế hoạch: mỗi (id, dạng, biến thể) → văn bản đọc → tệp. */
function plan(verbs) {
  const audio = {};
  const texts = {}; // đường dẫn web → văn bản đọc
  for (const v of verbs) {
    for (const f of FORMS) {
      for (const word of v[f]) {
        const text = config.speakAs?.[v.id]?.[f] ?? word;
        const url = relative(publicDir, join(outDir, `${slug(text)}.m4a`)).split('\\').join('/');
        texts[url] = text;
        ((audio[v.id] ??= {})[f] ??= {})[word] = url;
      }
    }
  }
  return { audio, texts };
}

const generator = { voice: config.voice, rate: config.rate, bitrate: config.bitrate };
const verbs = readVerbs();
const { audio, texts } = plan(verbs);
const old = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null;

if (CHECK) {
  const missing = Object.keys(texts).filter((url) => !existsSync(join(publicDir, url)));
  const stale = JSON.stringify(old?.audio) !== JSON.stringify(audio) || JSON.stringify(old?.texts) !== JSON.stringify(texts);
  if (missing.length || stale) {
    if (stale) console.error('Manifest chưa khớp CSV/cấu hình.');
    if (missing.length) console.error(`Thiếu ${missing.length} tệp: ${missing.slice(0, 10).join(', ')}`);
    console.error('Chạy: npm run audio');
    process.exit(1);
  }
  console.log(`Đủ audio cho ${verbs.length} động từ (${Object.keys(texts).length} tệp).`);
  process.exit(0);
}

if (process.platform !== 'darwin') {
  console.error('Cần macOS (lệnh say và afconvert) để tạo audio. Dùng --check để chỉ kiểm tra.');
  process.exit(1);
}
const voices = execFileSync('say', ['-v', '?'], { encoding: 'utf8' });
if (!voices.split('\n').some((l) => l.startsWith(`${config.voice} `))) {
  console.error(`Không có giọng "${config.voice}". Xem danh sách: say -v '?'`);
  process.exit(1);
}

const sameGenerator = JSON.stringify(old?.generator) === JSON.stringify(generator);
mkdirSync(outDir, { recursive: true });
let made = 0;
for (const [url, text] of Object.entries(texts)) {
  const file = join(publicDir, url);
  const upToDate = !FORCE && sameGenerator && old?.texts?.[url] === text && existsSync(file);
  if (upToDate) continue;
  const aiff = file.replace(/\.m4a$/, '.aiff');
  execFileSync('say', ['-v', config.voice, '-r', String(config.rate), '-o', aiff, text]);
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', String(config.bitrate), aiff, file]);
  rmSync(aiff);
  made++;
  console.log(`  + ${url}  ←  "${text}"`);
}

// Xóa tệp không còn được dùng (ví dụ khi đổi chính tả gợi âm hoặc bỏ từ).
const used = new Set(Object.keys(texts).map((u) => join(publicDir, u)));
let removed = 0;
for (const name of readdirSync(outDir)) {
  const file = join(outDir, name);
  if (!used.has(file)) {
    rmSync(file);
    removed++;
    console.log(`  - ${relative(root, file)}`);
  }
}

mkdirSync(dirname(manifestPath), { recursive: true });
writeFileSync(manifestPath, `${JSON.stringify({ generator, audio, texts }, null, 2)}\n`);
console.log(
  `Xong: ${verbs.length} động từ, ${Object.keys(texts).length} tệp (tạo ${made}, xóa ${removed}). Manifest: ${config.manifest}`,
);
