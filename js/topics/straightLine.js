/**
 * js/topics/straightLine.js
 * Topic 2: Adjacent angles on a straight line = 180°
 * - Straight horizontal line with 1 to 3 draggable rays on one side
 * - Live readouts of all adjacent angles summing to 180.0°
 * - Animated half-turn (180°) proof sweep
 */
window.AngleLab = window.AngleLab || {};
window.AngleLab.Topics = window.AngleLab.Topics || {};

window.AngleLab.Topics.straight = (function () {
  'use strict';

  const G = window.AngleLab.Geom;
  const CENTER = { x: 400, y: 365 };
  const RAY_LEN = 220;
  const PALETTE = ['blue', 'green', 'orange', 'purple'];
  const LABELS = ['a', 'b', 'c', 'd'];

  // Ray angles stored in degrees measured from the left horizontal (0° = left, 180° = right)
  let state = {
    rays: [62],
    animT: 0,
    animating: false
  };

  let ctx = null;
  let unbindDrag = null;
  let cancelAnim = null;

  /** Convert our 0..180 upper-half angle (0 = left, 180 = right) to SVG radians [PI, 2*PI]. */
  function toSvgRad(degFromLeft) {
    return Math.PI + G.rad(degFromLeft);
  }

  function computeAngles() {
    const sorted = state.rays.slice().sort(function (a, b) { return a - b; });
    const raw = [];
    let prev = 0;
    sorted.forEach(function (r) {
      raw.push(r - prev);
      prev = r;
    });
    raw.push(180 - prev);
    return {
      sorted: sorted,
      values: G.roundToSum(raw, 180, 1)
    };
  }

  function renderControls() {
    ctx.controlsEl.innerHTML = '';
    const group = document.createElement('div');
    group.className = 'control-group';

    const lbl = document.createElement('label');
    lbl.textContent = 'Number of Rays:';
    group.appendChild(lbl);

    [1, 2, 3].forEach(function (count) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seg-btn' + (state.rays.length === count ? ' active' : '');
      btn.textContent = count === 1 ? '1 Ray (2 angles)' : count + ' Rays (' + (count + 1) + ' angles)';
      btn.addEventListener('click', function () {
        stopAnim();
        if (count === 1) state.rays = [62];
        if (count === 2) state.rays = [52, 124];
        if (count === 3) state.rays = [42, 92, 138];
        state.animT = 0;
        renderControls();
        render();
      });
      group.appendChild(btn);
    });

    ctx.controlsEl.appendChild(group);
  }

  function render() {
    const svg = ctx.svg;
    G.clearSvg(svg);

    const calc = computeAngles();
    const sorted = calc.sorted;
    const values = calc.values;

    // Straight line
    G.el('line', {
      x1: 90, y1: CENTER.y, x2: 710, y2: CENTER.y,
      stroke: '#0f172a', 'stroke-width': 4, 'stroke-linecap': 'round'
    }, svg);

    // Endpoint labels P and Q
    const tP = G.el('text', { x: 85, y: CENTER.y + 30, 'text-anchor': 'middle', class: 'svg-vertex-label' }, svg);
    tP.textContent = 'P';
    const tO = G.el('text', { x: CENTER.x, y: CENTER.y + 34, 'text-anchor': 'middle', class: 'svg-vertex-label' }, svg);
    tO.textContent = 'O';
    const tQ = G.el('text', { x: 715, y: CENTER.y + 30, 'text-anchor': 'middle', class: 'svg-vertex-label' }, svg);
    tQ.textContent = 'Q';

    // Draw angle wedges from left (PI) to right (2*PI)
    const bounds = [0].concat(sorted).concat([180]);
    for (let i = 0; i < values.length; i++) {
      const startRad = toSvgRad(bounds[i]);
      const endRad = toSvgRad(bounds[i + 1]);
      G.drawAngleWedge(svg, {
        cx: CENTER.x, cy: CENTER.y,
        r: 78, labelR: 118,
        startRad: startRad, endRad: endRad,
        color: PALETTE[i % PALETTE.length],
        label: LABELS[i] + ' = ' + G.fmtDeg(values[i])
      });
    }

    // Animated half-turn 180° protractor arc
    if (state.animT > 0.01) {
      const sweepEnd = Math.PI + Math.PI * G.easeInOut(state.animT);
      const rArc = 165;
      const x1 = CENTER.x + rArc * Math.cos(Math.PI);
      const y1 = CENTER.y + rArc * Math.sin(Math.PI);
      const x2 = CENTER.x + rArc * Math.cos(sweepEnd);
      const y2 = CENTER.y + rArc * Math.sin(sweepEnd);
      G.el('path', {
        d: 'M ' + x1 + ' ' + y1 + ' A ' + rArc + ' ' + rArc + ' 0 0 1 ' + x2 + ' ' + y2,
        fill: 'none',
        stroke: '#0f172a',
        'stroke-width': 4,
        'stroke-dasharray': '9 6'
      }, svg);
      G.el('circle', { cx: x2, cy: y2, r: 6, fill: '#0f172a' }, svg);

      const progDeg = (180 * G.easeInOut(state.animT)).toFixed(1) + '°';
      const note = G.el('text', { x: CENTER.x, y: 120, 'text-anchor': 'middle', class: 'svg-angle-label', fill: '#0f172a' }, svg);
      note.textContent = 'Half-turn along straight line = ' + progDeg;
    }

    // Draw rays and handles
    state.rays.forEach(function (degFromLeft, idx) {
      const a = toSvgRad(degFromLeft);
      const tip = {
        x: CENTER.x + RAY_LEN * Math.cos(a),
        y: CENTER.y + RAY_LEN * Math.sin(a)
      };
      G.el('line', {
        x1: CENTER.x, y1: CENTER.y, x2: tip.x, y2: tip.y,
        stroke: '#0f172a', 'stroke-width': 3.5, 'stroke-linecap': 'round'
      }, svg);
      G.drawHandle(svg, tip, {
        id: 'ray-' + idx,
        label: 'R' + (idx + 1),
        dx: 0, dy: -22,
        color: G.COLORS[PALETTE[idx % PALETTE.length]].stroke,
        ariaLabel: 'Draggable ray ' + (idx + 1)
      });
    });

    // Center vertex dot
    G.el('circle', { cx: CENTER.x, cy: CENTER.y, r: 6, fill: '#0f172a' }, svg);

    updateReasoning(values);
  }

  function updateReasoning(values) {
    ctx.statusPill.textContent = 'Always 180.0°';
    ctx.statusPill.className = 'status-pill';

    const chips = values.map(function (v, i) {
      const col = G.COLORS[PALETTE[i % PALETTE.length]].chip;
      return '<span class="chip ' + col + '">' + LABELS[i] + ' = ' + G.fmtDeg(v) + '</span>';
    }).join(' + ');

    ctx.readoutsEl.innerHTML =
      '<div class="equation-box eq-ok">' + chips + ' = <strong>180.0°</strong></div>';

    ctx.reasoningEl.innerHTML =
      '<div class="reason-callout">Reason: Adjacent angles on a straight line add up to 180°.</div>' +
      '<p>The line <strong>POQ</strong> is a straight angle (half of a full turn = <strong>180°</strong>).</p>' +
      '<p>Every ray splits that 180° into adjacent parts without leaving any gap or overlap. When one angle increases, the neighbouring angle decreases by the exact same amount.</p>';

    ctx.hintEl.innerHTML =
      '<strong>Try this:</strong> Drag <strong>R1</strong> until angle <em>a</em> is 90.0° (a right angle). Notice that angle <em>b</em> also becomes 90.0°!';
  }

  function moveRay(idx, degTarget) {
    const minSep = 14;
    let clamped = G.clamp(degTarget, minSep, 180 - minSep);
    // Gentle snap to 90° for classroom right-angle demonstrations
    clamped = G.snapValue(clamped, 90, 1.8);

    // Keep rays ordered and separated
    const leftBound = idx > 0 ? state.rays[idx - 1] + minSep : minSep;
    const rightBound = idx < state.rays.length - 1 ? state.rays[idx + 1] - minSep : 180 - minSep;
    state.rays[idx] = G.clamp(clamped, leftBound, rightBound);
    render();
  }

  function stopAnim() {
    if (cancelAnim) { cancelAnim(); cancelAnim = null; }
    state.animating = false;
    ctx.setProofBanner('');
  }

  function playProof() {
    stopAnim();
    state.animating = true;
    ctx.setProofBanner('Sweeping from ray OP to ray OQ — a straight line is always a 180° half-turn.');
    cancelAnim = G.runAnimation(3200, function (t) {
      state.animT = t;
      render();
    }, function () {
      state.animating = false;
      ctx.setProofBanner('Proof complete: All adjacent angles on one side of a straight line add to 180.0°.');
    });
  }

  function randomize() {
    stopAnim();
    const n = state.rays.length;
    if (n === 1) {
      state.rays = [25 + Math.random() * 130];
    } else if (n === 2) {
      const a = 25 + Math.random() * 55;
      const b = a + 25 + Math.random() * (145 - a);
      state.rays = [a, b];
    } else {
      const a = 22 + Math.random() * 35;
      const b = a + 24 + Math.random() * 40;
      const c = b + 24 + Math.random() * (150 - b);
      state.rays = [a, b, c];
    }
    state.animT = 0;
    render();
  }

  function reset() {
    stopAnim();
    state.rays = [62];
    state.animT = 0;
    renderControls();
    render();
  }

  return {
    title: '2. Adjacent Angles on a Straight Line = 180°',
    subtitle: 'Drag the ray handle(s) left or right. Add extra rays to see 3 or 4 angles still sum to 180°.',
    mount: function (appCtx) {
      ctx = appCtx;
      renderControls();
      render();
      unbindDrag = G.bindDrag(ctx.svg, function (id, pt) {
        if (state.animating) stopAnim();
        const idx = parseInt(id.replace('ray-', ''), 10);
        // Compute angle in upper half-plane (0 = left, 180 = right)
        const dx = pt.x - CENTER.x;
        const dy = Math.min(-5, pt.y - CENTER.y);
        const degFromLeft = G.deg(Math.atan2(-dy, -dx)); // 0 at left (-x), 180 at right (+x)
        moveRay(idx, degFromLeft);
      }, function (id, dx) {
        const idx = parseInt(id.replace('ray-', ''), 10);
        moveRay(idx, state.rays[idx] + dx * 0.6);
      });
    },
    unmount: function () {
      stopAnim();
      if (unbindDrag) unbindDrag();
      unbindDrag = null;
    },
    playProof: playProof,
    randomize: randomize,
    reset: reset
  };
})();
