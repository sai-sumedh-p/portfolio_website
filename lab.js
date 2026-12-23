/* Interactive demos for the Ongoing and Coursework pages. Each one only runs while on screen. */
(function () {
  var SVG = 'http://www.w3.org/2000/svg';
  var BLUE = '#818cf8', PURPLE = '#a78bfa', LIGHT = '#e2e8f0', DIM = '#40406a', FILL = '#12121f';
  var deg = function (r) { return Math.round(Math.atan2(Math.sin(r), Math.cos(r)) * 180 / Math.PI) + '°'; };
  function make(parent, tag, attrs) {
    var el = document.createElementNS(SVG, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    parent.append(el);
    return el;
  }
  function set(el, attrs) { for (var k in attrs) el.setAttribute(k, attrs[k]); }
  function whileVisible(el, tick) {
    var frame = 0, last = 0;
    new IntersectionObserver(function (entries) {
      cancelAnimationFrame(frame);
      if (!entries[entries.length - 1].isIntersecting) return;
      last = performance.now();
      frame = requestAnimationFrame(function loop(now) {
        tick(Math.min((now - last) / 1000, 0.05));
        last = now;
        frame = requestAnimationFrame(loop);
      });
    }).observe(el);
  }
  // Where in the drawing did the pointer land?
  function toDrawing(svg, e) {
    var p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  }

  // ========== ONGOING: ARM THAT MOVES A BLOCK ==========
  (function () {
    var svg = document.getElementById('arm-demo');
    if (!svg) return;
    var BASE = { x: 380, y: 268 }, L1 = 138, L2 = 124, TOOL = 46, TABLE = 370, SIZE = 34;
    var REACH = L1 + L2, NEAR = 86;

    make(svg, 'path', { d: 'M20 ' + TABLE + 'H740', stroke: BLUE, 'stroke-width': 2, 'stroke-linecap': 'round' });
    for (var x = 60; x <= 700; x += 40) make(svg, 'path', { d: 'M' + x + ' ' + (TABLE + 8) + 'v' + (x % 80 ? 6 : 11), stroke: DIM, 'stroke-width': 2 });
    var goal = make(svg, 'rect', { width: SIZE, height: SIZE, rx: 3, fill: 'none', stroke: LIGHT, 'stroke-width': 1.5, 'stroke-dasharray': '4 5', opacity: 0 });
    var block = make(svg, 'rect', { width: SIZE, height: SIZE, rx: 3, fill: PURPLE });
    make(svg, 'path', { d: 'M' + (BASE.x - 24) + ' ' + BASE.y + 'L' + (BASE.x - 44) + ' ' + TABLE + 'H' + (BASE.x + 44) + 'L' + (BASE.x + 24) + ' ' + BASE.y + 'Z', fill: '#1b1b30' });
    var arm1 = make(svg, 'path', { stroke: BLUE, 'stroke-width': 22, 'stroke-linecap': 'round' });
    var arm1in = make(svg, 'path', { stroke: FILL, 'stroke-width': 18, 'stroke-linecap': 'round' });
    var arm2 = make(svg, 'path', { stroke: BLUE, 'stroke-width': 17, 'stroke-linecap': 'round' });
    var arm2in = make(svg, 'path', { stroke: FILL, 'stroke-width': 13, 'stroke-linecap': 'round' });
    var hand = make(svg, 'path', { stroke: LIGHT, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    var joints = [0, 1, 2].map(function (i) { return make(svg, 'circle', { r: 7 - i, fill: BLUE }); });
    var out = ['arm-a1', 'arm-a2', 'arm-a3'].map(function (id) { return document.getElementById(id); });

    // The tool always points straight down, so the wrist sits TOOL above the tip
    function solve(tip) {
      var dx = tip.x - BASE.x, dy = BASE.y - (tip.y - TOOL), d = Math.min(Math.hypot(dx, dy), REACH);
      var bend = Math.acos(Math.max(-1, Math.min(1, (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2))));
      var elbow = dx < 0 ? -bend : bend; // elbow up on both sides
      var shoulder = Math.atan2(dx, dy) - Math.atan2(L2 * Math.sin(elbow), L1 + L2 * Math.cos(elbow));
      return [shoulder, elbow, Math.PI - shoulder - elbow];
    }
    var clampX = function (x) {
      var side = x < BASE.x ? -1 : 1, far = Math.sqrt(REACH * REACH - Math.pow(BASE.y - (TABLE - SIZE - TOOL), 2)) - 4;
      return BASE.x + side * Math.min(far, Math.max(NEAR, Math.abs(x - BASE.x)));
    };

    var blockX = clampX(200), tip = { x: blockX, y: 230 }, queue = [], held = false, idle = 0, target = blockX;
    var TOP = { x: BASE.x, y: BASE.y - REACH + TOOL }; // fully stretched: the one place the elbow can change sides
    function travel(x) { // over the top when it has to change sides
      var from = queue.length ? queue[queue.length - 1].to : tip;
      if ((from.x - BASE.x) * (x - BASE.x) < 0) queue.push({ to: TOP });
      queue.push({ to: { x: x, y: 210 } });
    }
    function send(x) {
      target = clampX(x);
      if (held) { queue = []; } // already carrying it: just change the destination
      else {
        queue = [];
        if (tip.y > 215) queue.push({ to: { x: tip.x, y: 210 } });
        travel(blockX);
        queue.push({ to: { x: blockX, y: TABLE - SIZE }, then: function () { held = true; } });
        queue.push({ to: { x: blockX, y: 210 } });
      }
      travel(target);
      queue.push({ to: { x: target, y: TABLE - SIZE }, then: function () { held = false; blockX = target; } });
      queue.push({ to: { x: target, y: 210 } });
      idle = 0;
    }
    svg.addEventListener('click', function (e) { send(toDrawing(svg, e).x); });
    svg.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      var x = target + (e.key === 'ArrowLeft' ? -60 : 60);
      if (Math.abs(x - BASE.x) < NEAR) x = BASE.x + (e.key === 'ArrowLeft' ? -NEAR : NEAR);
      send(x);
    });

    function draw() {
      var a = solve(tip);
      var ex = BASE.x + L1 * Math.sin(a[0]), ey = BASE.y - L1 * Math.cos(a[0]);
      var wx = ex + L2 * Math.sin(a[0] + a[1]), wy = ey - L2 * Math.cos(a[0] + a[1]);
      var up = 'M' + BASE.x + ' ' + BASE.y + 'L' + ex + ' ' + ey, fore = 'M' + ex + ' ' + ey + 'L' + wx + ' ' + wy;
      set(arm1, { d: up }); set(arm1in, { d: up }); set(arm2, { d: fore }); set(arm2in, { d: fore });
      var g = held ? 18 : 23;
      set(hand, { d: 'M' + wx + ' ' + wy + 'v20M' + (wx - g) + ' ' + (wy + TOOL + 12) + 'V' + (wy + 24) + 'H' + (wx + g) + 'V' + (wy + TOOL + 12) });
      [[BASE.x, BASE.y], [ex, ey], [wx, wy]].forEach(function (p, i) { set(joints[i], { cx: p[0], cy: p[1] }); });
      set(block, held ? { x: wx - SIZE / 2, y: wy + TOOL } : { x: blockX - SIZE / 2, y: TABLE - SIZE });
      set(goal, { x: target - SIZE / 2, y: TABLE - SIZE, opacity: queue.length && Math.abs(target - blockX) > 2 ? 0.8 : 0 });
      out.forEach(function (el, i) { el.textContent = deg(a[i]); });
    }
    var t = 0;
    whileVisible(svg, function (dt) {
      var step = queue[0];
      if (step) {
        if (step.from === undefined) { step.from = tip; step.time = Math.max(0.28, Math.hypot(step.to.x - tip.x, step.to.y - tip.y) / 420); t = 0; }
        t = Math.min(1, t + dt / step.time);
        var s = t * t * (3 - 2 * t);
        tip = { x: step.from.x + (step.to.x - step.from.x) * s, y: step.from.y + (step.to.y - step.from.y) * s };
        if (t === 1) { if (step.then) step.then(); queue.shift(); }
      } else if ((idle += dt) > 2.4) { // nobody is clicking: show how it works
        var side = blockX < BASE.x ? 1 : -1;
        send(BASE.x + side * (NEAR + 20 + Math.random() * 140));
      }
      draw();
    });
    draw();
  })();

  // ========== COURSEWORK: PID LINE FOLLOWER ==========
  (function () {
    var canvas = document.getElementById('pid-demo');
    if (!canvas) return;
    var ctx = canvas.getContext('2d'), status = document.getElementById('pid-status');
    var input = ['p', 'i', 'd'].map(function (k) { return document.getElementById('pid-' + k); });
    var SPEED = 120, STEP = 1 / 240, W = 0, H = 0, dpr = 1;
    var x, y, heading, turning, sum, last, trail, errors, lost, note = '', noteAge = 0, debt = 0, steps = 0;
    var line = function (x) { return 30 * Math.sin(x / 84) + 14 * Math.sin(x / 47 + 1); };
    function reset() { x = x || 0; y = line(x) + 30; heading = 0; turning = 0; sum = 0; last = null; trail = []; errors = []; lost = 0; }
    reset();

    function show() { input.forEach(function (el) { el.nextElementSibling.textContent = (+el.value).toFixed(1); el.style.setProperty('--fill', el.value * 10 + '%'); }); }
    input.forEach(function (el) { el.addEventListener('input', function () { show(); sum = 0; }); });
    document.querySelectorAll('[data-pid]').forEach(function (b) {
      b.addEventListener('click', function () {
        b.dataset.pid.split(',').forEach(function (v, i) { input[i].value = v; });
        show();
        reset();
      });
    });
    show();
    new ResizeObserver(function () {
      dpr = Math.min(devicePixelRatio, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
    }).observe(canvas);

    // One fixed step. The wheels take a moment to respond, which is what makes high gains wobble.
    function physics() {
      var e = y - line(x);
      sum = Math.max(-60, Math.min(60, sum + e * STEP));
      var rate = last === null ? 0 : (e - last) / STEP;
      last = e;
      var turn = -(input[0].value * 0.05 * e + input[1].value * 0.02 * sum + input[2].value * 0.012 * rate);
      turning += (Math.max(-9, Math.min(9, turn)) - turning) * STEP / 0.06;
      heading = Math.max(-1.4, Math.min(1.4, heading + turning * STEP));
      x += SPEED * Math.cos(heading) * STEP;
      y += SPEED * Math.sin(heading) * STEP;
      if (++steps % 4 === 0) {
        errors.push(e); if (errors.length > 260) errors.shift();
        trail.push([x, y]); if (trail.length > 400) trail.shift();
      }
      return e;
    }
    function say(text, cls) { if (text !== note) { note = text; status.textContent = text; status.dataset.state = cls; } }

    whileVisible(canvas, function (dt) {
      if (!W) return;
      var e = 0;
      for (debt += dt; debt >= STEP; debt -= STEP) e = physics();
      lost = Math.abs(e) > 80 ? lost + dt : 0;
      noteAge += dt;
      if (lost > 0.6) { say('Lost the line. Starting again.', 'bad'); noteAge = -1.2; reset(); }
      else if (noteAge > 0.6 && errors.length > 60) {
        noteAge = 0;
        var recent = errors.slice(-150), crossings = 0;
        var avg = recent.reduce(function (a, b) { return a + Math.abs(b); }, 0) / recent.length;
        recent.forEach(function (v, i) { if (i && v * recent[i - 1] < 0) crossings++; });
        var how = avg < 5 ? 'On the line' : crossings > 3 ? 'Overshooting' : 'Lagging behind';
        say(how + ', ' + avg.toFixed(1) + ' px average error', avg < 5 ? 'good' : avg < 11 ? 'ok' : 'bad');
      }

      var graph = Math.min(90, H * 0.26), mid = (H - graph) / 2, robot = W * 0.34, k2 = Math.min(1.25, (H - graph) / 230);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = ctx.lineJoin = 'round';
      // the line to follow
      ctx.beginPath();
      for (var s = 0; s <= W; s += 6) ctx.lineTo(s, mid + line(x + (s - robot) / k2) * k2);
      ctx.strokeStyle = '#2b2b45'; ctx.lineWidth = 16; ctx.stroke();
      ctx.strokeStyle = LIGHT; ctx.lineWidth = 3; ctx.stroke();
      // where the robot has been
      ctx.beginPath();
      trail.forEach(function (p) { ctx.lineTo(robot + (p[0] - x) * k2, mid + p[1] * k2); });
      ctx.strokeStyle = PURPLE; ctx.lineWidth = 2; ctx.stroke();
      // the robot
      ctx.save();
      ctx.translate(robot, mid + y * k2); ctx.rotate(heading); ctx.scale(k2, k2);
      ctx.fillStyle = '#000'; ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(-24, -15, 42, 30, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = BLUE;
      ctx.fillRect(-18, -21, 18, 6); ctx.fillRect(-18, 15, 18, 6);
      ctx.fillStyle = LIGHT;
      [-7, 0, 7].forEach(function (o) { ctx.beginPath(); ctx.arc(14, o, 2.2, 0, 7); ctx.fill(); });
      ctx.restore();
      // error over time
      var gy = H - graph / 2 - 6;
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, H - graph - 6); ctx.lineTo(W, H - graph - 6); ctx.moveTo(16, gy); ctx.lineTo(W - 16, gy); ctx.stroke();
      ctx.beginPath();
      errors.forEach(function (v, i) { ctx.lineTo(16 + i / 259 * (W - 32), gy + Math.max(-1, Math.min(1, v / 45)) * graph * 0.4); });
      ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#94a0b8'; ctx.font = '13px "Space Grotesk", sans-serif'; ctx.fillText('Error over time', 16, H - graph + 12);
    });
  })();

  // ========== COURSEWORK: TWO-LINK ARM ==========
  (function () {
    var svg = document.getElementById('ik-demo');
    if (!svg) return;
    var B = { x: 320, y: 310 }, A = 140, C = 105, up = false, target = { x: 440, y: 170 }, shown = { x: 440, y: 170 };
    var status = document.getElementById('ik-status'), button = document.getElementById('ik-flip');
    var arc = function (r) { return 'M' + (B.x - r) + ' ' + B.y + 'A' + r + ' ' + r + ' 0 0 1 ' + (B.x + r) + ' ' + B.y; };
    make(svg, 'path', { d: arc(A + C), stroke: DIM, 'stroke-width': 2, 'stroke-dasharray': '3 8', fill: 'rgba(129,140,248,.05)' });
    make(svg, 'path', { d: arc(A - C), stroke: DIM, 'stroke-width': 2, 'stroke-dasharray': '3 8', fill: '#050508' });
    make(svg, 'path', { d: 'M40 ' + B.y + 'H600', stroke: DIM, 'stroke-width': 2 });
    var ghost = make(svg, 'path', { stroke: DIM, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    var arm = make(svg, 'path', { stroke: BLUE, 'stroke-width': 13, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    var elbow = make(svg, 'circle', { r: 9, fill: '#050508', stroke: BLUE, 'stroke-width': 3 });
    make(svg, 'circle', { cx: B.x, cy: B.y, r: 12, fill: '#050508', stroke: BLUE, 'stroke-width': 3 });
    var halo = make(svg, 'circle', { r: 26, fill: 'rgba(167,139,250,.16)', stroke: PURPLE, 'stroke-width': 1.5, class: 'grab' });
    var dot = make(svg, 'circle', { r: 7, fill: LIGHT, 'pointer-events': 'none' });
    var a1 = document.getElementById('ik-a1'), a2 = document.getElementById('ik-a2');

    function solve(p, side) {
      var dx = p.x - B.x, dy = B.y - p.y, d = Math.max(A - C + 0.01, Math.min(A + C - 0.01, Math.hypot(dx, dy)));
      var q2 = side * Math.acos((d * d - A * A - C * C) / (2 * A * C));
      var q1 = Math.atan2(dy, dx) - Math.atan2(C * Math.sin(q2), A + C * Math.cos(q2));
      return [q1, q2];
    }
    function points(q) {
      var ex = B.x + A * Math.cos(q[0]), ey = B.y - A * Math.sin(q[0]);
      return [ex, ey, ex + C * Math.cos(q[0] + q[1]), ey - C * Math.sin(q[0] + q[1])];
    }
    var path = function (p) { return 'M' + B.x + ' ' + B.y + 'L' + p[0] + ' ' + p[1] + 'L' + p[2] + ' ' + p[3]; };
    var q = solve(shown, -1);
    function move(p) { target = { x: Math.max(30, Math.min(610, p.x)), y: Math.max(30, Math.min(B.y, p.y)) }; }

    var dragging = false;
    svg.addEventListener('pointerdown', function (e) { dragging = true; svg.setPointerCapture(e.pointerId); move(toDrawing(svg, e)); });
    svg.addEventListener('pointermove', function (e) { if (dragging) move(toDrawing(svg, e)); });
    ['pointerup', 'pointercancel'].forEach(function (n) { svg.addEventListener(n, function () { dragging = false; }); });
    svg.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] }[e.key];
      if (d) { e.preventDefault(); move({ x: target.x + d[0], y: target.y + d[1] }); }
    });
    button.addEventListener('click', function () { up = !up; button.setAttribute('aria-pressed', up); });

    whileVisible(svg, function (dt) {
      var ease = 1 - Math.exp(-dt * 12);
      shown.x += (target.x - shown.x) * ease; shown.y += (target.y - shown.y) * ease;
      var want = solve(shown, up ? 1 : -1), other = points(solve(shown, up ? -1 : 1));
      q = q.map(function (v, i) { return v + (want[i] - v) * (1 - Math.exp(-dt * 9)); });
      var p = points(q);
      set(arm, { d: path(p) }); set(elbow, { cx: p[0], cy: p[1] }); set(ghost, { d: path(other) });
      set(halo, { cx: target.x, cy: target.y }); set(dot, { cx: target.x, cy: target.y });
      a1.textContent = deg(q[0]); a2.textContent = deg(q[1]);
      var d = Math.hypot(target.x - B.x, target.y - B.y), text = d > A + C ? 'Out of reach' : d < A - C ? 'Too close to the base' : 'In reach';
      if (status.textContent !== text) { status.textContent = text; status.dataset.state = text === 'In reach' ? 'good' : 'bad'; }
    });
  })();
})();
