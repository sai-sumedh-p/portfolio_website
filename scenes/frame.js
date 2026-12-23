/* Runs one Spline scene inside a sandboxed iframe. Browsers give such a frame its own process,
   so building the scene (which can take a second) never freezes the page around it.
   The frame cannot use the browser cache, so the page downloads everything and passes it in. */
(function () {
  // Drawing too many pixels is what makes a computer stutter, and dense screens have four times as many.
  // So each robot gets a fixed budget. Spline reads the density from here. It only changes in
  // testSpeed(), before the robot is shown, because a change freezes the picture for a moment.
  var PIXELS = 2500000;
  var screenDensity = window.devicePixelRatio, density = 1;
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

  // The engine's sense of time. The robot begins by moving its arms, so behind the loading screen its
  // time stands still at the pose of the drawing. It goes on once the page has opened (see `go`).
  var POSE = 1400, held = null, behind = 0, going = false; // POSE: ms into the movement
  var realTime = performance.now.bind(performance), nextFrame = requestAnimationFrame.bind(window);
  performance.now = function () { return held === null ? realTime() - behind : held; };
  window.requestAnimationFrame = function (callback) {
    return nextFrame(function (time) { callback(held === null ? time - behind : held); });
  };

  var app, view, seen, mayDraw, normalMode = null;

  var on = {
    fetched: function (m) {
      var request = waiting.get(m.id);
      waiting.delete(m.id);
      if (m.body) request.resolve(new Response(m.body, { headers: { 'content-type': m.mime || '' } }));
      else request.reject(new Error('Could not load ' + m.url));
    },
    start: function (m) {
      clearInterval(greeting);
      var hero = m.style === 'hero', canvas = document.createElement('canvas');
      view = document.createElement('div');
      view.className = 'view';
      view.append(canvas);
      document.body.append(view);
      if (hero) { fitWindow(); held = realTime(); }
      density = Math.min(screenDensity, 2, Math.sqrt(PIXELS / (view.clientWidth * view.clientHeight || 1)));
      // The engine asks for small helper scripts by name. The needed ones came along with it.
      var address = function (code) { return URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); };
      var code = m.engine.code.replace(/import\((["'`])\.\/([\w-]+\.js)/g, function (all, quote, name) {
        return 'import(' + quote + (m.engine.helpers[name] ? address(m.engine.helpers[name]) : m.engine.base + name);
      });
      import(address(code)).then(function (engine) {
        app = new engine.Application(canvas);
        app.setGlobalEvents(true);
        drawDirectly(canvas);
        return Promise.all([prepare(hero ? null : relight), app.start(m.scene)]);
      }).then(function () { whenDrawn(canvas, hero); }).catch(function (err) {
        console.warn('Showing a still picture of the robot.', err);
        tell({ type: 'speed', good: false });
      });
    },
    // Skip drawing while off screen. Don't use stop()/play(): they replay the scene's intro.
    visible: function (m) {
      if (!app || stopped) return;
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
    go: function () { going = true; },
    draw: function () { mayDraw(); },
    // Turn, zoom and move the robot. The page sends this while it scrolls (see journey.js).
    pose: function (m) {
      goal = m;
      if (!pose) { pose = { turn: m.turn, zoom: m.zoom, x: m.x, y: m.y }; nextFrame(follow); }
    },
    pointer: function (m) {
      if (held !== null && !m.neutral) { seen = m; return; } // it looks at the mouse once it is awake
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
    view.style.width = wide + 'px';
    view.style.left = (innerWidth - wide) / 2 + 'px';
  }
  var goal, pose, bot, lens, before = 0;
  var stopped = false; // this device shows the picture instead
  function follow(now) {
    if (stopped) return;
    nextFrame(follow);
    var camera = app && app._camera;
    if (!camera) return;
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
    view.style.transform = 'translateX(' + pose.x * innerWidth + 'px)';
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
    var dpr = Math.min(screenDensity, lowered ? 1 : 1.25);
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

  // Spline normally sends its picture through several full-screen steps. These robots need none of
  // them. Drawn directly, with smooth edges, they look the same and stay sharp while they move.
  // A new visitor's graphics driver also prepares each material once instead of twice.
  function drawDirectly(canvas) {
    canvas.getContext = function (type, options) {
      return HTMLCanvasElement.prototype.getContext.call(this, type, Object.assign({}, options, { antialias: true, depth: true }));
    };
    var getRenderer = app._ensureRenderer, changed = false;
    app._ensureRenderer = function () {
      return getRenderer.call(app).then(function (renderer) {
        if (!renderer || changed) return renderer;
        changed = true;
        Object.defineProperty(renderer, 'temporalAAEnabled', { get: function () { return false; } });
        var picture;
        renderer.pipeline.render = function () {
          var space = renderer._outputColorSpace, mark = this.logoOverlayPass;
          renderer._outputColorSpace = 'srgb-linear'; // the materials already convert their colours
          if (mark.enabled) { // the contact scene ends with Spline's own mark, drawn onto a finished picture
            picture = picture || new this.effectComposer.inputBuffer.constructor(1, 1, { samples: 4 });
            picture.setSize(canvas.width, canvas.height);
          }
          renderer.setRenderTarget(mark.enabled ? picture : null);
          renderer.clear();
          renderer.render(this.scene, this.camera);
          if (mark.enabled) {
            mark.renderToScreen = true;
            mark.render(renderer, picture, null);
          }
          renderer._outputColorSpace = space;
        };
        return renderer;
      });
    };
  }

  // A new visitor's graphics driver needs a moment for every material. Asking for all of them at
  // once, and only then waiting, is faster and keeps the loading screen moving.
  function prepare(before) {
    var draw = app.render, asked = false, ready = false, posed = 0;
    return new Promise(function (resolve) {
      app.render = function (time) {
        if (ready) {
          if (held !== null) {
            if (posed < POSE) { posed += 200; held += 200; }
            else if (going) { behind = realTime() - held; held = null; if (seen) on.pointer(seen); }
            app.requestRender();
          }
          return draw.call(app, time);
        }
        if (asked) return;
        asked = true;
        app.setBackgroundColor('transparent');
        if (before) before();
        var renderer = app._renderer, really = renderer.render;
        renderer.debug.checkShaderErrors = false; // checking would wait for each one
        renderer.render = function (scene, camera) { this.compile(scene, camera); };
        try { draw.call(app, time); } finally { renderer.render = really; }
        (function check() {
          if (!renderer.info.programs.every(function (p) { return p.isReady(); })) return setTimeout(check, 10);
          mayDraw = first;
          tell({ type: 'prepared' }); // the page answers with `draw`
        })();
        function first() {
          ready = true;
          // Until then it looks straight ahead, as in the drawing
          if (held !== null && pose) on.pointer({ kind: 'move', x: innerWidth * (0.5 + pose.x), y: innerHeight * (0.5 + pose.y), neutral: true });
          app.requestRender();
          resolve();
        }
      };
    });
  }

  function whenDrawn(canvas, hero) {
    var frames = 0;
    canvas.addEventListener('rendered', function count() {
      if (!hero && !frames) shadow(newSheet(app._camera), 1, -240, -204, 150, 0.4);
      if (++frames < (hero ? POSE / 200 + 2 : 6)) return;
      canvas.removeEventListener('rendered', count);
      tell({ type: 'ready' });
      if (!hero) tell({ type: 'speed', good: true });
    });
    app.requestRender();
  }

  // While the page still shows a picture of the robot, see how fast this device draws the real one.
  // Slow twice: draw fewer pixels. Still far too slow three times, or hopeless: the page keeps the
  // picture. One slow result means little, because any computer is busy for a moment after loading.
  var lowered = false, slowResults = 0;
  // Safari draws a frame like this one only 30 times a second, however fast the device is
  var safari = /AppleWebKit/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
  function testSpeed() {
    var times = [], total = 0, last = 0;
    nextFrame(function sample(now) {
      if (last) { times.push(now - last); total += now - last; }
      last = now;
      if (times.length < 15 && (times.length < 4 || total < 1000)) { nextFrame(sample); return; }
      var usual = times.sort(function (a, b) { return a - b; })[times.length >> 1];
      if (usual < (lowered ? 45 : safari ? 40 : 24)) return tell({ type: 'speed', good: true });
      slowResults++;
      if (usual > 150 || (lowered && slowResults === 3)) {
        stopped = true;
        app.renderMode = 'manual';
        return tell({ type: 'speed', good: false });
      }
      if (!lowered && slowResults === 2) {
        lowered = true;
        slowResults = 0;
        density = Math.max(0.6, density * Math.min(0.7, Math.sqrt(16 / usual)));
        view.style.width = --span + 'px'; // a new size makes Spline apply it
      }
      setTimeout(testSpeed, 500);
    });
  }

  // Contact robot: cobalt and white light instead of purple and red, and a shadow instead of the
  // floor. Done before its materials are prepared, so they are prepared only once.
  function relight() {
    var spots = 0;
    app._scene.traverse(function (o) {
      if (o.name === 'Plane') o.visible = false;
      if (o.isSpotLight) app._createProxyObject(o).color = spots++ ? '#ffffff' : '#2468e0';
      if (!/^Bot/.test(o.name) || !o.isMesh) return;
      var paint = app._createProxyObject(o).material.layers.find(function (l) { return l.type === 'gradient'; });
      if (paint) for (var i = 0; i < paint.colors.length; i++) paint.colors[i] = i ? '#0047ab' : '#2468e0';
    });
  }
})();
