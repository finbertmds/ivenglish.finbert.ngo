/// <reference types="vitest/config" />
import { readdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Audio trong public/audio/words được tạo bằng giọng macOS nên chỉ dùng ở local.
 * Khi build, xóa thư mục này khỏi dist trừ khi đặt VITE_INCLUDE_AUDIO=1 (khi đã có audio được phép phát hành).
 */
function excludeLocalAudio(include: boolean): Plugin {
  let outDir = 'dist';
  return {
    name: 'exclude-local-audio',
    apply: 'build',
    configResolved(c) {
      outDir = resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      if (include) return;
      const audioDir = resolve(outDir, 'audio');
      rmSync(resolve(audioDir, 'words'), { recursive: true, force: true });
      try {
        if (readdirSync(audioDir).length === 0) rmSync(audioDir, { recursive: true });
      } catch {
        // dist/audio không tồn tại
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const base = env.VITE_BASE_PATH || '/';
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base)) throw new Error('VITE_BASE_PATH must be / or an absolute directory such as /learn/.');
  return {
    base,
    plugins: [react(), excludeLocalAudio(env.VITE_INCLUDE_AUDIO === '1'), {
      name: 'learning-pages-dev',
      apply: 'serve',
      async transformIndexHtml(html, ctx) {
        if (!ctx.server) return html;
        const { renderPage, renderNotFound, pages } = await ctx.server.ssrLoadModule('/src/seo/render.tsx');
        const requested = (ctx.originalUrl || ctx.path).split(/[?#]/)[0];
        const pathname = requested.startsWith(base) ? '/' + requested.slice(base.length) : requested;
        const path = pathname === '/' ? '/' : pathname.replace(/\/$/, '') + '/';
        if (!pages.includes(path)) return renderNotFound();
        const { head, body } = renderPage(path);
        let rendered = html.replace('<!--seo-head-->', head).replace('<!--seo-body-->', body);
        if (path !== '/') rendered = rendered.replace(/<script\b[^>]*type="module"[^>]*>[\s\S]*?<\/script>/g, '').replace('</head>', `<link rel="stylesheet" href="${base}src/styles.css"></head>`);
        return rendered;
      },
    }],
    server: { fs: { allow: ['.'] } },
    test: { globals: true, environment: 'node' },
  };
});
