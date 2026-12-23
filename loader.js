/* Robot arm, used on the loading screen and in Projects: picks blocks off a feeder and stacks them on a pallet.
   The joint angles come from inverse kinematics, worked out once up front. The browser
   then plays them back by itself, so the arm stays smooth while the 3D scenes load. */
function startRobotCell(cell) {
  if (!cell || !cell.animate) return;

  // Sizes in px. The origin is the shoulder joint; x goes right, y goes up.
  var UPPER = 104, FORE = 92, TOOL = 40, BLOCK = 24, FLOOR = -52;
  var PICK = { x: -112, y: FLOOR + BLOCK };
  var DROPS = [[84, 0], [112, 0], [84, 1], [112, 1]].map(function (d) {
    return { x: d[0], y: FLOOR + BLOCK * (d[1] + 1) };
  });
  var CLEAR = 52, FRAMES_PER_MOVE = 14, CYCLE = 7600;

  // Joint angles that put the tool tip at (x, y) pointing straight down
  function solve(x, y) {
    var wx = x, wy = y + TOOL, d = Math.hypot(wx, wy);
    var bend = Math.acos(Math.min(1, (d * d - UPPER * UPPER - FORE * FORE) / (2 * UPPER * FORE)));
    var elbow = x < 0 ? -bend : bend; // elbow up on both sides
    var shoulder = Math.atan2(wx, wy) - Math.atan2(FORE * Math.sin(elbow), UPPER + FORE * Math.cos(elbow));
    return [shoulder, elbow, Math.PI - shoulder - elbow];
  }

  // Path through one full cycle. `held` is the block being carried.
  var frames = [], events = [];
  function move(from, to, held) {
    for (var i = 1; i <= FRAMES_PER_MOVE; i++) {
      var t = i / FRAMES_PER_MOVE; t = t * t * (3 - 2 * t);
      frames.push({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, held: held });
    }
  }
  function above(p) { return { x: p.x, y: Math.max(p.y + CLEAR, 34) }; }
  var here = above(PICK);
  frames.push({ x: here.x, y: here.y, held: false });
  DROPS.forEach(function (drop) {
    move(here, above(PICK), false);
    move(above(PICK), PICK, false);
    events.push({ grab: frames.length });
    move(PICK, above(PICK), true);
    // cross over fully stretched, the one point where the elbow can change sides smoothly
    var top = { x: 0, y: UPPER + FORE - TOOL };
    move(above(PICK), top, true);
    move(top, above(drop), true);
    move(above(drop), drop, true);
    events[events.length - 1].drop = frames.length;
    move(drop, above(drop), false);
    move(above(drop), top, false);
    here = top;
  });
  move(here, above(PICK), false);

  var last = frames.length - 1, timing = { duration: CYCLE, iterations: Infinity };
  var angles = frames.map(function (f) { return solve(f.x, f.y); });
  ['upper', 'fore', 'tool'].forEach(function (part, j) {
    cell.querySelector('.arm-' + part).animate(angles.map(function (a) {
      return { transform: 'rotate(' + a[j].toFixed(4) + 'rad)' };
    }), timing);
  });

  // Show or hide a block at given frames, without fading
  function blink(el, changes, start) {
    var keys = [{ opacity: start, offset: 0 }], now = start;
    changes.forEach(function (c) {
      keys.push({ opacity: now, offset: c[0] / last }, { opacity: c[1], offset: c[0] / last });
      now = c[1];
    });
    keys.push({ opacity: now, offset: 1 });
    el.animate(keys, timing);
  }
  blink(cell.querySelector('.carried'), events.reduce(function (list, e) {
    return list.concat([[e.grab, 1], [e.drop, 0]]);
  }, []), 0);
  blink(cell.querySelector('.feed'), events.reduce(function (list, e, i) {
    return list.concat([[e.grab, 0]], i < events.length - 1 ? [[e.drop, 1]] : []);
  }, []), 1);
  cell.querySelectorAll('.placed').forEach(function (el, i) { blink(el, [[events[i].drop, 1]], 0); });
  cell.classList.add('on');
}
startRobotCell(document.querySelector('#loader .robot-cell'));
