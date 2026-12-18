/* Hero background: procedurally generated PCB traces with travelling
   signal pulses. A spotlight follows the pointer and lights up traces. */
(function () {
  'use strict';

  var canvas = document.querySelector('.hero__circuit');
  if (!canvas) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = canvas.getContext('2d');
  var base = document.createElement('canvas');
  var lit = document.createElement('canvas');
  var bctx = base.getContext('2d');
  var lctx = lit.getContext('2d');
  var spot = document.createElement('canvas');
  var sctx = spot.getContext('2d');

  var DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  var dpr = 1, W = 0, H = 0, grid = 28;
  var traces = [];
  var pulses = [];
  var pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
  var visible = true;
  var raf = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function buildTraces() {
    traces = [];
    var cols = Math.ceil(W / grid);
    var rows = Math.ceil(H / grid);
    var count = Math.min(170, Math.round((W * H) / 9000));
    var occupied = new Set();

    for (var i = 0; i < count; i++) {
      var cx = (Math.random() * cols) | 0;
      var cy = (Math.random() * rows) | 0;
      var dir = ((Math.random() * 4) | 0) * 2; // start orthogonal
      var pts = [[cx * grid, cy * grid]];
      var len = (rand(4, 16)) | 0;
      for (var s = 0; s < len; s++) {
        if (Math.random() < 0.22) dir = (dir + (Math.random() < 0.5 ? 1 : 7)) % 8;
        cx += DIRS[dir][0];
        cy += DIRS[dir][1];
        var key = cx + ',' + cy;
        if (occupied.has(key) || cx < -1 || cy < -1 || cx > cols + 1 || cy > rows + 1) break;
        occupied.add(key);
        pts.push([cx * grid, cy * grid]);
      }
      if (pts.length < 3) continue;

      var segs = [];
      var total = 0;
      for (var p = 1; p < pts.length; p++) {
        var dx = pts[p][0] - pts[p - 1][0];
        var dy = pts[p][1] - pts[p - 1][1];
        var l = Math.hypot(dx, dy);
        segs.push(l);
        total += l;
      }
      traces.push({ pts: pts, segs: segs, len: total });
    }
  }

  function drawLayer(c, stroke, pad, width) {
    c.clearRect(0, 0, W, H);
    c.lineWidth = width;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = stroke;
    c.fillStyle = pad;
    for (var i = 0; i < traces.length; i++) {
      var t = traces[i];
      c.beginPath();
      c.moveTo(t.pts[0][0], t.pts[0][1]);
      for (var p = 1; p < t.pts.length; p++) c.lineTo(t.pts[p][0], t.pts[p][1]);
      c.stroke();
      var a = t.pts[0], b = t.pts[t.pts.length - 1];
      c.beginPath(); c.arc(a[0], a[1], 3, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(b[0], b[1], 3, 0, Math.PI * 2); c.fill();
    }
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    grid = W < 640 ? 24 : 30;
    [canvas, base, lit].forEach(function (c) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    });
    [ctx, bctx, lctx].forEach(function (c) { c.setTransform(dpr, 0, 0, dpr, 0, 0); });
    buildTraces();
    drawLayer(bctx, 'rgba(127,255,212,0.10)', 'rgba(127,255,212,0.18)', 1.4);
    drawLayer(lctx, 'rgba(127,255,212,0.65)', 'rgba(236,59,79,0.95)', 1.8);
    pulses = [];
    render(0);
  }

  function pointAt(trace, dist) {
    var d = dist;
    for (var i = 0; i < trace.segs.length; i++) {
      if (d <= trace.segs[i]) {
        var a = trace.pts[i], b = trace.pts[i + 1];
        var k = d / trace.segs[i];
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      }
      d -= trace.segs[i];
    }
    return trace.pts[trace.pts.length - 1];
  }

  function spawn(nearPointer) {
    if (!traces.length) return;
    var t;
    if (nearPointer && pointer.active) {
      // pick a trace starting near the pointer
      var best = null, bestD = 1e9;
      for (var i = 0; i < 12; i++) {
        var c = traces[(Math.random() * traces.length) | 0];
        var d = Math.hypot(c.pts[0][0] - pointer.x, c.pts[0][1] - pointer.y);
        if (d < bestD) { bestD = d; best = c; }
      }
      t = best;
    } else {
      t = traces[(Math.random() * traces.length) | 0];
    }
    pulses.push({
      t: t,
      d: 0,
      speed: rand(1.4, 3.2),
      color: Math.random() < 0.75 ? '127,255,212' : '236,59,79'
    });
  }

  function render(dt) {
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(base, 0, 0, W, H);

    if (pointer.active) {
      pointer.x += (pointer.tx - pointer.x) * 0.15;
      pointer.y += (pointer.ty - pointer.y) * 0.15;
      var r = W < 640 ? 120 : 190;
      var size = r * 2;
      if (spot.width !== Math.round(size * dpr)) {
        spot.width = spot.height = Math.round(size * dpr);
        sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      // Copy the bright layer around the pointer, then feather it with a radial mask.
      sctx.globalCompositeOperation = 'source-over';
      sctx.clearRect(0, 0, size, size);
      sctx.drawImage(lit, (pointer.x - r) * dpr, (pointer.y - r) * dpr, size * dpr, size * dpr, 0, 0, size, size);
      sctx.globalCompositeOperation = 'destination-in';
      var fade = sctx.createRadialGradient(r, r, 0, r, r, r);
      fade.addColorStop(0, 'rgba(0,0,0,1)');
      fade.addColorStop(0.45, 'rgba(0,0,0,0.85)');
      fade.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = fade;
      sctx.fillRect(0, 0, size, size);
      ctx.drawImage(spot, pointer.x - r, pointer.y - r, size, size);
    }

    if (reduceMotion) return;

    var step = Math.min(dt, 50) / 16.67;
    ctx.globalCompositeOperation = 'lighter';
    for (var i = pulses.length - 1; i >= 0; i--) {
      var p = pulses[i];
      p.d += p.speed * step;
      if (p.d > p.t.len) { pulses.splice(i, 1); continue; }
      // trail
      for (var k = 0; k < 6; k++) {
        var pt = pointAt(p.t, Math.max(0, p.d - k * 5));
        ctx.fillStyle = 'rgba(' + p.color + ',' + (0.5 - k * 0.08) + ')';
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], 2.4 - k * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      var head = pointAt(p.t, p.d);
      var hg = ctx.createRadialGradient(head[0], head[1], 0, head[0], head[1], 10);
      hg.addColorStop(0, 'rgba(' + p.color + ',0.9)');
      hg.addColorStop(1, 'rgba(' + p.color + ',0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(head[0], head[1], 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  var last = 0;
  function loop(now) {
    var dt = last ? now - last : 16;
    last = now;
    var target = W < 640 ? 14 : 28;
    if (pulses.length < target && Math.random() < 0.3) spawn(false);
    if (pointer.active && pulses.length < target + 10 && Math.random() < 0.15) spawn(true);
    render(dt);
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (reduceMotion || raf) return;
    last = 0;
    raf = requestAnimationFrame(loop);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  var hero = canvas.parentElement;
  hero.addEventListener('pointermove', function (e) {
    var rect = canvas.getBoundingClientRect();
    pointer.tx = e.clientX - rect.left;
    pointer.ty = e.clientY - rect.top;
    if (!pointer.active) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
    pointer.active = true;
    if (reduceMotion) render(0);
  });
  hero.addEventListener('pointerleave', function () {
    pointer.active = false;
    if (reduceMotion) render(0);
  });

  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible && !document.hidden) start(); else stop();
  }).observe(hero);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else if (visible) start();
  });

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });

  resize();
  start();
})();
