/*!
 * resources/_shared/polyfill-chrome60-loader.js
 *
 * 垫片的「能力探测」加载器。课件页原来用
 *
 *   <script nomodule src="…/polyfill-chrome60.js"></script>
 *
 * 引垫片，但 `nomodule` 只区分「支不支持 <script type="module">」（Chrome 61 起），
 * 而垫片里那些 API 的缺失区间一直延伸到 Chrome 92（`Array.at`）。结果 61–79 虽然
 * 认 nomodule，却又缺 `Object.fromEntries`(73) / `ResizeObserver`(64) —— 垫片被跳过，
 * 页面上 `hardware.js` 这种没有守卫的代码直接 TypeError。
 *
 * 所以改成：这个 loader 只在**真缺 API** 时才同步拉垫片，现代浏览器只多花几百字节。
 *
 * 三条纪律：
 *   1. 必须是 ES5（本文件自己也要能在 Chrome 60 上解析）。
 *   2. 必须放在所有课件脚本**之前**：靠 document.write 在解析期同步插入，
 *      顺序与原来的 <script> 标签完全一致。
 *   3. 路径从自己的 src 推导（各页层级不同，`../../` 还是 `../../../` 由浏览器算），
 *      不写死、也不需要在 HTML 里额外传参。
 */
(function () {
  /* 两个探测点覆盖两代缺口：ResizeObserver(64) 代表“容器类”，
     Object.fromEntries(73) 代表“语言类”。两者都在 = 垫片没必要下载。 */
  if (typeof Object.fromEntries === 'function' && typeof window.ResizeObserver === 'function') return;

  var self = document.currentScript;
  var src = self && self.src ? String(self.src) : '';
  if (src) {
    src = src.replace(/polyfill-chrome60-loader\.js(\?.*)?$/, 'polyfill-chrome60.js');
  } else {
    /* currentScript 不可用的兜底：按本项目的目录约定推一层 */
    src = '../../_shared/polyfill-chrome60.js';
  }

  document.write('<scr' + 'ipt src="' + src + '"></scr' + 'ipt>');
})();
