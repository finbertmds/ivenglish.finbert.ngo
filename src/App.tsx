import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Today, type ModeStats } from './components/Today';
import { GROUPS } from './data/groups';
import { VERBS } from './data/verbs';
import { today } from './lib/date';
import type { Grade } from './lib/scheduler';
import {
  advance,
  allGroup,
  buildSession,
  dueVerbIds,
  isFinished,
  pickNewGroup,
  recordAnswer,
  summarize,
  unseenInGroup,
  withNewItems,
  type Cards,
  type Session,
} from './lib/session';
import {
  emptyProgress,
  getBrowserStorage,
  loadProgress,
  saveProgress,
  type ProgressData,
  type StorageStatus,
} from './lib/storage';
import { logAnswer } from './lib/stats';
import { onVoicesChanged, speechSupport, type SpeechSupport } from './lib/speech';
import { PROGRESS_HASH } from './seo/SiteNav';
import { ALL_GROUP, MODES, type Mode, type NewGroupId } from './types';

const SessionView = lazy(() => import('./components/SessionView').then((m) => ({ default: m.SessionView })));
const Summary = lazy(() => import('./components/Summary').then((m) => ({ default: m.Summary })));
const Progress = lazy(() => import('./components/Progress').then((m) => ({ default: m.Progress })));

const VERB_IDS = VERBS.map((v) => v.id);
const VERB_SET = new Set(VERB_IDS);
const storage = getBrowserStorage();
const initial = loadProgress(storage);

interface SessionMeta {
  id: string;
  startedAt: number;
}
type Screen =
  | { name: 'today' }
  | { name: 'progress' }
  | { name: 'session'; session: Session; meta: SessionMeta }
  | { name: 'summary'; session: Session; meta: SessionMeta };

const ALL = allGroup(GROUPS, VERB_SET);

function remainingByGroup(cards: Cards, mode: Mode): Record<NewGroupId, number> {
  const out = Object.fromEntries(GROUPS.map((g) => [g.id, unseenInGroup(cards, mode, g, VERB_SET).length])) as Record<
    NewGroupId,
    number
  >;
  out[ALL_GROUP] = unseenInGroup(cards, mode, ALL, VERB_SET).length;
  return out;
}

export default function App() {
  const [clientReady, setClientReady] = useState(false);
  const [progress, setProgress] = useState<ProgressData>(initial.data);
  const [storageStatus, setStorageStatus] = useState<StorageStatus>(initial.status);
  const [screen, setScreen] = useState<Screen>({ name: 'today' });
  const mode: Mode = progress.settings.lastMode ?? 'flashcard';
  const setMode = (m: Mode) => setProgress((p) => ({ ...p, settings: { ...p.settings, lastMode: m } }));
  const [speech, setSpeech] = useState<SpeechSupport>(speechSupport());
  const date = today();

  useEffect(() => setClientReady(true), []);

  // The site nav links to /#tien-do: keep that hash and the progress screen in step.
  useEffect(() => {
    const sync = () =>
      setScreen((s) =>
        window.location.hash === PROGRESS_HASH ? (s.name === 'progress' ? s : { name: 'progress' }) : s.name === 'progress' ? { name: 'today' } : s,
      );
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  // The site nav is static markup outside React: move its highlight between practice and progress.
  const wasProgress = useRef(false);
  useEffect(() => {
    const onProgress = screen.name === 'progress';
    for (const [nav, active] of [['practice', !onProgress], ['progress', onProgress]] as const) {
      const link = document.querySelector(`.site-nav [data-nav="${nav}"]`);
      if (active) link?.setAttribute('aria-current', 'page');
      else link?.removeAttribute('aria-current');
    }
    // Leaving the progress screen in the app (not via the hash) drops the hash so the URL matches.
    if (wasProgress.current && !onProgress && window.location.hash === PROGRESS_HASH) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    wasProgress.current = onProgress;
  }, [screen.name]);

  const openProgress = () => {
    window.location.hash = PROGRESS_HASH;
  };

  useEffect(() => onVoicesChanged(() => setSpeech(speechSupport())), []);

  useEffect(() => {
    if (storageStatus === 'unavailable') return;
    if (!saveProgress(storage, progress)) setStorageStatus('unavailable');
  }, [progress, storageStatus]);

  const stats = useMemo(() => {
    const out = {} as Record<Mode, ModeStats>;
    for (const m of MODES) {
      const g = pickNewGroup(progress.cards, m, GROUPS, VERB_SET, progress.settings.groupByMode[m]);
      const rem = remainingByGroup(progress.cards, m);
      out[m] = {
        due: dueVerbIds(progress.cards, m, VERB_IDS, date).length,
        newGroupId: g?.id ?? null,
        newCount: !g ? 0 : g.id === ALL_GROUP ? rem[ALL_GROUP] : Math.min(progress.settings.newLimit, rem[g.id]),
        remainingByGroup: rem,
      };
    }
    return out;
  }, [progress, date]);

  const learned = new Set(Object.keys(progress.cards).map((k) => k.split('::')[0]).filter((id) => VERB_SET.has(id))).size;

  const setGroup = (m: Mode, g: NewGroupId) =>
    setProgress((p) => ({ ...p, settings: { ...p.settings, groupByMode: { ...p.settings.groupByMode, [m]: g } } }));

  const start = () => {
    const session = buildSession(mode, progress.cards, VERB_IDS, GROUPS, date, {
      newLimit: progress.settings.newLimit,
      groupId: progress.settings.groupByMode[mode],
    });
    const now = Date.now();
    if (session.queue.length > 0) setScreen({ name: 'session', session, meta: { id: `${mode}-${now}`, startedAt: now } });
  };

  const onGrade = (grade: Grade, elapsedMs: number) => {
    if (screen.name !== 'session') return;
    const { session, meta } = screen;
    const r = recordAnswer(session, progress.cards, grade, elapsedMs);
    if (!r.recorded) return;
    const logMeta = { ...meta, date: session.date, mode: session.mode };
    setProgress((p) => ({
      ...p,
      cards: r.cards,
      history: logAnswer(p.history, logMeta, grade, elapsedMs, Date.now()),
    }));
    setScreen({ name: 'session', session: r.session, meta });
  };

  const onNext = () =>
    setScreen((s) => {
      if (s.name !== 'session') return s;
      const next = advance(s.session);
      return { name: isFinished(next) ? 'summary' : 'session', session: next, meta: s.meta };
    });

  const onChangeGroup = (g: NewGroupId) => {
    if (screen.name !== 'session') return;
    setGroup(screen.session.mode, g);
    setScreen({
      name: 'session',
      meta: screen.meta,
      session: withNewItems(screen.session, progress.cards, VERB_IDS, GROUPS, g, progress.settings.newLimit),
    });
  };

  const reset = () => {
    if (window.confirm('Xóa toàn bộ tiến độ học trên trình duyệt này? Không thể hoàn tác.')) {
      setProgress(emptyProgress());
      setScreen({ name: 'today' });
    }
  };

  return (
    <div className="app">
      {clientReady && storageStatus !== 'ok' && (
        <p className="banner warn" role="alert">
          {storageStatus === 'unavailable'
            ? 'Trình duyệt đang chặn lưu trữ: bạn vẫn học được, nhưng tiến độ sẽ mất khi đóng hoặc tải lại trang.'
            : 'Dữ liệu tiến độ cũ không đọc được nên đã bắt đầu lại (bản sao được giữ trong trình duyệt).'}
        </p>
      )}
      {clientReady && speech !== 'ok' && (
        <p className="banner info" role="status">
          {speech === 'unsupported'
            ? 'Trình duyệt không hỗ trợ đọc văn bản. Hãy xem phiên âm IPA bên cạnh mỗi dạng.'
            : 'Thiết bị chưa có giọng tiếng Anh. Phát âm có thể sai; hãy xem phiên âm IPA.'}
        </p>
      )}
      {screen.name === 'today' && (
        <Today
          mode={mode}
          stats={stats}
          preferredGroup={progress.settings.groupByMode[mode]}
          newLimit={progress.settings.newLimit}
          learnedCount={learned}
          totalVerbs={VERB_IDS.length}
          onMode={setMode}
          onGroup={(g) => setGroup(mode, g)}
          onNewLimit={(n) => setProgress((p) => ({ ...p, settings: { ...p.settings, newLimit: n } }))}
          onStart={start}
          onReset={reset}
        />
      )}
      <Suspense fallback={<p role="status">Đang tải phần luyện tập…</p>}>
        {screen.name === 'session' && (
          <SessionView
            session={screen.session}
            remainingByGroup={remainingByGroup(progress.cards, screen.session.mode)}
            onGrade={onGrade}
            onNext={onNext}
            onChangeGroup={onChangeGroup}
            onExit={() => setScreen({ name: 'today' })}
          />
        )}
        {screen.name === 'summary' && (
          <Summary
            mode={screen.session.mode}
            summary={summarize(screen.session)}
            activeMs={progress.history.find((h) => h.id === screen.meta.id)?.activeMs ?? 0}
            onHome={() => setScreen({ name: 'today' })}
            onProgress={openProgress}
          />
        )}
        {screen.name === 'progress' && (
          <Progress
            cards={progress.cards}
            history={progress.history}
            verbIds={VERB_IDS}
            today={date}
            onBack={() => setScreen({ name: 'today' })}
          />
        )}
      </Suspense>
    </div>
  );
}
