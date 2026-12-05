import { withBase } from './config';

/** Hash that opens the progress screen of the practice app (see App.tsx). */
export const PROGRESS_HASH = '#tien-do';

const LINKS = [
  { href: '/', label: 'Luyện tập', nav: 'practice', match: (p: string) => p === '/' },
  { href: `/${PROGRESS_HASH}`, label: 'Tiến độ', nav: 'progress', match: () => false },
  { href: '/verbs/', label: 'Bảng động từ', nav: 'verbs', match: (p: string) => p.startsWith('/verbs/') },
  { href: '/patterns/', label: 'Nhóm quy tắc', nav: 'patterns', match: (p: string) => p.startsWith('/patterns/') },
];

/** Shared site header for the practice page and every crawlable learning page. */
export function SiteNav({ path }: { path: string }) {
  return <header className="site-header">
    <div className="site-header-inner">
      <a className="site-brand" href={withBase('/')}>
        <img className="site-logo" src={withBase('/favicon.svg')} alt="" width={32} height={32} />
        <span>Động từ bất quy tắc</span>
      </a>
      <nav aria-label="Điều hướng chính" className="site-nav">
        {LINKS.map((link) => {
          const active = link.match(path);
          return <a key={link.href} href={withBase(link.href)} data-nav={link.nav} aria-current={active ? 'page' : undefined}>{link.label}</a>;
        })}
      </nav>
    </div>
  </header>;
}
