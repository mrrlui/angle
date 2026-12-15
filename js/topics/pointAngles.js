/**
 * js/topics/pointAngles.js
 * Topic 3: Angles at a point = 360°
 * - 3 to 5 draggable rays radiating from a central point
 * - Live readouts of all angles summing to 360.0°
 * - Animated full-turn (360°) sweep
 */
window.AngleLab = window.AngleLab || {};
window.AngleLab.Topics = window.AngleLab.Topics || {};

window.AngleLab.Topics.point = (function () {
  'use strict';

  const G = window.AngleLab.Geom;
  const CENTER = { x: 400, y: 265 };
  const RAY_LEN = 190;
  const PALETTE = ['blue', 'green', 'orange', 'purple', 'teal'];
  const LABELS = ['a', 'b', 'c', 'd', 'e'];

  // Angles stored in degrees in [0, 360) clockwise from +x (SVG standard)
  let state = {
    rays: [320, 85, 205],
    animT: 0,
    animating: false
  };

  let ctx = null;
  let unbindDrag = null;
  let cancelAnim = null;

  function computeAngles() {
    const indexed = state.rays.map(function (ang, idx) {
      return { ang: ((ang % 360) + 360) % 360, idx: idx };
    }).sort(function (a, b) { return a.ang - b.ang; });

    const raw = [];
    for (let i = 0; i < indexed.length; i++) {
      const cur = indexed[i].ang;
      const next = indexed[(i + 1) % indexed.length].ang;
      let diff = next - cur;
      if (diff <= 0) diff += 360;
      raw.push(diff);
    }

    return {
      ordered: indexed,
      values: G.roundToSum(raw, 360, 1)
    };
  }

  function renderControls() {
    ctx.controlsEl.innerHTML = '';
    const group = document.createElement('div');
    group.className = 'control-group';

    const lbl = document.createElement('label');
    lbl.textContent = 'Number of Rays:';
    group.appendChild(lbl);

    [3, 4, 5].forEach(function (n) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seg-btn' + (state.rays.length === n ? ' active' : '');
      btn.textContent = n + ' Rays';
      btn.addEventListener('click', function () {
        stopAnim();
        if (n === 3) state.rays = [320, 85, 205];
        if (n === 4) state.rays = [315, 40, 135, 230];
        if (n === 5) state.rays = [300, 15, 95, 165, 235];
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
    const ordered = calc.ordered;
    const values = calc.values;

    // Draw wedges around the center
    for (let i = 0; i < ordered.length; i++) {
      const startRad = G.rad(ordered[i].ang);
      const endRad = G.rad(ordered[(i + 1) % ordered.length].ang);
      G.drawAngleWedge(svg, {
        cx: CENTER.x, cy: CENTER.y,
        r: 72, labelR: 112,
        startRad: startRad, endRad: endRad,
        color: PALETTE[i % PALETTE.length],
        label: LABELS[i] + ' = ' + G.fmtDeg(values[i])
      });
    }

    // Full-turn animation ring
    if (state.animT > 0.01) {
      const e = G.easeInOut(state.animT);
      const startA = G.rad(ordered[0].ang);
      const sweep = Math.PI * 2 * e;
      const rArc = 152;
      if (e >= 0.999) {
        G.el('circle', {
          cx: CENTER.x, cy: CENTER.y, r: rArc,
          fill: 'none', stroke: '#0f172a', 'stroke-width': 4, 'stroke-dasharray': '10 6'
        }, svg);
      } else {
        const endA = startA + sweep;
        const x1 = CENTER.x + rArc * Math.cos(startA);
        const y1 = CENTER.y + rArc * Math.sin(startA);
        const x2 = CENTER.x + rArc * Math.cos(endA);
        const y2 = CENTER.y + rArc * Math.sin(endA);
        const large = sweep > Math.PI ? 1 : 0;
        G.el('path', {
          d: 'M ' + x1 + ' ' + y1 + ' A ' + rArc + ' ' + rArc + ' 0 ' + large + ' 1 ' + x2 + ' ' + y2,
          fill: 'none', stroke: '#0f172a', 'stroke-width': 4, 'stroke-dasharray': '10 6'
        }, svg);
        G.el('circle', { cx: x2, cy: y2, r: 6.5, fill: '#0f172a' }, svg);
      }

      const txt = G.el('text', {
        x: CENTER.x, y: 44, 'text-anchor': 'middle',
        class: 'svg-angle-label', fill: '#0f172a'
      }, svg);
      txt.textContent = 'Full turn = ' + (360 * e).toFixed(1) + '°';
    }

    // Draw rays and handles
    state.rays.forEach(function (angDeg, idx) {
      const a = G.rad(angDeg);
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
        dx: 24 * Math.cos(a), dy: 24 * Math.sin(a),
        color: G.COLORS[PALETTE[idx % PALETTE.length]].stroke,
        ariaLabel: 'Draggable ray ' + (idx + 1)
      });
    });

    G.el('circle', { cx: CENTER.x, cy: CENTER.y, r: 6.5, fill: '#0f172a' }, svg);
    updateReasoning(values);
  }

  function updateReasoning(values) {
    ctx.statusPill.textContent = 'Always 360.0°';
    ctx.statusPill.className = 'status-pill';

    const chips = values.map(function (v, i) {
      const col = G.COLORS[PALETTE[i % PALETTE.length]].chip;
      return '<span class="chip ' + col + '">' + LABELS[i] + ' = ' + G.fmtDeg(v) + '</span>';
    }).join(' + ');

    ctx.readoutsEl.innerHTML =
      '<div class="equation-box eq-ok">' + chips + ' = <strong>360.0°</strong></div>';

    ctx.reasoningEl.innerHTML =
      '<div class="reason-callout">Reason: Angles at a point add up to 360°.</div>' +
      '<p>One complete turn around a point is <strong>360°</strong> (two straight lines of 180° put together).</p>' +
      '<p>No matter how many rays meet at the point or where you drag them, the angles around the center always fill the full circle.</p>';

    ctx.hintEl.innerHTML =
      '<strong>Try this:</strong> Switch to <strong>4 Rays</strong> and drag them to look like a plus sign (+) — each angle becomes 90.0°, and 4 × 90° = 360°.';
  }

  function trySetRay(idx, newDeg) {
    const norm = ((newDeg % 360) + 360) % 360;
    // Prevent ray from getting within 16° of any other ray
    for (let i = 0; i < state.rays.length; i++) {
      if (i === idx) continue;
      let diff = Math.abs(norm - state.rays[i]);
      if (diff > 180) diff = 360 - diff;
      if (diff < 16) return;
    }
    state.rays[idx] = norm;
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
    ctx.setProofBanner('Sweeping all the way around the center point — one complete turn equals 360°!');
    cancelAnim = G.runAnimation(3400, function (t) {
      state.animT = t;
      render();
    }, function () {
      state.animating = false;
      ctx.setProofBanner('Proof complete: All angles meeting at a single point add up to 360.0°.');
    });
  }

  function randomize() {
    stopAnim();
    const n = state.rays.length;
    const base = Math.random() * 360;
    const step = 360 / n;
    state.rays = [];
    for (let i = 0; i < n; i++) {
      const jitter = (Math.random() - 0.5) * (step * 0.45);
      state.rays.push((base + i * step + jitter + 360) % 360);
    }
    state.animT = 0;
    render();
  }

  function reset() {
    stopAnim();
    state.rays = [320, 85, 205];
    state.animT = 0;
    renderControls();
    render();
  }

  return {
    title: '3. Angles at a Point = 360°',
    subtitle: 'Drag any ray around the center point. Press Play Proof to see the full 360° turn.',
    mount: function (appCtx) {
      ctx = appCtx;
      renderControls();
      render();
      unbindDrag = G.bindDrag(ctx.svg, function (id, pt) {
        if (state.animating) stopAnim();
        const idx = parseInt(id.replace('ray-', ''), 10);
        const deg = G.deg(Math.atan2(pt.y - CENTER.y, pt.x - CENTER.x));
        trySetRay(idx, deg);
      }, function (id, dx) {
        const idx = parseInt(id.replace('ray-', ''), 10);
        trySetRay(idx, state.rays[idx] + dx * 0.7);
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
