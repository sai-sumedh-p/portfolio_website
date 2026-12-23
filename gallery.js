/* Photos page. The pictures come from media/photos/photos.json, which tools/photos.py writes. */
(function () {
  var root = document.getElementById('gallery'), box = document.getElementById('lightbox');
  var all = [], current = 0;
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  fetch('media/photos/photos.json').then(function (r) { return r.json(); }).then(function (groups) {
    // Empty groups only show while previewing on your own computer, with the folder to fill
    var preview = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if (!preview) groups = groups.filter(function (g) { return g.items.length; });
    if (!groups.length) { root.append(el('p', 'page-intro', 'Photos are on the way.')); return; }
    var tabs = el('div', 'project-filters photo-tabs');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Filter photos');
    var sections = groups.map(function (g) {
      var s = el('section', 'photo-group');
      s.dataset.kind = g.kind;
      var head = el('header');
      head.append(el('h2', '', g.title), el('p', '', g.about));
      var grid = el('div', 'photo-grid');
      g.items.forEach(function (item) {
        var b = el('button', 'photo'), i = all.length, media;
        b.type = 'button';
        b.style.aspectRatio = item.w + ' / ' + item.h;
        b.setAttribute('aria-label', 'Open: ' + item.caption);
        if (item.video) {
          media = el('video');
          media.src = item.src; media.muted = media.loop = media.playsInline = true; media.preload = 'none';
          if (item.poster) media.poster = item.poster;
          new IntersectionObserver(function (e) { if (e[0].isIntersecting) media.play().catch(function () {}); else media.pause(); }).observe(b);
        } else {
          media = el('img');
          media.src = item.thumb; media.alt = item.caption; media.loading = 'lazy'; media.decoding = 'async';
        }
        b.append(media, el('span', 'photo-caption', item.caption));
        b.addEventListener('click', function () { open(i); });
        all.push(item);
        grid.append(b);
      });
      if (!g.items.length) for (var k = 0; k < 3; k++) grid.append(el('div', 'photo empty', k ? '' : 'Folder: ' + g.folder));
      s.append(head, grid);
      return s;
    });
    ['All'].concat(groups.map(function (g) { return g.kind; }).filter(function (k, i, a) { return a.indexOf(k) === i; })).forEach(function (kind, i) {
      var b = el('button', 'filter-btn' + (i ? '' : ' active'), kind);
      b.type = 'button';
      b.setAttribute('aria-pressed', !i);
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(tabs.children, function (t) { t.classList.toggle('active', t === b); t.setAttribute('aria-pressed', t === b); });
        sections.forEach(function (s) { s.hidden = kind !== 'All' && s.dataset.kind !== kind; });
      });
      tabs.append(b);
    });
    root.append(tabs);
    root.append.apply(root, sections);
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    sections.forEach(function (s) { seen.observe(s); });
  }).catch(function () { root.append(el('p', 'page-intro', 'The photos could not be loaded. Please refresh the page.')); });

  function open(i) {
    current = (i + all.length) % all.length;
    var item = all[current], holder = box.querySelector('.lb-media'), media = el(item.video ? 'video' : 'img');
    media.src = item.src;
    if (item.video) { media.controls = true; media.autoplay = true; } else media.alt = item.caption;
    holder.replaceChildren(media);
    box.querySelector('figcaption').textContent = item.caption;
    if (!box.open) box.showModal();
  }
  box.querySelector('.lb-close').addEventListener('click', function () { box.close(); });
  box.querySelector('.lb-prev').addEventListener('click', function () { open(current - 1); });
  box.querySelector('.lb-next').addEventListener('click', function () { open(current + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  box.addEventListener('close', function () { box.querySelector('.lb-media').replaceChildren(); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') open(current - 1);
    if (e.key === 'ArrowRight') open(current + 1);
  });
})();
