/* Tells the robot which way to turn, how close to come and where to stand while the page scrolls.
   turn: degrees, + is towards the right.  size: 1 is the landing size.
   x and y: how far from the middle of the screen, as a part of its width and height. */
(function () {
  var journey = document.getElementById('journey'), frame = document.getElementById('hero-robot');
  if (!journey || !frame) return;
  var still = journey.querySelector('.robot-still'), beats = journey.querySelectorAll('.beat');
  var stops = [];
  // Phones, upright tablets and narrow windows. The same condition is in style.css and journey.css.
  var tall = matchMedia('(max-width:1000px), (max-width:1300px) and (max-aspect-ratio:1/1)');

  var WIDE = [
    { turn: 0, size: 1, x: 0.09, y: 0 }, // y is worked out in measure()
    { turn: 38, size: 2.25, x: -0.27, y: 0.45 },   // see: close to the head
    { turn: -42, size: 1.65, x: 0.21, y: 0.22 },  // handle: chest and hands
    { turn: 58, size: 1, x: -0.2, y: 0 }          // move: the whole robot
  ];
  var PHONE = [
    { turn: 0, size: 0.5, x: 0, y: 0 }, // y is worked out in measure()
    { turn: 32, size: 1.5, x: 0, y: 0.16 },
    { turn: -38, size: 1, x: 0, y: -0.02 },
    { turn: 55, size: 0.62, x: 0, y: -0.16 }
  ];
  var DRIFT = 16; // the robot keeps turning this much while the text is standing still

  function measure() {
    var h = innerHeight, poses = tall.matches ? PHONE : WIDE;
    PHONE[0].y = 72 / h - 0.25; // the upper half of the screen, below the menu
    WIDE[0].y = -48 / h;        // the middle of the space above the bar of results
    var unit = 2 * (tall.matches ? 1 : (h - 96) / h);
    var at = function (y, p, turn) { stops.push({ at: y, turn: (p.turn + turn) * Math.PI / 180, zoom: p.size * unit, x: p.x, y: p.y }); };
    stops = [];
    at(0, poses[0], 0);
    at(Math.max(0, beats[0].offsetTop - h) + h * 0.12, poses[0], 0);
    beats.forEach(function (b, i) {
      var p = poses[i + 1], way = p.turn > 0 ? 1 : -1;
      at(b.offsetTop - h * 0.08, p, -way * DRIFT / 2);
      at(b.offsetTop + b.offsetHeight - h + h * 0.05, p, way * DRIFT / 2);
    });
  }

  var queued = false;
  function send() {
    queued = false;
    var y = scrollY - journey.offsetTop;
    document.documentElement.classList.toggle('scrolled', y > 20);
    if (y > journey.offsetHeight) return;
    var i = 1;
    while (i < stops.length - 1 && stops[i].at < y) i++;
    var a = stops[i - 1], b = stops[i], t = Math.max(0, Math.min(1, (y - a.at) / (b.at - a.at || 1)));
    t = t * t * (3 - 2 * t);
    var mix = function (k) { return a[k] + (b[k] - a[k]) * t; };
    frame.contentWindow.postMessage({ type: 'pose', turn: mix('turn'), zoom: mix('zoom'), x: mix('x'), y: mix('y') }, '*');
    // There the landing text slides up over the robot, so the robot steps back until the text has passed
    if (tall.matches) {
      var h = innerHeight, next = beats[0].offsetTop;
      journey.querySelector('.robot-stage').style.opacity = Math.max(0, Math.min(1, y < next - h * 0.6 ? 1 - (y - h * 0.04) / (h * 0.2) : 1 - (next - h * 0.25 - y) / (h * 0.35)));
    }
    // Until the live robot is there, and on devices too slow for it, the picture takes the same path
    if (!frame.classList.contains('live')) {
      var start = stops[0];
      still.style.transform = 'translate(-50%, 0) translate(' + (mix('x') - start.x) * innerWidth + 'px, ' +
        (mix('y') - start.y) * innerHeight + 'px) scale(' + mix('zoom') / start.zoom + ')';
    }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(send); } }

  measure();
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', function () { measure(); queue(); });
  addEventListener('message', function (e) { if (e.source === frame.contentWindow && e.data.type === 'hello') queue(); });
})();
