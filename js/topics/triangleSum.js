/**
 * js/topics/triangleSum.js
 * Topic 1: Angle sum of a triangle = 180°
 * - Draggable vertices A, B, C (guarded against degenerate triangles)
 * - Proof 1: Tear/copy the three angle wedges onto a straight line (180°)
 * - Proof 2: Parallel line through top vertex A showing alternate angles = base angles
 */
window.AngleLab = window.AngleLab || {};
window.AngleLab.Topics = window.AngleLab.Topics || {};

window.AngleLab.Topics.triangle = (function () {
  'use strict';

  const G = window.AngleLab.Geom;

  const DEFAULT_STATE = function () {
    return {
      A: { x: 380, y: 115 },
      B: { x: 185, y: 350 },
      C: { x: 615, y: 350 },
      proofMode: 'tear', // 'tear' | 'parallel'
      animT: 0,
      animating: false
    };
  };

  let state = DEFAULT_STATE();
  let ctx = null;
  let unbindDrag = null;
  let cancelAnim = null;

  /** Check that vertices form a non-degenerate triangle with all angles >= 16 deg. */
  function isValidTriangle(A, B, C) {
    if (G.dist(A, B) < 90 || G.dist(B, C) < 90 || G.dist(C, A) < 90) return false;
    const area2 = Math.abs(G.cross(G.sub(B, A), G.sub(C, A)));
    if (area2 < 8000) return false;
    const a = G.deg(G.angleBetween(B, A, C));
    const b = G.deg(G.angleBetween(A, B, C));
    const c = G.deg(G.angleBetween(A, C, B));
    return a >= 16 && b >= 16 && c >= 16;
  }

  /** Compute interior angles (in degrees) rounded so A + B + C === 180.0 exactly. */
  function computeAngles() {
    const aRaw = G.deg(G.angleBetween(state.B, state.A, state.C));
    const bRaw = G.deg(G.angleBetween(state.A, state.B, state.C));
    const cRaw = G.deg(G.angleBetween(state.A, state.C, state.B));
    const rounded = G.roundToSum([aRaw, bRaw, cRaw], 180, 1);
    return { a: rounded[0], b: rounded[1], c: rounded[2] };
  }

  /** Helper: get [startRad, endRad] for interior angle at vertex V between P and Q. */
  function interiorSpan(P, V, Q) {
    const a1 = Math.atan2(P.y - V.y, P.x - V.x);
    const a2 = Math.atan2(Q.y - V.y, Q.x - V.x);
    const cw = G.sweepRad(a1, a2);
    return cw <= Math.PI ? [a1, a2] : [a2, a1];
  }

  function renderControls() {
    ctx.controlsEl.innerHTML = '';
    const group = document.createElement('div');
    group.className = 'control-group';

    const lbl = document.createElement('label');
    lbl.textContent = 'Proof View:';
    group.appendChild(lbl);

    const btnTear = document.createElement('button');
    btnTear.type = 'button';
    btnTear.className = 'seg-btn' + (state.proofMode === 'tear' ? ' active' : '');
    btnTear.textContent = '1. Tear & Place on a Line';
    btnTear.addEventListener('click', function () {
      stopAnim();
      state.proofMode = 'tear';
      state.animT = 0;
      renderControls();
      render();
    });

    const btnPar = document.createElement('button');
    btnPar.type = 'button';
    btnPar.className = 'seg-btn' + (state.proofMode === 'parallel' ? ' active' : '');
    btnPar.textContent = '2. Parallel Line (Alternate Angles)';
    btnPar.addEventListener('click', function () {
      stopAnim();
      state.proofMode = 'parallel';
      state.animT = 1; // Show parallel proof immediately when switched
      renderControls();
      render();
    });

    group.appendChild(btnTear);
    group.appendChild(btnPar);
    ctx.controlsEl.appendChild(group);
  }

  function render() {
    const svg = ctx.svg;
    G.clearSvg(svg);

    const A = state.A, B = state.B, C = state.C;
    const ang = computeAngles();

    // Base triangle polygon
    G.el('polygon', {
      points: A.x + ',' + A.y + ' ' + B.x + ',' + B.y + ' ' + C.x + ',' + C.y,
      fill: 'rgba(241, 245, 249, 0.72)',
      stroke: '#0f172a',
      'stroke-width': 3.5,
      'stroke-linejoin': 'round'
    }, svg);

    // Interior angle wedges at A (blue), B (green), C (orange)
    G.drawInteriorWedge(svg, B, A, C, { r: 44, labelR: 68, color: 'blue',   label: 'A = ' + G.fmtDeg(ang.a) });
    G.drawInteriorWedge(svg, A, B, C, { r: 44, labelR: 68, color: 'green',  label: 'B = ' + G.fmtDeg(ang.b) });
    G.drawInteriorWedge(svg, A, C, B, { r: 44, labelR: 68, color: 'orange', label: 'C = ' + G.fmtDeg(ang.c) });

    // Proof overlay
    if (state.proofMode === 'tear' && state.animT > 0.01) {
      renderTearProof(svg, ang, state.animT);
    } else if (state.proofMode === 'parallel' && state.animT > 0.01) {
      renderParallelProof(svg, ang, state.animT);
    }

    // Draggable vertex handles
    G.drawHandle(svg, A, { id: 'A', label: 'A', dx: 0, dy: -22, color: G.COLORS.blue.stroke,   ariaLabel: 'Vertex A' });
    G.drawHandle(svg, B, { id: 'B', label: 'B', dx: -22, dy: 16, color: G.COLORS.green.stroke,  ariaLabel: 'Vertex B' });
    G.drawHandle(svg, C, { id: 'C', label: 'C', dx: 22, dy: 16, color: G.COLORS.orange.stroke, ariaLabel: 'Vertex C' });

    // Update live reasoning panel
    updateReasoning(ang);
  }

  /**
   * Proof 1 (Tear & Place):
   * Copies wedges A, B, C and smoothly moves + rotates them onto a horizontal straight
   * line at (400, 455), filling the exact semicircle from PI to 2*PI (180 degrees).
   */
  function renderTearProof(svg, ang, t) {
    const e = G.easeInOut(t);
    const target = { x: 400, y: 455 };
    const r = 52;

    // Straight line baseline
    G.el('line', {
      x1: 210, y1: target.y, x2: 590, y2: target.y,
      stroke: '#334155', 'stroke-width': 3, 'stroke-dasharray': '7 5',
      opacity: Math.min(1, t * 2)
    }, svg);
    G.el('circle', { cx: target.x, cy: target.y, r: 4.5, fill: '#0f172a', opacity: Math.min(1, t * 2) }, svg);

    const spanB = interiorSpan(state.A, state.B, state.C);
    const spanA = interiorSpan(state.B, state.A, state.C);
    const spanC = interiorSpan(state.A, state.C, state.B);

    const dB = G.sweepRad(spanB[0], spanB[1]);
    const dA = G.sweepRad(spanA[0], spanA[1]);
    const dC = G.sweepRad(spanC[0], spanC[1]);

    // Target angular slots along upper side of the horizontal line: [PI, 2*PI]
    // Order left-to-right: B (green), A (blue), C (orange)
    const pieces = [
      { origin: state.B, span: spanB, destStart: Math.PI,           delta: dB, color: 'green',  lbl: 'B' },
      { origin: state.A, span: spanA, destStart: Math.PI + dB,      delta: dA, color: 'blue',   lbl: 'A' },
      { origin: state.C, span: spanC, destStart: Math.PI + dB + dA, delta: dC, color: 'orange', lbl: 'C' }
    ];

    pieces.forEach(function (p) {
      const cx = G.lerp(p.origin.x, target.x, e);
      const cy = G.lerp(p.origin.y, target.y, e);
      // Shortest angular interpolation for start angle
      let diff = p.destStart - p.span[0];
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const curStart = p.span[0] + diff * e;
      const curEnd = curStart + p.delta;
      G.drawAngleWedge(svg, {
        cx: cx, cy: cy, r: G.lerp(44, r, e),
        startRad: curStart, endRad: curEnd,
        color: p.color,
        label: e > 0.75 ? p.lbl : '',
        labelR: 32
      });
    });

    if (t > 0.85) {
      const txt = G.el('text', {
        x: target.x, y: target.y + 30,
        'text-anchor': 'middle',
        class: 'svg-note'
      }, svg);
      txt.textContent = 'B + A + C = ' + G.fmtDeg(ang.b) + ' + ' + G.fmtDeg(ang.a) + ' + ' + G.fmtDeg(ang.c) + ' = 180.0° (straight line)';
    }
  }

  /**
   * Proof 2 (Parallel Line through A parallel to BC):
   * Draws line through A parallel to BC with parallel arrows, then highlights the two
   * alternate-angle wedges on either side of angle A along the straight line.
   */
  function renderParallelProof(svg, ang, t) {
    const e = G.easeInOut(t);
    const A = state.A, B = state.B, C = state.C;
    const dirBC = G.normalize(G.sub(C, B));

    // Draw line through A parallel to BC
    const halfLen = 220 * Math.min(1, e * 1.4);
    const L1 = G.add(A, G.scale(dirBC, -halfLen));
    const L2 = G.add(A, G.scale(dirBC, halfLen));

    G.el('line', {
      x1: L1.x, y1: L1.y, x2: L2.x, y2: L2.y,
      stroke: '#0f172a', 'stroke-width': 3, 'stroke-dasharray': '8 5'
    }, svg);

    // Parallel arrows on both BC and the line through A
    if (e > 0.25) {
      const midBC = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
      G.drawParallelArrows(svg, midBC, dirBC, 2, '#0f172a');
      G.drawParallelArrows(svg, G.add(A, G.scale(dirBC, 115)), dirBC, 2, '#0f172a');
    }

    // Alternate angles at A: between ray A->L1 and A->B (equals B), and between A->C and A->L2 (equals C)
    if (e > 0.45) {
      const rAlt = 44 * G.clamp((e - 0.45) / 0.55, 0.2, 1);
      G.drawInteriorWedge(svg, L1, A, B, {
        r: rAlt, labelR: 72, color: 'green',
        label: e > 0.8 ? G.fmtDeg(ang.b) : ''
      });
      G.drawInteriorWedge(svg, C, A, L2, {
        r: rAlt, labelR: 72, color: 'orange',
        label: e > 0.8 ? G.fmtDeg(ang.c) : ''
      });
    }
  }

  function updateReasoning(ang) {
    ctx.statusPill.textContent = 'Always 180.0°';
    ctx.statusPill.className = 'status-pill';

    ctx.readoutsEl.innerHTML =
      '<div class="equation-box eq-ok">' +
      '<span class="chip chip-blue">A = ' + G.fmtDeg(ang.a) + '</span> + ' +
      '<span class="chip chip-green">B = ' + G.fmtDeg(ang.b) + '</span> + ' +
      '<span class="chip chip-orange">C = ' + G.fmtDeg(ang.c) + '</span> = ' +
      '<strong>180.0°</strong>' +
      '</div>';

    if (state.proofMode === 'tear') {
      ctx.reasoningEl.innerHTML =
        '<div class="reason-callout">Reason: Angle sum of a triangle = 180°.</div>' +
        '<p>No matter how you drag vertices <strong>A</strong>, <strong>B</strong>, or <strong>C</strong>, the three interior angles always add up to <strong>180.0°</strong>.</p>' +
        '<p><strong>Tear &amp; Place proof:</strong> Copying all three corners and lining them up at a single point forms an exact straight line (180°).</p>';
    } else {
      ctx.reasoningEl.innerHTML =
        '<div class="reason-callout">Reason: Angle sum of a triangle = 180° (proved using parallel lines).</div>' +
        '<p>1. Draw a line through <strong>A</strong> parallel to side <strong>BC</strong>.</p>' +
        '<p>2. The green angle at <strong>A</strong> equals <span class="chip chip-green">' + G.fmtDeg(ang.b) + '</span> (<em>alternate angles, parallel lines</em>).</p>' +
        '<p>3. The orange angle at <strong>A</strong> equals <span class="chip chip-orange">' + G.fmtDeg(ang.c) + '</span> (<em>alternate angles, parallel lines</em>).</p>' +
        '<p>4. All three angles at <strong>A</strong> lie on a straight line, so <strong>' +
        G.fmtDeg(ang.b) + ' + ' + G.fmtDeg(ang.a) + ' + ' + G.fmtDeg(ang.c) + ' = 180.0°</strong>.</p>';
    }

    ctx.hintEl.innerHTML =
      '<strong>Try this:</strong> Drag vertex <strong>A</strong> far to the left to make an obtuse triangle, then press <em>Play Proof</em>.';
  }

  function stopAnim() {
    if (cancelAnim) {
      cancelAnim();
      cancelAnim = null;
    }
    state.animating = false;
    ctx.setProofBanner('');
  }

  function playProof() {
    stopAnim();
    state.animating = true;
    const isTear = state.proofMode === 'tear';
    ctx.setProofBanner(
      isTear
        ? 'Copying angles A, B, and C onto a straight line — watch them form 180°!'
        : 'Drawing a line parallel to BC through A — alternate angles match B and C on a straight line!'
    );
    cancelAnim = G.runAnimation(3600, function (t) {
      state.animT = t;
      render();
    }, function () {
      state.animating = false;
      ctx.setProofBanner(
        isTear
          ? 'Proof complete: A + B + C forms a straight line = 180.0°.'
          : 'Proof complete: Alternate angles bring B and C up to A on a straight line = 180.0°.'
      );
    });
  }

  function randomize() {
    stopAnim();
    let tries = 0;
    while (tries < 60) {
      const A = { x: 180 + Math.random() * 440, y: 85 + Math.random() * 140 };
      const B = { x: 110 + Math.random() * 240, y: 270 + Math.random() * 120 };
      const C = { x: 450 + Math.random() * 240, y: 270 + Math.random() * 120 };
      if (isValidTriangle(A, B, C)) {
        state.A = A;
        state.B = B;
        state.C = C;
        break;
      }
      tries++;
    }
    state.animT = state.proofMode === 'parallel' ? 1 : 0;
    render();
  }

  function reset() {
    stopAnim();
    const keepMode = state.proofMode;
    state = DEFAULT_STATE();
    state.proofMode = keepMode;
    state.animT = keepMode === 'parallel' ? 1 : 0;
    renderControls();
    render();
  }

  function moveVertex(id, pt) {
    const clamped = {
      x: G.clamp(pt.x, 70, 730),
      y: G.clamp(pt.y, 65, state.proofMode === 'tear' ? 405 : 460)
    };
    const next = { A: state.A, B: state.B, C: state.C };
    next[id] = clamped;
    if (isValidTriangle(next.A, next.B, next.C)) {
      state[id] = clamped;
      render();
    }
  }

  return {
    title: '1. Angle Sum of a Triangle = 180°',
    subtitle: 'Drag vertices A, B, or C. Play the animated proof or switch to the parallel-line proof.',
    mount: function (appCtx) {
      ctx = appCtx;
      renderControls();
      render();
      unbindDrag = G.bindDrag(ctx.svg, function (id, pt) {
        if (state.animating) stopAnim();
        moveVertex(id, pt);
      }, function (id, dx, dy) {
        const cur = state[id];
        if (cur) moveVertex(id, { x: cur.x + dx, y: cur.y + dy });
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
