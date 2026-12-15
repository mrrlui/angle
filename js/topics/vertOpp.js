/**
 * js/topics/vertOpp.js
 * Topic 4: Vertically opposite angles are equal
 * - Two intersecting lines; drag either line's handle to rotate
 * - Highlights both pairs of vertically opposite angles (purple & teal)
 * - Animated "why" proof: a + b = 180° and c + b = 180°, therefore a = c
 */
window.AngleLab = window.AngleLab || {};
window.AngleLab.Topics = window.AngleLab.Topics || {};

window.AngleLab.Topics.vertopp = (function () {
  'use strict';

  const G = window.AngleLab.Geom;
  const CENTER = { x: 400, y: 260 };
  const HALF_LEN = 245;

  // Line angles in degrees [0, 180)
  let state = {
    ang1: 12,
    ang2: 68,
    proofStep: 0, // 0 = off, 1 = show a+b=180, 2 = show c+b=180, 3 = conclude a=c
    animating: false
  };

  let ctx = null;
  let unbindDrag = null;
  let cancelAnim = null;

  function computeAngles() {
    // Sort the two line directions in [0, 180)
    const a1 = ((state.ang1 % 180) + 180) % 180;
    const a2 = ((state.ang2 % 180) + 180) % 180;
    const lo = Math.min(a1, a2);
    const hi = Math.max(a1, a2);
    const diff = hi - lo; // in (0, 180)
    const pair = G.roundToSum([diff, 180 - diff], 180, 1);
    return {
      lo: lo,
      hi: hi,
      a: pair[0], // purple pair: [lo, hi] and [lo+180, hi+180]
      b: pair[1]  // teal pair:   [hi, lo+180] and [hi+180, lo+360]
    };
  }

  function render() {
    const svg = ctx.svg;
    G.clearSvg(svg);

    const calc = computeAngles();
    const loR = G.rad(calc.lo);
    const hiR = G.rad(calc.hi);

    // Proof highlighting opacity
    const showA = state.proofStep === 0 || state.proofStep === 1 || state.proofStep === 3;
    const showB = state.proofStep === 0 || state.proofStep === 1 || state.proofStep === 2;
    const showC = state.proofStep === 0 || state.proofStep === 2 || state.proofStep === 3;
    const showD = state.proofStep === 0;

    // Pair 1 (purple): vertically opposite angles a and c
    if (showA) {
      G.drawAngleWedge(svg, {
        cx: CENTER.x, cy: CENTER.y, r: 66, labelR: 108,
        startRad: loR, endRad: hiR, color: 'purple',
        label: 'a = ' + G.fmtDeg(calc.a)
      });
    }
    if (showC) {
      G.drawAngleWedge(svg, {
        cx: CENTER.x, cy: CENTER.y, r: 66, labelR: 108,
        startRad: loR + Math.PI, endRad: hiR + Math.PI, color: 'purple',
        label: 'c = ' + G.fmtDeg(calc.a)
      });
    }

    // Pair 2 (teal): vertically opposite angles b and d
    if (showB) {
      G.drawAngleWedge(svg, {
        cx: CENTER.x, cy: CENTER.y, r: 52, labelR: 96,
        startRad: hiR, endRad: loR + Math.PI, color: 'teal', doubleArc: true,
        label: 'b = ' + G.fmtDeg(calc.b)
      });
    }
    if (showD) {
      G.drawAngleWedge(svg, {
        cx: CENTER.x, cy: CENTER.y, r: 52, labelR: 96,
        startRad: hiR + Math.PI, endRad: loR + Math.PI * 2, color: 'teal', doubleArc: true,
        label: 'd = ' + G.fmtDeg(calc.b)
      });
    }

    // Draw the two intersecting straight lines
    [
      { id: 'line1', deg: state.ang1, color: G.COLORS.purple.stroke, lbl: 'L1' },
      { id: 'line2', deg: state.ang2, color: G.COLORS.teal.stroke,   lbl: 'L2' }
    ].forEach(function (ln) {
      const r = G.rad(ln.deg);
      const p1 = { x: CENTER.x - HALF_LEN * Math.cos(r), y: CENTER.y - HALF_LEN * Math.sin(r) };
      const p2 = { x: CENTER.x + HALF_LEN * Math.cos(r), y: CENTER.y + HALF_LEN * Math.sin(r) };

      G.el('line', {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        stroke: '#0f172a', 'stroke-width': 3.8, 'stroke-linecap': 'round'
      }, svg);

      // Put handle on the right-hand / positive endpoint
      G.drawHandle(svg, p2, {
        id: ln.id,
        label: ln.lbl,
        dx: 24 * Math.cos(r), dy: 24 * Math.sin(r),
        color: ln.color,
        ariaLabel: 'Rotate line ' + ln.lbl
      });
    });

    G.el('circle', { cx: CENTER.x, cy: CENTER.y, r: 6, fill: '#0f172a' }, svg);
    updateReasoning(calc);
  }

  function updateReasoning(calc) {
    ctx.statusPill.textContent = 'a = c & b = d';
    ctx.statusPill.className = 'status-pill';

    ctx.readoutsEl.innerHTML =
      '<div class="equation-box eq-ok">' +
      '<span class="chip chip-purple">a = ' + G.fmtDeg(calc.a) + '</span> = ' +
      '<span class="chip chip-purple">c = ' + G.fmtDeg(calc.a) + '</span>' +
      '</div>' +
      '<div class="equation-box eq-ok">' +
      '<span class="chip chip-teal">b = ' + G.fmtDeg(calc.b) + '</span> = ' +
      '<span class="chip chip-teal">d = ' + G.fmtDeg(calc.b) + '</span>' +
      '</div>';

    ctx.reasoningEl.innerHTML =
      '<div class="reason-callout">Reason: Vertically opposite angles are equal.</div>' +
      '<p><strong>Why does this always work?</strong></p>' +
      '<p>1. Angles <strong>a</strong> and <strong>b</strong> sit on a straight line, so <strong>a + b = 180°</strong> (' + G.fmtDeg(calc.a) + ' + ' + G.fmtDeg(calc.b) + ' = 180.0°).</p>' +
      '<p>2. Angles <strong>c</strong> and <strong>b</strong> also sit on a straight line, so <strong>c + b = 180°</strong>.</p>' +
      '<p>3. Since both <strong>a</strong> and <strong>c</strong> equal <strong>180° − b</strong>, they must be equal: <strong>a = c = ' + G.fmtDeg(calc.a) + '</strong>!</p>';

    ctx.hintEl.innerHTML =
      '<strong>Watch closely:</strong> As you rotate <strong>L1</strong> or <strong>L2</strong>, both purple angles grow or shrink together like a pair of scissors.';
  }

  function tryRotate(id, targetDeg) {
    const norm = ((targetDeg % 180) + 180) % 180;
    const other = id === 'line1' ? state.ang2 : state.ang1;
    let diff = Math.abs(norm - other);
    if (diff > 90) diff = 180 - diff;
    if (diff < 18) return; // avoid collapsing angles near 0°/180°
    if (id === 'line1') state.ang1 = norm;
    else state.ang2 = norm;
    render();
  }

  function stopAnim() {
    if (cancelAnim) { cancelAnim(); cancelAnim = null; }
    state.animating = false;
    state.proofStep = 0;
    ctx.setProofBanner('');
  }

  function playProof() {
    stopAnim();
    state.animating = true;
    const calc = computeAngles();
    cancelAnim = G.runAnimation(5400, function (t) {
      if (t < 0.33) {
        state.proofStep = 1;
        ctx.setProofBanner('Step 1: a + b = 180° (adjacent angles on a straight line) → a = 180° − ' + G.fmtDeg(calc.b));
      } else if (t < 0.66) {
        state.proofStep = 2;
        ctx.setProofBanner('Step 2: c + b = 180° (adjacent angles on the other straight line) → c = 180° − ' + G.fmtDeg(calc.b));
      } else {
        state.proofStep = 3;
        ctx.setProofBanner('Step 3: Both equal 180° − b, so vertically opposite angles a and c must be equal (' + G.fmtDeg(calc.a) + ')!');
      }
      render();
    }, function () {
      state.animating = false;
      state.proofStep = 0;
      render();
      ctx.setProofBanner('Proof complete: Vertically opposite angles are always equal.');
    });
  }

  function randomize() {
    stopAnim();
    const a1 = Math.random() * 65;
    const a2 = a1 + 25 + Math.random() * 85;
    state.ang1 = a1 % 180;
    state.ang2 = a2 % 180;
    render();
  }

  function reset() {
    stopAnim();
    state.ang1 = 12;
    state.ang2 = 68;
    render();
  }

  return {
    title: '4. Vertically Opposite Angles Are Equal',
    subtitle: 'Drag L1 or L2 to rotate the intersecting lines. Press Play Proof to see why opposite angles match.',
    mount: function (appCtx) {
      ctx = appCtx;
      ctx.controlsEl.innerHTML = '';
      render();
      unbindDrag = G.bindDrag(ctx.svg, function (id, pt) {
        if (state.animating) stopAnim();
        const deg = G.deg(Math.atan2(pt.y - CENTER.y, pt.x - CENTER.x));
        tryRotate(id, deg);
      }, function (id, dx) {
        const cur = id === 'line1' ? state.ang1 : state.ang2;
        tryRotate(id, cur + dx * 0.6);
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
