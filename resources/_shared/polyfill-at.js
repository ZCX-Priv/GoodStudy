/*
 * Array.prototype.at —— Chrome 92 才有，本项目要跑 Chrome 80 / Windows 7。
 *
 * 谁需要：three.js r170（vendor 里的 7 处 .at()）与 marked v15（mdeditor）。
 * 用法：在 <head> 里、所有依赖脚本之前引入；已存在则什么也不做（原生实现优先）。
 * 参考：docs/05-chrome80.md「垫片清单」。
 */
(function () {
  'use strict';
  if (typeof Array.prototype.at === 'function') return;

  function at(index) {
    var length = this.length >>> 0;
    var relative = Math.trunc(Number(index)) || 0;
    var position = relative >= 0 ? relative : length + relative;
    if (position < 0 || position >= length) return undefined;
    return this[position];
  }

  if (typeof Object.defineProperty === 'function') {
    try {
      Object.defineProperty(Array.prototype, 'at', {
        value: at,
        writable: true,
        configurable: true,
        enumerable: false
      });
      return;
    } catch (error) {
      /* 极老内核上 defineProperty 对原型可能抛错，退回到直接赋值 */
    }
  }
  Array.prototype.at = at;
})();
