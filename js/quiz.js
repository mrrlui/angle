/**
 * js/quiz.js
 * Interactive Quiz / Check Mode:
 * Generates diagrams across all 6 topics asking either "Find x" or "Name the reason",
 * with instant feedback, score tracking, and a worked step-by-step solution.
 */
window.AngleLab = window.AngleLab || {};

window.AngleLab.Quiz = (function () {
  'use strict';

  const G = window.AngleLab.Geom;

  const REASONS = [
    'Angle sum of a triangle = 180°',
    'Adjacent angles on a straight line = 180°',
    'Angles at a point = 360°',
    'Vertically opposite angles are equal',
    'Corresponding angles are equal (parallel lines)',
    'Alternate angles are equal (parallel lines)',
    'Co-interior angles add to 180° (parallel lines)'
  ];

  let score = 0;
  let total = 0;
  let currentQ = null;
  let answered = false;

  const els = {};

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function pickDistractors(correctReason) {
    const others = shuffle(REASONS.filter(function (r) { return r !== correctReason; })).slice(0, 3);
    return shuffle([correctReason].concat(others));
  }

  /** Question generators for each topic */
  function makeQuestion() {
    const mode = Math.random() < 0.6 ? 'find_x' : 'name_reason';
    const type = randInt(0, 6);

    if (type === 0) {
      // Triangle sum
      const a = randInt(35, 85);
      const b = randInt(35, 130 - a);
      const x = 180 - a - b;
      return {
        mode: mode,
        topic: 'Triangle Sum',
        answerNum: x,
        reason: REASONS[0],
        prompt: mode === 'find_x'
          ? 'Find the missing angle x in the triangle.'
          : 'Which geometric reason allows you to find x?',
        solution: 'x = 180° − ' + a + '° − ' + b + '° = <strong>' + x + '°</strong>.<br>Reason: <em>' + REASONS[0] + '</em>.',
        draw: function (svg) {
          const A = { x: 400, y: 95 }, B = { x: 180, y: 390 }, C = { x: 620, y: 390 };
          G.el('polygon', { points: '400,95 180,390 620,390', fill: '#f8fafc', stroke: '#0f172a', 'stroke-width': 3.5 }, svg);
          G.drawInteriorWedge(svg, B, A, C, { r: 46, labelR: 72, color: 'blue',   label: 'x' });
          G.drawInteriorWedge(svg, A, B, C, { r: 46, labelR: 74, color: 'green',  label: a + '°' });
          G.drawInteriorWedge(svg, A, C, B, { r: 46, labelR: 74, color: 'orange', label: b + '°' });
        }
      };
    }

    if (type === 1) {
      // Straight line
      const a = randInt(32, 148);
      const x = 180 - a;
      return {
        mode: mode,
        topic: 'Straight Line',
        answerNum: x,
        reason: REASONS[1],
        prompt: mode === 'find_x'
          ? 'Find angle x on the straight line.'
          : 'Which geometric reason connects ' + a + '° and x?',
        solution: 'x = 180° − ' + a + '° = <strong>' + x + '°</strong>.<br>Reason: <em>' + REASONS[1] + '</em>.',
        draw: function (svg) {
          const O = { x: 400, y: 350 };
          G.el('line', { x1: 110, y1: O.y, x2: 690, y2: O.y, stroke: '#0f172a', 'stroke-width': 4 }, svg);
          const r = Math.PI + G.rad(a);
          G.el('line', { x1: O.x, y1: O.y, x2: O.x + 210 * Math.cos(r), y2: O.y + 210 * Math.sin(r), stroke: '#0f172a', 'stroke-width': 3.5 }, svg);
          G.drawAngleWedge(svg, { cx: O.x, cy: O.y, r: 72, labelR: 110, startRad: Math.PI, endRad: r, color: 'blue', label: a + '°' });
          G.drawAngleWedge(svg, { cx: O.x, cy: O.y, r: 72, labelR: 110, startRad: r, endRad: Math.PI * 2, color: 'green', label: 'x' });
        }
      };
    }

    if (type === 2) {
      // Angles at a point
      const a = randInt(75, 145);
      const b = randInt(80, 145);
      const x = 360 - a - b;
      return {
        mode: mode,
        topic: 'Angles at a Point',
        answerNum: x,
        reason: REASONS[2],
        prompt: mode === 'find_x'
          ? 'Find angle x around the center point.'
          : 'Which geometric reason allows you to find x?',
        solution: 'x = 360° − ' + a + '° − ' + b + '° = <strong>' + x + '°</strong>.<br>Reason: <em>' + REASONS[2] + '</em>.',
        draw: function (svg) {
          const O = { x: 400, y: 260 };
          const angs = [0, G.rad(a), G.rad(a + b)];
          G.drawAngleWedge(svg, { cx: O.x, cy: O.y, r: 70, labelR: 110, startRad: angs[0], endRad: angs[1], color: 'blue', label: a + '°' });
          G.drawAngleWedge(svg, { cx: O.x, cy: O.y, r: 70, labelR: 110, startRad: angs[1], endRad: angs[2], color: 'green', label: b + '°' });
          G.drawAngleWedge(svg, { cx: O.x, cy: O.y, r: 70, labelR: 110, startRad: angs[2], endRad: Math.PI * 2, color: 'orange', label: 'x' });
          angs.forEach(function (ar) {
            G.el('line', { x1: O.x, y1: O.y, x2: O.x + 190 * Math.cos(ar), y2: O.y + 190 * Math.sin(ar), stroke: '#0f172a', 'stroke-width': 3.5 }, svg);
          });
        }
      };
    }

    if (type === 3) {
      // Vertically opposite
      const a = randInt(34, 140);
      const x = a;
      return {
        mode: mode,
        topic: 'Vertically Opposite',
        answerNum: x,
        reason: REASONS[3],
        prompt: mode === 'find_x'
          ? 'Two straight lines intersect. Find angle x.'
          : 'Which geometric reason gives the value of x?',
        solution: 'x = <strong>' + x + '°</strong>.<br>Reason: <em>' + REASONS[3] + '</em>.',
        draw: function (svg) {
          const O = { x: 400, y: 260 };
          const r1 = G.rad(12), r2 = G.rad(12 + a);
          [r1, r2].forEach(function (r) {
            G.el('line', {
              x1: O.x - 230 * Math.cos(r), y1: O.y - 230 * Math.sin(r),
              x2: O.x + 230 * Math.cos(r), y2: O.y + 230 * Math.sin(r),
              stroke: '#0f172a', 'stroke-width': 3.8
            }, svg);
          });
          G.drawAngleWedge(svg, { cx: O.x, cy: O.y, r: 64, labelR: 102, startRad: r1, endRad: r2, color: 'purple', label: a + '°' });
          G.drawAngleWedge(svg, { cx: O.x, cy: O.y, r: 64, labelR: 102, startRad: r1 + Math.PI, endRad: r2 + Math.PI, color: 'purple', label: 'x' });
        }
      };
    }

    // Parallel lines: type 4 = corresponding, 5 = alternate, 6 = co-interior
    const trDeg = randInt(48, 128);
    const trR = G.rad(trDeg);
    const trUp = trR + Math.PI;
    const given = Math.round(G.deg(G.sweepRad(trUp, 0)));
    const isCo = type === 6;
    const x = isCo ? (180 - given) : given;
    const reasonIdx = type === 4 ? 4 : (type === 5 ? 5 : 6);
    const col = type === 4 ? 'blue' : (type === 5 ? 'green' : 'orange');

    return {
      mode: mode,
      topic: type === 4 ? 'Corresponding Angles' : (type === 5 ? 'Alternate Angles' : 'Co-interior Angles'),
      answerNum: x,
      reason: REASONS[reasonIdx],
      prompt: mode === 'find_x'
        ? 'The two horizontal lines are parallel. Find angle x.'
        : 'The two horizontal lines are parallel. Which reason connects the two angles?',
      solution: (isCo ? 'x = 180° − ' + given + '° = ' : 'x = ') + '<strong>' + x + '°</strong>.<br>Reason: <em>' + REASONS[reasonIdx] + '</em>.',
      draw: function (svg) {
        G.el('line', { x1: 100, y1: 165, x2: 700, y2: 165, stroke: '#0f172a', 'stroke-width': 4 }, svg);
        G.el('line', { x1: 100, y1: 355, x2: 700, y2: 355, stroke: '#0f172a', 'stroke-width': 4 }, svg);
        G.drawParallelArrows(svg, { x: 175, y: 165 }, { x: 1, y: 0 }, 2, '#0f172a');
        G.drawParallelArrows(svg, { x: 175, y: 355 }, { x: 1, y: 0 }, 2, '#0f172a');

        const mid = { x: 400, y: 260 };
        const ta = { x: mid.x - 240 * Math.cos(trR), y: mid.y - 240 * Math.sin(trR) };
        const tb = { x: mid.x + 240 * Math.cos(trR), y: mid.y + 240 * Math.sin(trR) };
        G.el('line', { x1: ta.x, y1: ta.y, x2: tb.x, y2: tb.y, stroke: '#334155', 'stroke-width': 3.5 }, svg);

        const P = G.lineIntersection({ x: 100, y: 165 }, { x: 700, y: 165 }, ta, tb);
        const Q = G.lineIntersection({ x: 100, y: 355 }, { x: 700, y: 355 }, ta, tb);

        if (type === 4) {
          G.drawAngleWedge(svg, { cx: P.x, cy: P.y, r: 48, labelR: 78, startRad: trUp, endRad: 0, color: col, label: given + '°' });
          G.drawAngleWedge(svg, { cx: Q.x, cy: Q.y, r: 48, labelR: 78, startRad: trUp, endRad: 0, color: col, label: 'x' });
        } else if (type === 5) {
          G.drawAngleWedge(svg, { cx: P.x, cy: P.y, r: 48, labelR: 78, startRad: trR, endRad: Math.PI, color: col, label: given + '°' });
          G.drawAngleWedge(svg, { cx: Q.x, cy: Q.y, r: 48, labelR: 78, startRad: trUp, endRad: 0, color: col, label: 'x' });
        } else {
          G.drawAngleWedge(svg, { cx: P.x, cy: P.y, r: 48, labelR: 78, startRad: 0, endRad: trR, color: col, label: 'x' });
          G.drawAngleWedge(svg, { cx: Q.x, cy: Q.y, r: 48, labelR: 78, startRad: trUp, endRad: 0, color: col, label: given + '°' });
        }
      }
    };
  }

  function showResult(isCorrect, userText) {
    if (answered) return;
    answered = true;
    total += 1;
    if (isCorrect) score += 1;
    els.score.textContent = 'Score: ' + score + ' / ' + total;

    els.feedback.classList.remove('hidden', 'fb-ok', 'fb-bad');
    els.feedback.classList.add(isCorrect ? 'fb-ok' : 'fb-bad');
    els.feedback.textContent = isCorrect
      ? '✓ Correct! Great geometric reasoning.'
      : '✗ Not quite (' + userText + '). Check the worked solution below.';

    els.solution.classList.remove('hidden');
    els.solution.innerHTML = '<strong>Worked Solution:</strong><br>' + currentQ.solution;
  }

  function loadNext() {
    answered = false;
    currentQ = makeQuestion();
    G.clearSvg(els.svg);
    currentQ.draw(els.svg);

    els.typeBadge.textContent = currentQ.mode === 'find_x' ? 'Find x' : 'Name the Reason';
    els.topicTag.textContent = currentQ.topic;
    els.prompt.textContent = currentQ.prompt;
    els.feedback.classList.add('hidden');
    els.solution.classList.add('hidden');
    els.inputArea.innerHTML = '';

    if (currentQ.mode === 'find_x') {
      const row = document.createElement('div');
      row.className = 'quiz-number-row';

      const input = document.createElement('input');
      input.type = 'number';
      input.step = '0.5';
      input.className = 'quiz-number-input';
      input.placeholder = 'e.g. 65';
      input.setAttribute('aria-label', 'Value of x in degrees');

      const degSpan = document.createElement('span');
      degSpan.textContent = '°';
      degSpan.style.fontWeight = '800';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.textContent = 'Check Answer';

      function submitNum() {
        if (answered) return;
        const val = parseFloat(input.value);
        if (isNaN(val)) {
          input.focus();
          return;
        }
        const ok = Math.abs(val - currentQ.answerNum) <= 0.5;
        showResult(ok, val + '°');
      }

      btn.addEventListener('click', submitNum);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') submitNum();
      });

      row.appendChild(input);
      row.appendChild(degSpan);
      row.appendChild(btn);
      els.inputArea.appendChild(row);
      setTimeout(function () { input.focus(); }, 30);
    } else {
      const choices = pickDistractors(currentQ.reason);
      choices.forEach(function (choice) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-choice-btn';
        btn.textContent = choice;
        btn.addEventListener('click', function () {
          if (answered) return;
          const ok = choice === currentQ.reason;
          btn.classList.add(ok ? 'choice-correct' : 'choice-wrong');
          Array.prototype.forEach.call(els.inputArea.querySelectorAll('button'), function (b) {
            b.disabled = true;
            if (b.textContent === currentQ.reason) b.classList.add('choice-correct');
          });
          showResult(ok, choice);
        });
        els.inputArea.appendChild(btn);
      });
    }
  }

  function init() {
    els.svg = document.getElementById('quizSvg');
    els.score = document.getElementById('quizScore');
    els.typeBadge = document.getElementById('quizTypeBadge');
    els.topicTag = document.getElementById('quizTopicTag');
    els.prompt = document.getElementById('quizPrompt');
    els.inputArea = document.getElementById('quizInputArea');
    els.feedback = document.getElementById('quizFeedback');
    els.solution = document.getElementById('quizSolution');
    document.getElementById('btnNewQuestion').addEventListener('click', loadNext);
  }

  return {
    init: init,
    open: function () {
      if (!currentQ) loadNext();
    }
  };
})();
