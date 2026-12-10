/*!
 * GoodStudy · CyberChef 主题桥接
 * 宿主通过 postMessage({type:'goodstudy-theme', theme:'light'|'dark'}) 下发主题；
 * 这里只切 CyberChef 自己的主题类（classic / dark），并把选择写回它自己的 options 存储。
 * Chrome 80 兼容：ES5 语法。
 */
(function () {
  'use strict';

  var HOST_KEY = 'courseware-theme';
  var CC_STORE = 'options';

  function applyTheme(theme) {
    var ccTheme = theme === 'dark' ? 'dark' : 'classic';
    var root = document.documentElement;
    if (root.className !== ccTheme) root.className = ccTheme;
    try {
      var raw = window.localStorage.getItem(CC_STORE);
      var opts = raw ? JSON.parse(raw) || {} : {};
      if (opts.theme !== ccTheme) {
        opts.theme = ccTheme;
        window.localStorage.setItem(CC_STORE, JSON.stringify(opts));
      }
    } catch (e) {}
  }

  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'goodstudy-theme' && (data.theme === 'dark' || data.theme === 'light')) {
      applyTheme(data.theme);
    }
  });

  /* 单独打开（不经宿主）时，也跟随平台上一次的主题选择 */
  try {
    var hostTheme = window.localStorage.getItem(HOST_KEY);
    if (hostTheme === 'dark' || hostTheme === 'light') applyTheme(hostTheme);
  } catch (e) {}
})();
