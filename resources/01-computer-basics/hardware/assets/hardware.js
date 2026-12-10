/*
 * 计算机硬件 · 3D 实验室 —— 课件交互
 *
 * 来源：cmd.goodstudy.fun/hardware/app.js（存档 .cache/originals/hardware/app.js）。
 * 相对原站只做四件事，三维逻辑与文案一字未改：
 *   1. three 的裸模块名 `'three'` 改成相对路径（原站靠 import map，那是 Chrome 89+）
 *   2. 顶层 await 收进 async 函数（Chrome 80 不支持 top-level await）
 *   3. 自绘 <symbol> 图标换成 <i data-lucide>，插入后重跑 CoursewareKit.renderIcons()
 *   4. 跟随宿主昼夜主题调整曝光与环境光强度（画布底色由 hardware.css 的令牌决定）
 */
import * as THREE from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { PARTS } from './parts.js';

const $ = id => document.getElementById(id);

/* 图标：原站是 19 个自绘 sprite，这里按 docs/03-components.md §20 的映射走 lucide */
const ICON_MAP = {
  board: 'CircuitBoard',
  chip: 'Cpu',
  fan: 'Fan',
  ram: 'MemoryStick',
  gpu: 'CircuitBoard',
  ssd: 'HardDrive',
  disk: 'HardDrive',
  power: 'Zap',
};
function icon(name, size) {
  const lucide = ICON_MAP[name] || 'CircleCheck';
  return '<i class="cw-icon" data-lucide="' + lucide + '" data-lucide-size="' + (size || 19) + '"></i>';
}
function renderIcons() {
  if (window.CoursewareKit && window.CoursewareKit.renderIcons) window.CoursewareKit.renderIcons();
}

const records = new Map();
let selected = 'board', isolated = false, spread = 1, ready = false, labelsOn = true;
let motion = null, cameraMotion = null, dirty = true;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

PARTS.forEach((p, i) => {
  const button = document.createElement('button');
  button.className = 'part-btn'; button.id = 'part-' + p.id;
  button.innerHTML = '<span class="part-icon">' + icon(p.icon) + '</span>'
    + '<span class="part-copy"><strong>' + p.name + '</strong><small>' + p.short + '</small></span>'
    + '<span class="part-index">' + String(i + 1).padStart(2, '0') + '</span>';
  button.onclick = () => selectPart(p.id);
  $('part-list').append(button);
});

function updateDetail() {
  const p = PARTS.find(p => p.id === selected);
  for (const [id, key] of [['detail-category', 'category'], ['detail-title', 'name'], ['detail-english', 'en'], ['detail-summary', 'summary'], ['connection-tag', 'tag'], ['detail-install', 'install'], ['detail-analogy', 'analogy'], ['model-note', 'note']]) $(id).textContent = p[key];
  $('detail-number').textContent = String(PARTS.indexOf(p) + 1).padStart(2, '0') + ' / 09';
  $('detail-icon').innerHTML = icon(p.icon, 28);
  renderIcons();
  /* Chrome 80 没有 Element.replaceChildren（Chrome 86 才有），先清空再 append */
  const functionsList = $('detail-functions');
  while (functionsList.firstChild) functionsList.removeChild(functionsList.firstChild);
  functionsList.append(...p.functions.map(text => { const li = document.createElement('li'); li.textContent = text; return li; }));
  PARTS.forEach(p => { const b = $('part-' + p.id); b.classList.toggle('active', p.id === selected); b.setAttribute('aria-pressed', String(p.id === selected)); });
}

updateDetail();
renderIcons();

const viewport = $('viewport');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
viewport.prepend(renderer.domElement);
renderer.domElement.setAttribute('aria-label', '计算机硬件三维模型');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, .001, 10);
camera.position.set(.5, .6, .65);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = .09;
controls.minDistance = .015; controls.maxDistance = 3;
controls.addEventListener('change', () => dirty = true);
controls.addEventListener('start', () => cameraMotion = null);

const pmrem = new THREE.PMREMGenerator(renderer);
const room = new RoomEnvironment();
scene.environment = pmrem.fromScene(room, .04).texture;
room.dispose(); pmrem.dispose();
scene.environmentIntensity = .7;

const hemi = new THREE.HemisphereLight(0xd9efff, 0x233748, .8);
scene.add(hemi);
const light = new THREE.DirectionalLight(0xffffff, 1.5);
light.position.set(-.2, .7, .4);
scene.add(light);

const grid = new THREE.GridHelper(1.6, 64, 0x405c65, 0x2c424e);
grid.position.y = -.006; grid.material.transparent = true; grid.material.opacity = .23; scene.add(grid);

const wholeBounds = new THREE.Box3();
const selectionBox = new THREE.Box3Helper(new THREE.Box3(), 0x70e0c8);
selectionBox.material.transparent = true; selectionBox.material.opacity = .45; selectionBox.visible = false; scene.add(selectionBox);

/* ---------- 跟随昼夜主题：只调光照与选中框颜色，材质本身没有硬编码色值 ---------- */
function readToken(name) {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return raw || null;
  } catch (error) {
    return null;
  }
}
function applySceneTheme() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  renderer.toneMappingExposure = dark ? 1.05 : 1.12;
  scene.environmentIntensity = dark ? .7 : 1;
  hemi.color.setHex(dark ? 0xd9efff : 0xffffff);
  hemi.groundColor.setHex(dark ? 0x233748 : 0xd8d4ca);
  hemi.intensity = dark ? .8 : 1;
  light.intensity = dark ? 1.5 : 1.9;
  grid.material.opacity = dark ? .23 : .1;
  /* 选中框颜色取 --accent，昼夜自动跟着令牌走 */
  const accent = readToken('--accent');
  if (accent) selectionBox.material.color.set(accent);
  dirty = true;
}
applySceneTheme();
if (window.MutationObserver) {
  new MutationObserver(applySceneTheme).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
}

function syncUI() {
  $('spread').value = Math.round(spread * 100); $('spread-value').textContent = Math.round(spread * 100) + '%';
  $('view-badge').textContent = isolated ? '单件视图' : spread < .01 ? '装配视图' : spread > .99 ? '拆解视图' : '拆解中';
  $('view-title').textContent = isolated ? PARTS.find(p => p.id === selected).name + ' · 单独查看' : spread < .01 ? '连接起来，协同工作' : '拆开看，理解一台电脑';
  $('back').hidden = !isolated;
  $('inspect').querySelector('span').textContent = isolated ? '返回整体视图' : '单独查看此部件';
  $('model-status').textContent = isolated ? '正在查看独立部件' : '9 / 9 个独立部件';
  $('assemble').setAttribute('aria-pressed', String(!isolated && spread < .01));
  $('explode').setAttribute('aria-pressed', String(!isolated && spread > .99));
}

function applySpread(value) {
  spread = THREE.MathUtils.clamp(value, 0, 1);
  records.forEach(r => r.node.position.copy(r.base).addScaledVector(r.offset, spread));
  scene.updateMatrixWorld(true); syncUI(); dirty = true;
}

function frame(box, instant) {
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const limiting = 2 * Math.atan(Math.tan(fov / 2) * Math.min(1, camera.aspect));
  const distance = Math.min(2.8, Math.max(.025, sphere.radius / Math.sin(limiting / 2) * 1.16));
  const position = sphere.center.clone().add(new THREE.Vector3(.65, .9, 1).normalize().multiplyScalar(distance));
  cameraMotion = { from: camera.position.clone(), to: position, targetFrom: controls.target.clone(), targetTo: sphere.center, start: performance.now(), duration: instant || reduced ? 0 : 550 };
  dirty = true;
}

function currentBounds() { return isolated ? new THREE.Box3().setFromObject(records.get(selected).node) : wholeBounds; }

function selectPart(id) {
  if (!PARTS.some(p => p.id === id)) throw new Error('未知部件');
  selected = id; updateDetail();
  if (!ready) return;
  records.forEach((r, key) => {
    r.node.visible = !isolated || key === selected;
    r.label.classList.toggle('active', key === selected);
  });
  syncUI(); if (isolated) frame(currentBounds()); dirty = true;
}

function showAll(fit) {
  if (!ready) return;
  isolated = false; grid.visible = true; records.forEach(r => r.node.visible = true);
  syncUI(); if (fit !== false) frame(wholeBounds); dirty = true;
}

function inspect() {
  if (!ready) return;
  cancelMotion();
  if (isolated) { showAll(); return; }
  isolated = true; grid.visible = false; selectPart(selected);
}

function cancelMotion() { if (motion) { motion.resolve(); motion = null; } }

function setAssembly(value) {
  if (!ready) return Promise.resolve();
  cancelMotion(); showAll();
  return new Promise(resolve => { motion = { from: spread, to: value, start: performance.now(), duration: reduced ? 0 : 1000, resolve }; });
}

$('assemble').onclick = () => setAssembly(0);
$('explode').onclick = () => setAssembly(1);
$('inspect').onclick = inspect;
$('back').onclick = () => showAll();
$('reset').onclick = () => { if (ready) frame(currentBounds()); };
$('spread').oninput = e => { const value = Number(e.target.value) / 100; cancelMotion(); showAll(false); applySpread(value); };

for (const mode of ['rotate', 'pan']) $(mode).onclick = () => {
  controls.mouseButtons.LEFT = mode === 'pan' ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
  for (const id of ['rotate', 'pan']) { $(id).classList.toggle('active', mode === id); $(id).setAttribute('aria-pressed', String(mode === id)); }
  renderer.domElement.style.cursor = mode === 'pan' ? 'move' : 'grab';
};

function zoom(factor) {
  cameraMotion = null;
  const v = camera.position.clone().sub(controls.target);
  v.setLength(THREE.MathUtils.clamp(v.length() * factor, controls.minDistance, controls.maxDistance));
  camera.position.copy(controls.target).add(v); dirty = true;
}
$('zoom-in').onclick = () => zoom(.8);
$('zoom-out').onclick = () => zoom(1.25);
$('toggle-labels').onclick = () => {
  labelsOn = !labelsOn;
  $('toggle-labels').classList.toggle('active', labelsOn);
  $('toggle-labels').setAttribute('aria-pressed', String(labelsOn));
  dirty = true;
};

document.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !ready) return;
  if (e.key === 'Escape') showAll();
  if (e.key.toLowerCase() === 'r') frame(currentBounds());
});

const raycaster = new THREE.Raycaster();
let pointerStart = null;
renderer.domElement.addEventListener('pointerdown', e => { pointerStart = { x: e.clientX, y: e.clientY, button: e.button }; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!ready || !pointerStart || pointerStart.button !== 0 || Math.hypot(e.clientX - pointerStart.x, e.clientY - pointerStart.y) > 5) return;
  const rect = renderer.domElement.getBoundingClientRect();
  raycaster.setFromCamera(new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1), camera);
  const hits = raycaster.intersectObjects([...records.values()].filter(r => r.node.visible).map(r => r.node), true);
  if (hits.length) { let node = hits[0].object; while (node && !node.userData.partId) node = node.parent; if (node) selectPart(node.userData.partId); }
});

/* Chrome 60 没有 ResizeObserver（64 才有）。_shared/polyfill-chrome60.js 会补上，
   但那层垫片只在 Chrome 60 生效；这里再守一道，避免垫片未加载时整段脚本在这里中断。 */
if (typeof ResizeObserver === 'function') {
  new ResizeObserver(() => {
    const w = viewport.clientWidth, h = viewport.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (ready) frame(currentBounds(), true);
    dirty = true;
  }).observe(viewport);
}

const projected = new THREE.Vector3();
const box = new THREE.Box3();
function updateLabels() {
  const placed = []; const w = viewport.clientWidth, h = viewport.clientHeight;
  records.forEach(r => {
    r.label.hidden = !labelsOn || !r.node.visible;
    if (r.label.hidden) return;
    box.setFromObject(r.node); box.getCenter(projected); projected.y = box.max.y + .005; projected.project(camera);
    if (projected.z > 1 || projected.z < -1) { r.label.hidden = true; return; }
    const width = r.label.offsetWidth || 90, height = r.label.offsetHeight || 28;
    let x = THREE.MathUtils.clamp((projected.x + 1) * w / 2 - width / 2, 8, w - width - 8);
    let y = THREE.MathUtils.clamp((1 - projected.y) * h / 2 - height, 8, h - height - 72);
    for (let attempt = 0; attempt < 12 && placed.some(p => Math.abs(p.x - x) < (p.width + width) / 2 && Math.abs(p.y - y) < height + 3); attempt++) y += height + 4;
    if (y > h - height - 68) y = Math.max(8, (1 - projected.y) * h / 2 - height * 2);
    placed.push({ x, y, width }); r.label.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  });
  selectionBox.visible = ready && !isolated;
  if (selectionBox.visible) selectionBox.box.setFromObject(records.get(selected).node);
}

function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  if (motion) {
    const t = motion.duration ? Math.min(1, (now - motion.start) / motion.duration) : 1;
    applySpread(THREE.MathUtils.lerp(motion.from, motion.to, t * t * (3 - 2 * t)));
    if (t === 1) { const done = motion.resolve; motion = null; done(); }
  }
  if (cameraMotion) {
    const m = cameraMotion, t = m.duration ? Math.min(1, (now - m.start) / m.duration) : 1, k = t * t * (3 - 2 * t);
    camera.position.lerpVectors(m.from, m.to, k);
    controls.target.lerpVectors(m.targetFrom, m.targetTo, k);
    dirty = true;
    if (t === 1) cameraMotion = null;
  }
  if (controls.update()) dirty = true;
  if (dirty) { if (ready) updateLabels(); renderer.render(scene, camera); dirty = false; }
}
requestAnimationFrame(tick);

window.showStartupError = function () {
  const title = $('load-title');
  const message = $('load-message');
  if (title) title.textContent = '三维视图暂时无法加载';
  if (message) {
    message.textContent = location.protocol === 'file:'
      ? '请通过本地 HTTP 服务访问此页面，不能直接双击打开 HTML。'
      : '请确认浏览器支持 WebGL 2，并检查页面目录中的模型与脚本文件是否完整。';
  }
  const retry = $('retry');
  if (retry) retry.hidden = false;
  const loading = $('loading');
  if (loading) loading.classList.add('failed');
};
$('retry').onclick = function () { location.reload(); };

async function loadModel() {
  const gltf = await new GLTFLoader().loadAsync('assets/computer.glb', e => {
    if (e.total) $('load-bar').style.width = Math.round(e.loaded / e.total * 90) + '%';
  });
  scene.add(gltf.scene);
  PARTS.forEach(p => {
    const node = gltf.scene.getObjectByName(p.node);
    if (!node) throw new Error('缺少模型 ' + p.node);
    node.userData.partId = p.id;
    const label = document.createElement('button');
    label.className = 'model-label';
    label.textContent = p.name;
    label.setAttribute('aria-label', '选择' + p.name);
    label.onclick = () => selectPart(p.id);
    $('labels').append(label);
    records.set(p.id, { node, base: node.position.clone(), offset: new THREE.Vector3(...p.offset), label });
  });
  applySpread(0);
  records.forEach(r => wholeBounds.union(new THREE.Box3().setFromObject(r.node)));
  applySpread(1);
  records.forEach(r => wholeBounds.union(new THREE.Box3().setFromObject(r.node)));
  ready = true;
  selectPart('board');
  frame(wholeBounds, true);
  $('loading').hidden = true;
  document.querySelectorAll('[data-needs-model]').forEach(el => el.disabled = false);
}

loadModel().catch(error => {
  console.error(error);
  window.showStartupError();
});

/* 与集成工具/自动化共用同一组公开动作 */
window.hardwareLab = {
  getState: () => ({
    ready, selected, isolated, spread, labelsOn,
    visibleParts: [...records].filter(([, r]) => r.node.visible).map(([id]) => id),
    positions: Object.fromEntries([...records].map(([id, r]) => [id, r.node.position.toArray()])),
    camera: camera.position.toArray(),
    target: controls.target.toArray(),
    mode: controls.mouseButtons.LEFT === THREE.MOUSE.PAN ? 'pan' : 'rotate',
  }),
  selectPart, setAssembly, inspect, showAll, reset: () => ready && frame(currentBounds()),
};
