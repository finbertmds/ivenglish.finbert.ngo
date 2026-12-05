/**
 * The page CloudFront shows for missing paths (HTTP 404), written to dist/404.html.
 *
 * Adapted from the finbert.ngo 404 page. It is one self-contained document: the
 * styles are inline and the illustration is embedded as a data URL, because
 * CloudFront serves it for any path and it must not depend on the app bundle.
 */
import bunny from '../assets/404/bunny-compass.webp?inline';
import { SEO, withBase } from './config';

export const NOT_FOUND_META = {
  title: 'Không tìm thấy trang',
  description: 'Trang bạn tìm không tồn tại. Quay về trang luyện tập hoặc xem bảng động từ bất quy tắc.',
};

const escape = (text: string) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const STYLE = `
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100svh;
        display: flex;
        flex-direction: column;
        background: linear-gradient(#80acd9 0%, #bcb8ef 40%, #f5f3fc 100%);
        font-family: system-ui, -apple-system, sans-serif;
        color: #202044;
      }
      header {
        padding: 24px clamp(20px, 4vw, 64px);
        font-size: clamp(20px, 2.5vw, 32px);
        font-weight: 750;
        color: white;
      }
      header a { color: inherit; text-decoration: none; }
      main {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 0 0 40px;
      }
      .hero {
        width: min(100%, 1400px);
        height: auto;
        display: block;
        mask-image: linear-gradient(to bottom, transparent, black 5%, black 94%, transparent);
        -webkit-mask-image: linear-gradient(to bottom, transparent, black 5%, black 94%, transparent);
      }
      h1 {
        font-size: clamp(27px, 4vw, 54px);
        letter-spacing: -0.045em;
        margin: 12px 16px 8px;
        line-height: 1.15;
      }
      p {
        font-size: clamp(15px, 1.8vw, 23px);
        line-height: 1.6;
        color: #555565;
        margin: 0 20px 26px;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 14px 20px;
        padding: 0 20px;
      }
      .home, .secondary {
        display: inline-flex;
        align-items: center;
        gap: 14px;
        border-radius: 999px;
        padding: 17px 32px;
        text-decoration: none;
        font-weight: 750;
        font-size: clamp(16px, 2vw, 24px);
        transition: transform 0.2s;
      }
      .home { background: #fafaff; color: #202044; box-shadow: 0 8px 20px #7970cf45; }
      .secondary { color: #3d3680; box-shadow: inset 0 0 0 2px #7970cf80; }
      .home:hover, .secondary:hover { transform: translateY(-3px); }
      a:focus-visible { outline: 3px solid #5046a0; outline-offset: 5px; }
      @media (max-width: 600px) {
        .hero { width: 100%; min-height: 220px; object-fit: cover; object-position: center; }
        header { padding-bottom: 12px; }
        main { padding-bottom: 32px; }
      }
      @media (prefers-reduced-motion: reduce) {
        .home, .secondary { transition: none; }
      }`;

/** Full HTML document for dist/404.html (and the dev server's unknown paths). */
export function renderNotFound(): string {
  const host = SEO.origin ? new URL(SEO.origin).host : SEO.name;
  const title = escape(NOT_FOUND_META.title);
  const description = escape(NOT_FOUND_META.description);
  return `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#80acd9">
    <title>${title}</title>
    <meta name="description" content="${description}">
    <meta name="robots" content="noindex, follow">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="${SEO.locale}">
    <meta property="og:site_name" content="${escape(SEO.name)}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <link rel="icon" href="${withBase('/favicon.svg')}" type="image/svg+xml">
    <link rel="icon" href="${withBase('/favicon.ico')}" sizes="32x32">
    <link rel="apple-touch-icon" href="${withBase('/apple-touch-icon.png')}" sizes="180x180">
    <style>${STYLE}
    </style>
  </head>
  <body>
    <header><a href="${withBase('/')}">✿ &nbsp;${escape(host)}</a></header>
    <main>
      <img class="hero" alt="404 — chú thỏ lông xù màu tím oải hương cầm la bàn" src="${bunny}" width="1536" height="600">
      <h1>Ối! Lạc giữa những đám mây rồi.</h1>
      <p>Ngay cả nhà thám hiểm nhỏ của chúng mình cũng không tìm thấy trang này.<br>Cùng quay về chỗ quen thuộc nhé.</p>
      <div class="actions">
        <a class="home" href="${withBase('/')}"><span aria-hidden="true">←</span> Về trang luyện tập</a>
        <a class="secondary" href="${withBase('/verbs/')}">Xem bảng động từ</a>
      </div>
    </main>
  </body>
</html>
`;
}
