/* 网络安全策略靶场：判定、计分、进度读写逐条移植自原 script.js。
   相对原文件只有三类手术：
   1) 内联样式（description.style.marginBottom / resultIcon.className 写死色 / 进度项 cssText）→ class 切换
   2) 进度条宽度 → .cw-meter__bar 的 --v（全篇登记的唯一数值内联通道）
   3) 选项反馈 .choice-feedback.correct/.incorrect → cw-callout--ok/--danger
   已知原缺陷按任务要求原样保留：currentScore += choice.score 无去重（同题改选会重复加分）。 */

(function () {
  'use strict';

  var currentPage = 'home';
  var currentCase = null;
  var currentStep = 0;
  var currentScore = 0;

  var DIFFICULTY = {
    easy: { text: '简单', tone: 'cw-badge--ok' },
    medium: { text: '中等', tone: 'cw-badge--warn' },
    hard: { text: '困难', tone: 'cw-badge--danger' }
  };

  function difficultyOf(value) {
    return DIFFICULTY[value] || DIFFICULTY.hard;
  }

  /* ---------- 导航 ---------- */
  function initializeNavigation() {
    var navButtons = document.querySelectorAll('.nav-btn');
    Array.prototype.forEach.call(navButtons, function (btn) {
      btn.addEventListener('click', function () {
        var pageId = this.id.replace('-btn', '');
        switchPage(pageId);
      });
    });
  }

  function switchPage(pageId) {
    Array.prototype.forEach.call(document.querySelectorAll('.nav-btn'), function (btn) {
      btn.classList.remove('active');
    });
    document.getElementById(pageId + '-btn').classList.add('active');

    Array.prototype.forEach.call(document.querySelectorAll('.page'), function (page) {
      page.classList.add('hidden');
    });
    document.getElementById(pageId + '-page').classList.remove('hidden');

    currentPage = pageId;

    if (pageId === 'progress') {
      updateProgressDisplay();
    }
  }

  /* ---------- 案例列表 ---------- */
  function loadAttackCases() {
    var container = document.getElementById('attack-cases');
    container.innerHTML = '';
    casesData.attackCases.forEach(function (case_) {
      container.appendChild(createCaseCard(case_, 'attack'));
    });
  }

  function loadResponseCases() {
    var container = document.getElementById('response-cases');
    container.innerHTML = '';
    casesData.responseCases.forEach(function (case_) {
      container.appendChild(createCaseCard(case_, 'response'));
    });
  }

  function createCaseCard(case_, type) {
    var card = document.createElement('div');
    card.className = 'case-card';
    card.onclick = function () {
      startCase(case_, type);
    };

    var isCompleted = type === 'attack'
      ? userProgress.completedAttacks.indexOf(case_.id) >= 0
      : userProgress.completedResponses.indexOf(case_.id) >= 0;

    var score = userProgress.scores[case_.id] || 0;
    var progressText = isCompleted ? '已完成 (' + score + '分)' : '未完成';

    var difficulty = difficultyOf(case_.difficulty);

    card.innerHTML =
      '<h3>' + case_.title + '</h3>' +
      '<p>' + case_.description + '</p>' +
      '<div class="case-meta">' +
        '<span class="cw-badge ' + difficulty.tone + '">' + difficulty.text + '</span>' +
        '<span class="case-progress">' + progressText + '</span>' +
      '</div>';

    return card;
  }

  /* ---------- 案例执行 ---------- */
  function startCase(case_, type) {
    currentCase = case_;
    currentStep = 0;
    currentScore = 0;

    var modal = document.getElementById('case-modal');
    modal.classList.remove('hidden');

    document.getElementById('modal-title').textContent = case_.title;
    document.getElementById('scenario-description').textContent = case_.scenario;

    showStep();
  }

  function showStep() {
    if (!currentCase || currentStep >= currentCase.steps.length) {
      return;
    }

    var step = currentCase.steps[currentStep];
    var stepContent = document.getElementById('step-content');
    var stepTitle = document.getElementById('step-title');
    var nextBtn = document.getElementById('next-btn');

    stepTitle.textContent = step.title;
    stepContent.innerHTML = '';

    var description = document.createElement('p');
    description.textContent = step.description;
    description.className = 'step-desc';
    stepContent.appendChild(description);

    step.choices.forEach(function (choice, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice-option';
      button.textContent = choice.text;
      button.onclick = function () {
        selectChoice(index);
      };
      stepContent.appendChild(button);
    });

    updateProgressBar();

    nextBtn.classList.add('hidden');
  }

  function selectChoice(choiceIndex) {
    var step = currentCase.steps[currentStep];
    var choice = step.choices[choiceIndex];
    var buttons = document.querySelectorAll('.choice-option');
    var stepContent = document.getElementById('step-content');
    var nextBtn = document.getElementById('next-btn');

    Array.prototype.forEach.call(buttons, function (btn, index) {
      btn.classList.remove('selected');
      if (index === choiceIndex) {
        btn.classList.add('selected');
      }
    });

    var existingFeedback = stepContent.querySelector('.choice-feedback');
    if (existingFeedback) {
      existingFeedback.remove();
    }

    var feedback = document.createElement('div');
    feedback.className = 'choice-feedback cw-callout show ' +
      (choice.correct ? 'cw-callout--ok' : 'cw-callout--danger');
    feedback.textContent = choice.feedback;
    stepContent.appendChild(feedback);

    /* 原缺陷保留：不判断是否已作答，改选会重复累加 */
    currentScore += choice.score;

    nextBtn.classList.remove('hidden');
  }

  function nextStep() {
    currentStep++;

    if (currentStep >= currentCase.steps.length) {
      completeCase();
    } else {
      showStep();
    }
  }

  function completeCase() {
    var modal = document.getElementById('case-modal');
    var resultModal = document.getElementById('result-modal');

    modal.classList.add('hidden');
    resultModal.classList.remove('hidden');

    var maxScore = currentCase.steps.reduce(function (total, step) {
      return total + Math.max.apply(null, step.choices.map(function (choice) { return choice.score; }));
    }, 0);

    var scorePercentage = Math.round((currentScore / maxScore) * 100);

    var resultIcon = document.getElementById('result-icon');
    var resultTitle = document.getElementById('result-title');
    var resultDescription = document.getElementById('result-description');
    var finalScore = document.getElementById('final-score');
    var lessonsList = document.getElementById('lessons-list');

    if (scorePercentage >= 70) {
      resultIcon.className = 'result-icon result-icon--ok';
      resultTitle.textContent = '出色完成！';
      resultDescription.textContent = '您展现了优秀的网络安全决策能力。';
    } else {
      resultIcon.className = 'result-icon result-icon--bad';
      resultTitle.textContent = '需要改进';
      resultDescription.textContent = '继续学习和练习，您会做得更好。';
    }

    finalScore.textContent = currentScore + ' / ' + maxScore + ' (' + scorePercentage + '%)';

    lessonsList.innerHTML = '';
    currentCase.lessons.forEach(function (lesson) {
      var li = document.createElement('li');
      li.textContent = lesson;
      lessonsList.appendChild(li);
    });

    saveProgress();
  }

  /* ---------- 进度持久化 ---------- */
  function saveProgress() {
    var caseType = casesData.attackCases.filter(function (c) { return c.id === currentCase.id; }).length
      ? 'attack'
      : 'response';

    if (caseType === 'attack') {
      if (userProgress.completedAttacks.indexOf(currentCase.id) < 0) {
        userProgress.completedAttacks.push(currentCase.id);
      }
    } else {
      if (userProgress.completedResponses.indexOf(currentCase.id) < 0) {
        userProgress.completedResponses.push(currentCase.id);
      }
    }

    userProgress.scores[currentCase.id] = Math.max(userProgress.scores[currentCase.id] || 0, currentScore);
    saveUserProgress();

    loadAttackCases();
    loadResponseCases();
  }

  function updateProgressBar() {
    var progressFill = document.getElementById('progress-fill');
    var progressText = document.getElementById('progress-text');

    var percentage = ((currentStep + 1) / currentCase.steps.length) * 100;
    progressFill.style.setProperty('--v', percentage + '%');
    progressText.textContent = '步骤 ' + (currentStep + 1) + ' / ' + currentCase.steps.length;
  }

  function updateProgressDisplay() {
    document.getElementById('completed-attacks').textContent = userProgress.completedAttacks.length;
    document.getElementById('completed-responses').textContent = userProgress.completedResponses.length;

    var totalScore = Object.keys(userProgress.scores).reduce(function (sum, key) {
      return sum + userProgress.scores[key];
    }, 0);
    document.getElementById('total-score').textContent = totalScore;

    var progressList = document.getElementById('progress-list');
    progressList.innerHTML = '';

    var attackHeader = document.createElement('h4');
    attackHeader.textContent = '攻击案例进度';
    attackHeader.className = 'prog-group';
    progressList.appendChild(attackHeader);

    casesData.attackCases.forEach(function (case_) {
      progressList.appendChild(createProgressItem(case_, 'attack'));
    });

    var responseHeader = document.createElement('h4');
    responseHeader.textContent = '应急案例进度';
    responseHeader.className = 'prog-group prog-group--gap';
    progressList.appendChild(responseHeader);

    casesData.responseCases.forEach(function (case_) {
      progressList.appendChild(createProgressItem(case_, 'response'));
    });
  }

  function createProgressItem(case_, type) {
    var item = document.createElement('div');
    item.className = 'prog-item';

    var isCompleted = type === 'attack'
      ? userProgress.completedAttacks.indexOf(case_.id) >= 0
      : userProgress.completedResponses.indexOf(case_.id) >= 0;

    var score = userProgress.scores[case_.id] || 0;
    var status = isCompleted ? '已完成 (' + score + '分)' : '未完成';
    var statusTone = isCompleted ? 'prog-item__status--ok' : 'prog-item__status--idle';
    var difficulty = difficultyOf(case_.difficulty);

    item.innerHTML =
      '<div class="prog-item__row">' +
        '<div>' +
          '<span class="prog-item__title">' + case_.title + '</span>' +
          '<div class="prog-item__meta">难度: ' + difficulty.text + '</div>' +
        '</div>' +
        '<span class="prog-item__status ' + statusTone + '">' + status + '</span>' +
      '</div>';

    return item;
  }

  /* ---------- 关闭与重置 ---------- */
  function closeModal() {
    document.getElementById('case-modal').classList.add('hidden');
    currentCase = null;
    currentStep = 0;
    currentScore = 0;
  }

  function closeResultModal() {
    document.getElementById('result-modal').classList.add('hidden');
  }

  function resetCase() {
    if (currentCase) {
      currentStep = 0;
      currentScore = 0;
      showStep();
    }
  }

  function restartCase() {
    closeResultModal();
    if (currentCase) {
      var caseType = casesData.attackCases.filter(function (c) { return c.id === currentCase.id; }).length
        ? 'attack'
        : 'response';
      startCase(currentCase, caseType);
    }
  }

  /* ---------- 启动 ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    loadUserProgress();
    initializeNavigation();
    loadAttackCases();
    loadResponseCases();
    updateProgressDisplay();
  });

  /* 点遮罩关闭 */
  document.addEventListener('click', function (event) {
    var caseModal = document.getElementById('case-modal');
    var resultModal = document.getElementById('result-modal');

    if (event.target === caseModal) {
      closeModal();
    }

    if (event.target === resultModal) {
      closeResultModal();
    }
  });

  /* Esc 关闭 */
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      var caseModal = document.getElementById('case-modal');
      var resultModal = document.getElementById('result-modal');

      if (!caseModal.classList.contains('hidden')) {
        closeModal();
      }

      if (!resultModal.classList.contains('hidden')) {
        closeResultModal();
      }
    }
  });

  /* 内联 onclick 需要的全局入口（与原 script.js 的全局函数一一对应） */
  window.switchPage = switchPage;
  window.closeModal = closeModal;
  window.closeResultModal = closeResultModal;
  window.resetCase = resetCase;
  window.restartCase = restartCase;
  window.nextStep = nextStep;
})();
