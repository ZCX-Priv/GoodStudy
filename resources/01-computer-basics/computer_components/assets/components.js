/* ==========================================================================
   computer_components/assets/components.js —— 组成部件课件的页级交互
   只做两件事：自测题即时判分、术语速查过滤。其余（主题、灯箱）由 kit 负责。
   约束：Chrome 80；不用 ||= &&= ??=、.at()、Object.hasOwn、replaceAll
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 自测题 ---------- */
  function initQuiz() {
    var questions = document.querySelectorAll('.q');
    if (!questions.length) return;

    Array.prototype.forEach.call(questions, function (q) {
      if (q.getAttribute('data-kit-bound') === '1') return;
      q.setAttribute('data-kit-bound', '1');

      var answer = q.getAttribute('data-answer');
      var opts = q.querySelectorAll('.opt');
      var feedback = q.querySelector('.feedback');

      Array.prototype.forEach.call(opts, function (opt) {
        opt.addEventListener('click', function () {
          if (q.getAttribute('data-done') === '1') return;
          q.setAttribute('data-done', '1');

          var picked = opt.getAttribute('data-v');
          Array.prototype.forEach.call(opts, function (o) {
            if (o.getAttribute('data-v') === answer) {
              o.className = 'opt correct';
            } else if (o === opt) {
              o.className = 'opt wrong';
            }
          });

          if (feedback) feedback.className = 'feedback show';
        });
      });
    });
  }

  /* ---------- 术语速查 ---------- */
  function initGlossary() {
    var input = document.querySelector('[data-glossary-search]');
    var list = document.querySelector('[data-glossary-list]');
    if (!input || !list) return;

    var terms = list.querySelectorAll('.term');

    input.addEventListener('input', function () {
      var key = input.value.trim().toLowerCase();
      Array.prototype.forEach.call(terms, function (term) {
        if (!key) {
          term.style.display = '';
          return;
        }
        var hay = (term.getAttribute('data-term') || '').toLowerCase();
        term.style.display = hay.indexOf(key) === -1 ? 'none' : '';
      });
    });
  }

  function boot() {
    initQuiz();
    initGlossary();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
