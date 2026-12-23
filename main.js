// ========== PARTICLE SYSTEM ==========
(function initParticles() {
  var c = document.getElementById('particles-canvas');
  if (!c) return;
  var ctx = c.getContext('2d');
  var W, H;
  function resize() { W = c.width = window.innerWidth; H = c.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);

  var dots = [];
  var COUNT = window.innerWidth < 768 ? 50 : 120;
  var mx = W / 2, my = H / 2;
  document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; });

  for (var i = 0; i < COUNT; i++) {
    var z = Math.random() * 2 + 0.5;
    dots.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.6 * z, vy: (Math.random() - 0.5) * 0.6 * z, r: (Math.random() * 1.5 + 0.5) * z, z: z });
  }

  // Lines are grouped by opacity so each group is a single stroke call
  var LEVELS = 6, RANGE = 130;
  var lines = [];
  for (var l = 0; l < LEVELS; l++) lines.push([]);

  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      d.x += d.vx; d.y += d.vy;
      if (d.x < 0 || d.x > W) d.vx *= -1;
      if (d.y < 0 || d.y > H) d.vy *= -1;

      var dx = d.x - mx, dy = d.y - my;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 200 && dist > 0) { d.x += (dx / dist) * 1.5 * d.z; d.y += (dy / dist) * 1.5 * d.z; }

      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(129,140,248,' + (0.4 * d.z) + ')';
      ctx.fill();

      for (var j = i + 1; j < dots.length; j++) {
        var d2 = dots[j];
        var ex = d.x - d2.x;
        if (ex > RANGE || ex < -RANGE) continue;
        var ey = d.y - d2.y;
        var sq = ex * ex + ey * ey;
        if (sq < RANGE * RANGE) {
          var level = Math.floor((1 - Math.sqrt(sq) / RANGE) * LEVELS);
          lines[Math.min(level, LEVELS - 1)].push(d.x, d.y, d2.x, d2.y);
        }
      }
    }
    for (var g = 0; g < LEVELS; g++) {
      var group = lines[g];
      ctx.beginPath();
      for (var n = 0; n < group.length; n += 4) {
        ctx.moveTo(group[n], group[n + 1]);
        ctx.lineTo(group[n + 2], group[n + 3]);
      }
      ctx.strokeStyle = 'rgba(129,140,248,' + ((g + 0.5) / LEVELS * 0.35) + ')';
      ctx.stroke();
      group.length = 0;
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

// ========== TYPEWRITER ==========
(function typewriter() {
  var el = document.getElementById('hero-typed');
  if (!el) return;
  var phrases = ['Robotics Student', 'Innovator', 'Hackathon Winner'];
  var pi = 0, ci = 0;
  var cursor = document.createElement('span');
  cursor.className = 'cursor';
  cursor.innerHTML = '&nbsp;';
  var textNode = document.createTextNode('');
  el.appendChild(textNode);
  el.appendChild(cursor);

  function type() {
    var phrase = phrases[pi];
    var prefix = '';
    for (var k = 0; k < pi; k++) { prefix += phrases[k] + ' | '; }
    textNode.textContent = prefix + phrase.substring(0, ci);
    ci++;
    if (ci > phrase.length) {
      if (pi < phrases.length - 1) { pi++; ci = 0; setTimeout(type, 800); }
      return;
    }
    setTimeout(type, 70 + Math.random() * 40);
  }
  setTimeout(type, 600);
})();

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

// ========== MAGNETIC BUTTONS ==========
document.querySelectorAll('.magnetic-btn').forEach(function (btn) {
  btn.addEventListener('mousemove', function (e) {
    var r = btn.getBoundingClientRect();
    var x = e.clientX - r.left - r.width / 2;
    var y = e.clientY - r.top - r.height / 2;
    btn.style.transform = 'translate(' + (x * 0.25) + 'px,' + (y * 0.25) + 'px)';
  });
  btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
  btn.addEventListener('click', function (e) {
    var ripple = document.createElement('span');
    ripple.className = 'ripple';
    var r = btn.getBoundingClientRect();
    ripple.style.left = (e.clientX - r.left) + 'px';
    ripple.style.top = (e.clientY - r.top) + 'px';
    var size = Math.max(r.width, r.height) + 'px';
    ripple.style.width = size; ripple.style.height = size;
    btn.appendChild(ripple);
    setTimeout(function () { ripple.remove(); }, 600);
  });
});

// ========== PROJECT TILT ==========
document.querySelectorAll('.project-card').forEach(function (card) {
  card.addEventListener('mousemove', function (e) {
    var r = card.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width - 0.5;
    var y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = 'perspective(600px) rotateY(' + (x * 8) + 'deg) rotateX(' + (-y * 8) + 'deg) translateY(-4px)';
  });
  card.addEventListener('mouseleave', function () { card.style.transform = ''; });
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
      // A style rule rather than a one-off change, because the viewer redraws its own markup
      var css = document.createElement('style');
      css.textContent = '#logo, a[href*="spline.design"] { display: none !important }';
      viewer.shadowRoot.append(css);
      setTimeout(function () { warmedUp = true; sync(); resolve(); }, 900);
    }, { once: true });
  });
});

// ========== HERO ROBOT ==========
var heroStyled = Promise.resolve();
(function loadHeroRobot() {
  var viewer = document.getElementById('hero-robot');
  if (!viewer) return;
  // The scene keeps its own black, white and purple. Only the grey floor is darkened and the
  // solid back walls are hidden, so the moving particles show through. Listed in scene order.
  var KEEP = '', HIDE = null, FLOOR = '#0a0a12';
  var COLORS = [HIDE, HIDE, HIDE, HIDE, FLOOR, '#3a3d6b', FLOOR, KEEP, KEEP, FLOOR, FLOOR];
  function recolour(attempt) {
    var app = viewer._spline;
    try {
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
    } catch (err) { console.warn('Could not recolour the robot scene.', err); }
  }
  // Spline ignores colour changes until its materials are built, so try again until the
  // floor (light grey in the original) has visibly turned dark
  var probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function floorIsDark(canvas) {
    probe.clearRect(0, 0, 1, 1);
    probe.drawImage(canvas, canvas.width * 0.75, canvas.height * 0.8, 1, 1, 0, 0, 1, 1);
    var p = probe.getImageData(0, 0, 1, 1).data;
    return p[3] > 200 && p[0] < 40;
  }
  heroStyled = new Promise(function (resolve) {
    viewer.addEventListener('load-complete', function () {
      var canvas = viewer._spline.canvas, frames = 0, attempt = 0;
      canvas.addEventListener('rendered', function check() {
        if (attempt && floorIsDark(canvas)) {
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
