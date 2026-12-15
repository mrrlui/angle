/**
 * js/topics/parallel.js
 * Topic 6: Corresponding, alternate, and co-interior angles — PARALLEL lines
 * - Parallel lines with double-chevron arrow markers
 * - Distinct animated proof for each relationship:
 *   1. Corresponding: translation of upper intersection down the transversal
 *   2. Alternate: vertically opposite + corresponding translation
 *   3. Co-interior: corresponding translation + adjacent angles on a straight line = 180°
 * - Comparison toggle: Parallel vs Non-Parallel
 */
window.AngleLab = window.AngleLab || {};
window.AngleLab.Topics = window.AngleLab.Topics || {};

window.AngleLab.Topics.parallel = (function () {
  'use strict';

  const G = window.AngleLab.Geom;

  let state = {
    pairType: 'corresponding', // 'corresponding' | 'alternate' | 'cointerior'
    compareNonParallel: false,
    transAngleDeg: 64,         // transversal angle (42..138)
    animT: 0,
    animating: false
  };

  let ctx = null;
  let unbindDrag = null;
  let cancelAnim = null;

  function computeGeometry() {
    const tiltDeg = state.compareNonParallel ? 15 : 0;
    const tiltR = G.rad(tiltDeg);

    const l1a = { x: 85,  y: 165 };
    const l1b = { x: 715, y: 165 };
    const l2Mid = { x: 400, y: 355 };
    const l2a = { x: l2Mid.x - 315 * Math.cos(tiltR), y: l2Mid.y - 315 * Math.sin(tiltR) };
    const l2b = { x: l2Mid.x + 315 * Math.cos(tiltR), y: l2Mid.y + 315 * Math.sin(tiltR) };

    const trR = G.rad(state.transAngleDeg);
    const trMid = { x: 400, y: 260 };
    const ta = { x: trMid.x - 245 * Math.cos(trR), y: trMid.y - 245 * Math.sin(trR) };
    const tb = { x: trMid.x + 245 * Math.cos(trR), y: trMid.y + 245 * Math.sin(trR) };

    const P = G.lineIntersection(l1a, l1b, ta, tb) || { x: 350, y: 165 };
    const Q = G.lineIntersection(l2a, l2b, ta, tb) || { x: 450, y: 355 };

    const l1Right = 0;
    const l1Left = Math.PI;
    const l2Right = tiltR;
    const trDown = trR;
    const trUp = trR + Math.PI;

    const rawTopRight = G.deg(G.sweepRad(trUp, l1Right)); // acute/obtuse upper-right at P
    const rawBotRight = G.deg(G.sweepRad(trUp, l2Right)); // upper-right at Q

    let a1, a2, coTop, coBot;
    if (!state.compareNonParallel) {
      // Exact parallel values rounded cleanly so supplementary pair sums to 180.0°
      const pair = G.roundToSum([rawTopRight, 180 - rawTopRight], 180, 1);
      a1 = pair[0];
      a2 = pair[0];
      coTop = pair[1];
      coBot = pair[0];
    } else {
      a1 = rawTopRight;
      a2 = rawBotRight;
      coTop = G.deg(G.sweepRad(l1Right, trDown));
      coBot = rawBotRight;
    }

    return {
      l1a: l1a, l1b: l1b, l2a: l2a, l2b: l2b, ta: ta, tb: tb,
      P: P, Q: Q,
      dirs: { l1Right: l1Right, l1Left: l1Left, l2Right: l2Right, trDown: trDown, trUp: trUp },
      a1: a1, a2: a2, coTop: coTop, coBot: coBot,
      isParallel: !state.compareNonParallel
    };
  }

  function renderControls() {
    ctx.controlsEl.innerHTML = '';

    const g1 = document.createElement('div');
    g1.className = 'control-group';
    const lbl1 = document.createElement('label');
    lbl1.textContent = 'Relationship:';
    g1.appendChild(lbl1);

    [
      { id: 'corresponding', text: 'Corresponding (F)', cls: '' },
      { id: 'alternate',     text: 'Alternate (Z)',     cls: 'seg-green' },
      { id: 'cointerior',    text: 'Co-interior (C)',   cls: 'seg-orange' }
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

    // Parallel vs Non-Parallel comparison toggle
    const g2 = document.createElement('div');
    g2.className = 'control-group';
    const cmpBtn = document.createElement('button');
    cmpBtn.type = 'button';
    cmpBtn.className = 'seg-btn' + (state.compareNonParallel ? ' seg-orange active' : '');
    cmpBtn.textContent = state.compareNonParallel
      ? 'Comparing: Non-Parallel (Switch back to Parallel)'
      : 'Compare: Parallel vs Non-Parallel';
    cmpBtn.addEventListener('click', function () {
      stopAnim();
      state.compareNonParallel = !state.compareNonParallel;
      state.animT = 0;
      renderControls();
      render();
    });
    g2.appendChild(cmpBtn);
    ctx.controlsEl.appendChild(g2);
  }

  function render() {
    const svg = ctx.svg;
    G.clearSvg(svg);

    const geom = computeGeometry();
    const d = geom.dirs;

    // Lines
    G.el('line', {
      x1: geom.l1a.x, y1: geom.l1a.y, x2: geom.l1b.x, y2: geom.l1b.y,
      stroke: '#0f172a', 'stroke-width': 4, 'stroke-linecap': 'round'
    }, svg);
    G.el('line', {
      x1: geom.l2a.x, y1: geom.l2a.y, x2: geom.l2b.x, y2: geom.l2b.y,
      stroke: geom.isParallel ? '#0f172a' : '#dc2626',
      'stroke-width': 4, 'stroke-linecap': 'round'
    }, svg);

    // Parallel arrow markers
    if (geom.isParallel) {
      G.drawParallelArrows(svg, { x: 175, y: 165 }, { x: 1, y: 0 }, 2, '#0f172a');
      G.drawParallelArrows(svg, { x: 175, y: 355 }, { x: 1, y: 0 }, 2, '#0f172a');
    } else {
      const warn = G.el('text', { x: 190, y: 138, 'text-anchor': 'middle', class: 'svg-note', fill: '#dc2626' }, svg);
      warn.textContent = 'Comparison: NOT parallel';
    }

    // Transversal
    G.el('line', {
      x1: geom.ta.x, y1: geom.ta.y, x2: geom.tb.x, y2: geom.tb.y,
      stroke: '#334155', 'stroke-width': 3.4, 'stroke-linecap': 'round'
    }, svg);

    // Primary angle pair
    if (state.pairType === 'corresponding') {
      G.drawAngleWedge(svg, {
        cx: geom.P.x, cy: geom.P.y, r: 48, labelR: 78,
        startRad: d.trUp, endRad: d.l1Right, color: 'blue',
        label: 'a = ' + G.fmtDeg(geom.a1)
      });
      G.drawAngleWedge(svg, {
        cx: geom.Q.x, cy: geom.Q.y, r: 48, labelR: 78,
        startRad: d.trUp, endRad: d.l2Right, color: 'blue',
        label: 'b = ' + G.fmtDeg(geom.a2)
      });
    } else if (state.pairType === 'alternate') {
      G.drawAngleWedge(svg, {
        cx: geom.P.x, cy: geom.P.y, r: 48, labelR: 78,
        startRad: d.trDown, endRad: d.l1Left, color: 'green',
        label: 'a = ' + G.fmtDeg(geom.a1)
      });
      G.drawAngleWedge(svg, {
        cx: geom.Q.x, cy: geom.Q.y, r: 48, labelR: 78,
        startRad: d.trUp, endRad: d.l2Right, color: 'green',
        label: 'b = ' + G.fmtDeg(geom.a2)
      });
    } else {
      G.drawAngleWedge(svg, {
        cx: geom.P.x, cy: geom.P.y, r: 48, labelR: 78,
        startRad: d.l1Right, endRad: d.trDown, color: 'orange',
        label: 'a = ' + G.fmtDeg(geom.coTop)
      });
      G.drawAngleWedge(svg, {
        cx: geom.Q.x, cy: geom.Q.y, r: 48, labelR: 78,
        startRad: d.trUp, endRad: d.l2Right, color: 'orange',
        label: 'b = ' + G.fmtDeg(geom.coBot)
      });
    }

    // Animated proof overlays
    if (state.animT > 0.01) {
      renderProofOverlay(svg, geom, state.animT);
    }

    // Draggable transversal handle
    G.drawHandle(svg, geom.ta, {
      id: 'trans', label: 'Drag T', dx: 0, dy: -24,
      color: '#2563eb', ariaLabel: 'Drag transversal angle'
    });

    updateReasoning(geom);
  }

  /**
   * Animated intuitive proofs for Parallel Lines:
   * - Corresponding: translate intersection P + angle a directly down transversal to Q.
   * - Alternate: Step 1 highlight vertically opposite angle at P (purple); Step 2 translate it to Q (blue -> green).
   * - Co-interior: Step 1 highlight corresponding angle at P (top-right, blue); Step 2 show a + corr = 180° straight line.
   */
  function renderProofOverlay(svg, geom, t) {
    const d = geom.dirs;

    if (state.pairType === 'corresponding') {
      const e = G.easeInOut(t);
      const gx = G.lerp(geom.P.x, geom.Q.x, e);
      const gy = G.lerp(geom.P.y, geom.Q.y, e);
      // Translating mini-crosshair + wedge
      G.el('line', {
        x1: gx - 60, y1: gy, x2: gx + 60, y2: gy,
        stroke: '#2563eb', 'stroke-width': 2.5, 'stroke-dasharray': '5 4'
      }, svg);
      G.drawAngleWedge(svg, {
        cx: gx, cy: gy, r: 54,
        startRad: d.trUp, endRad: d.l1Right,
        color: 'blue', strokeWidth: 3
      });
    } else if (state.pairType === 'alternate') {
      // Phase 1 (0..0.45): Vertically opposite angle appears at top-right of P
      const p1 = G.clamp(t / 0.45, 0, 1);
      // Phase 2 (0.45..1): Translate that top-right wedge from P down to Q
      const p2 = G.easeInOut(G.clamp((t - 0.45) / 0.55, 0, 1));
      const gx = G.lerp(geom.P.x, geom.Q.x, p2);
      const gy = G.lerp(geom.P.y, geom.Q.y, p2);
      G.drawAngleWedge(svg, {
        cx: gx, cy: gy, r: 52 * Math.max(0.3, p1),
        startRad: d.trUp, endRad: d.l1Right,
        color: p2 < 0.1 ? 'purple' : 'blue',
        strokeWidth: 3,
        label: p1 > 0.7 && p2 < 0.2 ? 'vert. opp.' : '',
        labelR: 84
      });
    } else {
      // Co-interior: Phase 1 (0..0.5) slide bottom angle b UP to top-right of P (corresponding)
      const p1 = G.easeInOut(G.clamp(t / 0.55, 0, 1));
      const gx = G.lerp(geom.Q.x, geom.P.x, p1);
      const gy = G.lerp(geom.Q.y, geom.P.y, p1);
      G.drawAngleWedge(svg, {
        cx: gx, cy: gy, r: 52,
        startRad: d.trUp, endRad: d.l2Right,
        color: 'blue', strokeWidth: 3,
        label: p1 > 0.85 ? 'b' : '',
        labelR: 32
      });
      // Phase 2 (0.6..1): Highlight the straight line along the transversal at P showing a + b = 180°
      if (t > 0.6) {
        const rArc = 68;
        const x1 = geom.P.x + rArc * Math.cos(d.trUp);
        const y1 = geom.P.y + rArc * Math.sin(d.trUp);
        const x2 = geom.P.x + rArc * Math.cos(d.trDown);
        const y2 = geom.P.y + rArc * Math.sin(d.trDown);
        G.el('path', {
          d: 'M ' + x1 + ' ' + y1 + ' A ' + rArc + ' ' + rArc + ' 0 0 1 ' + x2 + ' ' + y2,
          fill: 'none', stroke: '#0f172a', 'stroke-width': 3.5, 'stroke-dasharray': '7 5'
        }, svg);
      }
    }
  }

  function updateReasoning(geom) {
    const par = geom.isParallel;
    ctx.statusPill.textContent = par ? 'Parallel Lines' : 'Non-Parallel Comparison';
    ctx.statusPill.className = par ? 'status-pill' : 'status-pill pill-warn';

    if (state.pairType === 'corresponding') {
      ctx.readoutsEl.innerHTML =
        '<div class="equation-box ' + (par ? 'eq-ok' : 'eq-warn') + '">' +
        '<span class="chip chip-blue">a = ' + G.fmtDeg(geom.a1) + '</span> ' +
        (par ? '=' : '≠') + ' ' +
        '<span class="chip chip-blue">b = ' + G.fmtDeg(geom.a2) + '</span>' +
        '</div>';

      ctx.reasoningEl.innerHTML =
        '<div class="reason-callout ' + (par ? '' : 'callout-warn') + '">' +
        (par
          ? 'Reason: Corresponding angles are equal because the lines are parallel.'
          : 'Not parallel! Corresponding angles are no longer equal (' + G.fmtDeg(geom.a1) + ' ≠ ' + G.fmtDeg(geom.a2) + ').') +
        '</div>' +
        '<p><strong>Proof idea:</strong> Slide the top intersection straight down the transversal. Because both lines have the exact same direction (parallel), angle <strong>a</strong> lands directly on top of angle <strong>b</strong>.</p>';
    } else if (state.pairType === 'alternate') {
      ctx.readoutsEl.innerHTML =
        '<div class="equation-box ' + (par ? 'eq-ok' : 'eq-warn') + '">' +
        '<span class="chip chip-green">a = ' + G.fmtDeg(geom.a1) + '</span> ' +
        (par ? '=' : '≠') + ' ' +
        '<span class="chip chip-green">b = ' + G.fmtDeg(geom.a2) + '</span>' +
        '</div>';

      ctx.reasoningEl.innerHTML =
        '<div class="reason-callout ' + (par ? '' : 'callout-warn') + '">' +
        (par
          ? 'Reason: Alternate angles are equal because the lines are parallel.'
          : 'Not parallel! Alternate angles are no longer equal (' + G.fmtDeg(geom.a1) + ' ≠ ' + G.fmtDeg(geom.a2) + ').') +
        '</div>' +
        '<p><strong>Proof idea:</strong></p>' +
        '<p>1. Angle <strong>a</strong> equals its <em>vertically opposite angle</em> at the top-right corner.</p>' +
        '<p>2. That top-right angle equals <strong>b</strong> because they are <em>corresponding angles on parallel lines</em>. So <strong>a = b</strong>!</p>';
    } else {
      const sum = par ? 180.0 : (geom.coTop + geom.coBot);
      ctx.readoutsEl.innerHTML =
        '<div class="equation-box ' + (par ? 'eq-ok' : 'eq-warn') + '">' +
        '<span class="chip chip-orange">a = ' + G.fmtDeg(geom.coTop) + '</span> + ' +
        '<span class="chip chip-orange">b = ' + G.fmtDeg(geom.coBot) + '</span> = ' +
        '<strong>' + G.fmtDeg(sum) + '</strong>' +
        '</div>';

      ctx.reasoningEl.innerHTML =
        '<div class="reason-callout ' + (par ? '' : 'callout-warn') + '">' +
        (par
          ? 'Reason: Co-interior angles add to 180° because the lines are parallel.'
          : 'Not parallel! Co-interior angles add to ' + G.fmtDeg(sum) + ' instead of 180°.') +
        '</div>' +
        '<p><strong>Proof idea:</strong></p>' +
        '<p>1. Slide angle <strong>b</strong> up to its <em>corresponding angle</em> above Line 1.</p>' +
        '<p>2. Now <strong>a</strong> and <strong>b</strong> sit side by side on the straight transversal line, so <strong>a + b = 180.0°</strong>!</p>';
    }

    ctx.hintEl.innerHTML =
      '<strong>Classroom tip:</strong> Press <em>Play Proof</em> for each of the three tabs (F, Z, C), then click <em>Compare: Parallel vs Non-Parallel</em> to reinforce why parallel markers matter.';
  }

  function stopAnim() {
    if (cancelAnim) { cancelAnim(); cancelAnim = null; }
    state.animating = false;
    ctx.setProofBanner('');
  }

  function playProof() {
    stopAnim();
    if (state.compareNonParallel) {
      state.compareNonParallel = false;
      renderControls();
    }
    state.animating = true;

    const msgs = {
      corresponding: 'Translating the upper intersection along the transversal — exact match because the lines are parallel!',
      alternate:     'Step 1: Vertically opposite angle matches a. Step 2: Slide down via corresponding angles to match b!',
      cointerior:    'Step 1: Slide b up via corresponding angles. Step 2: Together with a, they form 180° on the straight line!'
    };
    ctx.setProofBanner(msgs[state.pairType]);

    cancelAnim = G.runAnimation(4200, function (t) {
      state.animT = t;
      render();
    }, function () {
      state.animating = false;
      ctx.setProofBanner('Proof complete! Drag the transversal to verify this works for any angle.');
    });
  }

  function randomize() {
    stopAnim();
    state.transAngleDeg = 46 + Math.random() * 88;
    state.animT = 0;
    render();
  }

  function reset() {
    stopAnim();
    state.compareNonParallel = false;
    state.transAngleDeg = 64;
    state.animT = 0;
    renderControls();
    render();
  }

  return {
    title: '6. Parallel Lines & Transversal',
    subtitle: 'Drag the transversal handle and press Play Proof to see why F, Z, and C angle rules hold for parallel lines.',
    mount: function (appCtx) {
      ctx = appCtx;
      renderControls();
      render();
      unbindDrag = G.bindDrag(ctx.svg, function (id, pt) {
        if (state.animating) stopAnim();
        if (id === 'trans') {
          const dx = 400 - pt.x;
          const dy = 260 - pt.y;
          if (dy > 25) {
            state.transAngleDeg = G.clamp(G.deg(Math.atan2(dy, dx)), 42, 138);
            render();
          }
        }
      }, function (id, dx) {
        if (id === 'trans') {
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
