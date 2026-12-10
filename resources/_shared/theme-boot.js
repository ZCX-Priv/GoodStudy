/* theme-boot.js —— 首屏同步写主题，防止夜间模式闪白
   必须放在 <head> 里、且不使用 defer，让 data-theme 在首次绘制前就位。
   key 必须与宿主 index.html 首屏脚本、src/hooks/useTheme.ts 一致（courseware-theme）。 */
(function () {
  var KEY = 'courseware-theme';
  var theme = null;
  try {
    theme = localStorage.getItem(KEY);
  } catch (e) {
    theme = null;
  }
  if (theme !== 'dark' && theme !== 'light') {
    theme =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
  }
  document.documentElement.setAttribute('data-theme', theme);
})();
