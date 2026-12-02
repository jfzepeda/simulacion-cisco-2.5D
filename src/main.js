import { Application, Container } from 'pixi.js';
import { Director } from './engine/director.js';
import { FX } from './engine/fx.js';
import { logs } from './logs.js';
import { ui } from './ui.js';
import hook from './scenes/hook.js';
import team from './scenes/team.js';
import intro from './scenes/intro.js';
import ddos from './scenes/ddos.js';
import arp from './scenes/arp.js';
import dhcp from './scenes/dhcp.js';
import outro from './scenes/outro.js';

const SCENES = [hook, team, intro, ddos, arp, dhcp, outro];

const ICONS = {
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/>',
};

const viewport = document.getElementById('viewport');
const nav = document.getElementById('attack-nav');
const btnPause = document.getElementById('btn-pause');
const btnRestart = document.getElementById('btn-restart');
const btnAuto = document.getElementById('btn-auto');
const slideEl = document.getElementById('slide');
const narration = document.getElementById('narration');
const chip = document.getElementById('phase-chip');

await Promise.all(['700 16px "DM Sans"', '800 16px "DM Sans"', '500 12px "JetBrains Mono"'].map((f) => document.fonts.load(f))).catch(() => {});

const app = new Application();
await app.init({
  resizeTo: viewport,
  antialias: true,
  backgroundAlpha: 0,
  resolution: Math.min(2, window.devicePixelRatio || 1),
  autoDensity: true,
});
viewport.prepend(app.canvas);
// resizeTo solo escucha a la ventana; el viewport también cambia al ocultar la narración.
new ResizeObserver(() => app.resize()).observe(viewport);

const cam = new Container();
app.stage.addChild(cam);

let scene = null;
let dir = null;
let run = null;
let auto = false;
let advance = null; // resuelve la espera del paso actual (modo paso a paso)

// Paso a paso: antes de cada paso nuevo el guion espera la barra espaciadora (o el botón).
// Al cambiar de escena se suelta `advance` sin llamarlo: el guion viejo se queda colgado, como con HANG.
ui.gate = () =>
  auto
    ? null
    : new Promise((resolve) => {
        advance = () => {
          advance = null;
          ui.hideCta();
          resolve();
        };
        ui.cta('Siguiente paso  →', advance);
      });

// Encuadra los límites de la escena en el área visible (cada cuadro: barato y sigue al resize).
// En las diapositivas el texto ocupa la parte de arriba y la isla se encuadra debajo.
app.ticker.add(() => {
  if (!run) return;
  const { x0, y0, x1, y1 } = scene.bounds;
  const top = slideEl.hidden ? 0 : slideEl.offsetHeight;
  const vw = app.screen.width;
  const vh = app.screen.height - top;
  cam.scale.set(Math.min(vw / (x1 - x0), vh / (y1 - y0)));
  cam.pivot.set((x0 + x1) / 2, (y0 + y1) / 2);
  cam.position.set(vw / 2, top + vh / 2);
});

function makeStage(bounds, d) {
  const zoom = new Container();
  const ground = new Container();
  const world = new Container();
  const labels = new Container();
  const fxLayer = new Container();
  world.sortableChildren = true;
  zoom.addChild(ground, world, labels, fxLayer);
  cam.addChild(zoom);

  // Zoom de cámara: el punto p queda al centro con escala s.
  const cx = (bounds.x0 + bounds.x1) / 2;
  const cy = (bounds.y0 + bounds.y1) / 2;
  const view = { s: 1, x: cx, y: cy };
  const apply = () => {
    zoom.scale.set(view.s);
    zoom.position.set(cx - view.x * view.s, cy - view.y * view.s);
  };
  const focus = async (p, s = 1.6, ms = 1100) => {
    await d.tween(view, { s, x: p.x, y: p.y }, ms);
  };
  const unfocus = (ms = 900) => d.tween(view, { s: 1, x: cx, y: cy }, ms);
  d.every(apply);

  return { zoom, ground, world, labels, fxLayer, focus, unfocus };
}

function load(sc, autostart = false) {
  run?.play.dispose?.(); // diapositivas con React: desmontarlas antes de vaciar #slide
  dir?.dispose();
  advance = null;
  for (const c of cam.removeChildren()) c.destroy({ children: true });
  ui.clearWidgets();
  ui.hideCta();

  scene = sc;
  const slide = sc.kind === 'slide';
  ui.setScene(sc);
  for (const b of nav.children) b.setAttribute('aria-current', String(b.dataset.id === sc.id));
  setPaused(false);
  btnPause.disabled = true;
  slideEl.hidden = !slide;
  slideEl.innerHTML = slide ? sc.html : '';
  narration.hidden = slide;
  chip.hidden = slide;
  btnPause.hidden = slide;
  btnRestart.hidden = slide;
  btnAuto.hidden = slide;

  dir = new Director(app.ticker);
  dir.speed = Number(new URLSearchParams(location.search).get('speed')) || 1;
  const d = dir;
  logs.reset(sc.logs ?? null, () => d.time);
  const st = makeStage(sc.bounds, dir);
  const ctx = { ...st, d: dir, fx: new FX(st.fxLayer, dir), ui, log: logs };
  run = { play: sc.create(ctx) };
  if (slide) return;

  ui.setPhase('attack');
  ui.setSteps(sc.attackSteps);
  ui.idle('Listo para empezar', sc.intro);
  if (autostart) startAttack();
  else ui.cta('▶  Iniciar simulación', startAttack);
}

async function startAttack() {
  const r = run;
  ui.hideCta();
  btnPause.disabled = false;
  await r.play.attack();
  if (r !== run) return;
  ui.cta('Ver cómo se defiende  →', startDefense, 'defense');
}

async function startDefense() {
  const r = run;
  ui.hideCta();
  ui.setPhase('defense');
  ui.setSteps(scene.defenseSteps);
  await r.play.defense();
  if (r !== run) return;
  btnPause.disabled = true;
  ui.cta('↻  Repetir simulación', () => load(scene, true));
}

function setPaused(p) {
  if (dir) dir.paused = p;
  btnPause.textContent = p ? 'Continuar' : 'Pausa';
  btnPause.setAttribute('aria-pressed', String(p));
}

btnPause.addEventListener('click', () => setPaused(!dir.paused));
btnRestart.addEventListener('click', () => load(scene, true));
btnAuto.addEventListener('click', () => {
  auto = !auto;
  btnAuto.setAttribute('aria-pressed', String(auto));
  if (auto) advance?.();
});
// Barra espaciadora = el botón principal de abajo (Iniciar, Siguiente paso, Ver cómo se defiende, Repetir).
addEventListener('keydown', (e) => {
  if (e.code !== 'Space') return;
  e.preventDefault(); // que no active el botón enfocado ni haga scroll
  if (!e.repeat) document.querySelector('#cta button')?.click();
});
addEventListener('keyup', (e) => {
  if (e.code === 'Space') e.preventDefault();
});
// Pantalla completa: el mapa ocupa todo y el resto flota (estilos en `.fs`). Esc también sale.
const btnFs = document.getElementById('btn-fs');
btnFs.addEventListener('click', () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(),
);
document.addEventListener('fullscreenchange', () => {
  const fs = !!document.fullscreenElement;
  document.body.classList.toggle('fs', fs);
  btnFs.setAttribute('aria-pressed', String(fs));
});
// Las tarjetas de la introducción abren su simulación.
slideEl.addEventListener('click', (e) => {
  const id = e.target.closest('[data-go]')?.dataset.go;
  if (id) load(SCENES.find((s) => s.id === id));
});

for (const sc of SCENES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'nav-item';
  b.dataset.id = sc.id;
  b.style.setProperty('--c', sc.color);
  b.innerHTML = `<span class="ico"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[sc.icon]}</svg></span>
    <span><span class="name">${sc.title}</span><span class="sub">${sc.tag}</span></span>`;
  b.addEventListener('click', () => load(sc));
  nav.append(b);
}

load(SCENES[0]);
