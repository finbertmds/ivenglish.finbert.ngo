import type { Form } from '../types';
import manifest from '../data/audio-manifest.json';
import audioConfig from '../../audio.config.json';

/**
 * Audio tạo sẵn cho mọi dạng và biến thể: FORM_AUDIO[id][dạng][từ] = đường dẫn trong public/.
 * Sinh bởi scripts/generate-audio.mjs (npm run audio) từ irregular-verbs.csv và audio.config.json.
 */
type AudioMap = Record<string, Partial<Record<Form, Record<string, string>>>>;

/**
 * Chỉ dùng audio tạo sẵn khi chạy local (dev/test) hoặc khi build với VITE_INCLUDE_AUDIO=1.
 * Bản build mặc định không chứa public/audio/words nên dùng Speech Synthesis của trình duyệt.
 */
export const AUDIO_ENABLED = import.meta.env.DEV || import.meta.env.VITE_INCLUDE_AUDIO === '1';

/** Manifest đầy đủ (luôn có trong repo), dùng cho kiểm thử độ phủ. */
export const AUDIO_MANIFEST = manifest.audio as AudioMap;

export const FORM_AUDIO: AudioMap = AUDIO_ENABLED ? AUDIO_MANIFEST : {};

/** Chính tả gợi âm (từ audio.config.json) cho Speech Synthesis khi không phát được audio tạo sẵn. */
export const SPEAK_AS = audioConfig.speakAs as unknown as Record<string, Partial<Record<Form, string>>>;

export type SpeechSupport = 'ok' | 'no-english-voice' | 'unsupported';

function synth(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
}

export function englishVoices(): SpeechSynthesisVoice[] {
  const s = synth();
  if (!s) return [];
  return s.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
}

export function speechSupport(): SpeechSupport {
  const s = synth();
  if (!s) return 'unsupported';
  // Một số trình duyệt nạp danh sách giọng chậm; danh sách rỗng chưa chắc là không có giọng.
  const voices = s.getVoices();
  if (voices.length === 0) return 'ok';
  return englishVoices().length > 0 ? 'ok' : 'no-english-voice';
}

export function onVoicesChanged(cb: () => void): () => void {
  const s = synth();
  if (!s) return () => {};
  s.addEventListener('voiceschanged', cb);
  return () => s.removeEventListener('voiceschanged', cb);
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = englishVoices();
  return (
    voices.find((v) => v.lang === 'en-US' && v.localService) ??
    voices.find((v) => v.lang === 'en-US') ??
    voices.find((v) => v.lang === 'en-GB') ??
    voices[0]
  );
}

export function speakText(text: string): Promise<boolean> {
  const s = synth();
  if (!s) return Promise.resolve(false);
  return new Promise((resolve) => {
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    const voice = pickVoice();
    if (voice) u.voice = voice;
    u.rate = 0.9;
    u.onend = () => resolve(true);
    u.onerror = () => resolve(false);
    s.speak(u);
  });
}

function playUrl(url: string): Promise<boolean> {
  try {
    const audio = new Audio(url);
    return audio.play().then(
      () => new Promise<boolean>((resolve) => {
        audio.onended = () => resolve(true);
        audio.onerror = () => resolve(false);
      }),
      () => false,
    );
  } catch {
    return Promise.resolve(false);
  }
}

export type PlaySource = 'audio' | 'speech' | 'failed';

/** Phát một dạng: ưu tiên audio riêng, rồi Speech Synthesis với chính tả gợi âm. */
export async function playForm(verbId: string, form: Form, word: string): Promise<PlaySource> {
  const url = FORM_AUDIO[verbId]?.[form]?.[word];
  if (url) {
    synth()?.cancel();
    if (await playUrl(url)) return 'audio';
  }
  const text = SPEAK_AS[verbId]?.[form] ?? word;
  return (await speakText(text)) ? 'speech' : 'failed';
}
