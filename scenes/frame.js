/* Runs one Spline scene inside a sandboxed iframe. Browsers give such a frame its own process,
   so building the scene (which can take a second) never freezes the page around it.
   The frame cannot use the browser cache, so the page downloads everything and passes it in. */
(function () {
  // Drawing too many pixels is what makes a laptop stutter, and dense screens have four times as many.
  // So the robot gets a fixed budget. Spline reads the density from here. It only changes in
  // testSpeed(), before the robot is shown, because a change freezes the picture for a moment.
  var BUDGET = 700000, screenDensity = window.devicePixelRatio;
  var density = Math.min(screenDensity, 1.5, Math.sqrt(BUDGET / (Math.min(innerWidth, innerHeight * 0.98) * innerHeight || BUDGET)));
  Object.defineProperty(window, 'devicePixelRatio', { get: function () { return density; } });
  var tell = function (message, transfer) { parent.postMessage(message, '*', transfer); };
  var realFetch = window.fetch.bind(window), waiting = new Map(), lastId = 0;
  window.fetch = function (input) {
    var url = String(input.url || input);
    if (/^(blob|data):/.test(url)) return realFetch(url);
    return new Promise(function (resolve, reject) {
      waiting.set(++lastId, { resolve: resolve, reject: reject });
      tell({ type: 'fetch', id: lastId, url: new URL(url, location.href).href });
    });
  };

  var viewer, normalMode = null;

  var on = {
    fetched: function (m) {
      var request = waiting.get(m.id);
      waiting.delete(m.id);
      if (m.body) request.resolve(new Response(m.body, { headers: { 'content-type': m.mime || '' } }));
      else request.reject(new Error('Could not load ' + m.url));
    },
    start: function (m) {
      clearInterval(greeting);
      viewer = document.createElement('spline-viewer');
      viewer.setAttribute('events-target', 'global');
      viewer.setAttribute('loading', 'eager');
      if (m.style === 'hero') fitWindow();
      viewer.addEventListener('load-complete', function () { whenDrawn(m.style); }, { once: true });
      document.body.append(viewer);
      import(URL.createObjectURL(new Blob([m.viewer], { type: 'text/javascript' }))).then(function () {
        hideBadge();
        viewer.setAttribute('url', URL.createObjectURL(new Blob([m.scene])));
      });
    },
    // Skip drawing while off screen. Don't use stop()/play(): they replay the scene's intro.
    visible: function (m) {
      var app = viewer && viewer._spline;
      if (!app || !app.renderMode || stopped) return;
      if (!m.value && normalMode === null) {
        normalMode = app.renderMode;
        app.renderMode = 'manual';
      } else if (m.value && normalMode !== null) {
        app.renderMode = normalMode;
        normalMode = null;
        app.requestRender();
      }
    },
    test: function () { testSpeed(); },
    // Turn, zoom and move the robot. The page sends this while it scrolls (see journey.js).
    pose: function (m) {
      goal = m;
      if (!pose) { pose = { turn: m.turn, zoom: m.zoom, x: m.x, y: m.y }; requestAnimationFrame(follow); }
    },
    pointer: function (m) {
      var init = { clientX: m.x, clientY: m.y, screenX: m.x, screenY: m.y, bubbles: true, pointerType: 'mouse', isPrimary: true };
      window.dispatchEvent(new PointerEvent('pointer' + m.kind, init));
      window.dispatchEvent(new MouseEvent('mouse' + m.kind, init));
    }
  };
  addEventListener('message', function (e) { if (e.source === parent && on[e.data.type]) on[e.data.type](e.data); });
  // This frame may be ready before the page is listening, so it repeats the greeting until it is answered
  var greeting = setInterval(function () { tell({ type: 'hello' }); }, 60);
  tell({ type: 'hello' });

  // The robot never fills the whole width, so only a window around it is drawn and then slid along
  var span = 0;
  function fitWindow() {
    var wide = Math.min(innerWidth, Math.round(innerHeight * 0.98));
    if (wide === span) return;
    span = wide;
    viewer.style.width = wide + 'px';
    viewer.style.left = (innerWidth - wide) / 2 + 'px';
  }
  var goal, pose, bot, lens, before = 0;
  var drawn = false; // isLit() needs the original view, so the robot only moves after that
  var stopped = false; // this device shows the picture instead
  function follow(now) {
    if (stopped) return;
    requestAnimationFrame(follow);
    var app = viewer && viewer._spline, camera = app && app._camera;
    if (!camera || !drawn) return;
    bot = bot || app.findObjectByName('Bot');
    if (lens !== camera) {
      lens = camera;
      // Shift the picture inside the lens, so the robot moves up and down without being distorted
      var update = camera.updateProjectionMatrix;
      camera.updateProjectionMatrix = function () {
        update.apply(this, arguments);
        this.projectionMatrix.elements[9] += 2 * pose.y;
        this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
      };
    }
    // Glide towards the goal, so uneven scrolling still looks smooth
    var ease = 1 - Math.exp(-Math.min((now - before) / 1000, 0.05) * 22);
    for (var k in pose) pose[k] += (goal[k] - pose[k]) * ease;
    before = now;
    if (Math.abs(span - Math.min(innerWidth, Math.round(innerHeight * 0.98))) > 9) fitWindow();
    viewer.style.transform = 'translateX(' + pose.x * innerWidth + 'px)';
    if (bot) bot.rotation.y = pose.turn;
    camera.zoom = pose.zoom;
    camera.updateProjectionMatrix();
    draft(camera, now / 1000);
  }

  // Drafting rings, floor marks and the robot's shadow, drawn on a sheet behind the 3D picture.
  // Everything has a place in the scene, so it moves and scales together with the robot.
  var sheet, pen, W, H;
  var ink = function (alpha) { return 'rgba(17,17,17,' + alpha + ')'; };
  // Clears the sheet and returns a function that finds where a point of the scene is on screen
  function newSheet(camera) {
    if (!sheet) { sheet = document.createElement('canvas'); document.body.prepend(sheet); pen = sheet.getContext('2d'); }
    var dpr = Math.min(screenDensity, weak ? 1 : 1.25);
    W = innerWidth; H = innerHeight;
    if (sheet.width !== Math.round(W * dpr) || sheet.height !== Math.round(H * dpr)) { sheet.width = Math.round(W * dpr); sheet.height = Math.round(H * dpr); }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, W, H);
    var Point = camera.position.constructor, room = span || W, slide = span ? pose.x * W : 0;
    return function (x, y, z) { var p = new Point(x, y, z).project(camera); return [W / 2 + slide + p.x / 2 * room, (1 - p.y) / 2 * H]; };
  }
  function shadow(at, x, y, z, r, dark) {
    var p = at(x, y, z), rx = Math.hypot(at(x + r, y, z)[0] - p[0], at(x, y, z + r)[0] - p[0]);
    var ry = Math.max(Math.abs(at(x, y, z + r)[1] - at(x, y, z - r)[1]), Math.abs(at(x + r, y, z)[1] - at(x - r, y, z)[1])) / 2;
    var g = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, ink(dark)); g.addColorStop(0.45, ink(dark * 0.55)); g.addColorStop(1, ink(0));
    pen.save(); pen.translate(p[0], p[1]); pen.scale(rx, ry);
    pen.fillStyle = g; pen.beginPath(); pen.arc(0, 0, 1, 0, 7); pen.fill(); pen.restore();
  }

  function draft(camera, time) {
    var at = newSheet(camera);
    var line = function (a, b) { pen.moveTo(a[0], a[1]); pen.lineTo(b[0], b[1]); };

    // rings on the wall behind the robot
    var c = at(-14, 545, -3620), unit = at(446, 545, -3620)[0] - c[0]; // 460 in the scene
    var ring = function (r, width, alpha, from, to) {
      pen.beginPath(); pen.arc(c[0], c[1], r * unit, from || 0, to || Math.PI * 2);
      pen.lineWidth = width; pen.strokeStyle = ink(alpha); pen.stroke();
    };
    var ray = function (angle, r1, r2) {
      var x = Math.cos(angle) * unit, y = Math.sin(angle) * unit;
      line([c[0] + x * r1, c[1] + y * r1], [c[0] + x * r2, c[1] + y * r2]);
    };
    pen.beginPath(); pen.arc(c[0], c[1], 0.7 * unit, 0, Math.PI * 2); pen.fillStyle = ink(0.035); pen.fill();
    ring(1, 1.5, 0.25); ring(0.93, 1, 0.25); ring(0.84, 1, 0.25); ring(0.7, 1.5, 0.25);
    ring(0.84, 3, 0.3, time * 0.12, time * 0.12 + 0.9);
    ring(0.84, 3, 0.3, time * 0.12 + Math.PI, time * 0.12 + Math.PI + 0.9);
    pen.beginPath();
    for (var i = 0; i < 120; i++) ray(i * Math.PI / 60 - time * 0.03, i % 10 ? 0.965 : 0.93, 1);
    for (i = 0; i < 4; i++) ray(i * Math.PI / 2, 0.64, 1.1); // reticle
    pen.lineWidth = 1; pen.strokeStyle = ink(0.25); pen.stroke();

    // marks on the floor, and a soft shadow where the feet touch it
    var X = -3, Y = -90, Z = -680;
    var floor = function (r, width, alpha) {
      pen.beginPath();
      for (var k = 0; k <= 72; k++) { var a = k * Math.PI / 36, p = at(X + Math.cos(a) * r, Y, Z + Math.sin(a) * r); pen.lineTo(p[0], p[1]); }
      pen.lineWidth = width; pen.strokeStyle = ink(alpha); pen.stroke();
    };
    floor(145, 1.5, 0.25); floor(265, 1, 0.25); floor(280, 1, 0.18); floor(430, 1, 0.14);
    pen.beginPath();
    for (i = 0; i < 72; i++) {
      var a = i * Math.PI / 36, far = i % 6 ? 292 : 312;
      line(at(X + Math.cos(a) * 280, Y, Z + Math.sin(a) * 280), at(X + Math.cos(a) * far, Y, Z + Math.sin(a) * far));
    }
    line(at(X - 520, Y, Z), at(X + 520, Y, Z)); line(at(X, Y, Z - 520), at(X, Y, Z + 430));
    pen.lineWidth = 1; pen.strokeStyle = ink(0.2); pen.stroke();
    var turn = pose.turn, sx = Math.cos(turn) * 49, sz = -Math.sin(turn) * 49;
    shadow(at, X, Y, Z, 175, 0.34); shadow(at, X - sx, Y, Z - sz, 55, 0.5); shadow(at, X + sx, Y, Z + sz, 55, 0.5);
  }

  function hideBadge() {
    var css = document.createElement('style');
    css.textContent = '#logo, a[href*="spline.design"] { display: none !important }';
    viewer.shadowRoot.append(css);
  }

  function whenDrawn(style) {
    var canvas = viewer._spline.canvas, frames = 0, attempt = 0;
    if (style !== 'hero') relight(++attempt); // before its materials are built, so they are built only once
    canvas.addEventListener('rendered', function check() {
      frames++;
      if (style !== 'hero' ? frames < 6 : !(attempt && isLit(canvas))) {
        // changes made during a draw are lost, so they wait until it is over
        if (style === 'hero' && frames % 8 === 0) setTimeout(recolour, 0, ++attempt);
        return;
      }
      canvas.removeEventListener('rendered', check);
      drawn = true;
      if (style === 'hero') holdCamera();
      tell({ type: 'ready' });
      if (style !== 'hero') tell({ type: 'speed', good: true });
    });
  }

  // The scene opens with a four second camera move that nobody sees behind the loading screen.
  // This puts the camera where the move ends and keeps it there.
  function holdCamera() {
    var end = { x: 0, y: 190.53, z: 1210.48 }, position = viewer._spline._camera.position;
    Object.keys(end).forEach(function (k) {
      Object.defineProperty(position, k, { configurable: true, get: function () { return end[k]; }, set: function () {} });
    });
    viewer._spline.requestRender();
  }

  // While the page still shows a picture of the robot, see how fast this device draws the real one.
  // Slow twice: draw fewer pixels. Still far too slow three times: the page keeps the picture.
  // One slow result means little, because any computer is busy for a moment after loading.
  var weak = false, slowResults = 0;
  function testSpeed() {
    var times = [], last = 0;
    requestAnimationFrame(function sample(now) {
      if (last) times.push(now - last);
      last = now;
      if (times.length < 24) { requestAnimationFrame(sample); return; }
      var usual = times.sort(function (a, b) { return a - b; })[12];
      if (usual < (weak ? 45 : 24)) return tell({ type: 'speed', good: true });
      slowResults++;
      if (!weak && slowResults === 2) {
        weak = true;
        slowResults = 0;
        density *= 0.7;
        viewer.style.width = --span + 'px'; // a new size makes Spline apply it
      } else if (weak && slowResults === 3) {
        stopped = true;
        viewer._spline.renderMode = 'manual';
        return tell({ type: 'speed', good: false });
      }
      setTimeout(testSpeed, 700);
    });
  }

  // Contact robot: cobalt and white light instead of purple and red, and a shadow instead of the floor
  function relight(attempt) {
    var app = viewer._spline, spots = 0, shade = attempt % 2;
    app.setBackgroundColor('transparent');
    app._scene.traverse(function (o) {
      if (o.name === 'Plane') o.visible = false;
      if (o.isSpotLight) {
        app._createProxyObject(o).color = spots++ ? (shade ? '#ffffff' : '#fffffe') : (shade ? '#2468e0' : '#2468e1');
      }
      if (!/^Bot/.test(o.name) || !o.isMesh) return;
      var paint = app._createProxyObject(o).material.layers.find(function (l) { return l.type === 'gradient'; });
      if (paint) for (var i = 0; i < paint.colors.length; i++) paint.colors[i] = i ? (shade ? '#0047ab' : '#0047ac') : '#2468e0';
    });
    app.requestRender();
    if (attempt === 1) viewer._spline.canvas.addEventListener('rendered', function () { shadow(newSheet(app._camera), 1, -240, -204, 150, 0.4); });
  }

  // For the light page the scene's own walls, floor and glowing rings are hidden (draft() draws new
  // ones). The robot was lit for a black room, so its panels and joints are lifted to graphite.
  var PANEL = '#474e5a', JOINT = '#23272d';

  function recolour(attempt) {
    var app = viewer._spline;
    app.setBackgroundColor('transparent');
    app._scene.children[0].children.forEach(function (o) {
      if (/soap|box/i.test(o.name)) o.visible = false;
    });
    app._scene.traverse(function (o) {
      if (!o.isMesh) return;
      var layers, find = function (type) { return layers.find(function (l) { return l.type === type; }); };
      // Use find(), not forEach(): Spline drops the change when every layer is visited
      try { layers = app._createProxyObject(o).material.layers; } catch (err) { return; }
      var colour = find('color'), light = find('light');
      if (!colour || !light || find('video')) return; // the face stays as it is
      if (!o.part) o.part = light.mode === 3 ? PANEL : colour.color.r < 0.02 ? JOINT : 'none';
      if (o.part === 'none') return;
      if (o.part === PANEL) light.alpha = attempt % 2 ? 0.25 : 0.26;
      // Setting the same value twice does nothing, so every other try is one shade off
      colour.color = attempt % 2 ? o.part : o.part.slice(0, -1) + 'c';
    });
    app.requestRender();
  }

  // Spline ignores colour changes until its materials are built, so recolour() is repeated
  // until the robot's chest has visibly turned from black to graphite
  var probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function isLit(canvas) {
    probe.clearRect(0, 0, 60, 1);
    probe.drawImage(canvas, canvas.width * 0.3, canvas.height * 0.42, canvas.width * 0.4, 2, 0, 0, 60, 1);
    var d = probe.getImageData(0, 0, 60, 1).data, solid = 0, light = 0;
    for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { solid++; if (d[i] > 28) light++; }
    return solid > 4 && light > solid * 0.6;
  }
})();
