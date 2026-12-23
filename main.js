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

// ========== STAT COUNTER ==========
var statObserver = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      var el = entry.target;
      var target = parseFloat(el.getAttribute('data-target'));
      var decimals = parseInt(el.getAttribute('data-decimals') || '0');
      var suffix = el.getAttribute('data-suffix') || '';
      var show = function (n) {
        el.textContent = n.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
      };
      var dur = 2000;
      var start = performance.now();
      function tick(now) {
        var p = Math.min((now - start) / dur, 1);
        var ease = 1 - Math.pow(1 - p, 3);
        show(ease * target);
        if (p < 1) requestAnimationFrame(tick);
        else show(target);
      }
      requestAnimationFrame(tick);
      statObserver.unobserve(el);
    }
  });
}, { threshold: 0.5 });
document.querySelectorAll('.stat-number').forEach(function (el) { statObserver.observe(el); });

// ========== PROJECT FILTERS ==========
document.querySelectorAll('.filter-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    document.querySelectorAll('.filter-btn').forEach(function (b) { b.classList.remove('active'); });
    btn.classList.add('active');
    var f = btn.getAttribute('data-filter');
    document.querySelectorAll('.project-card').forEach(function (card) {
      if (f === 'all' || card.getAttribute('data-category') === f) {
        card.classList.remove('hidden');
      } else {
        card.classList.add('hidden');
      }
    });
  });
});

// ========== NAV TOGGLE ==========
document.getElementById('nav-toggle').addEventListener('click', function () {
  document.getElementById('nav-links').classList.toggle('open');
});
document.querySelectorAll('#nav-links a').forEach(function (a) {
  a.addEventListener('click', function () { document.getElementById('nav-links').classList.remove('open'); });
});

// ========== CONTACT FORM ==========
var contactForm = document.getElementById('contact-form');
if (contactForm) contactForm.addEventListener('submit', function (e) {
  e.preventDefault();
  var form = e.target;
  var btn = document.getElementById('contact-submit');
  btn.classList.add('loading');
  
  var formData = new FormData(form);
  var object = Object.fromEntries(formData);
  var json = JSON.stringify(object);

  fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: json
  })
  .then(function(response) {
    return response.json();
  })
  .then(function(json) {
    btn.classList.remove('loading');
    if (json.success) {
      btn.classList.add('success');
      form.reset();
      setTimeout(function () { btn.classList.remove('success'); }, 2500);
    } else {
      alert("Error: " + json.message);
    }
  })
  .catch(function(error) {
    btn.classList.remove('loading');
    alert("Something went wrong!");
    console.log(error);
  });
});

// ========== SMOOTH SCROLL ==========
document.querySelectorAll('a[href^="#"]').forEach(function (a) {
  a.addEventListener('click', function (e) {
    e.preventDefault();
    var target = document.querySelector(a.getAttribute('href'));
    if (target) target.scrollIntoView({ behavior: 'smooth' });
  });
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
      setTimeout(function () { warmedUp = true; sync(); resolve(); }, 500);
    }, { once: true });
  });
});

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
  var bar = loader.querySelector('.loader-bar span');
  var tasks = scenesReady.concat(cardReady);
  var finished = 0;
  document.documentElement.classList.add('is-loading');
  tasks.forEach(function (task) {
    task.then(function () { bar.style.transform = 'scaleX(' + (++finished / tasks.length) + ')'; });
  });
  Promise.race([
    Promise.all(tasks),
    new Promise(function (resolve) { setTimeout(resolve, MAX_WAIT); })
  ]).then(function () {
    document.documentElement.classList.remove('is-loading');
    loader.classList.add('done');
  });
})();
