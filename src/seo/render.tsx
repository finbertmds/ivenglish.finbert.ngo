import { renderToStaticMarkup } from 'react-dom/server';
import App from '../App';
import { LearningPage } from './LearningPage';
import { SiteNav } from './SiteNav';
import { LEARNING_PATHS, pageMeta } from './content';
import { SEO, absoluteUrl, withBase } from './config';

export const pages = LEARNING_PATHS;
const escape = (text: string) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const json = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

export { renderNotFound } from './NotFound';

/** Head and body for a learning URL; missing paths use renderNotFound(). */
export function renderPage(path: string) {
  const meta = pageMeta(path);
  const canonical = absoluteUrl(path);
  const image = absoluteUrl('/og-image.png');
  const tags = [
    `<title>${escape(meta.title)}</title>`,
    `<meta name="description" content="${escape(meta.description)}">`,
    `<meta name="robots" content="${!SEO.origin ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:locale" content="${SEO.locale}">`,
    `<meta property="og:site_name" content="${escape(SEO.name)}">`,
    `<meta property="og:title" content="${escape(meta.title)}">`,
    `<meta property="og:description" content="${escape(meta.description)}">`,
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${escape(meta.title)}">`,
    `<meta name="twitter:description" content="${escape(meta.description)}">`,
    `<link rel="icon" href="${withBase('/favicon.svg')}" type="image/svg+xml">`,
    `<link rel="icon" href="${withBase('/favicon.ico')}" sizes="32x32">`,
    `<link rel="apple-touch-icon" href="${withBase('/apple-touch-icon.png')}" sizes="180x180">`,
  ];
  if (canonical) tags.push(`<link rel="canonical" href="${escape(canonical)}">`, `<meta property="og:url" content="${escape(canonical)}">`);
  if (image) tags.push(`<meta property="og:image" content="${escape(image)}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta property="og:image:alt" content="V1, V2, V3: ba dạng của động từ tiếng Anh">', `<meta name="twitter:image" content="${escape(image)}">`, '<meta name="twitter:image:alt" content="V1, V2, V3: ba dạng của động từ tiếng Anh">');

  {
    const schema: Record<string, unknown> = {
      '@context': 'https://schema.org', '@type': 'WebPage', name: meta.title,
      description: meta.description, inLanguage: SEO.language,
      ...(canonical ? { url: canonical } : {}),
    };
    // Structured data describes visible reference content without invented publishers or rich-result claims.
    const rich = pageMeta(path);
    if (rich.verb) schema.mainEntity = {
      '@type': 'DefinedTerm', name: rich.verb.v1.join(' / '), description: rich.verb.meaning,
      ...(canonical ? { url: canonical } : {}),
    };
    const graph: unknown[] = [schema];
    if (canonical && rich.breadcrumbs.length > 1) graph.push({
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: rich.breadcrumbs.map((crumb, i) => ({ '@type': 'ListItem', position: i + 1, name: crumb.name, item: absoluteUrl(crumb.path) })),
    });
    tags.push(`<script type="application/ld+json">${json(graph)}</script>`);
  }
  let body: string;
  if (path === '/') body = renderToStaticMarkup(<>
    <a className="skip-link" href="#main-content">Đến phần luyện tập</a>
    <SiteNav path="/" />
    <header className="app site-intro"><h1>Ôn động từ bất quy tắc tiếng Anh</h1><p>Tra cứu V1, V2, V3, phiên âm IPA và câu ví dụ có nghĩa tiếng Việt. Luyện flashcard, điền từ và gõ đáp án theo tiến độ của bạn.</p></header>
    <div id="root"><App /></div>
    <noscript><p className="app">Bật JavaScript để luyện tập và lưu tiến độ. Bạn vẫn có thể đọc toàn bộ bảng động từ và bài học theo nhóm bên dưới.</p></noscript>
    <LearningPage path="/" />
  </>);
  else body = renderToStaticMarkup(<><a className="skip-link" href="#main-content">Đến nội dung</a><SiteNav path={path} /><LearningPage path={path} /></>);
  return { head: tags.join('\n    '), body };
}

export function discoveryFiles() {
  if (!SEO.origin) {
    console.warn('VITE_SITE_URL is unset: preview build is noindex and sitemap contains no URLs. Configure the real HTTPS origin before deployment.');
    return { 'robots.txt': 'User-agent: *\nAllow: /\n', 'sitemap.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n' };
  }
  return {
    'robots.txt': `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl('/sitemap.xml')}\n`,
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((path) => `  <url><loc>${escape(absoluteUrl(path)!)}</loc></url>`).join('\n')}\n</urlset>\n`,
  };
}
