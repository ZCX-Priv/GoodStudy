/*! goodstudy:chrome80-downgraded · CyberChef 在 Chrome 80 上缺失的运行时 API 兜底
 *
 * Chrome 80（V8 8.0）已经原生支持 ?. 与 ??，但还缺下面这几个 API，CyberChef 的
 * protobuf / acorn / zod 一带会在初始化或特定操作里调到：
 *   Object.hasOwn                    Chrome 93
 *   String.prototype.replaceAll      Chrome 85
 *   Array.prototype.at               Chrome 92
 *   String.prototype.at              Chrome 92
 *
 * 只补缺口，不覆盖原生实现；语法保持 ES5（Chrome 80 直接能跑，不需要任何转译）。
 * Worker 侧的同款 polyfill 由 scripts/downgrade-cyberchef-chrome80.mjs 内联注入，
 * 两边行为一致：改了这里要同步改脚本里的 POLYFILL。
 */
(function () {
  'use strict';

  var hasOwnProp = Object.prototype.hasOwnProperty;
  var define = Object.defineProperty;

  function add(target, name, fn) {
    define(target, name, { value: fn, writable: true, enumerable: false, configurable: true });
  }

  if (typeof Object.hasOwn !== 'function') {
    add(Object, 'hasOwn', function hasOwn(target, key) {
      if (target === null || target === undefined) {
        throw new TypeError('Cannot convert undefined or null to object');
      }
      return hasOwnProp.call(Object(target), key);
    });
  }

  if (typeof String.prototype.replaceAll !== 'function') {
    add(String.prototype, 'replaceAll', function replaceAll(search, replacement) {
      var source = String(this);
      if (search instanceof RegExp) {
        if (!search.global) {
          throw new TypeError('replaceAll must be called with a global RegExp');
        }
        return source.replace(search, replacement);
      }
      /* 字符串搜索按规范走全局替换：转义成字面量正则，replacement 的函数形式与 $ 替换语义都和原生一致 */
      var pattern = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
      return source.replace(pattern, replacement);
    });
  }

  function toIndex(n, length) {
    var i = Number(n);
    if (i !== i) { i = 0; }
    i = i < 0 ? Math.ceil(i) : Math.floor(i);
    return i < 0 ? length + i : i;
  }

  if (typeof Array.prototype.at !== 'function') {
    add(Array.prototype, 'at', function at(n) {
      var length = this == null ? 0 : this.length >>> 0;
      var i = toIndex(n, length);
      return i < 0 || i >= length ? undefined : this[i];
    });
  }

  if (typeof String.prototype.at !== 'function') {
    add(String.prototype, 'at', function at(n) {
      var source = String(this);
      var i = toIndex(n, source.length);
      return i < 0 || i >= source.length ? undefined : source.charAt(i);
    });
  }
})();
