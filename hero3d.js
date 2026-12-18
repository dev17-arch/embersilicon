// Ember Silicon hero: a real-time 3D AI chip package that comes apart as you scroll.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const hero = document.getElementById("top");
const canvas = document.getElementById("gl");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const BG = 0x0a0a0a;
const poster = location.search.includes("poster");
if (poster) document.documentElement.classList.add("poster");

await document.fonts.ready;

/* ---------------- renderer, scene, camera ---------------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: poster });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;

// The scan: a vertical cut across the screen. Right of it the chip is solid, left of it you see its wireframe.
const solidClip = new THREE.Plane(), wireClip = new THREE.Plane();

const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 20, 46);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.32;

const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

/* ---------------- canvas textures ---------------- */
function tex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);

// Package substrate: dark green laminate with gold traces and pads.
const substrateMap = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = "#151515"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0, .025)})`; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); }
  g.strokeStyle = "rgba(201,161,90,.4)"; g.lineWidth = 2;
  for (let i = 0; i < 150; i++) {
    const side = i % 4; let x, y;
    if (side === 0) { x = rnd(40, w - 40); y = 18; } else if (side === 1) { x = w - 18; y = rnd(40, h - 40); }
    else if (side === 2) { x = rnd(40, w - 40); y = h - 18; } else { x = 18; y = rnd(40, h - 40); }
    g.beginPath(); g.moveTo(x, y);
    const tx = w / 2 + (x - w / 2) * .62, ty = h / 2 + (y - h / 2) * .62;
    if (side % 2 === 0) { g.lineTo(x, (y + ty) / 2); g.lineTo(tx, ty); } else { g.lineTo((x + tx) / 2, y); g.lineTo(tx, ty); }
    g.stroke();
  }
  g.fillStyle = "#c9a15a";
  for (let i = 0; i < 64; i++) { const a = i / 64; g.fillRect(28 + a * (w - 56), 8, 8, 14); g.fillRect(28 + a * (w - 56), h - 22, 8, 14); g.fillRect(8, 28 + a * (h - 56), 14, 8); g.fillRect(w - 22, 28 + a * (h - 56), 14, 8); }
  g.fillStyle = "rgba(237,231,221,.55)"; g.font = "600 22px Instrument Sans"; g.fillText("EMBER SILICON  TM-1  ES-0001", 60, h - 52);
});

// Silicon interposer: fine grey routing grid.
const interposerMap = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = "#3b3e46"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(220,225,235,.10)"; g.lineWidth = 1;
  for (let i = 0; i < w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
  g.strokeStyle = "rgba(230,200,150,.35)"; g.lineWidth = 2;
  for (let i = 0; i < 60; i++) { const y = rnd(200, 820); g.beginPath(); g.moveTo(430, y); g.lineTo(620, y + rnd(-20, 20)); g.stroke(); }
});

// Compute die: a floorplan of tiles. Same layout drawn twice, once as colour, once as glow.
const tiles = [];
for (let r = 0; r < 10; r++) for (let c = 0; c < 6; c++) tiles.push([c, r, Math.random()]);
function floorplan(g, w, h, glow) {
  g.fillStyle = glow ? "#000" : "#17120e"; g.fillRect(0, 0, w, h);
  const pad = 26, tw = (w - pad * 2) / 6, th = (h - pad * 2) / 10;
  for (const [c, r, k] of tiles) {
    const x = pad + c * tw + 4, y = pad + r * th + 4, ww = tw - 8, hh = th - 8;
    if (glow) {
      g.fillStyle = `rgba(255,${90 + Math.round(k * 50)},20,${.35 + k * .55})`; g.fillRect(x + 6, y + 6, ww - 12, hh - 12);
      g.fillStyle = "rgba(255,220,170,.9)"; g.fillRect(x + 10, y + hh / 2 - 1, ww - 20, 2);
    } else {
      g.fillStyle = "#2a211a"; g.fillRect(x, y, ww, hh);
      g.strokeStyle = "rgba(255,170,90,.25)"; g.strokeRect(x + .5, y + .5, ww - 1, hh - 1);
      for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(255,190,120,.08)"; g.fillRect(x + 6, y + 6 + i * (hh - 12) / 6, ww - 12, 2); }
    }
  }
  if (glow) { g.fillStyle = "rgba(255,200,140,.8)"; for (let i = 1; i < 6; i++) g.fillRect(pad + i * tw - 1, pad, 2, h - pad * 2); }
}
const dieMap = tex(512, 768, (g, w, h) => floorplan(g, w, h, false));
const dieGlow = tex(512, 768, (g, w, h) => floorplan(g, w, h, true));

// Lid: brushed nickel with the company mark etched in.
const lidMap = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = "#bcbcba"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? "255,255,255" : "0,0,0"},${rnd(.02, .07)})`; g.fillRect(0, rnd(0, h), w, rnd(.5, 1.6)); }
  g.fillStyle = "rgba(40,34,28,.55)";
  g.font = "600 92px Instrument Sans"; g.fillText("EMBER", 96, 820);
  g.font = "500 40px Instrument Sans"; g.fillText("SILICON   TM-1   2026", 100, 880);
  g.beginPath(); g.arc(880, 150, 26, 0, Math.PI * 2); g.fill();
});
const lidRough = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = "#4a4a4a"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? "255,255,255" : "0,0,0"},${rnd(.05, .14)})`; g.fillRect(0, rnd(0, h), w, rnd(.5, 1.4)); }
  g.fillStyle = "#c8c8c8"; g.font = "600 92px Instrument Sans"; g.fillText("EMBER", 96, 820); g.font = "500 40px Instrument Sans"; g.fillText("SILICON   TM-1   2026", 100, 880);
}, false);

/* ---------------- the chip ---------------- */
const chip = new THREE.Group(); scene.add(chip);
const shadowy = m => { m.castShadow = true; m.receiveShadow = true; return m; };

// Package substrate with solder balls underneath and capacitors on top.
const substrate = new THREE.Group(); chip.add(substrate);
let balls, caps;
const board = shadowy(new THREE.Mesh(new RoundedBoxGeometry(10, .3, 10, 2, .05),
  new THREE.MeshPhysicalMaterial({ map: substrateMap, roughness: .55, metalness: .05, clearcoat: .5, clearcoatRoughness: .4 })));
board.position.y = .15; substrate.add(board);
{
  const n = 26, geo = new THREE.SphereGeometry(.1, 12, 8), mat = new THREE.MeshStandardMaterial({ color: 0xcfd2d6, metalness: 1, roughness: .28 });
  balls = new THREE.InstancedMesh(geo, mat, n * n); const m = new THREE.Matrix4(); let i = 0;
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { m.setPosition(-4.6 + a * 9.2 / (n - 1), -.04, -4.6 + b * 9.2 / (n - 1)); balls.setMatrixAt(i++, m); }
  balls.castShadow = true; substrate.add(balls);
  caps = new THREE.InstancedMesh(new THREE.BoxGeometry(.34, .16, .18), new THREE.MeshStandardMaterial({ color: 0x6e5a46, roughness: .5, metalness: .2 }), 44);
  let k = 0;
  for (let s = 0; s < 4; s++) for (let j = 0; j < 11; j++) {
    const t = -3.9 + j * .78, e = 4.45; const p = [[t, e], [e, t], [t, -e], [-e, t]][s];
    m.makeRotationY(s % 2 ? Math.PI / 2 : 0); m.setPosition(p[0], .38, p[1]); caps.setMatrixAt(k++, m);
  }
  caps.castShadow = true; substrate.add(caps);
}

// Silicon interposer.
const interposer = shadowy(new THREE.Mesh(new THREE.BoxGeometry(7.4, .12, 7.4),
  new THREE.MeshPhysicalMaterial({ map: interposerMap, roughness: .32, metalness: .55, clearcoat: .8, clearcoatRoughness: .2 })));
chip.add(interposer);

// Compute die and four memory stacks.
const top = new THREE.Group(); chip.add(top);
const dieMat = new THREE.MeshPhysicalMaterial({ map: dieMap, emissiveMap: dieGlow, emissive: 0xff5a1f, emissiveIntensity: .0, roughness: .22, metalness: .4, clearcoat: 1, clearcoatRoughness: .08 });
const die = shadowy(new THREE.Mesh(new THREE.BoxGeometry(3.3, .16, 5.2), dieMat));
die.position.set(-1.35, .08, 0); top.add(die);

const SLICES = 8, stacks = [], sliceMats = [];
for (let s = 0; s < 4; s++) {
  const g = new THREE.Group(); g.position.set(2.15, 0, -1.95 + s * 1.3); top.add(g); stacks.push(g);
  for (let i = 0; i < SLICES; i++) {
    const mat = new THREE.MeshPhysicalMaterial({ color: i === SLICES - 1 ? 0x2c2d33 : 0x25262c, roughness: .3, metalness: .55, clearcoat: .6, emissive: 0xff7a40, emissiveIntensity: 0 });
    const sl = shadowy(new THREE.Mesh(new THREE.BoxGeometry(1.6, .062, 1.12), mat));
    g.add(sl); sliceMats.push(mat);
  }
}

// Lid.
const lid = shadowy(new THREE.Mesh(new RoundedBoxGeometry(8.4, .34, 8.4, 4, .12),
  new THREE.MeshPhysicalMaterial({ map: lidMap, roughnessMap: lidRough, roughness: 1, metalness: 1, color: 0xffffff })));
lid.rotation.order = "YXZ"; chip.add(lid);

// Light inside the chip: the ember.
const ember = new THREE.PointLight(0xff5a1f, 0, 12, 2); ember.position.set(-1.35, 1, 0); top.add(ember);

/* ---------------- wireframe twin ---------------- */
// Every part gets a line drawing of itself. The solid parts are cut away on one side of the scan,
// the lines on the other, so the scan works like an X-ray: you see the die and memory through the lid.
const wireMats = [];
const lineMat = (hex, k = 1.4, op = .85) => { const m = new THREE.LineBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), transparent: true, opacity: op, toneMapped: false, depthWrite: false, clippingPlanes: [wireClip] }); wireMats.push(m); return m; };
const meshWire = (hex, k, op) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), wireframe: true, transparent: true, opacity: op, toneMapped: false, depthWrite: false, clippingPlanes: [wireClip] }); wireMats.push(m); return m; };
const BLUE = lineMat(0xe9e7e0, 1.15, .75);
const edges = (mesh, mat = BLUE, angle = 25, geo = mesh.geometry) => { mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, angle), mat)); };
function segs(list, mat, parent) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(list, 3)); parent.add(new THREE.LineSegments(g, mat)); }

chip.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) { m.clippingPlanes = [solidClip]; m.clipShadows = true; } });
edges(board, BLUE, 25, new THREE.BoxGeometry(10, .3, 10)); edges(interposer); edges(die); edges(lid, lineMat(0xffffff, 1.2, .85), 25, new THREE.BoxGeometry(8.4, .34, 8.4));
const hbmWire = [], HB = new THREE.Color(0xe9e7e0).multiplyScalar(1.15), HOT = new THREE.Color(0xff6a2a).multiplyScalar(2.6);
stacks.forEach(g => g.children.forEach(s => { const m = lineMat(0xe9e7e0, 1.15, .75); hbmWire.push(m); edges(s, m); }));
{
  // die floorplan: one rectangle per tile, in ember
  const v = [], w = 3.3, d = 5.2, px = w * 26 / 512, pz = d * 26 / 768, tw = (w - px * 2) / 6, td = (d - pz * 2) / 10, y = .082;
  for (const [c, r] of tiles) {
    const x0 = -w / 2 + px + c * tw + .04, x1 = x0 + tw - .08, z0 = -d / 2 + pz + r * td + .04, z1 = z0 + td - .08;
    v.push(x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0);
  }
  segs(v, lineMat(0xff5a1f, 1.8, .95), die);
  // interposer routing grid
  const gv = [], s = 3.7, yy = .061;
  for (let a = -s; a <= s + 1e-6; a += .37) gv.push(a, yy, -s, a, yy, s, -s, yy, a, s, yy, a);
  segs(gv, lineMat(0xe9e7e0, 1, .2), interposer);
  // solder balls and capacitors, as wire meshes that share the solid ones' positions
  const bw = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.1, 0), meshWire(0xe9e7e0, 1, .22), balls.count);
  bw.instanceMatrix = balls.instanceMatrix; substrate.add(bw);
  const cw = new THREE.InstancedMesh(caps.geometry, meshWire(0xe9e7e0, 1, .5), caps.count);
  cw.instanceMatrix = caps.instanceMatrix; substrate.add(cw);
}

/* ---------------- floor, lights, embers ---------------- */
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: .32, metalness: .6 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -.14; floor.receiveShadow = true; scene.add(floor);
// A measuring grid on the floor, only on the wireframe side.
const grid = new THREE.GridHelper(64, 64, 0xe9e7e0, 0xe9e7e0); grid.position.y = -.13;
Object.assign(grid.material, { transparent: true, opacity: .09, depthWrite: false, toneMapped: false, clippingPlanes: [wireClip] });
scene.add(grid);
// Blue light pooled on the floor under the chip.
const pool = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  map: tex(256, 256, g => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "rgba(255,110,50,.42)"); r.addColorStop(.35, "rgba(255,90,31,.14)"); r.addColorStop(1, "rgba(255,90,31,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); }) }));
pool.rotation.x = -Math.PI / 2; pool.position.y = -.12; scene.add(pool);

const key = new THREE.DirectionalLight(0xfffaf2, 2.4);
key.position.set(-9, 16, 7); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -.0004;
Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
scene.add(key);
const rim = new THREE.DirectionalLight(0xffffff, 1.6); rim.position.set(10, 6, -12); scene.add(rim);
const fill = new THREE.HemisphereLight(0x3a3a3a, 0x050505, .7); scene.add(fill);
// An ember glow behind the chip.
const halo = new THREE.PointLight(0xff5a1f, 40, 34, 1.6); halo.position.set(-6, 2.5, -11); scene.add(halo);

const N = 140, pos = new Float32Array(N * 3), speed = new Float32Array(N);
for (let i = 0; i < N; i++) { pos[i * 3] = rnd(-12, 12); pos[i * 3 + 1] = rnd(0, 14); pos[i * 3 + 2] = rnd(-12, 12); speed[i] = rnd(.003, .011); }
const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
const sprite = tex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,236,220,1)"); r.addColorStop(.25, "rgba(255,120,60,.8)"); r.addColorStop(1, "rgba(255,90,31,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ map: sprite, size: .1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 }));
scene.add(sparks);

/* ---------------- post processing ---------------- */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .55, .55, .82); composer.addPass(bloom);
const bokeh = new BokehPass(scene, camera, { focus: 16, aperture: .0016, maxblur: .006 }); composer.addPass(bokeh);
composer.addPass(new OutputPass());

/* ---------------- labels ---------------- */
const labels = [...document.querySelectorAll("#labels [data-part]")];
const anchors = {
  lid: () => new THREE.Vector3(3.6, lid.position.y + .17, -3.6),
  hbm: () => new THREE.Vector3(2.6, top.position.y + .6, -1.95),
  die: () => new THREE.Vector3(-1.35, top.position.y + .16, -1.2),
  interposer: () => new THREE.Vector3(3.4, interposer.position.y + .06, -3.4),
  substrate: () => new THREE.Vector3(4.6, .3, -4.6),
};
const svg = document.getElementById("leaders");
const lines = labels.map(() => { const l = document.createElementNS("http://www.w3.org/2000/svg", "path"); svg.appendChild(l); return l; });

/* ---------------- motion ---------------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const shots = [
  { p: 0,   pos: V(14.6, 8.4, 17.5),   at: V(0, .6, 0) },
  { p: .5,  pos: V(14, 10.5, 13.5),  at: V(0, 3.2, 0) },
  { p: .78, pos: V(10.5, 7.8, 9.5),  at: V(.9, 3.5, 0) },
  { p: 1,   pos: V(9.4, 7.4, 8.2),   at: V(1.2, 3.6, 0) },
];
const camPos = new THREE.Vector3(), camAt = new THREE.Vector3(), tmp = new THREE.Vector3();
let target = 0, prog = 0, mx = 0, my = 0, tmx = 0, tmy = 0, W = 1, H = 1, visible = true;

function progress() {
  const r = hero.getBoundingClientRect(), run = hero.offsetHeight - innerHeight;
  return run > 0 ? clamp(-r.top / run) : 0;
}
function shotAt(p) {
  let i = 0; while (i < shots.length - 2 && p > shots[i + 1].p) i++;
  const a = shots[i], b = shots[i + 1], t = smooth(a.p, b.p, p);
  camPos.lerpVectors(a.pos, b.pos, t); camAt.lerpVectors(a.at, b.at, t);
}
function resize() {
  W = canvas.clientWidth; H = canvas.clientHeight;
  renderer.setSize(W, H, false); composer.setSize(W, H); bloom.setSize(W, H);
  camera.aspect = W / H; camera.fov = W / H < 1 ? 44 : 30; camera.updateProjectionMatrix();
  // Phones get a brighter, wider glow: the chip is small there, so it needs more light to read.
  const ph = W / H < 1;
  bloom.strength = ph ? 1.05 : .6; bloom.radius = ph ? .7 : .55;
  halo.intensity = ph ? 90 : 16; rim.intensity = ph ? 3.4 : 1.6; key.intensity = ph ? 3.4 : 2.4;
  renderer.toneMappingExposure = ph ? 1.35 : 1.0;
  pool.material.opacity = ph ? .75 : .4;
}
addEventListener("resize", resize);
addEventListener("scroll", () => { target = progress(); }, { passive: true });
const fine = matchMedia("(pointer: fine)").matches;
if (fine && !reduce) addEventListener("pointermove", e => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; });

/* view: solid, scan or wire */
const scanEl = document.getElementById("scan");
const viewBtns = [...document.querySelectorAll(".view button")];
let mode = "scan", cut = .5, px = .5, pointerOn = false;
const setMode = m => { mode = m; viewBtns.forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === m)); };
viewBtns.forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
const stage = canvas.parentElement;
if (fine) {
  stage.addEventListener("pointermove", e => { px = e.clientX / innerWidth; pointerOn = true; });
  stage.addEventListener("pointerleave", () => { pointerOn = false; });
}
const p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), p3 = new THREE.Vector3();
function placeCut(c) {
  const x = c * 2 - 1;
  p1.set(x, -1, .5).unproject(camera); p2.set(x, 1, .5).unproject(camera); p3.set(x + .2, 0, .5).unproject(camera);
  solidClip.setFromCoplanarPoints(camera.position, p1, p2);
  if (solidClip.distanceToPoint(p3) < 0) solidClip.negate();
  wireClip.copy(solidClip).negate();
}
new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(hero);

const t0 = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (!visible) return;
  const t = (now - t0) / 1000;
  prog = reduce ? target : lerp(prog, target, .085);
  mx = lerp(mx, tmx, .05); my = lerp(my, tmy, .05);
  const p = prog;

  // Pull the layers apart.
  const e = smooth(.1, .5, p), intro = reduce ? 1 : smooth(0, 1.6, t);
  const lift = e * .94 + (1 - e) * .0;
  interposer.position.y = .36 + lift * 1.7;
  top.position.y = .42 + lift * 3.4;
  const gap = .008 + e * .05;
  stacks.forEach(g => g.children.forEach((s, i) => { s.position.y = .031 + i * (.062 + gap); }));
  lid.position.y = 1.2 + lift * 5.6 + (1 - intro) * .6 + smooth(.58, .74, p) * 9;
  lid.rotation.set(-e * .05, Math.PI / 2, e * .06);

  // The die wakes up as the lid comes off.
  const pulse = reduce ? 1 : .85 + .15 * Math.sin(t * 2.2);
  dieMat.emissiveIntensity = smooth(.12, .45, p) * 2.2 * pulse;
  ember.intensity = smooth(.12, .45, p) * 28 * pulse;

  // Memory stacks fill with a conversation, then Text Memory shrinks it about 14 times.
  const fillIn = smooth(.62, .8, p), shrink = smooth(.86, .97, p);
  const total = sliceMats.length, lit = total * fillIn * lerp(1, 1 / 14, shrink);
  const order = [];
  for (let i = 0; i < SLICES; i++) for (let s = 0; s < 4; s++) order.push(s * SLICES + i);
  order.forEach((idx, k) => { const f = clamp(lit - k); sliceMats[idx].emissiveIntensity = f * 1.6; hbmWire[idx].color.copy(HB).lerp(HOT, f); });

  // Camera.
  shotAt(p);
  const orbit = reduce ? 0 : Math.sin(t * .12) * .6;
  tmp.set(orbit + mx * 2.2, -my * 1.4, -orbit * .4);
  camera.position.copy(camPos).add(tmp);
  if (W / H < 1) camera.position.sub(camAt).multiplyScalar(1.25 + .14 * (1 - smooth(.04, .3, p))).add(camAt);
  camera.lookAt(camAt);
  // While the headline is up, lift the chip above it.
  const side = (1 - smooth(.04, .3, p)) * (W / H < 1 ? 0 : 1);
  camera.setViewOffset(W, H, -W * .2 * side, H * (W / H < 1 ? .1 : .04) * (1 - smooth(.04, .3, p)), W, H);
  camera.updateMatrixWorld();
  bokeh.uniforms.focus.value = camera.position.distanceTo(camAt);

  // The scan line: follows the pointer, or sweeps slowly by itself.
  const goal = mode === "solid" ? -.06 : mode === "wire" ? 1.06 : pointerOn ? px : (reduce || poster ? (W / H < 1 ? .5 : .68) : (W / H < 1 ? .5 : .68) + .14 * Math.sin(t * .42));
  cut = reduce || poster ? goal : lerp(cut, goal, pointerOn && mode === "scan" ? .14 : .05);
  placeCut(cut);
  const onScreen = cut > .005 && cut < .995;
  scanEl.style.transform = `translateX(${cut * W}px)`;
  scanEl.style.opacity = onScreen ? 1 : 0;

  // Embers drift up.
  if (!reduce) {
    const a = sparkGeo.attributes.position.array;
    for (let i = 0; i < N; i++) { a[i * 3 + 1] += speed[i]; a[i * 3] += Math.sin(t + i) * .003; if (a[i * 3 + 1] > 14) a[i * 3 + 1] = 0; }
    sparkGeo.attributes.position.needsUpdate = true;
  }

  // Story beats and labels.
  hero.style.setProperty("--b1", 1 - smooth(.05, .16, p));
  hero.style.setProperty("--b2", smooth(.22, .32, p) * (1 - smooth(.52, .6, p)));
  hero.style.setProperty("--b3", smooth(.64, .74, p));
  hero.style.setProperty("--b4", smooth(.88, .96, p));
  // Callouts: labels in a column on the right, each with a leader line to its part.
  const showLabels = smooth(.28, .38, p) * (1 - smooth(.56, .64, p));
  svg.style.opacity = showLabels;
  if (showLabels > 0) {
    camera.updateMatrixWorld();
    const pts = labels.map(el => { tmp.copy(anchors[el.dataset.part]()).project(camera); return { el, x: (tmp.x * .5 + .5) * W, y: (-tmp.y * .5 + .5) * H }; });
    const colX = W < 720 ? W - 150 : Math.min(W - 300, Math.max(...pts.map(q => q.x)) + 110);
    const order = [...pts].sort((a, b) => a.y - b.y), gapY = W < 720 ? 34 : 52;
    let last = -1e9;
    for (const q of order) { q.ly = Math.max(q.y, last + gapY); last = q.ly; }
    pts.forEach((q, i) => {
      q.el.style.transform = `translate(${colX}px, ${q.ly}px)`;
      q.el.style.opacity = showLabels;
      lines[i].setAttribute("d", `M${q.x} ${q.y} L${colX - 40} ${q.ly} L${colX - 8} ${q.ly}`);
    });
  } else labels.forEach(el => { el.style.opacity = 0; });

  composer.render();
}
resize(); target = prog = progress();
requestAnimationFrame(frame);
hero.classList.add("gl-ready");
