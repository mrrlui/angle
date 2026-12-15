/**
 * js/geom.js
 * Shared geometry math, SVG drawing helpers, pointer utilities, and animation runner.
 * Attached to window.AngleLab.Geom to avoid polluting the global namespace.
 */
window.AngleLab = window.AngleLab || {};

window.AngleLab.Geom = (function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const COLORS = {
    blue:   { stroke: '#2563eb', fill: 'rgba(37, 99, 235, 0.24)',  text: '#1d4ed8', chip: 'chip-blue' },
    green:  { stroke: '#16a34a', fill: 'rgba(22, 163, 74, 0.24)',  text: '#15803d', chip: 'chip-green' },
    orange: { stroke: '#ea580c', fill: 'rgba(234, 88, 12, 0.24)',  text: '#c2410c', chip: 'chip-orange' },
    purple: { stroke: '#7c3aed', fill: 'rgba(124, 58, 237, 0.24)', text: '#6d28d9', chip: 'chip-purple' },
    teal:   { stroke: '#0d9488', fill: 'rgba(13, 148, 136, 0.24)', text: '#0f766e', chip: 'chip-teal' },
    amber:  { stroke: '#d97706', fill: 'rgba(217, 119, 6, 0.24)',  text: '#b45309', chip: 'chip-orange' },
    slate:  { stroke: '#334155', fill: 'rgba(51, 65, 85, 0.14)',   text: '#1e293b', chip: '' }
  };

  /* -------------------- Math & Vector Helpers -------------------- */

  function deg(rad) {
    return (rad * 180) / Math.PI;
  }

  function rad(degrees) {
    return (degrees * Math.PI) / 180;
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOut(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function dist(a, b) {
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  function sub(a, b) {
    return { x: a.x - b.x, y: a.y - b.y };
  }

  function add(a, b) {
    return { x: a.x + b.x, y: a.y + b.y };
  }

  function scale(v, s) {
    return { x: v.x * s, y: v.y * s };
  }

  function normalize(v) {
    const len = Math.hypot(v.x, v.y);
    if (len < 1e-9) return { x: 1, y: 0 };
    return { x: v.x / len, y: v.y / len };
  }

  function dot(a, b) {
    return a.x * b.x + a.y * b.y;
  }

  function cross(a, b) {
    return a.x * b.y - a.y * b.x;
  }

  /** Normalize angle in radians to [0, 2*PI). */
  function normRad(a) {
    const twoPi = Math.PI * 2;
    return ((a % twoPi) + twoPi) % twoPi;
  }

  /** Positive sweep angle from startRad to endRad (clockwise in SVG coords) in [0, 2*PI). */
  function sweepRad(startRad, endRad) {
    return normRad(endRad - startRad);
  }

  /**
   * Compute interior angle (in radians, [0, PI]) at vertex B formed by A-B-C.
   * Guarded against zero-length vectors and floating-point domain errors.
   */
  function angleBetween(a, b, c) {
    const u = sub(a, b);
    const v = sub(c, b);
    const lu = Math.hypot(u.x, u.y);
    const lv = Math.hypot(v.x, v.y);
    if (lu < 1e-6 || lv < 1e-6) return 0;
    const cosVal = clamp(dot(u, v) / (lu * lv), -1, 1);
    return Math.acos(cosVal);
  }

  /**
   * Line-line intersection for infinite lines through (p1, p2) and (p3, p4).
   * Returns { x, y } or null if lines are parallel (denominator near 0).
   */
  function lineIntersection(p1, p2, p3, p4) {
    const d1 = sub(p2, p1);
    const d2 = sub(p4, p3);
    const denom = cross(d1, d2);
    if (Math.abs(denom) < 1e-6) return null;
    const t = cross(sub(p3, p1), d2) / denom;
    return {
      x: p1.x + t * d1.x,
      y: p1.y + t * d1.y
    };
  }

  /**
   * Largest-remainder rounding so displayed angles (1 decimal place) always
   * sum cleanly to exact geometric totals like 180.0 or 360.0.
   */
  function roundToSum(values, targetSum, decimals) {
    const factor = Math.pow(10, decimals == null ? 1 : decimals);
    const targetInt = Math.round(targetSum * factor);
    const scaled = values.map(function (v) { return v * factor; });
    const floors = scaled.map(function (v) { return Math.floor(v); });
    let diff = targetInt - floors.reduce(function (a, b) { return a + b; }, 0);

    const order = scaled
      .map(function (v, idx) { return { idx: idx, rem: v - Math.floor(v) }; })
      .sort(function (a, b) { return b.rem - a.rem; });

    for (let i = 0; i < diff; i++) {
      floors[order[i % order.length].idx] += 1;
    }
    return floors.map(function (v) { return v / factor; });
  }

  function fmtDeg(val) {
    return val.toFixed(1) + '°';
  }

  /** Snap a value to target if within threshold. */
  function snapValue(val, target, threshold) {
    return Math.abs(val - target) <= threshold ? target : val;
  }

  /* -------------------- SVG Helpers -------------------- */

  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, String(attrs[k]));
      });
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function clearSvg(svg) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
  }

  /** Convert client pointer event to SVG viewBox coordinates. */
  function getSvgPoint(svg, evt) {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const local = pt.matrixTransform(ctm.inverse());
    return { x: local.x, y: local.y };
  }

  /**
   * Build an SVG path for a filled angle wedge (sector) from startRad to endRad
   * moving in the positive SVG angle direction (clockwise on screen).
   */
  function wedgePath(cx, cy, r, startRad, endRad) {
    const delta = sweepRad(startRad, endRad);
    if (delta < 1e-4) return '';
    // Full circle special case
    if (delta >= Math.PI * 2 - 1e-4) {
      return (
        'M ' + (cx + r) + ' ' + cy +
        ' A ' + r + ' ' + r + ' 0 1 1 ' + (cx - r) + ' ' + cy +
        ' A ' + r + ' ' + r + ' 0 1 1 ' + (cx + r) + ' ' + cy + ' Z'
      );
    }
    const x1 = cx + r * Math.cos(startRad);
    const y1 = cy + r * Math.sin(startRad);
    const x2 = cx + r * Math.cos(endRad);
    const y2 = cy + r * Math.sin(endRad);
    const largeArc = delta > Math.PI ? 1 : 0;
    return 'M ' + cx + ' ' + cy + ' L ' + x1 + ' ' + y1 + ' A ' + r + ' ' + r + ' 0 ' + largeArc + ' 1 ' + x2 + ' ' + y2 + ' Z';
  }

  /** Draw a styled angle wedge + outer arc + optional label. */
  function drawAngleWedge(parent, opts) {
    const cx = opts.cx, cy = opts.cy, r = opts.r || 42;
    const startRad = opts.startRad, endRad = opts.endRad;
    const color = COLORS[opts.color || 'blue'] || COLORS.blue;
    const g = el('g', { class: opts.className || '' }, parent);

    const d = wedgePath(cx, cy, r, startRad, endRad);
    el('path', {
      d: d,
      fill: color.fill,
      stroke: color.stroke,
      'stroke-width': opts.strokeWidth || 2.5
    }, g);

    // Optional double-arc mark to distinguish pairs
    if (opts.doubleArc) {
      const r2 = r - 7;
      const delta = sweepRad(startRad, endRad);
      const x1 = cx + r2 * Math.cos(startRad);
      const y1 = cy + r2 * Math.sin(startRad);
      const x2 = cx + r2 * Math.cos(endRad);
      const y2 = cy + r2 * Math.sin(endRad);
      const largeArc = delta > Math.PI ? 1 : 0;
      el('path', {
        d: 'M ' + x1 + ' ' + y1 + ' A ' + r2 + ' ' + r2 + ' 0 ' + largeArc + ' 1 ' + x2 + ' ' + y2,
        fill: 'none',
        stroke: color.stroke,
        'stroke-width': 2
      }, g);
    }

    if (opts.label) {
      const delta = sweepRad(startRad, endRad);
      const mid = startRad + delta / 2;
      const lr = opts.labelR || (r + 24);
      const lx = cx + lr * Math.cos(mid);
      const ly = cy + lr * Math.sin(mid);
      const txt = el('text', {
        x: lx,
        y: ly,
        fill: color.text,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        class: 'svg-angle-label'
      }, g);
      txt.textContent = opts.label;
    }

    return g;
  }

  /**
   * Draw an interior angle wedge at vertex B between rays B->A and B->C,
   * automatically choosing the smaller (< 180 deg) sweep.
   */
  function drawInteriorWedge(parent, a, b, c, opts) {
    const angA = Math.atan2(a.y - b.y, a.x - b.x);
    const angC = Math.atan2(c.y - b.y, c.x - b.x);
    const cw = sweepRad(angA, angC);
    const startRad = cw <= Math.PI ? angA : angC;
    const endRad = cw <= Math.PI ? angC : angA;
    return drawAngleWedge(parent, Object.assign({}, opts, {
      cx: b.x,
      cy: b.y,
      startRad: startRad,
      endRad: endRad
    }));
  }

  /** Draw parallel-line chevron arrow markers at a point along direction dir. */
  function drawParallelArrows(parent, pt, dir, count, color) {
    const u = normalize(dir);
    const perp = { x: -u.y, y: u.x };
    const size = 9;
    const spacing = 8;
    const n = count || 2;
    const stroke = color || '#0f172a';
    const g = el('g', {}, parent);

    for (let i = 0; i < n; i++) {
      const offset = (i - (n - 1) / 2) * spacing;
      const tip = { x: pt.x + u.x * (offset + 4), y: pt.y + u.y * (offset + 4) };
      const back = { x: tip.x - u.x * size, y: tip.y - u.y * size };
      const p1 = { x: back.x + perp.x * (size * 0.65), y: back.y + perp.y * (size * 0.65) };
      const p2 = { x: back.x - perp.x * (size * 0.65), y: back.y - perp.y * (size * 0.65) };
      el('polyline', {
        points: p1.x + ',' + p1.y + ' ' + tip.x + ',' + tip.y + ' ' + p2.x + ',' + p2.y,
        fill: 'none',
        stroke: stroke,
        'stroke-width': 2.6,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      }, g);
    }
    return g;
  }

  /**
   * Draw an accessible draggable handle with a large >=26px radius hit target
   * for smooth mouse & touch dragging.
   */
  function drawHandle(parent, pt, opts) {
    const g = el('g', {
      class: 'drag-handle-group',
      'data-handle': opts.id,
      tabindex: '0',
      role: 'slider',
      'aria-label': opts.ariaLabel || ('Draggable point ' + opts.id)
    }, parent);

    // Large invisible hit target (min 24px radius required; using 26px)
    el('circle', { cx: pt.x, cy: pt.y, r: 26, class: 'drag-handle-hit' }, g);
    el('circle', { cx: pt.x, cy: pt.y, r: 14, class: 'drag-handle-ring' }, g);
    el('circle', {
      cx: pt.x,
      cy: pt.y,
      r: 8.5,
      class: 'drag-handle-core',
      stroke: opts.color || '#2563eb'
    }, g);

    if (opts.label) {
      const lx = pt.x + (opts.dx || 0);
      const ly = pt.y + (opts.dy || -20);
      const t = el('text', {
        x: lx,
        y: ly,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        class: 'svg-vertex-label'
      }, g);
      t.textContent = opts.label;
    }
    return g;
  }

  /**
   * Bind pointer dragging on an SVG container using event delegation on [data-handle].
   * Returns a cleanup function.
   */
  function bindDrag(svg, onDrag, onKeyNudge) {
    let activeId = null;

    function onPointerDown(evt) {
      const target = evt.target.closest('[data-handle]');
      if (!target) return;
      activeId = target.getAttribute('data-handle');
      try { svg.setPointerCapture(evt.pointerId); } catch (e) { /* ignore */ }
      evt.preventDefault();
    }

    function onPointerMove(evt) {
      if (!activeId) return;
      const pt = getSvgPoint(svg, evt);
      onDrag(activeId, pt, evt);
    }

    function onPointerUp(evt) {
      if (!activeId) return;
      try { svg.releasePointerCapture(evt.pointerId); } catch (e) { /* ignore */ }
      activeId = null;
    }

    function onKeyDown(evt) {
      if (!onKeyNudge) return;
      const target = evt.target.closest('[data-handle]');
      if (!target) return;
      const id = target.getAttribute('data-handle');
      const step = evt.shiftKey ? 18 : 6;
      let dx = 0, dy = 0;
      if (evt.key === 'ArrowLeft') dx = -step;
      else if (evt.key === 'ArrowRight') dx = step;
      else if (evt.key === 'ArrowUp') dy = -step;
      else if (evt.key === 'ArrowDown') dy = step;
      else return;
      evt.preventDefault();
      onKeyNudge(id, dx, dy);
    }

    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', onPointerUp);
    svg.addEventListener('pointercancel', onPointerUp);
    svg.addEventListener('keydown', onKeyDown);

    return function cleanup() {
      svg.removeEventListener('pointerdown', onPointerDown);
      svg.removeEventListener('pointermove', onPointerMove);
      svg.removeEventListener('pointerup', onPointerUp);
      svg.removeEventListener('pointercancel', onPointerUp);
      svg.removeEventListener('keydown', onKeyDown);
    };
  }

  /**
   * Simple requestAnimationFrame runner with cancellation.
   * Calls onFrame(t) with t in [0, 1], then onDone().
   */
  function runAnimation(durationMs, onFrame, onDone) {
    let rafId = null;
    let startTime = null;
    let cancelled = false;

    function step(ts) {
      if (cancelled) return;
      if (startTime === null) startTime = ts;
      const elapsed = ts - startTime;
      const t = clamp(elapsed / durationMs, 0, 1);
      onFrame(t);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else if (onDone) {
        onDone();
      }
    }

    rafId = window.requestAnimationFrame(step);
    return function cancel() {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }

  return {
    COLORS: COLORS,
    deg: deg,
    rad: rad,
    clamp: clamp,
    lerp: lerp,
    easeInOut: easeInOut,
    dist: dist,
    sub: sub,
    add: add,
    scale: scale,
    normalize: normalize,
    dot: dot,
    cross: cross,
    normRad: normRad,
    sweepRad: sweepRad,
    angleBetween: angleBetween,
    lineIntersection: lineIntersection,
    roundToSum: roundToSum,
    fmtDeg: fmtDeg,
    snapValue: snapValue,
    el: el,
    clearSvg: clearSvg,
    getSvgPoint: getSvgPoint,
    wedgePath: wedgePath,
    drawAngleWedge: drawAngleWedge,
    drawInteriorWedge: drawInteriorWedge,
    drawParallelArrows: drawParallelArrows,
    drawHandle: drawHandle,
    bindDrag: bindDrag,
    runAnimation: runAnimation
  };
})();
