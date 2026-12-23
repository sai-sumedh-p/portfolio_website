// ========== SCROLL REVEALS ==========
var revealEls = document.querySelectorAll('.reveal-up,.reveal-left,.reveal-right,.reveal-scale');
// First hide them via JS (so they're visible if JS fails)
revealEls.forEach(function (el) { el.classList.add('hidden-anim'); });
var revealObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (e) {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
revealEls.forEach(function (el) { revealObserver.observe(el); });

// ========== PROJECT FILTERS ==========
document.querySelectorAll('.filter-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    document.querySelectorAll('.filter-btn').forEach(function (b) {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-pressed', b === btn);
    });
    var f = btn.getAttribute('data-filter');
    document.querySelectorAll('.project-card, .case').forEach(function (card) {
      if (f === 'all' || card.getAttribute('data-category') === f) {
        card.classList.remove('hidden');
      } else {
        card.classList.add('hidden');
      }
    });
  });
});

// ========== NAV TOGGLE ==========
var navToggle = document.getElementById('nav-toggle');
var navLinks = document.getElementById('nav-links');
function setMenu(open) {
  navLinks.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', open);
  document.documentElement.classList.toggle('menu-open', open);
}
navToggle.addEventListener('click', function () { setMenu(!navLinks.classList.contains('open')); });
navLinks.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && navLinks.classList.contains('open')) { setMenu(false); navToggle.focus(); }
});
// Tabbing out of the open menu closes it
document.getElementById('main-nav').addEventListener('focusout', function (e) {
  if (e.relatedTarget && !this.contains(e.relatedTarget)) setMenu(false);
});

// ========== TOOL BOARD ==========
(function initTools() {
  var tools = document.querySelectorAll('button.tool');
  if (!tools.length) return;
  var list = document.getElementById('tool-projects');
  function show(tool) {
    tools.forEach(function (t) { t.setAttribute('aria-pressed', t === tool); });
    document.getElementById('tool-name').textContent = tool.textContent;
    list.replaceChildren.apply(list, tool.dataset.used.split('|').map(function (entry) {
      var parts = entry.split('~'), li = document.createElement('li'), a = document.createElement('a');
      a.textContent = parts[0];
      a.href = parts[1];
      li.append(a);
      return li;
    }));
  }
  tools.forEach(function (tool) {
    tool.addEventListener('click', function () { show(tool); });
    tool.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(tool); });
  });
  show(Array.prototype.find.call(tools, function (t) { return t.textContent === 'Python'; }));
})();

// ========== PROJECT MEDIA ==========
// Plays only while on screen, so it never slows down the rest of the page
document.querySelectorAll('.case-media').forEach(function (media) {
  var button = media.querySelector('.media-toggle');
  var video = media.querySelector('video'), cell = media.querySelector('.robot-cell');
  if (cell) startRobotCell(cell);
  var visible = false, paused = false;
  function sync() {
    var play = visible && !paused;
    if (video) { if (play) video.play().catch(function () {}); else video.pause(); }
    if (cell) cell.getAnimations({ subtree: true }).forEach(function (a) { if (play) a.play(); else a.pause(); });
  }
  button.addEventListener('click', function () {
    paused = !paused;
    button.classList.toggle('paused', paused);
    button.setAttribute('aria-label', (paused ? 'Play ' : 'Pause ') + (video ? 'video' : 'animation'));
    sync();
  });
  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  }, { threshold: 0.25 }).observe(media);
});

// ========== CONTACT FORM ==========
var contactForm = document.getElementById('contact-form');
if (contactForm) contactForm.addEventListener('submit', function (e) {
  e.preventDefault();
  var btn = document.getElementById('contact-submit');
  var status = document.getElementById('form-status');
  if (btn.classList.contains('loading')) return;
  btn.classList.add('loading');
  status.className = '';
  status.textContent = 'Sending your message…';

  fetch(contactForm.action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(Object.fromEntries(new FormData(contactForm)))
  })
    .then(function (response) { return response.json(); })
    .then(function (result) {
      if (!result.success) throw new Error(result.message);
      contactForm.reset();
      btn.classList.add('success');
      status.textContent = 'Message sent. I will reply by email.';
      setTimeout(function () { btn.classList.remove('success'); }, 2500);
    })
    .catch(function (error) {
      console.warn('Contact form failed.', error);
      status.className = 'error';
      status.textContent = 'Your message was not sent. Try again, or email saisumedhpedarla@gmail.com.';
    })
    .finally(function () { btn.classList.remove('loading'); });
});

// ========== 3D SCENES ==========
// Each scene draws once while the loading screen is up. After that, drawing is skipped
// whenever it is off screen. Don't use Spline's stop()/play() for this: they replay the
// scene's intro every time it scrolls back into view.
var scenesReady = Array.prototype.map.call(document.querySelectorAll('spline-viewer'), function (viewer) {
  var visible = true, warmedUp = false, normalMode = null;
  function sync() {
    var app = viewer._spline;
    if (!warmedUp || !app || !app.renderMode) return;
    if (!visible && normalMode === null) {
      normalMode = app.renderMode;
      app.renderMode = 'manual';
    } else if (visible && normalMode !== null) {
      app.renderMode = normalMode;
      normalMode = null;
      app.requestRender();
    }
  }
  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  }, { rootMargin: '-80px 0px 100px' }).observe(viewer);
  return new Promise(function (resolve) {
    viewer.addEventListener('load-complete', function () {
      viewer.shadowRoot.querySelectorAll('#logo, a[href*="spline.design"]').forEach(function (el) { el.style.display = 'none'; });
      setTimeout(function () { warmedUp = true; sync(); resolve(); }, 900);
    }, { once: true });
  });
});

// ========== HERO ROBOT ==========
var heroStyled = Promise.resolve();
(function loadHeroRobot() {
  var viewer = document.getElementById('hero-robot');
  if (!viewer) return;
  var NAVY = '#0b1526', FLOOR = '#111e34', GOLD = '#c9a961', IVORY = '#f1ece1';
  // Site colours for the set around the robot, by order in the scene (null = hidden)
  var COLORS = [
    null, null, null, null,           // back walls and dark bars
    FLOOR, '#6f6547', FLOOR,          // floor and its outline
    NAVY, NAVY, FLOOR, FLOOR,         // inside the rings
    '#1f3357',                        // disc behind the robot
    NAVY, GOLD, GOLD, IVORY, GOLD,    // rings
    GOLD, GOLD, GOLD, '#0a1120'       // floor circles and stand
  ];
  function recolour(attempt) {
    var app = viewer._spline;
    try {
      app.setBackgroundColor('transparent');
      app._scene.children[0].children
        .filter(function (o) { return /soap|box/i.test(o.name); })
        .forEach(function (o, i) {
          if (!COLORS[i]) { o.visible = false; return; }
          var mesh = o.isMesh ? o : o.children[0];
          // Use find(), not forEach(): Spline drops the change when every layer is visited
          var layer = app._createProxyObject(mesh).material.layers.find(function (l) { return l.type === 'color'; });
          // Setting the same value twice does nothing, so every other try is one shade off
          layer.color = attempt % 2 ? COLORS[i] : COLORS[i].slice(0, -1) + (COLORS[i].slice(-1) === '0' ? '1' : '0');
        });
      app.requestRender();
    } catch (err) { console.warn('Could not recolour the robot scene.', err); }
  }
  // Spline ignores colour changes until its materials are built, so try again until the
  // floor (light grey in the original) has visibly turned navy
  var probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function floorIsNavy(canvas) {
    probe.clearRect(0, 0, 1, 1);
    probe.drawImage(canvas, canvas.width * 0.75, canvas.height * 0.8, 1, 1, 0, 0, 1, 1);
    var p = probe.getImageData(0, 0, 1, 1).data;
    return p[3] > 200 && p[0] < 60 && p[2] > p[0] * 1.5;
  }
  heroStyled = new Promise(function (resolve) {
    viewer.addEventListener('load-complete', function () {
      var canvas = viewer._spline.canvas, frames = 0, attempt = 0;
      canvas.addEventListener('rendered', function check() {
        if (attempt && floorIsNavy(canvas)) {
          canvas.removeEventListener('rendered', check);
          resolve();
        } else if (++frames % 10 === 0) {
          setTimeout(recolour, 0, ++attempt); // changes made during a draw are lost
        }
      });
    }, { once: true });
  });
  // The scene is stored compressed; unpack it before handing it to the viewer
  fetch('scenes/robot.splinecode.gz')
    .then(function (res) { return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).blob(); })
    .then(function (blob) { viewer.setAttribute('url', URL.createObjectURL(blob)); })
    .catch(function (err) { console.warn('Robot scene failed to load.', err); });
})();

// ========== LANYARD ID CARD ==========
var cardReady = (function initLanyard() {
  var stage = document.getElementById('lanyard');
  if (!stage) return Promise.resolve();
  return import('./lanyard/lanyard.min.js')
    .then(function (m) { return m.mountLanyard(stage); })
    .catch(function (err) { console.warn('3D ID card unavailable, showing the flat card.', err); });
})();

// ========== LOADING SCREEN ==========
(function initLoader() {
  var loader = document.getElementById('loader');
  if (!loader) return;
  var MAX_WAIT = 10000; // never hold visitors longer than this
  // Edit these lines to change the loading screen text
  var MESSAGES = ['Powering up', 'Calibrating joints', 'Checking sensors', 'Tuning the PID loop', 'Almost ready'];
  var line = document.getElementById('loader-text'), step = 0;
  var ticker = setInterval(function () { line.textContent = MESSAGES[Math.min(++step, MESSAGES.length - 1)]; }, 1200);
  var bar = loader.querySelector('.loader-bar span');
  var tasks = scenesReady.concat(heroStyled, cardReady);
  var finished = 0;
  document.documentElement.classList.add('is-loading');
  tasks.forEach(function (task) {
    task.then(function () { bar.style.transform = 'scaleX(' + (++finished / tasks.length) + ')'; });
  });
  Promise.race([
    Promise.all(tasks),
    new Promise(function (resolve) { setTimeout(resolve, MAX_WAIT); }),
    new Promise(function (resolve) { document.getElementById('loader-skip').addEventListener('click', resolve); })
  ]).then(function () {
    document.documentElement.classList.remove('is-loading');
    loader.classList.add('done');
    clearInterval(ticker);
  });
})();
