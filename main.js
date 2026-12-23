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

// ========== JUMPS INTO A PROJECT ==========
// The project files slide over each other, so the browser cannot tell where one really is.
// This brings the whole file into view and marks the part that was asked for.
document.addEventListener('click', function (e) {
  var link = e.target.closest('a[href^="#"]');
  var part = link && link.hash.length > 1 && document.getElementById(link.hash.slice(1));
  var file = part && part.closest('.case');
  if (!file || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  if (file.classList.contains('hidden')) document.querySelector('.filter-btn[data-filter="all"]').click();
  var list = file.parentElement, gap = parseFloat(getComputedStyle(list).rowGap) || 0;
  var top = list.getBoundingClientRect().top + scrollY - 92; // just below the menu
  for (var el = list.firstElementChild; el !== file; el = el.nextElementSibling) if (el.offsetHeight) top += el.offsetHeight + gap;
  // On small screens the file is taller than the window, so go to the part itself
  var inside = part.getBoundingClientRect().top - file.getBoundingClientRect().top;
  if (part !== file && inside + part.offsetHeight > innerHeight - 110) top += inside - 40;
  scrollTo({ top: top, behavior: 'smooth' });
  history.pushState(null, '', link.hash);
  if (part === file) return;
  part.classList.remove('point-out');
  void part.offsetWidth; // so the highlight plays again
  part.classList.add('point-out');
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
  var board = document.querySelector('.tool-board'), answer = board.querySelector('.tool-readout'), current;
  // On phones and tablets the answer opens inside the group of the tapped tool, where it is in view
  var small = matchMedia('(max-width: 1024px)');
  function place() {
    var home = small.matches ? current.closest('.tool-group') : board, top = current.getBoundingClientRect().top;
    if (answer.parentElement === home) return;
    home.append(answer);
    scrollBy({ top: current.getBoundingClientRect().top - top, behavior: 'instant' }); // the tapped tool stays where it was
  }
  small.addEventListener('change', place);
  function show(tool) {
    current = tool;
    place();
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
    tool.addEventListener('click', function () {
      show(tool);
      if (small.matches) answer.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // only moves if it is cut off
    });
    tool.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !small.matches) show(tool); });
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

// ========== LANYARD ID CARD ==========
// Prepared behind the loading screen while the robot is being built in its own process, so nothing
// heavy is left to do when the page opens. Its files download after the robot's.
var cardReady = (function () {
  var stage = document.getElementById('lanyard'), ready;
  return function () {
    ready = ready || (!stage ? Promise.resolve() : import('./lanyard/lanyard.min.js')
      .then(function (m) { return m.mountLanyard(stage); })
      .catch(function (err) { console.warn('3D ID card unavailable, showing the flat card.', err); }));
    return ready;
  };
})();

// ========== 3D SCENES ==========
// Each robot lives in a sandboxed frame with its own process (see scenes/frame.js), so the page
// stays smooth while it is built. This side downloads the files, which keeps them cached.
var heroSteps = {}; // for the loading screen
heroSteps.done = new Promise(function (r) { heroSteps.finish = r; }); // built, tested and standing still
var loadScene = (function () {
  var VERSION = '@splinetool/runtime@2.0.259/build/';
  var HOSTS = ['https://cdn.jsdelivr.net/npm/', 'https://unpkg.com/']; // the second is a backup
  // The engine and the two helper scripts it needs. With these fingerprints the browser refuses
  // a file that anyone has changed. index.html starts the same downloads early.
  var FILES = {
    'runtime.standalone.webgl.js': 'sha384-dpKrEutmRJYOOyhLQmi0yto/ylqnRKnfPgy+CucLww6PkpoETkZzFqFTa7ONdirY',
    'bevel.js': 'sha384-4dS+06x956IrlruLZqBnlDzcJgoFG+sNe0yz0hPABGpCr5ErJRfo8FqG4H/ZMQkm',
    'process.js': 'sha384-fL5o93RYP/OhIx6HhiJD9VPAB6k26qWdWfpixkXLuCD2bCd0pJ7vBREobzm63Kj2'
  };
  var engine;

  function getEngine() {
    engine = engine || (function attempt(i) {
      var base = HOSTS[i] + VERSION;
      return Promise.all(Object.keys(FILES).map(function (name) {
        return fetch(base + name, { integrity: FILES[name] }).then(function (res) {
          if (!res.ok) throw new Error(res.status);
          return res.text();
        });
      })).then(function (code) {
        return { base: base, code: code[0], helpers: { 'bevel.js': code[1], 'process.js': code[2] } };
      }).catch(function (err) { if (i + 1 < HOSTS.length) return attempt(i + 1); throw err; });
    })(0);
    return engine;
  }
  function getScene(url) {
    return fetch(url).then(function (res) {
      return /\.gz$/.test(url) ? new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : res.arrayBuffer();
    });
  }

  // Building a robot can make the page pause for a moment, so the contact robot waits until nobody scrolls
  function whenCalm(then) {
    var timer = setTimeout(done, 250);
    function wait() { clearTimeout(timer); timer = setTimeout(done, 250); }
    function done() { removeEventListener('scroll', wait); then(); }
    addEventListener('scroll', wait, { passive: true });
  }

  return function (frame) {
    var files = [getEngine(), getScene(frame.dataset.scene)], visible = true;
    if (frame.dataset.style === 'hero') { heroSteps.engine = files[0]; heroSteps.model = files[1]; }
    files = Promise.all(files);
    var calm = frame.dataset.style === 'hero' ? function (then) { then(); } : whenCalm;
    var started = false;
    return new Promise(function (resolve, reject) {
      files.catch(reject);
      var send = function (message, transfer) { frame.contentWindow.postMessage(message, '*', transfer); };
      addEventListener('message', function (e) {
        if (e.source !== frame.contentWindow) return;
        var m = e.data;
        if (m.type === 'hello') {
          if (started) return; // it repeats this until it gets an answer
          started = true;
          files.then(function (f) {
            calm(function () { send({ type: 'start', engine: f[0], scene: f[1], style: frame.dataset.style }, [f[1]]); });
          }, function () {});
        } else if (m.type === 'fetch') {
          fetch(m.url.replace(/^https:\/\/(unpkg\.com|cdn\.spline\.design)\/(?=@splinetool\/runtime@)/, HOSTS[0])).catch(function () { return fetch(m.url); }).then(function (res) {
            return res.arrayBuffer().then(function (body) {
              send({ type: 'fetched', id: m.id, body: body, mime: res.headers.get('content-type') }, [body]);
            });
          }).catch(function () { send({ type: 'fetched', id: m.id, url: m.url }); });
        } else if (m.type === 'prepared') {
          calm(function () { send({ type: 'draw' }); });
        } else if (m.type === 'ready') {
          send({ type: 'visible', value: visible }); // it may have left the screen while loading
          // If the page is open already, it first fades in over its picture
          if (document.documentElement.classList.contains('opened')) setTimeout(send, 900, { type: 'go' });
          // The ID card is finished first, so it cannot disturb the speed test
          if (frame.dataset.style === 'hero') cardReady().then(function () { send({ type: 'test' }); });
          resolve();
        } else if (m.type === 'speed') {
          // On a device that is too slow, the picture stays and follows the scroll instead (journey.js)
          if (m.good) frame.classList.add('live');
          if (frame.dataset.style === 'hero') heroSteps.finish();
        }
      });
      if (!frame.src) frame.src = 'scenes/frame.html';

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
// Phones keep the picture of the contact robot: there is no mouse for it to follow, and it saves data and battery
if (innerWidth <= 768) contactFrame = null;
var heroReady = heroFrame
  ? loadScene(heroFrame).catch(function (err) { console.warn('Showing a still picture of the robot.', err); heroSteps.finish(); })
  : Promise.resolve();

if (heroFrame) Promise.all([heroSteps.engine, heroSteps.model]).then(cardReady, function () {});

// ========== LOADING SCREEN ==========
(function initLoader() {
  var loader = document.getElementById('loader');
  if (!loader) return;
  // Both count from the moment the page first appeared, however long the scripts took
  var paint = performance.getEntriesByType('paint')[0], since = paint ? performance.now() - paint.startTime : 0;
  var MIN = Math.max(600, 2500 - since);  // long enough to see the robot drawn
  var MAX = Math.max(3000, 9000 - since); // then the page opens anyway, and the live robot follows once it is ready
  var root = document.documentElement;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  function toTop() { if (scrollY) scrollTo({ top: 0, behavior: 'instant' }); }

  function land() {
    if (root.classList.contains('landed')) return;
    if (!root.classList.contains('visited')) {
      removeEventListener('scroll', toTop);
      toTop();
      history.scrollRestoration = 'auto'; // so the back button still returns to the same place
    }
    root.classList.remove('is-loading');
    root.classList.add('landed');
    dispatchEvent(new Event('landed'));
    heroSteps.done.then(cardReady);
    setTimeout(cardReady, 9000);
    // The scan line needs a second. If the visitor scrolls before that, it ends at once.
    var opened = function () {
      removeEventListener('scroll', opened);
      root.classList.add('opened');
      loader.remove();
      heroFrame.contentWindow.postMessage({ type: 'go' }, '*'); // the robot comes to life
    };
    setTimeout(opened, 1300);
    requestAnimationFrame(function () { requestAnimationFrame(function () { addEventListener('scroll', opened, { passive: true }); }); });
    // Its files are fetched quietly beforehand, unless the visitor is saving data
    if (contactFrame && !(navigator.connection && navigator.connection.saveData)) heroReady.then(function () {
      setTimeout(function () { fetch(contactFrame.dataset.scene, { priority: 'low' }).catch(function () {}); }, 6000);
    });
    // The contact robot is far down the page, so it only starts loading at the smaller projects.
    // The margin counts everything above the window as reached, in case someone jumps past them.
    if (contactFrame) new IntersectionObserver(function (entries, observer) {
      if (!entries[entries.length - 1].isIntersecting) return;
      observer.disconnect();
      loadScene(contactFrame).catch(function () {});
    }, { rootMargin: '1000000px 0px 0px 0px' }).observe(document.querySelector('.card-grid'));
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
  // After a reload the browser may put the page back where it was. The robot would then be off screen,
  // where browsers pause it, and it would never finish building. So stay at the top while loading.
  toTop();
  addEventListener('scroll', toTop);
  // Edit the texts here. Each one shows while its step is loading; the number is its share of the 100%.
  var STEPS = [
    ['engine', heroSteps.engine, 25, 'Drafting the robot'],
    ['model', heroSteps.model, 25, 'Checking dimensions'],
    ['robot', heroReady, 30, 'Adding materials and light'],
    ['test', heroSteps.done, 20, 'Testing every joint']
  ];
  var line = document.getElementById('loader-text'), number = document.getElementById('load-number');
  var reached = 0, shown = 0, open = STEPS.slice();
  STEPS.forEach(function (step) {
    Promise.resolve(step[1]).catch(function () {}).then(function () {
      reached += step[2];
      open.splice(open.indexOf(step), 1);
      line.textContent = open.length ? open[0][3] : 'Ready';
      loader.querySelector('[data-step="' + step[0] + '"]').classList.add('ok');
    });
  });
  var began = performance.now();
  requestAnimationFrame(function count(now) {
    if (root.classList.contains('landed')) { number.textContent = 100; return; }
    // follows the real progress, but never runs ahead of the drawing
    var goal = Math.min(reached + (open.length ? open[0][2] * 0.6 : 0), (now - began) / MIN * 100, 100);
    shown += (goal - shown) * 0.08;
    number.textContent = Math.round(shown);
    requestAnimationFrame(count);
  });

  Promise.race([
    Promise.all([heroSteps.done, wait(MIN)]).then(whenSmooth),
    wait(MAX),
    new Promise(function (resolve) { document.getElementById('loader-skip').addEventListener('click', resolve); })
  ]).then(land);
})();
