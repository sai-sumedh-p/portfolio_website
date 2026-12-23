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
  // wait for the loading screen, where there is one
  if (document.getElementById('loader')) addEventListener('landed', function () { setTimeout(type, 900); });
  else setTimeout(type, 600);
})();

// ========== SCROLL REVEALS ==========
// Everything slides in once as it reaches the screen. Groups come in one after another.
(function initReveals() {
  var FROM = { 'reveal-left': ['-90px', '0px'], 'reveal-right': ['90px', '0px'], 'reveal-up': ['0px', '48px'], 'reveal-scale': ['0px', '64px'] };
  var items = [];
  function add(el, x, y, delay) {
    el.style.setProperty('--rx', x);
    el.style.setProperty('--ry', y);
    if (delay) el.style.setProperty('--rd', delay + 'ms');
    el.classList.add('rv');
    items.push(el);
  }

  // Titles rise word by word from behind an edge
  document.querySelectorAll('.section-header h1, .section-header h2').forEach(function (title) {
    title.setAttribute('aria-label', title.textContent);
    title.replaceChildren.apply(title, title.textContent.split(' ').flatMap(function (word, i) {
      var box = document.createElement('span'), inner = document.createElement('span');
      box.className = 'word';
      box.setAttribute('aria-hidden', 'true');
      inner.textContent = word;
      inner.style.setProperty('--rd', i * 90 + 'ms');
      box.append(inner);
      return i ? [' ', box] : [box];
    }));
    title.classList.add('rv-title');
    items.push(title);
  });
  document.querySelectorAll('.section-header').forEach(function (h) { h.classList.remove('reveal-up'); });

  Object.keys(FROM).forEach(function (name) {
    document.querySelectorAll('.' + name).forEach(function (el) { add(el, FROM[name][0], FROM[name][1]); });
  });
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (el, i) { add(el, '0px', '36px', Math.min(i, 8) * 70); });
  });

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var passed = e.boundingClientRect.bottom < 0; // jumped past it, so don't leave it hidden
      if (!e.isIntersecting && !passed) return;
      observer.unobserve(e.target);
      if (passed) { e.target.classList.remove('rv', 'rv-title'); return; }
      show(e.target);
    });
  }, { rootMargin: '0px 0px -9% 0px' });
  items.forEach(function (el) { observer.observe(el); });
  function show(el) {
    el.classList.add('in');
    // Clean up afterwards, so hover and tilt effects are not slowed by the reveal
    if (el.classList.contains('rv')) setTimeout(function () { el.classList.remove('rv', 'in'); }, 1700);
  }
  // The last things on the page may never rise above that line, so show them at the very end
  addEventListener('scroll', function atEnd() {
    if (innerHeight + scrollY < document.documentElement.scrollHeight - 40) return;
    removeEventListener('scroll', atEnd);
    document.querySelectorAll('.rv:not(.in)').forEach(function (el) { observer.unobserve(el); show(el); });
  }, { passive: true });

  // The introduction lights up word by word while scrolling (see .lit in style.css)
  document.querySelectorAll('.bio-text').forEach(function (p) {
    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 1) return split(n);
        var parts = n.textContent.split(/(\s+)/).filter(Boolean).map(function (t) {
          if (!t.trim()) return ' ';
          var s = document.createElement('span');
          s.className = 'lit';
          s.textContent = t;
          return s;
        });
        n.replaceWith.apply(n, parts);
      });
    })(p);
    var words = p.querySelectorAll('.lit');
    words.forEach(function (w, i) { w.style.setProperty('--w', (i / words.length).toFixed(3)); });
  });
})();

// ========== WHERE YOU ARE ==========
(function initScrollSpy() {
  var links = {};
  document.querySelectorAll('#nav-links a[href^="#"]').forEach(function (a) { links[a.hash.slice(1)] = a; });
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!links[e.target.id]) return;
      if (e.isIntersecting) links[e.target.id].setAttribute('aria-current', 'true');
      else links[e.target.id].removeAttribute('aria-current');
    });
  }, { rootMargin: '-45% 0px -54% 0px' });
  Object.keys(links).forEach(function (id) { observer.observe(document.getElementById(id)); });
})();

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
  var tools = document.querySelectorAll('.tool-board button.tool');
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
// Drawings only move while on screen, so they never slow down the rest of the page
document.querySelectorAll('.case-media').forEach(function (media) {
  var button = media.querySelector('.media-toggle'), cell = media.querySelector('.robot-cell');
  if (cell) startRobotCell(cell);
  var visible = false, paused = false, scrolling = 0;
  function sync() {
    media.getAnimations({ subtree: true }).forEach(function (a) { if (visible && !paused && !scrolling) a.play(); else a.pause(); });
  }
  button.addEventListener('click', function () {
    paused = !paused;
    button.classList.toggle('paused', paused);
    button.setAttribute('aria-label', (paused ? 'Play' : 'Pause') + ' animation');
    sync();
  });
  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  }, { threshold: 0.2 }).observe(media);
  // The line drawing is repainted on every frame, so it holds still while the page is moving
  if (media.querySelector('.art')) addEventListener('scroll', function () {
    if (!visible && !scrolling) return;
    var wasScrolling = scrolling;
    clearTimeout(scrolling);
    scrolling = setTimeout(function () { scrolling = 0; sync(); }, 140);
    if (!wasScrolling) sync();
  }, { passive: true });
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
// Each robot lives in a sandboxed frame with its own process (see scenes/frame.js), so the page
// stays smooth while it is built. This side downloads the files, which keeps them cached.
var loadScene = (function () {
  var VERSION = '@splinetool/viewer@2.0.259/build/';
  var HOSTS = ['https://cdn.jsdelivr.net/npm/', 'https://unpkg.com/']; // the second is a backup
  var viewerCode;

  function getViewer() {
    viewerCode = viewerCode || (function attempt(i) {
      var base = HOSTS[i] + VERSION;
      return fetch(base + 'spline-viewer.js')
        .then(function (res) { if (!res.ok) throw new Error(res.status); return res.text(); })
        // The code is run from memory, so its relative imports need full addresses
        .then(function (code) { return code.replace(/import\((["'`])\.\//g, 'import($1' + base); })
        .catch(function (err) { if (i + 1 < HOSTS.length) return attempt(i + 1); throw err; });
    })(0);
    return viewerCode;
  }
  function getScene(url) {
    return fetch(url).then(function (res) {
      return /\.gz$/.test(url) ? new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : res.arrayBuffer();
    });
  }

  return function (frame) {
    var files = Promise.all([getViewer(), getScene(frame.dataset.scene)]), visible = true;
    return new Promise(function (resolve, reject) {
      files.catch(reject);
      var send = function (message, transfer) { frame.contentWindow.postMessage(message, '*', transfer); };
      addEventListener('message', function (e) {
        if (e.source !== frame.contentWindow) return;
        var m = e.data;
        if (m.type === 'hello') {
          files.then(function (f) { send({ type: 'start', viewer: f[0], scene: f[1], style: frame.dataset.style }, [f[1]]); }, function () {});
        } else if (m.type === 'fetch') {
          fetch(m.url).then(function (res) {
            return res.arrayBuffer().then(function (body) {
              send({ type: 'fetched', id: m.id, body: body, mime: res.headers.get('content-type') }, [body]);
            });
          }).catch(function () { send({ type: 'fetched', id: m.id, url: m.url }); });
        } else if (m.type === 'ready') {
          // The hero scene opens with a camera move. If the page is already open and showing the still
          // picture, swap to the live robot once that move is over and both look the same.
          var late = frame.dataset.style === 'hero' && document.documentElement.classList.contains('landed') && scrollY < innerHeight * 0.4;
          setTimeout(function () { frame.classList.add('live'); }, late ? 2800 : 0);
          send({ type: 'visible', value: visible }); // it may have left the screen while loading
          resolve();
        }
      });
      frame.src = 'scenes/frame.html';

      var box = null, next = null;
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        send({ type: 'visible', value: visible });
      }, { rootMargin: '-80px 0px 60px' }).observe(frame);
      // The robots follow the mouse anywhere on the page
      function forward(kind, e) {
        if (!visible) return;
        box = frame.getBoundingClientRect();
        send({ type: 'pointer', kind: kind, x: e.clientX - box.left, y: e.clientY - box.top });
      }
      addEventListener('pointermove', function (e) {
        if (!next) requestAnimationFrame(function () { forward('move', next); next = null; });
        next = e;
      }, { passive: true });
      ['down', 'up'].forEach(function (kind) {
        addEventListener('pointer' + kind, function (e) { forward(kind, e); }, { passive: true });
      });
    });
  };
})();
var heroFrame = document.getElementById('hero-robot'), contactFrame = document.getElementById('contact-robot');
var heroReady = heroFrame
  ? loadScene(heroFrame).catch(function (err) { console.warn('Showing a still picture of the robot.', err); })
  : Promise.resolve();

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
  // Edit these lines to change the loading screen text
  var MESSAGES = ['Powering up', 'Calibrating joints', 'Checking sensors', 'Tuning the PID loop', 'Almost ready'];
  var MIN = 1500;  // long enough to see the arm move
  var MAX = 3000;  // after this the page opens with a still robot, which comes alive once it is ready
  var root = document.documentElement;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  function land() {
    if (root.classList.contains('landed')) return;
    root.classList.remove('is-loading');
    root.classList.add('landed');
    try { sessionStorage.setItem('visited', '1'); } catch (err) { /* private browsing */ }
    dispatchEvent(new Event('landed'));
    setTimeout(function () { loader.remove(); }, 1000);
    // The contact robot is far down the page, so it only starts loading now
    if (contactFrame) wait(1800).then(function () { return loadScene(contactFrame); }).catch(function () {});
  }
  // Open only once the browser is drawing smoothly, so the opening itself never stutters
  function whenSmooth() {
    return Promise.race([wait(900), new Promise(function (resolve) {
      var good = 0, last = performance.now();
      requestAnimationFrame(function check(now) {
        good = now - last < 24 ? good + 1 : 0;
        last = now;
        if (good > 8) resolve(); else requestAnimationFrame(check);
      });
    })]);
  }

  // Coming back from another page: no loading screen, the still robot covers the wait
  if (root.classList.contains('visited')) { requestAnimationFrame(land); return; }

  root.classList.add('is-loading');
  var line = document.getElementById('loader-text'), step = 0;
  var ticker = setInterval(function () { line.textContent = MESSAGES[Math.min(++step, MESSAGES.length - 1)]; }, 1000);
  var bar = loader.querySelector('.loader-bar span');
  cardReady.then(function () { bar.style.transform = 'scaleX(0.45)'; });
  heroReady.then(function () { bar.style.transform = 'scaleX(1)'; });

  Promise.race([
    Promise.all([heroReady, cardReady, wait(MIN)]).then(whenSmooth),
    wait(MAX),
    new Promise(function (resolve) { document.getElementById('loader-skip').addEventListener('click', resolve); })
  ]).then(function () { clearInterval(ticker); land(); });
})();
