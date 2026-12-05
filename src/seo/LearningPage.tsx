import { ipaFor, sentenceFor } from '../data/content';
import { GROUPS } from '../data/groups';
import { FORMS, type Form, type Verb } from '../types';
import { withBase } from './config';
import { LEARNING_VERBS, pageMeta, patternPath, verbPath, VERB_NOTES } from './content';

const FORM_NAMES: Record<Form, string> = {
  v1: 'V1 — Nguyên mẫu', v2: 'V2 — Quá khứ đơn', v3: 'V3 — Quá khứ phân từ',
};

function VerbTable({ verbs }: { verbs: Verb[] }) {
  return <div className="table-scroll"><table className="seo-table">
    <caption>Bảng dạng động từ và nghĩa tiếng Việt</caption>
    <thead><tr><th scope="col">V1</th><th scope="col">V2</th><th scope="col">V3</th><th scope="col">Nghĩa</th></tr></thead>
    <tbody>{verbs.map((verb) => <tr key={verb.id}>
      <th scope="row"><a href={withBase(verbPath(verb.id))} lang="en">{verb.v1.join(' / ')}</a></th>
      <td lang="en">{verb.v2.join(' / ')}</td><td lang="en">{verb.v3.join(' / ')}</td><td>{verb.meaning}</td>
    </tr>)}</tbody>
  </table></div>;
}

function PatternLinks() {
  return <ul className="seo-links">{GROUPS.map((group) => <li key={group.id}>
    <a href={withBase(patternPath(group.id))}>{group.name}</a> — {group.members.length} động từ. {group.rule}
  </li>)}</ul>;
}

function FormGuide() {
  return <section className="card" aria-labelledby="form-guide"><h2 id="form-guide">Phân biệt V1, V2 và V3</h2>
    <p>V1 là dạng nguyên mẫu, dùng sau động từ khuyết thiếu như can, should, will và sau to trong cấu trúc nguyên mẫu. Ở hiện tại đơn, chủ ngữ he/she/it thường cần thêm -s hoặc -es.</p>
    <p>V2 dùng trong câu khẳng định ở quá khứ đơn. Khi có did hoặc didn’t, động từ chính trở về V1: <span lang="en">Did you go?</span></p>
    <p>V3 là quá khứ phân từ, dùng sau have/has/had trong thì hoàn thành và sau dạng thích hợp của be trong câu bị động. Không dùng V3 một mình làm động từ quá khứ đơn.</p>
  </section>;
}

function VerbLesson({ verb }: { verb: Verb }) {
  const group = pageMeta(verbPath(verb.id)).group;
  return <>
    <h1><span lang="en">{verb.id}</span>: V1, V2, V3 và cách dùng</h1>
    <p><strong lang="en">{verb.v1.join(' / ')} → {verb.v2.join(' / ')} → {verb.v3.join(' / ')}</strong>. Nghĩa tiếng Việt: {verb.meaning}.</p>
    <section className="card"><h2>Các dạng và phát âm</h2>
      <dl className="seo-forms">{FORMS.map((form) => <div key={form}><dt>{FORM_NAMES[form]}</dt>
        <dd><strong lang="en">{verb[form].join(' / ')}</strong> <span lang="en">{ipaFor(verb.id, form).join(' / ')}</span></dd>
      </div>)}</dl>
      <p className="muted">Phiên âm giúp phân biệt cách đọc của từng dạng; một số từ có biến thể theo giọng tiếng Anh. Để nghe phát âm trên thiết bị có hỗ trợ, hãy mở <a href={withBase('/')}>phần luyện tập</a>.</p>
      {VERB_NOTES[verb.id] && <p>{VERB_NOTES[verb.id]}</p>}
    </section>
    <section className="card"><h2>Ví dụ và giải thích ngữ pháp</h2>
      {FORMS.map((form) => {
        const sentence = sentenceFor(verb.id, form)!;
        return <section key={form} className="seo-example"><h3>{FORM_NAMES[form]}</h3>
          <p lang="en">{sentence.text.replace('___', sentence.answers[0])}</p>
          <p>{sentence.translation}</p><p className="muted">{sentence.explanation}</p>
        </section>;
      })}
    </section>
    {group && <section className="card"><h2>Cách nhớ và động từ cùng nhóm</h2>
      <p>Thuộc nhóm <a href={withBase(patternPath(group.id))}>{group.name}</a>. {group.rule}</p>
      <p>{group.tip}</p>
      <VerbTable verbs={LEARNING_VERBS.filter((v) => v.id !== verb.id && group.members.includes(v.id))} />
    </section>}
    <p className="card"><a href={withBase("/")}>Luyện tập bằng flashcard, điền từ và gõ đáp án</a> hoặc <a href={withBase("/verbs/")}>tra cứu toàn bộ bảng động từ</a>.</p>
  </>;
}

export function LearningPage({ path }: { path: string }) {
  const meta = pageMeta(path);
  if (meta.kind === 'home') return <section className="app seo-home" aria-labelledby="learning-heading">
    <div className="card"><h2 id="learning-heading">Tra cứu và học động từ bất quy tắc</h2>
      <p>Bảng {LEARNING_VERBS.length} động từ có nghĩa tiếng Việt, phiên âm IPA và câu ví dụ cho cả ba dạng. Xem lời giải thích trước khi luyện tập, hoặc chọn một nhóm có cùng cách biến đổi để ghi nhớ.</p>
      <p><a href={withBase("/verbs/")}>Bảng động từ V1, V2, V3</a> · <a href={withBase("/patterns/")}>6 nhóm và cách ghi nhớ</a></p>
      <PatternLinks />
    </div>
  </section>;
  return <div className="app seo-page">
    <nav aria-label="Đường dẫn" className="seo-breadcrumbs"><ol>{meta.breadcrumbs.map((crumb, index) => <li key={crumb.path}>
      {index === meta.breadcrumbs.length - 1 ? <span aria-current="page">{crumb.name}</span> : <a href={withBase(crumb.path)}>{crumb.name}</a>}
    </li>)}</ol></nav>
    <main id="main-content">
      {meta.kind === 'verb' && meta.verb && <VerbLesson verb={meta.verb} />}
      {meta.kind === 'verbs' && <>
        <h1>Bảng {LEARNING_VERBS.length} động từ bất quy tắc V1, V2, V3</h1>
        <p>Tra cứu dạng nguyên mẫu, quá khứ đơn, quá khứ phân từ và nghĩa tiếng Việt. Chọn một từ để xem phát âm, ba câu ví dụ có bản dịch và giải thích cách dùng.</p>
        <FormGuide /><section className="card"><h2>Danh sách động từ theo thứ tự chữ cái</h2><VerbTable verbs={LEARNING_VERBS} /></section>
        <section className="card"><h2>Học theo quy tắc biến đổi</h2><PatternLinks /></section>
      </>}
      {meta.kind === 'patterns' && <>
        <h1>6 nhóm động từ bất quy tắc và cách ghi nhớ</h1>
        <p>Thay vì học một danh sách rời rạc, hãy so sánh chính tả và âm của V1, V2, V3. Sáu nhóm dưới đây là cách sắp xếp bộ từ hiện có, không phải quy tắc tạo ra mọi động từ bất quy tắc trong tiếng Anh.</p>
        <section className="card"><h2>Chọn nhóm để học</h2><PatternLinks /></section>
        <FormGuide /><section className="card"><h2>Cách tự ôn theo nhóm</h2><ol>
          <li>Đọc ba dạng thành tiếng và chú ý nguyên âm thay đổi.</li>
          <li>Đối chiếu từng từ với câu ví dụ quá khứ đơn và hoàn thành.</li>
          <li>Che cột V2, V3 rồi tự nhớ lại; kiểm tra cả chính tả và cách phát âm.</li>
          <li><a href={withBase("/")}>Luyện tập</a> và quay lại các từ chưa nhớ trong buổi sau.</li>
        </ol></section>
      </>}
      {meta.kind === 'pattern' && meta.group && <>
        <h1>{meta.group.name}</h1>
        <p>{meta.group.rule} Nhóm này gồm {meta.group.members.length} động từ trong bộ dữ liệu.</p>
        <section className="card"><h2>Nhận diện mẫu biến đổi</h2><p>{meta.group.tip}</p>
          <ul>{meta.group.examples.map((example) => <li key={example} lang="en">{example}</li>)}</ul>
          <h3>Lưu ý và ngoại lệ</h3><p>{meta.group.exception}</p>
          <p>Nhóm mô tả sự giống nhau của các dạng, không thay thế việc học cách dùng trong câu. Mở từng từ trong bảng để so sánh IPA và dấu hiệu ngữ pháp.</p>
        </section>
        <section className="card"><h2>Bảng động từ trong nhóm</h2><VerbTable verbs={LEARNING_VERBS.filter((v) => meta.group!.members.includes(v.id))} /></section>
        <section className="card"><h2>So sánh với nhóm khác</h2><ul>{GROUPS.filter((g) => g.id !== meta.group!.id).map((g) => <li key={g.id}><a href={withBase(patternPath(g.id))}>{g.name}</a> — {g.rule}</li>)}</ul></section>
        <p className="card"><a href={withBase("/")}>Bắt đầu luyện tập</a>; chọn nhóm tương ứng trong phần học từ mới.</p>
      </>}
      {meta.kind === 'not-found' && <><h1>Không tìm thấy trang</h1><p>{meta.description}</p><p><a href={withBase("/verbs/")}>Mở bảng động từ</a></p></>}
    </main>
    <footer className="card"><p>Nội dung sử dụng bộ từ V1/V2/V3, IPA và câu mẫu của ứng dụng. Nghĩa tiếng Việt là nghĩa gợi ý; cách dịch cụ thể phụ thuộc ngữ cảnh.</p><a href={withBase("/")}>Trở về luyện tập</a></footer>
  </div>;
}
