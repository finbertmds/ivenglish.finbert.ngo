import { createServer } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

// Reuse Vite's TypeScript/CSV/JSON pipeline and React's existing server renderer.
// The reference routes ship HTML and CSS only; practice remains a client app.
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', mode: 'production' });
try {
  const { pages, renderPage, renderNotFound, discoveryFiles } = await server.ssrLoadModule('/src/seo/render.tsx');
  const template = await readFile('dist/index.html', 'utf8');
  for (const path of pages) {
    const { head, body } = renderPage(path);
    let html = template.replace('<!--seo-head-->', head).replace('<!--seo-body-->', body);
    if (path !== '/') html = html.replace(/<script\b[^>]*type="module"[^>]*>[\s\S]*?<\/script>/g, '').replace(/<link\b[^>]*rel="modulepreload"[^>]*>/g, '');
    const destination = resolve('dist', path === '/' ? 'index.html' : `${path.slice(1)}index.html`);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, html);
  }
  // Standalone document: inline styles and image, no app CSS or scripts.
  await writeFile(resolve('dist', '404.html'), renderNotFound());
  for (const [name, content] of Object.entries(discoveryFiles())) await writeFile(resolve('dist', name), content);
  console.log(`Prerendered ${pages.length} learning URLs and 404.html.`);
} finally {
  await server.close();
}
