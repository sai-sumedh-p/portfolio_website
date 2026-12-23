/* 3D lanyard ID card: grab it, throw it, tap it to flip.
   To change the card artwork, replace card.jpg (left half = front, right half = back).
   lanyard.min.js is built from this file with three@0.180:
     esbuild lanyard.src.js --bundle --minify --format=esm --outfile=lanyard.min.js */
import {
  AmbientLight, BufferAttribute, BufferGeometry, CatmullRomCurve3, DirectionalLight, DoubleSide,
  Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PMREMGenerator, Quaternion, RepeatWrapping, Scene, SRGBColorSpace,
  TextureLoader, Vector3, WebGLRenderer
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const LINKS = 9;            // rope segments
const GRAVITY = 2600;       // px / s²
const STEP = 1 / 120;       // fixed physics step
const PIVOT = 1.2;          // top of the metal clip, in card heights
const CURVE_POINTS = 40;
const STRAP_ASPECT = 8;     // strap.png width / height

export async function mountLanyard(stage) {
  const base = new URL('.', import.meta.url);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = stage.querySelector('canvas');
  const handle = stage.querySelector('.lanyard-handle');

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));

  const textures = new TextureLoader();
  const [gltf, art, strapArt] = await Promise.all([
    new GLTFLoader().loadAsync(new URL('card.glb', base).href),
    textures.loadAsync(new URL('card.jpg', base).href),
    textures.loadAsync(new URL('strap.png', base).href)
  ]);
  art.flipY = false;
  art.colorSpace = strapArt.colorSpace = SRGBColorSpace;
  art.anisotropy = strapArt.anisotropy = renderer.capabilities.getMaxAnisotropy();
  strapArt.wrapS = RepeatWrapping;

  const scene = new Scene();
  const camera = new PerspectiveCamera(20, 1, 10, 10000);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  scene.add(new AmbientLight(0xffffff, 1));
  const key = new DirectionalLight(0xffffff, 0.9);
  key.position.set(-300, 400, 900);
  scene.add(key);

  // ---- card ----
  const card = new Group();
  const geometry = name => gltf.scene.getObjectByName(name).geometry;
  const metal = new MeshStandardMaterial({ color: 0x9aa0b5, metalness: 1, roughness: 0.3, side: DoubleSide });
  card.add(
    new Mesh(geometry('card'), new MeshStandardMaterial({ map: art, roughness: 0.45, metalness: 0, side: DoubleSide })),
    new Mesh(geometry('clip'), metal),
    new Mesh(geometry('clamp'), metal)
  );
  scene.add(card);

  // ---- strap ----
  const strapGeometry = new BufferGeometry();
  const positions = new BufferAttribute(new Float32Array(CURVE_POINTS * 6), 3);
  const uvs = new BufferAttribute(new Float32Array(CURVE_POINTS * 4), 2);
  const index = [];
  for (let i = 0; i < CURVE_POINTS - 1; i++) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  strapGeometry.setAttribute('position', positions);
  strapGeometry.setAttribute('uv', uvs);
  strapGeometry.setIndex(index);
  const strap = new Mesh(strapGeometry, new MeshBasicMaterial({ map: strapArt, side: DoubleSide }));
  strap.frustumCulled = false;
  scene.add(strap);

  // ---- physics (Verlet rope; the last point is the card's centre of mass) ----
  const points = Array.from({ length: LINKS + 2 }, () => ({ x: 0, y: 0, px: 0, py: 0, sx: 0, sy: 0 }));
  const end = points[LINKS], body = points[LINKS + 1];
  const curve = new CatmullRomCurve3(points.slice(0, LINKS + 1).map(() => new Vector3()));
  let W = 0, H = 0, size = 0, link = 0, arm = 0;
  let yaw = 0, lastYaw = 0, yawSpeed = 0, faceTurns = 0;
  let grab = null;

  function layout() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.z = H / 2 / Math.tan(camera.fov * Math.PI / 360); // 1 unit = 1 CSS px
    camera.updateProjectionMatrix();
    size = Math.min(340, W * 0.8, H * 0.55);
    arm = size * (PIVOT - 0.5);
    link = (H - size * PIVOT - 40) / LINKS;
    const lean = reduced.matches ? 0 : 0.5;
    points.forEach((p, i) => {
      const length = Math.min(i, LINKS) * link + (i > LINKS ? arm : 0);
      p.x = p.px = Math.sin(lean) * length;
      p.y = p.py = H / 2 - Math.cos(lean) * length;
      p.sx = p.x; p.sy = p.y;
    });
    card.scale.setScalar(size);
    handle.style.width = size * 0.72 + 'px';
    handle.style.height = size + 'px';
  }

  function physics(time) {
    const breeze = reduced.matches || grab ? 0 : Math.sin(time * 0.9) * 60;
    lastYaw = yaw;
    for (let i = 1; i < points.length; i++) {
      const p = points[i];
      p.sx = p.x; p.sy = p.y; // where this step started, for drawing between steps
      const vx = (p.x - p.px) * 0.993, vy = (p.y - p.py) * 0.993;
      p.px = p.x; p.py = p.y;
      p.x += vx + breeze * STEP * STEP;
      p.y += vy - GRAVITY * STEP * STEP;
    }
    if (grab) {
      // keep the target within reach of the strap so it never stretches
      const top = points[0], reach = LINKS * link + arm;
      let dx = grab.x - top.x, dy = Math.min(grab.y - top.y, -arm);
      const over = reach / Math.hypot(dx, dy);
      if (over < 1) { dx *= over; dy *= over; }
      body.x += (top.x + dx - body.x) * 0.25;
      body.y += (top.y + dy - body.y) * 0.25;
    }
    for (let k = 0; k < 24; k++) {
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i], b = points[i + 1];
        const rest = i === LINKS ? arm : link;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        const wa = i === 0 ? 0 : 1, wb = i === LINKS ? (grab ? 0.02 : 0.15) : 1;
        const f = (d - rest) / d / (wa + wb);
        a.x += dx * f * wa; a.y += dy * f * wa;
        b.x -= dx * f * wb; b.y -= dy * f * wb;
      }
    }
    const sideways = (body.x - body.px) / STEP;
    yawSpeed += ((faceTurns * Math.PI - yaw) * 42 - yawSpeed * 5.5 + sideways * 0.012) * STEP;
    yaw += yawSpeed * STEP;
  }

  const up = new Vector3(), right = new Vector3(), forward = new Vector3(0, 0, 1);
  const basis = new Matrix4(), spin = new Quaternion(), Y = new Vector3(0, 1, 0);
  const at = new Vector3(), tangent = new Vector3();

  // `mix` (0–1) blends the last two physics steps so motion stays smooth at any refresh rate
  function draw(mix = 1) {
    const X = p => p.sx + (p.x - p.sx) * mix;
    const YY = p => p.sy + (p.y - p.sy) * mix;
    const ex = X(end), ey = YY(end);
    up.set(ex - X(body), ey - YY(body), 0).normalize();
    right.crossVectors(up, forward);
    card.quaternion.setFromRotationMatrix(basis.makeBasis(right, up, forward)).multiply(spin.setFromAxisAngle(Y, lastYaw + (yaw - lastYaw) * mix));
    card.position.set(ex, ey, 0).addScaledVector(up, -PIVOT * size);

    curve.points.forEach((v, i) => v.set(X(points[i]), YY(points[i]), 0));
    const half = size * 0.036;
    let run = 0, lastX = 0, lastY = 0;
    for (let i = 0; i < CURVE_POINTS; i++) {
      const t = i / (CURVE_POINTS - 1);
      curve.getPoint(t, at);
      curve.getTangent(t, tangent);
      if (i) run += Math.hypot(at.x - lastX, at.y - lastY);
      lastX = at.x; lastY = at.y;
      positions.setXYZ(i * 2, at.x - tangent.y * half, at.y + tangent.x * half, -2);
      positions.setXYZ(i * 2 + 1, at.x + tangent.y * half, at.y - tangent.x * half, -2);
      const u = run / (half * 2 * STRAP_ASPECT);
      uvs.setXY(i * 2, u, 1);
      uvs.setXY(i * 2 + 1, u, 0);
    }
    positions.needsUpdate = uvs.needsUpdate = true;
    renderer.render(scene, camera);

    // the invisible handle follows the card and receives the pointer
    const cx = W / 2 + ex - up.x * (PIVOT - 0.52) * size;
    const cy = H / 2 - ey + up.y * (PIVOT - 0.52) * size;
    handle.style.transform =
      `translate(${cx}px, ${cy}px) translate(-50%, -50%) rotate(${Math.atan2(up.x, up.y)}rad)`;
  }

  // ---- input ----
  const toStage = e => {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left - W / 2, y: H / 2 - (e.clientY - r.top) };
  };
  const flip = () => { faceTurns = faceTurns ? 0 : 1; };

  handle.addEventListener('pointerdown', e => {
    if (e.button) return;
    const p = toStage(e);
    handle.setPointerCapture(e.pointerId);
    grab = { x: body.x, y: body.y, ox: body.x - p.x, oy: body.y - p.y, sx: e.clientX, sy: e.clientY, t: e.timeStamp, moved: 0 };
  });
  handle.addEventListener('pointermove', e => {
    if (!grab) return;
    const p = toStage(e);
    grab.x = p.x + grab.ox;
    grab.y = p.y + grab.oy;
    grab.moved = Math.max(grab.moved, Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy));
  });
  handle.addEventListener('pointerup', e => {
    if (grab && grab.moved < 8 && e.timeStamp - grab.t < 400) flip();
    grab = null;
  });
  handle.addEventListener('pointercancel', () => { grab = null; });
  handle.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
  });

  // ---- loop: only runs while the card is on screen ----
  let frame = 0, last = 0, debt = 0, still = false;
  const tick = now => {
    debt += Math.min((now - last) / 1000, 0.05);
    last = now;
    while (debt >= STEP) { physics(now / 1000); debt -= STEP; }
    // once everything has settled there is nothing new to draw
    const moving = grab || Math.abs(yaw - lastYaw) > 1e-5 ||
      points.some(p => Math.abs(p.x - p.sx) + Math.abs(p.y - p.sy) > 0.002);
    if (moving || !still) draw(debt / STEP);
    still = !moving;
    frame = requestAnimationFrame(tick);
  };
  new ResizeObserver(() => { layout(); if (W && H) draw(); }).observe(stage);
  layout();
  draw();
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(frame);
    if (e.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }).observe(stage);
  stage.classList.add('ready');
}
