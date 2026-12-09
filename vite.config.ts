import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resourcesPlugin } from './build/resources-plugin';
import { brandIconPlugin } from './build/brand-icon-plugin';

export default defineConfig({
  /* brandIconPlugin 把 index.html 里的 %BRAND_ICON% 换成 src/lib/brandIcon.ts 里那一个常量：
     图标全站只有一个定义点、一个 URL，dev 与 build 走同一条替换路径。 */
  plugins: [brandIconPlugin(), react(), resourcesPlugin()],
  /* Chrome 80 是硬约束：JS 与 CSS 都按 chrome80 降级 */
  build: {
    target: ['chrome80'],
    cssTarget: 'chrome80',
    outDir: 'dist',
    assetsDir: 'assets',
  },
  optimizeDeps: {
    esbuildOptions: { target: 'chrome80' },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    /*
     * .cache 放着原始存档与浏览器 profile（headless-profile/Network/Cookies 被浏览器独占），
     * .moss 是 agent 的分析产物目录（analysis/<name>/profile/Network/Cookies 同样被独占），
     * vite 的 FSWatcher 读到它们会抛 EBUSY 并直接杀掉 dev server。
     * 两个目录都不进交付、也不需要热更新，直接忽略。
     */
    watch: {
      ignored: ['**/.cache/**', '**/.moss/**'],
    },
  },
});
