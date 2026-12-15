/**
 * js/app.js
 * Main application controller: tab navigation, Teacher Mode, Show Reasoning toggle,
 * shared toolbar actions, and lifecycle management for topic modules.
 */
(function () {
  'use strict';

  const Topics = window.AngleLab.Topics;
  const Quiz = window.AngleLab.Quiz;

  let activeTab = 'home';
  let activeModule = null;
  let showReasoning = true;

  const viewHome = document.getElementById('view-home');
  const viewTopic = document.getElementById('view-topic');
  const viewQuiz = document.getElementById('view-quiz');
  const workspaceGrid = viewTopic.querySelector('.workspace-grid');

  const topicTitle = document.getElementById('topicTitle');
  const topicSubtitle = document.getElementById('topicSubtitle');
  const proofBanner = document.getElementById('proofBanner');

  const appCtx = {
    svg: document.getElementById('stageSvg'),
    controlsEl: document.getElementById('topicControls'),
    readoutsEl: document.getElementById('liveReadouts'),
    reasoningEl: document.getElementById('reasoningBody'),
    hintEl: document.getElementById('studentHintBox'),
    statusPill: document.getElementById('statusPill'),
    setProofBanner: function (msg) {
      if (!msg) {
        proofBanner.classList.add('hidden');
        proofBanner.textContent = '';
      } else {
        proofBanner.classList.remove('hidden');
        proofBanner.textContent = msg;
      }
    }
  };

  function switchTab(tabId) {
    if (activeModule && activeModule.unmount) {
      activeModule.unmount();
      activeModule = null;
    }

    activeTab = tabId;

    // Update tab buttons
    document.querySelectorAll('.nav-tab').forEach(function (btn) {
      const isMatch = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    // Toggle main views
    viewHome.classList.toggle('active', tabId === 'home');
    viewQuiz.classList.toggle('active', tabId === 'quiz');
    viewTopic.classList.toggle('active', tabId !== 'home' && tabId !== 'quiz');

    if (tabId === 'quiz') {
      Quiz.open();
      return;
    }

    if (tabId !== 'home' && Topics[tabId]) {
      activeModule = Topics[tabId];
      topicTitle.textContent = activeModule.title;
      topicSubtitle.textContent = activeModule.subtitle;
      appCtx.setProofBanner('');
      activeModule.mount(appCtx);
    }
  }

  // Top navigation tabs
  document.querySelectorAll('.nav-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchTab(btn.getAttribute('data-tab'));
    });
  });

  // Home page jump buttons
  document.querySelectorAll('[data-jump]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchTab(btn.getAttribute('data-jump'));
    });
  });

  // Teacher Mode toggle
  const teacherBtn = document.getElementById('teacherModeBtn');
  teacherBtn.addEventListener('click', function () {
    const enabled = document.body.classList.toggle('teacher-mode');
    teacherBtn.classList.toggle('active', enabled);
    teacherBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
  });

  // Show/Hide Reasoning toggle
  const reasoningBtn = document.getElementById('btnToggleReasoning');
  reasoningBtn.addEventListener('click', function () {
    showReasoning = !showReasoning;
    workspaceGrid.classList.toggle('hide-reasoning', !showReasoning);
    reasoningBtn.classList.toggle('active', showReasoning);
    reasoningBtn.setAttribute('aria-pressed', showReasoning ? 'true' : 'false');
  });

  // Shared topic toolbar actions
  document.getElementById('btnPlayProof').addEventListener('click', function () {
    if (activeModule && activeModule.playProof) activeModule.playProof();
  });

  document.getElementById('btnRandomize').addEventListener('click', function () {
    if (activeModule && activeModule.randomize) activeModule.randomize();
  });

  document.getElementById('btnReset').addEventListener('click', function () {
    if (activeModule && activeModule.reset) activeModule.reset();
  });

  // Initialize Quiz module
  Quiz.init();
})();
