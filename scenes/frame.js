/* Runs one Spline scene inside a sandboxed iframe. Browsers give such a frame its own process,
   so building the scene (which can take a second) never freezes the page around it.
   The frame cannot use the browser cache, so the page downloads everything and passes it in. */
(function () {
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
      viewer = document.createElement('spline-viewer');
      viewer.setAttribute('events-target', 'global');
      viewer.setAttribute('loading', 'eager');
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
      if (!app || !app.renderMode) return;
      if (!m.value && normalMode === null) {
        normalMode = app.renderMode;
        app.renderMode = 'manual';
      } else if (m.value && normalMode !== null) {
        app.renderMode = normalMode;
        normalMode = null;
        app.requestRender();
      }
    },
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
  tell({ type: 'hello' });

  var goal, pose, bot, lens, before = 0;
  var drawn = false; // floorIsDark() needs the original view, so the robot only moves after that
  function follow(now) {
    requestAnimationFrame(follow);
    var app = viewer && viewer._spline, camera = app && app._camera;
    if (!camera || !drawn) return;
    bot = bot || app.findObjectByName('Bot');
    if (lens !== camera) {
      lens = camera;
      // Shift the picture inside the lens, so the robot moves aside without being distorted
      var update = camera.updateProjectionMatrix;
      camera.updateProjectionMatrix = function () {
        update.apply(this, arguments);
        this.projectionMatrix.elements[8] -= 2 * pose.x;
        this.projectionMatrix.elements[9] += 2 * pose.y;
        this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
      };
    }
    // Glide towards the goal, so uneven scrolling still looks smooth
    var ease = 1 - Math.exp(-Math.min((now - before) / 1000, 0.05) * 9);
    before = now;
    for (var k in pose) pose[k] += (goal[k] - pose[k]) * ease;
    if (bot) bot.rotation.y = pose.turn;
    camera.zoom = pose.zoom;
    camera.updateProjectionMatrix();
  }

  function hideBadge() {
    var css = document.createElement('style');
    css.textContent = '#logo, a[href*="spline.design"] { display: none !important }';
    viewer.shadowRoot.append(css);
  }

  function whenDrawn(style) {
    var canvas = viewer._spline.canvas, frames = 0, attempt = 0;
    canvas.addEventListener('rendered', function check() {
      frames++;
      if (style !== 'hero' ? frames < 4 : !(attempt && floorIsDark(canvas))) {
        if (style === 'hero' && frames % 8 === 0) setTimeout(recolour, 0, ++attempt); // changes made during a draw are lost
        return;
      }
      canvas.removeEventListener('rendered', check);
      drawn = true;
      tell({ type: 'ready' });
    });
  }

  // The hero scene keeps its black, white and purple. Only the grey floor is darkened and the
  // solid back walls are hidden, so the page's moving particles show through. In scene order.
  var KEEP = '', HIDE = null, FLOOR = '#0a0a12';
  var COLORS = [HIDE, HIDE, HIDE, HIDE, FLOOR, '#3a3d6b', FLOOR, KEEP, KEEP, FLOOR, FLOOR];

  function recolour(attempt) {
    var app = viewer._spline;
    app.setBackgroundColor('transparent');
    app._scene.children[0].children
      .filter(function (o) { return /soap|box/i.test(o.name); })
      .forEach(function (o, i) {
        if (COLORS[i] === HIDE) o.visible = false;
        if (!COLORS[i]) return;
        var mesh = o.isMesh ? o : o.children[0];
        // Use find(), not forEach(): Spline drops the change when every layer is visited
        var layer = app._createProxyObject(mesh).material.layers.find(function (l) { return l.type === 'color'; });
        // Setting the same value twice does nothing, so every other try is one shade off
        layer.color = attempt % 2 ? COLORS[i] : COLORS[i].slice(0, -1) + (COLORS[i].slice(-1) === '0' ? '1' : '0');
      });
    app.requestRender();
  }

  // Spline ignores colour changes until its materials are built, so recolour() is repeated
  // until the floor (light grey in the original) has visibly turned dark
  var probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function floorIsDark(canvas) {
    probe.clearRect(0, 0, 1, 1);
    probe.drawImage(canvas, canvas.width * 0.75, canvas.height * 0.8, 1, 1, 0, 0, 1, 1);
    var p = probe.getImageData(0, 0, 1, 1).data;
    return p[3] > 200 && p[0] < 40;
  }
})();
