/*!
 * resources/_shared/polyfill-chrome60.js
 *
 * Chrome 60（2017-07，V8 6.0）缺失的运行时 API 垫片。
 *
 * 三条纪律（照做，别改）：
 *   1. 全部「能力检测」：`if (typeof X !== 'function')` 才定义。浏览器有原生实现就绝不覆盖 ——
 *      从 Chrome 60 到最新版都用同一份文件，新版浏览器进来全部跳过，零开销。
 *   2. 只补 API，不改任何已有行为；不碰原型上已存在的方法。
 *   3. 用 ES5 写法（var + function）。这个文件本身也要能在 Chrome 60 上解析。
 *
 * 引入方式：`<script nomodule src=".../polyfill-chrome60.js"></script>` 放在 <head>、
 *   页面脚本之前。现代浏览器不认 nomodule 属性会跳过下载；Chrome 60 正常执行。
 *
 * 覆盖面＝Chrome 60 缺失且本项目/第三方产物实际会用到的部分：
 *   Promise.finally(63) Array.flat/flatMap(69) Object.fromEntries(73) Object.hasOwn(93)
 *   Array.at(92) String.at(92) String.replaceAll(85) String.trimStart/trimEnd(66)
 *   String.matchAll(73) globalThis(71) queueMicrotask(71) AbortController(66)
 *   structuredClone(98) Element.replaceChildren(86) Element.toggleAttribute(66)
 *   ResizeObserver(64) Symbol.asyncIterator(63) Array.includes 兜底
 */
(function () {
  'use strict';

  var defineProperty = Object.defineProperty;

  /** 统一的非枚举定义：不污染 for...in，不破坏 JSON 序列化 */
  function def(target, name, value) {
    try {
      defineProperty(target, name, { value: value, writable: true, enumerable: false, configurable: true });
    } catch (e) {
      target[name] = value;
    }
  }

  /* ---------------------------------------------------------------- Promise */
  if (typeof Promise === 'function' && typeof Promise.prototype['finally'] !== 'function') {
    def(Promise.prototype, 'finally', function (onFinally) {
      var P = this.constructor || Promise;
      return this.then(
        function (value) {
          return P.resolve(typeof onFinally === 'function' ? onFinally() : onFinally).then(function () {
            return value;
          });
        },
        function (reason) {
          return P.resolve(typeof onFinally === 'function' ? onFinally() : onFinally).then(function () {
            throw reason;
          });
        }
      );
    });
  }

  /* ------------------------------------------------------------------ Array */
  if (typeof Array.prototype.indexOf === 'function' && typeof Array.prototype.includes !== 'function') {
    def(Array.prototype, 'includes', function (search, fromIndex) {
      var len = this == null ? 0 : this.length >>> 0;
      if (len === 0) return false;
      var k = Number(fromIndex) || 0;
      if (k < 0) k = Math.max(len + k, 0);
      for (; k < len; k += 1) {
        var item = this[k];
        /* SameValueZero：NaN 等于自身 */
        if (item === search || (item !== item && search !== search)) return true;
      }
      return false;
    });
  }

  /** 扁平化核心：depth 语义与原生一致（Infinity 用 Number.MAX_SAFE_INTEGER 近似） */
  function flattenInto(source, depth, out) {
    for (var i = 0; i < source.length; i += 1) {
      if (i in source) {
        var item = source[i];
        if (depth > 0 && Object.prototype.toString.call(item) === '[object Array]') {
          flattenInto(item, depth - 1, out);
        } else {
          out.push(item);
        }
      }
    }
    return out;
  }

  if (typeof Array.prototype.flat !== 'function') {
    def(Array.prototype, 'flat', function (depth) {
      var d = depth === undefined ? 1 : Number(depth);
      if (!(d > 0)) d = 0;
      return flattenInto(Object(this), d === Infinity ? Number.MAX_SAFE_INTEGER : Math.floor(d), []);
    });
  }
  if (typeof Array.prototype.flatMap !== 'function') {
    def(Array.prototype, 'flatMap', function (callback, thisArg) {
      var out = [];
      var src = Object(this);
      for (var i = 0; i < src.length; i += 1) {
        if (i in src) {
          var mapped = callback.call(thisArg, src[i], i, src);
          flattenInto([mapped], 1, out);
        }
      }
      return out;
    });
  }

  /** 索引归一化（at 的负数下标语义） */
  function toRelativeIndex(n, length) {
    var i = Number(n);
    if (i !== i) i = 0;
    i = i < 0 ? Math.ceil(i) : Math.floor(i);
    return i < 0 ? length + i : i;
  }

  if (typeof Array.prototype.at !== 'function') {
    def(Array.prototype, 'at', function (n) {
      var len = this == null ? 0 : this.length >>> 0;
      var i = toRelativeIndex(n, len);
      return i < 0 || i >= len ? undefined : this[i];
    });
  }

  /* ----------------------------------------------------------------- String */
  if (typeof String.prototype.at !== 'function') {
    def(String.prototype, 'at', function (n) {
      var s = String(this);
      var i = toRelativeIndex(n, s.length);
      return i < 0 || i >= s.length ? undefined : s.charAt(i);
    });
  }

  if (typeof String.prototype.trimStart !== 'function') {
    def(String.prototype, 'trimStart', function () {
      return String(this).replace(/^[\s\uFEFF\xA0]+/, '');
    });
    def(String.prototype, 'trimLeft', String.prototype.trimStart);
  }
  if (typeof String.prototype.trimEnd !== 'function') {
    def(String.prototype, 'trimEnd', function () {
      return String(this).replace(/[\s\uFEFF\xA0]+$/, '');
    });
    def(String.prototype, 'trimRight', String.prototype.trimEnd);
  }

  if (typeof String.prototype.replaceAll !== 'function') {
    def(String.prototype, 'replaceAll', function (search, replacement) {
      var source = String(this);
      if (Object.prototype.toString.call(search) === '[object RegExp]') {
        if (!search.global) throw new TypeError('replaceAll must be called with a global RegExp');
        return source.replace(search, replacement);
      }
      var pattern = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
      return source.replace(pattern, replacement);
    });
  }

  if (typeof String.prototype.matchAll !== 'function' && typeof Symbol === 'function') {
    def(String.prototype, 'matchAll', function (regexp) {
      var s = String(this);
      var re = regexp instanceof RegExp ? regexp : new RegExp(regexp, 'g');
      if (!re.global) throw new TypeError('matchAll must be called with a global RegExp');
      var flags = 'g' + (re.ignoreCase ? 'i' : '') + (re.multiline ? 'm' : '') + (re.unicode ? 'u' : '');
      var clone = new RegExp(re.source, flags);
      var matches = [];
      var m;
      while ((m = clone.exec(s)) !== null) {
        matches.push(m);
        if (m[0] === '') clone.lastIndex += 1;
      }
      var index = 0;
      var iterable = {};
      iterable[Symbol.iterator] = function () {
        return {
          next: function () {
            return index < matches.length ? { value: matches[index++], done: false } : { value: undefined, done: true };
          },
        };
      };
      return iterable;
    });
  }

  /* ----------------------------------------------------------------- Object */
  if (typeof Object.fromEntries !== 'function') {
    def(Object, 'fromEntries', function (entries) {
      var obj = {};
      if (entries == null) throw new TypeError('Object.fromEntries requires an iterable');
      var list = entries;
      /* 同时接受 Map（有 forEach）与二维数组 */
      if (typeof list.forEach === 'function' && typeof list.get === 'function') {
        list.forEach(function (value, key) {
          obj[key] = value;
        });
        return obj;
      }
      for (var i = 0; i < list.length; i += 1) {
        var pair = list[i];
        if (pair == null) throw new TypeError('Iterator value is not an entry object');
        if (pair.length < 2) throw new TypeError('Iterator value is not an entry object');
        obj[pair[0]] = pair[1];
      }
      return obj;
    });
  }

  if (typeof Object.hasOwn !== 'function') {
    def(Object, 'hasOwn', function (target, key) {
      if (target === null || target === undefined) throw new TypeError('Cannot convert undefined or null to object');
      return Object.prototype.hasOwnProperty.call(Object(target), key);
    });
  }

  /* --------------------------------------------------------------- 全局对象 */
  if (typeof globalThis === 'undefined') {
    /* Chrome 60 里 self 就是 window；Worker 里也一样 */
    (function () {
      var g = typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : this;
      try {
        defineProperty(g, 'globalThis', { value: g, writable: true, configurable: true });
      } catch (e) {
        g.globalThis = g;
      }
    })();
  }

  if (typeof queueMicrotask !== 'function') {
    var resolved = typeof Promise === 'function' ? Promise.resolve() : null;
    def(window, 'queueMicrotask', function (callback) {
      if (typeof callback !== 'function') throw new TypeError('queueMicrotask expects a function');
      if (resolved) {
        resolved.then(callback);
        return;
      }
      setTimeout(callback, 0);
    });
  }

  /* -------------------------------------------------------- AbortController */
  if (typeof AbortController !== 'function') {
    function AbortSignalStub() {
      this.aborted = false;
      this.onabort = null;
      this._listeners = [];
    }
    AbortSignalStub.prototype.addEventListener = function (type, fn) {
      if (type === 'abort' && typeof fn === 'function') this._listeners.push(fn);
    };
    AbortSignalStub.prototype.removeEventListener = function (type, fn) {
      if (type !== 'abort') return;
      var i = this._listeners.indexOf(fn);
      if (i !== -1) this._listeners.splice(i, 1);
    };
    AbortSignalStub.prototype.dispatchEvent = function () {
      return true;
    };

    function AbortControllerStub() {
      this.signal = new AbortSignalStub();
    }
    AbortControllerStub.prototype.abort = function () {
      var signal = this.signal;
      if (signal.aborted) return;
      signal.aborted = true;
      var event = { type: 'abort', target: signal };
      if (typeof signal.onabort === 'function') signal.onabort(event);
      var listeners = signal._listeners.slice();
      for (var i = 0; i < listeners.length; i += 1) listeners[i].call(signal, event);
    };

    def(window, 'AbortController', AbortControllerStub);
    def(window, 'AbortSignal', AbortSignalStub);
  }

  /* -------------------------------------------------------- structuredClone */
  if (typeof structuredClone !== 'function') {
    /*
     * 只覆盖 JSON 可表达的数据（对象/数组/原始值）。函数、DOM、循环引用会抛错 ——
     * 这与原生行为不同，但调用方本来就在 try/catch 里用它兜底，抛错比给个坏拷贝安全。
     */
    def(window, 'structuredClone', function (value) {
      if (value === undefined || value === null || typeof value !== 'object') return value;
      return JSON.parse(JSON.stringify(value));
    });
  }

  /* ------------------------------------------------------ Element 上的方法 */
  if (typeof Element !== 'undefined') {
    if (!Element.prototype.replaceChildren) {
      def(Element.prototype, 'replaceChildren', function () {
        while (this.firstChild) this.removeChild(this.firstChild);
        for (var i = 0; i < arguments.length; i += 1) {
          var node = arguments[i];
          this.appendChild(typeof node === 'string' ? document.createTextNode(node) : node);
        }
      });
    }
    if (!Element.prototype.toggleAttribute) {
      def(Element.prototype, 'toggleAttribute', function (name, force) {
        var has = this.hasAttribute(name);
        var next = force === undefined ? !has : !!force;
        if (next && !has) this.setAttribute(name, '');
        if (!next && has) this.removeAttribute(name);
        return next;
      });
    }
  }

  /* -------------------------------------------------------- Symbol.asyncIterator */
  if (typeof Symbol === 'function' && !Symbol.asyncIterator) {
    try {
      defineProperty(Symbol, 'asyncIterator', { value: Symbol.for('Symbol.asyncIterator'), configurable: true });
    } catch (e) {
      /* 某些实现不允许改 Symbol，esbuild 降级后的 async generator 有 Symbol.for 兜底，不加也能跑 */
    }
  }

  /* ------------------------------------------------------------ ResizeObserver
   * 最小可用实现：首次 observe 异步回调一次，之后随 window resize / 屏幕旋转重算。
   * Chrome 60 场景下容器尺寸的主要来源就是窗口尺寸，够用。
   * 注意：它必须真的能回调 —— 有些课件用 `'ResizeObserver' in window` 判断后就走这条路。
   */
  if (typeof ResizeObserver !== 'function') {
    var observerList = [];
    var rafScheduled = false;

    function notifyAll() {
      if (rafScheduled) return;
      rafScheduled = true;
      var run = function () {
        rafScheduled = false;
        var snapshot = observerList.slice();
        for (var i = 0; i < snapshot.length; i += 1) snapshot[i]._flush();
      };
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
      else setTimeout(run, 16);
    }

    function ResizeObserverPolyfill(callback) {
      if (!(this instanceof ResizeObserverPolyfill)) throw new TypeError('Failed to construct ResizeObserver');
      if (typeof callback !== 'function') throw new TypeError('ResizeObserver callback must be a function');
      this._callback = callback;
      this._targets = [];
      observerList.push(this);
    }
    ResizeObserverPolyfill.prototype._flush = function () {
      var entries = [];
      for (var i = 0; i < this._targets.length; i += 1) {
        var el = this._targets[i];
        var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : { width: 0, height: 0, top: 0, left: 0 };
        entries.push({
          target: el,
          contentRect: { width: rect.width, height: rect.height, top: rect.top, left: rect.left },
          borderBoxSize: [{ inlineSize: rect.width, blockSize: rect.height }],
          contentBoxSize: [{ inlineSize: rect.width, blockSize: rect.height }],
        });
      }
      if (entries.length) this._callback.call(this, entries, this);
    };
    ResizeObserverPolyfill.prototype.observe = function (el) {
      if (!el || this._targets.indexOf(el) !== -1) return;
      this._targets.push(el);
      var self = this;
      setTimeout(function () {
        self._flush();
      }, 0);
    };
    ResizeObserverPolyfill.prototype.unobserve = function (el) {
      var i = this._targets.indexOf(el);
      if (i !== -1) this._targets.splice(i, 1);
    };
    ResizeObserverPolyfill.prototype.disconnect = function () {
      this._targets.length = 0;
      var i = observerList.indexOf(this);
      if (i !== -1) observerList.splice(i, 1);
    };

    def(window, 'ResizeObserver', ResizeObserverPolyfill);
    window.addEventListener('resize', notifyAll);
    window.addEventListener('orientationchange', notifyAll);
  }
})();
