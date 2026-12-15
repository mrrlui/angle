/**
 * js/topics/nonParallel.js
 * Topic 5: Corresponding, alternate, and co-interior angles — NON-PARALLEL lines
 * - Shows that relationships DO NOT HOLD when lines are not parallel
 * - Slider + Snap-to-Parallel button to watch angles snap into equality
 * - Animated translation proof showing the visual mismatch (gap/overlap) when non-parallel
 */
window.AngleLab = window.AngleLab || {};
window.AngleLab.Topics = window.AngleLab.Topics || {};

window.AngleLab.Topics.nonparallel = (function () {
  'use strict';

  const G = window.AngleLab.Geom;

  let state = {
    pairType: 'corresponding', // 'corresponding' | 'alternate' | 'cointerior'
    tiltDeg: 16,               // tilt of bottom line relative to top line (-24..24; 0 = parallel)
    transAngleDeg: 62,         // transversal angle from +x (40..140)
    transX: 400,               // transversal x-coordinate at y = 260
    animT: 0,
    animating: false
  };

  let ctx = null;
  let unbindDrag = null;
  let cancelAnim = null;

  /**
   * Compute geometry of the two lines and the transversal:
   * - Line 1 (top): horizontal at y = 165
   * - Line 2 (bottom): passes through (400, 355) with slope angle tiltDeg
   * - Transversal: passes through (transX, 260) with direction angle transAngleDeg
   */
  function computeGeometry() {
    const l1a = { x: 80,  y: 165 };
    const l1b = { x: 720, y: 165 };

    const tiltR = G.rad(state.tiltDeg);
    const l2Mid = { x: 400, y: 355 };
    const l2a = { x: l2Mid.x - 320 * Math.cos(tiltR), y: l2Mid.y - 320 * Math.sin(tiltR) };
    const l2b = { x: l2Mid.x + 320 * Math.cos(tiltR), y: l2Mid.y + 320 * Math.sin(tiltR) };

    const trR = G.rad(state.transAngleDeg);
    const trMid = { x: state.transX, y: 260 };
    const ta = { x: trMid.x - 245 * Math.cos(trR), y: trMid.y - 245 * Math.sin(trR) };
    const tb = { x: trMid.x + 245 * Math.cos(trR), y: trMid.y + 245 * Math.sin(trR) };

    const P = G.lineIntersection(l1a, l1b, ta, tb) || { x: 350, y: 165 };
    const Q = G.lineIntersection(l2a, l2b, ta, tb) || { x: 450, y: 355 };

    // Unit directions at P (Line 1 is angle 0) and Q (Line 2 is angle tiltR)
    // Transversal goes down-right/down-left with angle trR in (0, PI)
    const l1Right = 0;
    const l1Left = Math.PI;
    const l2Right = tiltR;
    const l2Left = tiltR + Math.PI;
    const trDown = trR;
    const trUp = trR + Math.PI;

    // Angles of interest (all computed directly from line & transversal directions):
    // Corresponding (top-right of P vs top-right of Q): from trUp to lRight
    const corrTop = G.deg(G.sweepRad(trUp, l1Right));
    const corrBot = G.deg(G.sweepRad(trUp, l2Right));

    // Alternate (bottom-left of P vs top-right of Q):
    // Bottom-left of P: from trDown to l1Left
    const altTop = G.deg(G.sweepRad(trDown, l1Left));
    const altBot = corrBot;

    // Co-interior (bottom-right of P vs top-right of Q):
    // Bottom-right of P: from l1Right to trDown
    const coTop = G.deg(G.sweepRad(l1Right, trDown));
    const coBot = corrBot;

    const isParallel = Math.abs(state.tiltDeg) < 0.05;

    return {
      l1a: l1a, l1b: l1b, l2a: l2a, l2b: l2b, ta: ta, tb: tb,
      P: P, Q: Q,
      dirs: { l1Right: l1Right, l1Left: l1Left, l2Right: l2Right, l2Left: l2Left, trDown: trDown, trUp: trUp },
      corr: [corrTop, corrBot],
      alt:  [altTop, altBot],
      co:   [coTop, coBot],
      isParallel: isParallel
    };
  }

  function renderControls() {
    ctx.controlsEl.innerHTML = '';

    // Angle pair selector
    const g1 = document.createElement('div');
    g1.className = 'control-group';
    const lbl1 = document.createElement('label');
    lbl1.textContent = 'Angle Pair:';
    g1.appendChild(lbl1);

    [
      { id: 'corresponding', text: 'Corresponding', cls: '' },
      { id: 'alternate',     text: 'Alternate',     cls: 'seg-green' },
      { id: 'cointerior',    text: 'Co-interior',   cls: 'seg-orange' }
    ].forEach(function (item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seg-btn ' + item.cls + (state.pairType === item.id ? ' active' : '');
      btn.textContent = item.text;
      btn.addEventListener('click', function () {
        stopAnim();
        state.pairType = item.id;
        state.animT = 0;
        renderControls();
        render();
      });
      g1.appendChild(btn);
    });
    ctx.controlsEl.appendChild(g1);

    // Tilt slider + Snap to parallel button
    const g2 = document.createElement('div');
    g2.className = 'control-group';

    const lbl2 = document.createElement('label');
    lbl2.setAttribute('for', 'tiltSlider');
    lbl2.textContent = 'Line 2 Tilt: ' + state.tiltDeg.toFixed(1) + '°';
    g2.appendChild(lbl2);

    const slider = document.createElement('input');
    slider.id = 'tiltSlider';
    slider.type = 'range';
    slider.className = 'range-slider';
    slider.min = '-22';
    slider.max = '22';
    slider.step = '0.5';
    slider.value = String(state.tiltDeg);
    slider.addEventListener('input', function () {
      stopAnim();
      let v = parseFloat(slider.value);
      v = G.snapValue(v, 0, 1.0); // gentle snap to 0° parallel
      state.tiltDeg = v;
      slider.value = String(v);
      lbl2.textContent = 'Line 2 Tilt: ' + state.tiltDeg.toFixed(1) + '°';
      render();
    });
    g2.appendChild(slider);

    const snapBtn = document.createElement('button');
    snapBtn.type = 'button';
    snapBtn.className = 'seg-btn' + (Math.abs(state.tiltDeg) < 0.05 ? ' active' : '');
    snapBtn.textContent = Math.abs(state.tiltDeg) < 0.05 ? 'Lines are Parallel (0°)' : 'Snap to Parallel (0°)';
    snapBtn.addEventListener('click', function () {
      stopAnim();
      state.tiltDeg = Math.abs(state.tiltDeg) < 0.05 ? 16 : 0;
      renderControls();
      render();
    });
    g2.appendChild(snapBtn);

    ctx.controlsEl.appendChild(g2);
  }

  function render() {
    const svg = ctx.svg;
    G.clearSvg(svg);

    const geom = computeGeometry();
    const d = geom.dirs;

    // Draw Line 1 (top) and Line 2 (bottom)
    G.el('line', {
      x1: geom.l1a.x, y1: geom.l1a.y, x2: geom.l1b.x, y2: geom.l1b.y,
      stroke: '#0f172a', 'stroke-width': 3.8, 'stroke-linecap': 'round'
    }, svg);
    G.el('line', {
      x1: geom.l2a.x, y1: geom.l2a.y, x2: geom.l2b.x, y2: geom.l2b.y,
      stroke: geom.isParallel ? '#0f172a' : '#dc2626',
      'stroke-width': 3.8, 'stroke-linecap': 'round'
    }, svg);

    // Parallel arrows ONLY when actually parallel
    if (geom.isParallel) {
      G.drawParallelArrows(svg, { x: 170, y: 165 }, { x: 1, y: 0 }, 2, '#0f172a');
      G.drawParallelArrows(svg, { x: 170, y: 355 }, { x: 1, y: 0 }, 2, '#0f172a');
    } else {
      const warn = G.el('text', {
        x: 175, y: 138, 'text-anchor': 'middle',
        class: 'svg-note', fill: '#dc2626'
      }, svg);
      warn.textContent = 'NOT parallel (tilt = ' + state.tiltDeg.toFixed(1) + '°)';
    }

    // Transversal line
    G.el('line', {
      x1: geom.ta.x, y1: geom.ta.y, x2: geom.tb.x, y2: geom.tb.y,
      stroke: '#334155', 'stroke-width': 3.2, 'stroke-linecap': 'round'
    }, svg);

    // Highlight active angle pair
    if (state.pairType === 'corresponding') {
      G.drawAngleWedge(svg, {
        cx: geom.P.x, cy: geom.P.y, r: 48, labelR: 78,
        startRad: d.trUp, endRad: d.l1Right, color: 'blue',
        label: 'a = ' + G.fmtDeg(geom.corr[0])
      });
      G.drawAngleWedge(svg, {
        cx: geom.Q.x, cy: geom.Q.y, r: 48, labelR: 78,
        startRad: d.trUp, endRad: d.l2Right, color: 'blue',
        label: 'b = ' + G.fmtDeg(geom.corr[1])
      });
    } else if (state.pairType === 'alternate') {
      G.drawAngleWedge(svg, {
        cx: geom.P.x, cy: geom.P.y, r: 48, labelR: 78,
        startRad: d.trDown, endRad: d.l1Left, color: 'green',
        label: 'a = ' + G.fmtDeg(geom.alt[0])
      });
      G.drawAngleWedge(svg, {
        cx: geom.Q.x, cy: geom.Q.y, r: 48, labelR: 78,
        startRad: d.trUp, endRad: d.l2Right, color: 'green',
        label: 'b = ' + G.fmtDeg(geom.alt[1])
      });
    } else {
      G.drawAngleWedge(svg, {
        cx: geom.P.x, cy: geom.P.y, r: 48, labelR: 78,
        startRad: d.l1Right, endRad: d.trDown, color: 'orange',
        label: 'a = ' + G.fmtDeg(geom.co[0])
      });
      G.drawAngleWedge(svg, {
        cx: geom.Q.x, cy: geom.Q.y, r: 48, labelR: 78,
        startRad: d.trUp, endRad: d.l2Right, color: 'orange',
        label: 'b = ' + G.fmtDeg(geom.co[1])
      });
    }

    // Animated translation ghost wedge from P to Q to visually prove mismatch (or match if 0°)
    if (state.animT > 0.01) {
      const e = G.easeInOut(state.animT);
      const gx = G.lerp(geom.P.x, geom.Q.x, e);
      const gy = G.lerp(geom.P.y, geom.Q.y, e);
      G.drawAngleWedge(svg, {
        cx: gx, cy: gy, r: 58,
        startRad: d.trUp, endRad: d.l1Right,
        color: 'purple', strokeWidth: 3
      });
    }

    // Draggable handles: transversal top endpoint + Line 2 right endpoint
    G.drawHandle(svg, geom.ta, {
      id: 'trans', label: 'T', dx: 0, dy: -22,
      color: '#334155', ariaLabel: 'Drag transversal angle'
    });
    G.drawHandle(svg, geom.l2b, {
      id: 'tilt', label: 'Tilt', dx: -6, dy: -22,
      color: geom.isParallel ? '#16a34a' : '#dc2626',
      ariaLabel: 'Drag to tilt bottom line'
    });

    updateReasoning(geom);
  }

  function updateReasoning(geom) {
    const par = geom.isParallel;
    ctx.statusPill.textContent = par ? 'Parallel — Rule Holds!' : 'Not Parallel — Rule Fails';
    ctx.statusPill.className = par ? 'status-pill' : 'status-pill pill-warn';

    if (state.pairType === 'corresponding') {
      const a = geom.corr[0], b = geom.corr[1];
      const diff = Math.abs(a - b);
      ctx.readoutsEl.innerHTML =
        '<div class="equation-box ' + (par ? 'eq-ok' : 'eq-warn') + '">' +
        '<span class="chip chip-blue">a = ' + G.fmtDeg(a) + '</span> ' +
        (par ? '=' : '≠') + ' ' +
        '<span class="chip chip-blue">b = ' + G.fmtDeg(b) + '</span>' +
        (par ? '' : ' &nbsp;(off by ' + G.fmtDeg(diff) + ')') +
        '</div>';

      ctx.reasoningEl.innerHTML =
        '<div class="reason-callout ' + (par ? '' : 'callout-warn') + '">' +
        (par
          ? 'Corresponding angles are equal (' + G.fmtDeg(a) + ') because the lines are parallel.'
          : 'Corresponding angles are NOT equal (' + G.fmtDeg(a) + ' ≠ ' + G.fmtDeg(b) + ') because the lines are NOT parallel!') +
        '</div>' +
        '<p>Even though <strong>a</strong> and <strong>b</strong> are still in corresponding positions, tilting Line 2 changes angle <strong>b</strong> while angle <strong>a</strong> stays fixed.</p>';
    } else if (state.pairType === 'alternate') {
      const a = geom.alt[0], b = geom.alt[1];
      const diff = Math.abs(a - b);
      ctx.readoutsEl.innerHTML =
        '<div class="equation-box ' + (par ? 'eq-ok' : 'eq-warn') + '">' +
        '<span class="chip chip-green">a = ' + G.fmtDeg(a) + '</span> ' +
        (par ? '=' : '≠') + ' ' +
        '<span class="chip chip-green">b = ' + G.fmtDeg(b) + '</span>' +
        (par ? '' : ' &nbsp;(off by ' + G.fmtDeg(diff) + ')') +
        '</div>';

      ctx.reasoningEl.innerHTML =
        '<div class="reason-callout ' + (par ? '' : 'callout-warn') + '">' +
        (par
          ? 'Alternate angles are equal (' + G.fmtDeg(a) + ') because the lines are parallel.'
          : 'Alternate angles are NOT equal (' + G.fmtDeg(a) + ' ≠ ' + G.fmtDeg(b) + ') because the lines are NOT parallel!') +
        '</div>' +
        '<p>The Z-shape only gives equal angles when the top and bottom arms point in the exact same direction (parallel).</p>';
    } else {
      const a = geom.co[0], b = geom.co[1];
      const sum = a + b;
      ctx.readoutsEl.innerHTML =
        '<div class="equation-box ' + (par ? 'eq-ok' : 'eq-warn') + '">' +
        '<span class="chip chip-orange">a = ' + G.fmtDeg(a) + '</span> + ' +
        '<span class="chip chip-orange">b = ' + G.fmtDeg(b) + '</span> = ' +
        '<strong>' + G.fmtDeg(sum) + '</strong> ' + (par ? '(180.0°)' : '(≠ 180°)') +
        '</div>';

      ctx.reasoningEl.innerHTML =
        '<div class="reason-callout ' + (par ? '' : 'callout-warn') + '">' +
        (par
          ? 'Co-interior angles add to 180.0° because the lines are parallel.'
          : 'Co-interior angles add to ' + G.fmtDeg(sum) + ' (NOT 180°) because the lines are NOT parallel!') +
        '</div>' +
        '<p>When the lines tilt toward each other, the co-interior angles sum to less than 180°; when they tilt apart, they sum to more than 180°.</p>';
    }

    ctx.hintEl.innerHTML =
      '<strong>Try this:</strong> Slowly drag the <strong>Line 2 Tilt</strong> slider toward 0° and watch the angles snap into equality the moment the lines become parallel!';
  }

  function stopAnim() {
    if (cancelAnim) { cancelAnim(); cancelAnim = null; }
    state.animating = false;
    ctx.setProofBanner('');
  }

  function playProof() {
    stopAnim();
    state.animating = true;
    const par = Math.abs(state.tiltDeg) < 0.05;
    ctx.setProofBanner(
      par
        ? 'Sliding the top angle down the transversal — because the lines are parallel, it matches exactly!'
        : 'Sliding the top angle down the transversal — notice the gap/overlap because Line 2 is tilted!'
    );
    cancelAnim = G.runAnimation(3400, function (t) {
      state.animT = t;
      render();
    }, function () {
      state.animating = false;
      ctx.setProofBanner(
        par
          ? 'Exact match! Parallel lines keep the same angle with the transversal.'
          : 'Mismatch! Because Line 2 is not parallel to Line 1, the translated angle does not fit.'
      );
    });
  }

  function randomize() {
    stopAnim();
    const sign = Math.random() < 0.5 ? -1 : 1;
    state.tiltDeg = Math.round((8 + Math.random() * 12) * 2) / 2 * sign;
    state.transAngleDeg = 48 + Math.random() * 84;
    state.animT = 0;
    renderControls();
    render();
  }

  function reset() {
    stopAnim();
    state.tiltDeg = 16;
    state.transAngleDeg = 62;
    state.animT = 0;
    renderControls();
    render();
  }

  return {
    title: '5. Non-Parallel Lines & Transversal',
    subtitle: 'See why corresponding, alternate, and co-interior rules FAIL when lines are not parallel. Use the slider to snap them parallel.',
    mount: function (appCtx) {
      ctx = appCtx;
      renderControls();
      render();
      unbindDrag = G.bindDrag(ctx.svg, function (id, pt) {
        if (state.animating) stopAnim();
        if (id === 'trans') {
          // Angle from (transX, 260) toward top handle ta is trR + PI
          const dx = state.transX - pt.x;
          const dy = 260 - pt.y;
          if (dy > 25) {
            state.transAngleDeg = G.clamp(G.deg(Math.atan2(dy, dx)), 42, 138);
            render();
          }
        } else if (id === 'tilt') {
          const dx = pt.x - 400;
          const dy = pt.y - 355;
          if (dx > 40) {
            let deg = G.clamp(G.deg(Math.atan2(dy, dx)), -22, 22);
            deg = G.snapValue(deg, 0, 1.2);
            state.tiltDeg = Math.round(deg * 2) / 2;
            renderControls();
            render();
          }
        }
      }, function (id, dx, dy) {
        if (id === 'tilt') {
          state.tiltDeg = G.clamp(state.tiltDeg + dy * 0.3, -22, 22);
          renderControls();
          render();
        } else if (id === 'trans') {
          state.transAngleDeg = G.clamp(state.transAngleDeg - dx * 0.5, 42, 138);
          render();
        }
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
