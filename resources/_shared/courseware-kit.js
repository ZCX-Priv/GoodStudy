/* ==========================================================================
   courseware-kit.js —— 课件页面共享交互
   规范来源：docs/03-components.md
   硬约束：Chrome 80 可运行。不用 ||= &&= ??=、Array.prototype.at、Object.hasOwn、
          String.replaceAll、structuredClone。原生 HTML5 拖拽，不引第三方库。
   ========================================================================== */
(function () {
  'use strict';

  var THEME_KEY = 'courseware-theme';

  /* 自己这个脚本的 URL：兜底图标就放在同目录，必须按绝对/相对路径都能拼对 */
  var SELF_SRC = (function () {
    var s = document.currentScript;
    if (s && s.src) return s.src;
    var list = document.getElementsByTagName('script');
    for (var i = list.length - 1; i >= 0; i -= 1) {
      if (list[i].src && list[i].src.indexOf('courseware-kit.js') !== -1) return list[i].src;
    }
    return '';
  })();
  var FALLBACK_SRC = SELF_SRC ? SELF_SRC.replace(/[^\/]*$/, 'icon-fallback.js') : '';
  var FALLBACK_LOADING = false;

  /* 兜底表按需加载：只有宿主图标桥不可用时才会走到这里 */
  function loadFallbackIcons(then) {
    if (FALLBACK_LOADING || !FALLBACK_SRC) return;
    FALLBACK_LOADING = true;
    var script = document.createElement('script');
    script.src = FALLBACK_SRC;
    script.onload = function () {
      FALLBACK_LOADING = false;
      then();
    };
    script.onerror = function () {
      FALLBACK_LOADING = false;
    };
    document.head.appendChild(script);
  }

  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  /* ---------- 主题同步 ---------- */
  var KitTheme = {
    /** 只改 DOM：用于接收宿主下发的主题，不回写不广播，避免来回弹 */
    apply: function (theme) {
      if (theme !== 'dark' && theme !== 'light') return;
      document.documentElement.setAttribute('data-theme', theme);
    },
    /** 主动切换：改 DOM + 写 localStorage + 通知宿主（课件侧的唯一切换入口） */
    set: function (theme) {
      if (theme !== 'dark' && theme !== 'light') return;
      document.documentElement.setAttribute('data-theme', theme);
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (e) {
        /* 隐私模式下可能写入失败 */
      }
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'goodstudy-theme-change', theme: theme }, '*');
        }
      } catch (e) {
        /* 跨域时忽略 */
      }
    },
    current: function () {
      var attr = document.documentElement.getAttribute('data-theme');
      return attr === 'dark' ? 'dark' : 'light';
    },
    init: function () {
      var self = this;
      /* 宿主切主题时 postMessage 通知 */
      window.addEventListener('message', function (event) {
        var data = event.data;
        if (!data || typeof data !== 'object') return;
        if (data.type === 'goodstudy-theme') self.apply(data.theme);
      });
      /* 同源 iframe 里直接改 localStorage 的情况（storage 事件） */
      window.addEventListener('storage', function (event) {
        if (event.key === THEME_KEY) self.apply(event.newValue);
      });
    },
  };

  /* ---------- 折叠面板 ---------- */
  function initFolds() {
    $$('[data-kit-fold]').forEach(function (fold) {
      var trigger = $('.cw-fold__trigger', fold);
      var panel = $('.cw-fold__panel', fold);
      if (!trigger || !panel) return;
      trigger.addEventListener('click', function () {
        var open = fold.className.indexOf('cw-fold--on') !== -1;
        if (open) {
          fold.className = fold.className.replace(' cw-fold--on', '');
          panel.hidden = true;
          trigger.setAttribute('aria-expanded', 'false');
        } else {
          fold.className = fold.className + ' cw-fold--on';
          panel.hidden = false;
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  /* ---------- 选项卡 ---------- */
  function initTabs() {
    $$('[data-kit-tabs]').forEach(function (root) {
      var tabs = $$('.cw-tabs__tab', root);
      var panels = $$('[data-tabs-panel]', root);
      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          var key = tab.getAttribute('data-tab');
          tabs.forEach(function (t) {
            var on = t === tab;
            t.className = on ? 'cw-tabs__tab cw-tabs__tab--on' : 'cw-tabs__tab';
            t.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          panels.forEach(function (p) {
            p.hidden = p.getAttribute('data-tabs-panel') !== key;
          });
        });
      });
    });
  }

  /* ---------- 翻牌 ---------- */
  function initFlips() {
    $$('[data-kit-flip]').forEach(function (card) {
      function toggle() {
        var on = card.className.indexOf('cw-flip--on') !== -1;
        card.className = on
          ? card.className.replace(' cw-flip--on', '')
          : card.className + ' cw-flip--on';
      }
      card.addEventListener('click', toggle);
      card.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggle();
        }
      });
    });
  }

  /* ---------- 测验 ---------- */
  function initQuizzes() {
    $$('[data-kit-quiz]').forEach(function (quiz) {
      /* 幂等：重复调用不会叠加监听 */
      if (quiz.getAttribute('data-kit-bound') === '1') return;
      quiz.setAttribute('data-kit-bound', '1');

      var scoreEl = $('[data-quiz-score]', quiz);
      var questions = $$('.cw-quiz__q', quiz);

      function countCorrect() {
        var n = 0;
        questions.forEach(function (q) {
          if (q.getAttribute('data-state') === 'ok') n += 1;
        });
        if (scoreEl) scoreEl.textContent = String(n);
        return n;
      }

      questions.forEach(function (q) {
        var answer = q.getAttribute('data-answer');
        var opts = $$('.cw-quiz__opt', q);
        var feedback = $('.cw-quiz__feedback', q);

        opts.forEach(function (opt) {
          opt.addEventListener('click', function () {
            /* 已答过就不再改，重做走重置按钮 */
            if (q.getAttribute('data-state')) return;

            var picked = opt.getAttribute('data-opt');
            var ok = picked === answer;
            q.setAttribute('data-state', ok ? 'ok' : 'bad');

            opts.forEach(function (o) {
              if (o.getAttribute('data-opt') === answer) {
                o.className = 'cw-quiz__opt cw-quiz__opt--ok cw-quiz__opt--locked';
              } else if (o === opt) {
                o.className = 'cw-quiz__opt cw-quiz__opt--bad cw-quiz__opt--locked';
              } else {
                o.className = 'cw-quiz__opt cw-quiz__opt--locked';
              }
            });

            if (feedback) feedback.hidden = false;
            countCorrect();
          });
        });
      });

      var reset = $('[data-quiz-reset]', quiz);
      if (reset) {
        reset.addEventListener('click', function () {
          questions.forEach(function (q) {
            q.removeAttribute('data-state');
            $$('.cw-quiz__opt', q).forEach(function (o) {
              o.className = 'cw-quiz__opt';
            });
            var feedback = $('.cw-quiz__feedback', q);
            if (feedback) feedback.hidden = true;
          });
          countCorrect();
        });
      }

      countCorrect();
    });
  }

  /* ---------- 拖拽归类 ---------- */
  function initDnd() {
    $$('[data-kit-dnd]').forEach(function (root) {
      if (root.getAttribute('data-kit-bound') === '1') return;
      root.setAttribute('data-kit-bound', '1');

      var items = $$('.cw-dnd__item', root);
      var zones = $$('.cw-dnd__zone', root);
      var verdict = $('[data-dnd-verdict]', root);
      var dragging = null;

      items.forEach(function (item) {
        item.setAttribute('draggable', 'true');
        item.addEventListener('dragstart', function (event) {
          dragging = item;
          item.className = item.className + ' cw-dnd__item--dragging';
          if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
            try {
              event.dataTransfer.setData('text/plain', item.textContent);
            } catch (e) {
              /* 老浏览器可能拒绝，忽略 */
            }
          }
        });
        item.addEventListener('dragend', function () {
          item.className = item.className.replace(' cw-dnd__item--dragging', '');
          dragging = null;
        });
      });

      function checkAll() {
        if (!verdict) return;
        var total = items.length;
        var placed = $$('.cw-dnd__item--done', root).length;
        if (placed === 0) {
          verdict.hidden = true;
          return;
        }
        verdict.hidden = false;
        if (placed === total) {
          verdict.className = 'cw-verdict cw-verdict--ok';
          verdict.textContent = '全部归位：' + placed + ' / ' + total;
        } else {
          verdict.className = 'cw-verdict';
          verdict.textContent = '已归位 ' + placed + ' / ' + total;
        }
      }

      zones.forEach(function (zone) {
        zone.addEventListener('dragover', function (event) {
          event.preventDefault();
          zone.className = zone.className + (zone.className.indexOf('cw-dnd__zone--over') === -1 ? ' cw-dnd__zone--over' : '');
        });
        zone.addEventListener('dragleave', function () {
          zone.className = zone.className.replace(' cw-dnd__zone--over', '');
        });
        zone.addEventListener('drop', function (event) {
          event.preventDefault();
          zone.className = zone.className.replace(' cw-dnd__zone--over', '');
          if (!dragging) return;

          var want = dragging.getAttribute('data-answer');
          var accept = zone.getAttribute('data-accept');
          dragging.className = dragging.className.replace(' cw-dnd__item--bad', '');

          if (!want || want === accept) {
            dragging.className = dragging.className + ' cw-dnd__item--done';
            dragging.setAttribute('draggable', 'false');
            zone.appendChild(dragging);
          } else {
            dragging.className = dragging.className + ' cw-dnd__item--bad';
            window.setTimeout(function () {
              dragging.className = dragging.className.replace(' cw-dnd__item--bad', '');
            }, 900);
          }
          checkAll();
        });
      });

      var reset = $('[data-dnd-reset]', root);
      if (reset) {
        reset.addEventListener('click', function () {
          var pool = $('.cw-dnd__pool', root);
          items.forEach(function (item) {
            item.className = 'cw-dnd__item';
            item.setAttribute('draggable', 'true');
            if (pool) pool.appendChild(item);
          });
          if (verdict) {
            verdict.hidden = true;
            verdict.textContent = '';
          }
        });
      }
    });
  }

  /* ---------- 灯箱 ---------- */
  var Lightbox = {
    el: null,
    init: function () {
      var self = this;
      $$('[data-kit-lightbox]').forEach(function (img) {
        img.className = img.className + ' cw-figure__img--clickable';
        img.addEventListener('click', function () {
          self.open(img.getAttribute('src'), img.getAttribute('alt') || '');
        });
      });
    },
    open: function (src, alt) {
      var self = this;
      if (!this.el) {
        var box = document.createElement('div');
        box.className = 'cw-lightbox';
        box.innerHTML =
          '<div class="cw-lightbox__bar"><button type="button" class="cw-btn cw-btn--sm" data-lightbox-close>关闭 Esc</button></div>' +
          '<img class="cw-lightbox__img" alt="">' +
          '<p class="cw-lightbox__cap"></p>';
        document.body.appendChild(box);
        box.addEventListener('click', function (event) {
          var target = event.target;
          if (target === box || (target.getAttribute && target.getAttribute('data-lightbox-close') !== null)) {
            self.close();
          }
        });
        document.addEventListener('keydown', function (event) {
          if (event.key === 'Escape') self.close();
        });
        this.el = box;
      }
      var img = this.el.querySelector('.cw-lightbox__img');
      var cap = this.el.querySelector('.cw-lightbox__cap');
      img.setAttribute('src', src);
      img.setAttribute('alt', alt);
      cap.textContent = alt;
      cap.hidden = !alt;
      this.el.hidden = false;
      document.body.style.overflow = 'hidden';
    },
    close: function () {
      if (!this.el) return;
      this.el.hidden = true;
      document.body.style.overflow = '';
    },
  };

  /* 兜底图标：宿主桥不可用（例如直接双击打开 file://）时使用。
     新增图标时，这里与 src/lib/icons.tsx 白名单要一起加，见 docs/03-components.md */


  /* ---------- 章节定位（单文件课件） ---------- */
  var KitNav = {
    highlight: function (el) {
      if (!el) return;
      if (el.className.indexOf('cw-chapter--target') === -1) {
        el.className = el.className + ' cw-chapter--target';
      }
      window.setTimeout(function () {
        el.className = el.className.replace(' cw-chapter--target', '');
      }, 1400);
    },
    goto: function (anchor, smooth) {
      if (!anchor) return false;
      var el = document.getElementById(String(anchor));
      if (!el) return false;

      /* 跨度太大时平滑滚动会耗时好几秒，反而像卡住；近距离才用动画 */
      var distance = Math.abs(el.getBoundingClientRect().top);
      var useSmooth = smooth && distance < 2400;

      if (el.scrollIntoView) {
        if (useSmooth) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          el.scrollIntoView(true);
        }
      }
      /* 先告诉宿主"我到了这一章"，再静音一会儿，避免途中经过的章节把指示带跑 */
      KitSpy.reportNow(String(anchor));
      KitSpy.suppress(520);
      this.highlight(el);
      return true;
    },
    init: function () {
      var self = this;
      window.addEventListener('message', function (event) {
        var data = event.data;
        if (!data || typeof data !== 'object') return;
        if (data.type === 'goodstudy-goto' && data.anchor) self.goto(String(data.anchor), true);
      });
      if (window.location.hash && window.location.hash.length > 1) {
        self.highlight(document.getElementById(decodeURIComponent(window.location.hash.slice(1))));
      }
    },
  };


  /* ---------- 当前章节监听（侧栏滚动指示） ---------- */
  var KitSpy = {
    current: '',
    suppressUntil: 0,

    /** 立刻上报（跳转时用，绕过静音与去重） */
    reportNow: function (anchor) {
      if (!anchor) return;
      this.current = anchor;
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'goodstudy-chapter', anchor: anchor }, '*');
        }
      } catch (e) {
        /* 跨域忽略 */
      }
    },

    /** 值真的变了才上报，避免长页滚动把宿主刷爆 */
    report: function (anchor) {
      if (!anchor || anchor === this.current) return;
      if (Date.now() < this.suppressUntil) return;
      this.reportNow(anchor);
    },

    /** 跳转后短暂静音 */
    suppress: function (ms) {
      this.suppressUntil = Date.now() + (ms || 400);
    },

    init: function () {
      var self = this;
      var chapters = document.querySelectorAll('.cw-chapter');
      if (!chapters.length) return;
      var list = Array.prototype.slice.call(chapters);

      if (typeof IntersectionObserver === 'function') {
        var visible = {};
        var io = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              var id = entry.target.id;
              if (!id) return;
              if (entry.isIntersecting) visible[id] = true;
              else delete visible[id];
            });
            /* 始终取 DOM 顺序里最靠上的可见章节：长章节滚动时不会来回跳 */
            for (var i = 0; i < list.length; i += 1) {
              var id = list[i].id;
              if (id && visible[id]) {
                self.report(id);
                return;
              }
            }
          },
          { rootMargin: '-72px 0px -55% 0px', threshold: 0 }
        );
        list.forEach(function (ch) {
          if (ch.id) io.observe(ch);
        });
      } else {
        /* 降级：滚动 + 节流 */
        var timer = null;
        window.addEventListener('scroll', function () {
          if (timer) return;
          timer = window.setTimeout(function () {
            timer = null;
            var top = window.pageYOffset || document.documentElement.scrollTop || 0;
            var best = '';
            for (var i = 0; i < list.length; i += 1) {
              if (list[i].offsetTop - 96 <= top) best = list[i].id;
            }
            self.report(best || (list[0] && list[0].id) || '');
          }, 120);
        });
      }

      /* 首屏主动报一次，宿主一打开就有指示 */
      window.setTimeout(function () {
        var hash = window.location.hash ? decodeURIComponent(window.location.hash.slice(1)) : '';
        self.reportNow(hash || (list[0] && list[0].id) || '');
      }, 260);
    },
  };

  /* ---------- 图标渲染 ---------- */
  function renderIcons() {
    var nodes = document.querySelectorAll('[data-lucide]');
    if (!nodes.length) return 0;

    /* 优先用宿主图标桥：同源 iframe 才有，且带白名单 */
    try {
      if (window.parent && window.parent !== window && window.parent.HostIcons && window.parent.HostIcons.render) {
        var done = window.parent.HostIcons.render(document);
        if (done > 0) return done;
      }
    } catch (e) {
      /* 跨域或宿主未就绪，走兜底 */
    }

    /* 兜底表不在首屏里：宿主桥不可用时才加载，加载完重跑一次 */
    var icons = window.__COURSEWARE_FALLBACK_ICONS__;
    if (!icons) {
      loadFallbackIcons(function () {
        renderIcons();
      });
      return 0;
    }

    var count = 0;
    Array.prototype.forEach.call(nodes, function (el) {
      if (el.getAttribute('data-host-icons-done') === '1' || el.getAttribute('data-icon-done') === '1') return;
      var name = el.getAttribute('data-lucide') || '';
      var svg = icons[name];
      if (!svg) return;
      el.innerHTML = svg;
      el.setAttribute('data-icon-done', '1');
      count += 1;
    });
    return count;
  }

  /* ---------- 启动 ---------- */
  /* ---------- 就绪上报 ---------- */
  /**
   * 告诉宿主「这一页真的立住了」：DOM 建完、交互绑完、图标画完。
   * 宿主收到才撑加载遮罩；收不到时宿主会在 iframe load 后 3 秒兜底。
   * 新增消息类型不改变任何现有通道（主题 / 章节上报）的行为。
   */
  function reportReady() {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'goodstudy-ready' }, '*');
      }
    } catch (e) {
      /* 跟过去一样：跨域时忽略 */
    }
  }

  function boot() {
    KitTheme.init();
    initFolds();
    initTabs();
    initFlips();
    initQuizzes();
    initDnd();
    initOpenLinks();
    Lightbox.init();
    KitNav.init();
    KitSpy.init();
    renderIcons();
    /* 图标渲染之后再报：宿主看到图标的瞬间不会还在加载遮罩下 */
    reportReady();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* ---------------- 请求宿主在平台内打开另一个课件 ----------------
   * 用法：<button data-kit-open="分类/条目" data-kit-open-href="相对路径">
   * 在宿主 iframe 里 → postMessage 让宿主开标签页（与点侧栏一致）；
   * 独立打开页面 → 退回 href 跳转，不会变成死按钮。
   */
  function kitOpenItem(id, hrefFallback) {
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({ type: 'goodstudy-open', id: String(id) }, '*');
        return true;
      } catch (e) {
        /* 跨域父窗口：退化为普通跳转 */
      }
    }
    if (hrefFallback) window.location.href = hrefFallback;
    return false;
  }

  function initOpenLinks() {
    document.addEventListener('click', function (event) {
      var el = event.target;
      while (el && el !== document) {
        if (el.getAttribute) {
          var id = el.getAttribute('data-kit-open');
          if (id) {
            event.preventDefault();
            kitOpenItem(id, el.getAttribute('data-kit-open-href'));
            return;
          }
        }
        el = el.parentNode;
      }
    });
  }

  window.CoursewareKit = {
    theme: KitTheme,
    nav: KitNav,
    spy: KitSpy,
    renderIcons: renderIcons,
    lightbox: Lightbox,
    initQuizzes: initQuizzes,
    initDnd: initDnd,
    initFlips: initFlips,
    openItem: kitOpenItem,
  };
})();
