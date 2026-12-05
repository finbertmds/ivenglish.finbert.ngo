import { Btn } from './Btn';
import type { SessionSummary } from '../lib/session';
import { formatDuration } from '../lib/stats';
import { MODE_INFO } from '../labels';
import type { Mode } from '../types';

interface Props {
  mode: Mode;
  summary: SessionSummary;
  activeMs: number;
  onHome: () => void;
  onProgress: () => void;
}

export function Summary({ mode, summary, activeMs, onHome, onProgress }: Props) {
  return (
    <main id="main-content" className="card summary">
      <h2>Hoàn thành phiên {MODE_INFO[mode].name}</h2>
      <div className="stat-row">
        <div className="stat ok">
          <span className="stat-num">{summary.correct}</span>
          <span className="stat-label">nhớ / đúng</span>
        </div>
        <div className="stat warn">
          <span className="stat-num">{summary.hard}</span>
          <span className="stat-label">khó</span>
        </div>
        <div className="stat bad">
          <span className="stat-num">{summary.wrong}</span>
          <span className="stat-label">quên / sai</span>
        </div>
      </div>
      <p>
        {summary.total} lượt trả lời, {summary.newCount} từ mới, thời gian học {formatDuration(activeMs)}. Bài sai được
        đưa về cuối phiên để thử lại và được hẹn ôn lại sớm.
      </p>
      <div className="actions">
        <Btn hotkey="enter" className="btn primary" autoFocus onClick={onHome}>
          Về trang luyện tập
        </Btn>
        <Btn hotkey="p" className="btn" onClick={onProgress}>
          Xem tiến độ
        </Btn>
      </div>
    </main>
  );
}
