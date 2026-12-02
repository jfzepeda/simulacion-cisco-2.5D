import { BlurFilter, Container, Graphics, Text } from 'pixi.js';
import { P, box, groundShadow, mix, quadX, quadY, quadZ, ramp, shade } from './iso.js';

export const INK = 0x1b2440;
export const RED = 0xe5352b;
export const GREEN = 0x22b35e;
export const FONT = '"DM Sans", system-ui, sans-serif';
export const MONO = '"JetBrains Mono", ui-monospace, monospace';

export function text(str, { size = 13, color = INK, weight = '700', font = FONT, align = 'center', wrap = 0 } = {}) {
  return new Text({
    text: str,
    style: {
      fontFamily: font,
      fontSize: size,
      fill: color,
      fontWeight: weight,
      align,
      wordWrap: wrap > 0,
      wordWrapWidth: wrap,
      lineHeight: Math.round(size * 1.32),
    },
  });
}

/* ------------------------------------------------------------------ íconos */

// Dibuja un ícono centrado en (0,0) dentro de un cuadro de lado s.
export function drawIcon(g, name, s, color) {
  const h = s / 2;
  const line = { width: Math.max(2, s * 0.13), color, cap: 'round', join: 'round' };
  switch (name) {
    case 'check':
      g.moveTo(-h * 0.6, 0).lineTo(-h * 0.15, h * 0.45).lineTo(h * 0.65, -h * 0.5).stroke(line);
      break;
    case 'cross':
      g.moveTo(-h * 0.5, -h * 0.5).lineTo(h * 0.5, h * 0.5).moveTo(h * 0.5, -h * 0.5).lineTo(-h * 0.5, h * 0.5).stroke(line);
      break;
    case 'skull':
      g.circle(0, -h * 0.12, h * 0.62).fill(color);
      g.roundRect(-h * 0.36, h * 0.25, h * 0.72, h * 0.45, h * 0.12).fill(color);
      g.circle(-h * 0.24, -h * 0.12, h * 0.17).fill({ color: 0x000000, alpha: 0.75 });
      g.circle(h * 0.24, -h * 0.12, h * 0.17).fill({ color: 0x000000, alpha: 0.75 });
      g.poly([0, h * 0.06, -h * 0.08, h * 0.2, h * 0.08, h * 0.2]).fill({ color: 0x000000, alpha: 0.75 });
      g.rect(-h * 0.13, h * 0.42, h * 0.07, h * 0.24).fill({ color: 0x000000, alpha: 0.6 });
      g.rect(h * 0.06, h * 0.42, h * 0.07, h * 0.24).fill({ color: 0x000000, alpha: 0.6 });
      break;
    case 'shield':
      g.moveTo(0, -h * 0.85)
        .lineTo(h * 0.72, -h * 0.55)
        .bezierCurveTo(h * 0.72, h * 0.2, h * 0.4, h * 0.65, 0, h * 0.9)
        .bezierCurveTo(-h * 0.4, h * 0.65, -h * 0.72, h * 0.2, -h * 0.72, -h * 0.55)
        .closePath()
        .fill(color);
      break;
    case 'lock':
      g.roundRect(-h * 0.6, -h * 0.1, h * 1.2, h * 0.95, h * 0.18).fill(color);
      g.arc(0, -h * 0.12, h * 0.38, Math.PI, 0).stroke({ ...line, width: s * 0.12 });
      break;
    case 'eye':
      g.moveTo(-h * 0.85, 0).quadraticCurveTo(0, -h * 0.8, h * 0.85, 0).quadraticCurveTo(0, h * 0.8, -h * 0.85, 0).fill(color);
      g.circle(0, 0, h * 0.3).fill(0xffffff);
      g.circle(0, 0, h * 0.15).fill(color);
      break;
    case 'warn':
      g.poly([0, -h * 0.85, h * 0.9, h * 0.7, -h * 0.9, h * 0.7]).fill(color);
      g.rect(-h * 0.08, -h * 0.35, h * 0.16, h * 0.6).fill(0xffffff);
      g.circle(0, h * 0.45, h * 0.1).fill(0xffffff);
      break;
    case 'target':
      g.circle(0, 0, h * 0.8).stroke(line);
      g.circle(0, 0, h * 0.4).stroke(line);
      g.moveTo(0, -h).lineTo(0, -h * 0.55).moveTo(0, h).lineTo(0, h * 0.55);
      g.moveTo(-h, 0).lineTo(-h * 0.55, 0).moveTo(h, 0).lineTo(h * 0.55, 0).stroke(line);
      g.circle(0, 0, h * 0.12).fill(color);
      break;
    case 'bolt':
      g.poly([h * 0.15, -h * 0.9, -h * 0.55, h * 0.12, -h * 0.02, h * 0.12, -h * 0.2, h * 0.9, h * 0.6, -h * 0.15, h * 0.05, -h * 0.15]).fill(color);
      break;
    case 'flame':
      g.moveTo(0, -h * 0.9)
        .bezierCurveTo(h * 0.25, -h * 0.4, h * 0.75, -h * 0.15, h * 0.6, h * 0.35)
        .bezierCurveTo(h * 0.45, h * 0.85, -h * 0.45, h * 0.85, -h * 0.6, h * 0.35)
        .bezierCurveTo(-h * 0.7, 0, -h * 0.3, -h * 0.2, -h * 0.25, -h * 0.55)
        .bezierCurveTo(-h * 0.05, -h * 0.35, 0, -h * 0.6, 0, -h * 0.9)
        .closePath()
        .fill(color);
      break;
    case 'globe':
      g.circle(0, 0, h * 0.8).stroke(line);
      g.ellipse(0, 0, h * 0.35, h * 0.8).stroke({ ...line, width: line.width * 0.7 });
      g.moveTo(-h * 0.8, 0).lineTo(h * 0.8, 0).stroke({ ...line, width: line.width * 0.7 });
      break;
    case 'link':
      g.roundRect(-h * 0.85, -h * 0.32, h * 1.0, h * 0.64, h * 0.32).stroke(line);
      g.roundRect(-h * 0.15, -h * 0.32, h * 1.0, h * 0.64, h * 0.32).stroke(line);
      break;
    case 'db':
      g.ellipse(0, -h * 0.55, h * 0.68, h * 0.24).stroke(line);
      g.moveTo(-h * 0.68, -h * 0.55).lineTo(-h * 0.68, h * 0.55).quadraticCurveTo(0, h * 1.0, h * 0.68, h * 0.55).lineTo(h * 0.68, -h * 0.55);
      g.moveTo(-h * 0.68, 0).quadraticCurveTo(0, h * 0.45, h * 0.68, 0).stroke(line);
      break;
    case 'bug':
      g.ellipse(0, h * 0.12, h * 0.42, h * 0.58).fill(color);
      g.circle(0, -h * 0.5, h * 0.26).fill(color);
      for (const y of [-0.1, 0.18, 0.46]) {
        g.moveTo(-h * 0.4, h * y).lineTo(-h * 0.82, h * (y - 0.12));
        g.moveTo(h * 0.4, h * y).lineTo(h * 0.82, h * (y - 0.12));
      }
      g.stroke({ ...line, width: line.width * 0.7 });
      break;
    default:
      g.circle(0, 0, h * 0.5).fill(color);
  }
  return g;
}

// Círculo de color con un ícono blanco dentro.
export function badge(name, bg, s = 28) {
  const c = new Container();
  const g = new Graphics();
  g.circle(0, 2, s / 2).fill({ color: 0x000000, alpha: 0.18 });
  g.circle(0, 0, s / 2).fill(bg);
  g.circle(0, 0, s / 2).stroke({ width: 2, color: 0xffffff, alpha: 0.9 });
  drawIcon(g, name, s * 0.58, 0xffffff);
  c.addChild(g);
  return c;
}

// Etiqueta tipo píldora (nombre + detalle) para poner bajo un equipo.
export function tag(title, sub, color = INK) {
  const c = new Container();
  const t1 = text(title, { size: 13, color, weight: '800' });
  const t2 = sub ? text(sub, { size: 11, color: 0x5b6785, weight: '600', font: MONO }) : null;
  const w = Math.max(t1.width, t2 ? t2.width : 0) + 20;
  const h = t2 ? 38 : 24;
  const bg = new Graphics();
  bg.roundRect(-w / 2, 2, w, h, 10).fill({ color: 0x1b2440, alpha: 0.12 });
  bg.roundRect(-w / 2, 0, w, h, 10).fill({ color: 0xffffff, alpha: 0.93 });
  t1.anchor.set(0.5, 0);
  t1.position.set(0, 4);
  c.addChild(bg, t1);
  if (t2) {
    t2.anchor.set(0.5, 0);
    t2.position.set(0, 21);
    c.addChild(t2);
  }
  return c;
}

/* ------------------------------------------------------------------ terreno */

const TILE_A = 0x9fd26a;
const TILE_B = 0x96ca61;
const FLOOR_A = 0xe3e7ee;
const FLOOR_B = 0xd8dde6;

function rnd(i, j) {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Isla flotante de N×M casillas. floors: rectángulos [x0,y0,x1,y1] con piso de concreto.
export function makeIsland(N, M, floors = []) {
  const c = new Container();
  const shadow = new Graphics();
  const mid = P(N / 2, M / 2);
  shadow.ellipse(mid.x, mid.y + 70, (N + M) * 30, (N + M) * 11).fill({ color: 0x25304d, alpha: 0.22 });
  shadow.filters = [new BlurFilter({ strength: 22 })];
  c.addChild(shadow);

  const g = new Graphics();
  const depth = 46;
  // Lados de tierra con capa de pasto y vetas de roca.
  quadY(g, M, 0, N, -depth, 0, 0x9b7653);
  quadX(g, N, 0, M, -depth, 0, 0x7a5a3f);
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < N; i++) {
      const r = rnd(i, k);
      const z = -12 - k * 11 - r * 6;
      quadY(g, M, i + r * 0.4, Math.min(N, i + 0.35 + r * 0.4), z - 4, z, 0x86634a, 0.8);
    }
    for (let j = 0; j < M; j++) {
      const r = rnd(j, k + 7);
      const z = -12 - k * 11 - r * 6;
      quadX(g, N, j + r * 0.5, Math.min(M, j + 0.3 + r * 0.5), z - 3, z, 0x654a33, 0.8);
    }
  }
  quadY(g, M, 0, N, -9, 0, 0x7fb24c);
  quadX(g, N, 0, M, -9, 0, 0x6a9a3e);

  const isFloor = (i, j) => floors.some(([x0, y0, x1, y1]) => i >= x0 && i < x1 && j >= y0 && j < y1);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const floor = isFloor(i, j);
      const base = floor ? ((i + j) % 2 ? FLOOR_A : FLOOR_B) : (i + j) % 2 ? TILE_A : TILE_B;
      quadZ(g, 0, i, i + 1, j, j + 1, mix(base, floor ? 0xffffff : 0xc4e07a, rnd(i, j) * 0.18));
      if (!floor && rnd(j, i) > 0.72) {
        // matitas de pasto
        const p = P(i + 0.3 + rnd(i, j) * 0.4, j + 0.3 + rnd(j, i) * 0.4);
        g.moveTo(p.x - 3, p.y).lineTo(p.x - 1, p.y - 6).moveTo(p.x, p.y).lineTo(p.x + 1, p.y - 7).moveTo(p.x + 3, p.y).lineTo(p.x + 4, p.y - 5);
        g.stroke({ width: 1.5, color: 0x6ea843, cap: 'round' });
      }
    }
  }
  // Borde de los pisos de concreto.
  for (const [x0, y0, x1, y1] of floors) {
    const a = P(x0, y0);
    const b = P(x1, y0);
    const cc = P(x1, y1);
    const d = P(x0, y1);
    g.poly([a.x, a.y, b.x, b.y, cc.x, cc.y, d.x, d.y]).stroke({ width: 3, color: 0xb9c1cf });
  }
  c.addChild(g);
  return c;
}

export function makeTree(gx, gy, s = 1) {
  const c = new Container();
  const p = P(gx, gy);
  c.position.set(p.x, p.y);
  c.zIndex = gx + gy;
  const g = new Graphics();
  groundShadow(g, 0.42 * s, 0.2, 4, 2);
  g.roundRect(-4 * s, -26 * s, 8 * s, 28 * s, 3).fill(0x8a5a3b);
  g.circle(-12 * s, -36 * s, 16 * s).fill(0x4f9e4c);
  g.circle(12 * s, -38 * s, 15 * s).fill(0x479446);
  g.circle(0, -52 * s, 18 * s).fill(0x5bb057);
  g.circle(-5 * s, -57 * s, 8 * s).fill({ color: 0x8fd17a, alpha: 0.7 });
  c.addChild(g);
  return c;
}

export function makeBush(gx, gy) {
  const c = new Container();
  const p = P(gx, gy);
  c.position.set(p.x, p.y);
  c.zIndex = gx + gy;
  const g = new Graphics();
  groundShadow(g, 0.3, 0.18, 2, 2);
  g.circle(-8, -8, 10).fill(0x58a84f);
  g.circle(8, -9, 9).fill(0x4f9c49);
  g.circle(0, -15, 10).fill(0x67b85c);
  g.circle(-3, -18, 3).fill(0xe86a8a);
  g.circle(6, -12, 2.5).fill(0xf2d14b);
  c.addChild(g);
  return c;
}

export function makeRock(gx, gy) {
  const c = new Container();
  const p = P(gx, gy);
  c.position.set(p.x, p.y);
  c.zIndex = gx + gy;
  const g = new Graphics();
  groundShadow(g, 0.22, 0.15);
  box(g, -0.14, -0.1, 0.26, 0.2, 9, 0xa3abb8);
  box(g, 0.02, -0.16, 0.14, 0.14, 6, 0xb6bdc8);
  c.addChild(g);
  return c;
}

// Cable sobre el piso siguiendo puntos de la cuadrícula.
export function drawCable(g, pts, color = 0x3b4356) {
  const w = pts.map(([x, y]) => P(x, y, 1));
  g.moveTo(w[0].x, w[0].y);
  for (const p of w.slice(1)) g.lineTo(p.x, p.y);
  g.stroke({ width: 6, color: shade(color, 0.7), cap: 'round', join: 'round' });
  g.moveTo(w[0].x, w[0].y);
  for (const p of w.slice(1)) g.lineTo(p.x, p.y);
  g.stroke({ width: 3, color, cap: 'round', join: 'round' });
  return w;
}

/* ------------------------------------------------------------------ equipos */

class Device {
  constructor(gx, gy, h) {
    this.gx = gx;
    this.gy = gy;
    this.h = h;
    this.c = new Container();
    const p = P(gx, gy);
    this.c.position.set(p.x, p.y);
    this.c.zIndex = gx + gy;
  }

  at(dz = 0) {
    return { x: this.c.x, y: this.c.y - dz };
  }

  get top() {
    return this.at(this.h);
  }
}

const HEAT = [
  [0, 0x2f4279],
  [0.33, 0xe2b21f],
  [0.6, 0xec7f24],
  [0.85, 0xd9362b],
  [1, 0xbd1a1a],
];

export class Server extends Device {
  constructor(gx, gy, { h = 108, color = HEAT[0][1], ledOn = 0x4dff8f } = {}) {
    super(gx, gy, h + 22);
    this.rackH = h;
    this.color = color;
    this.ledOn = ledOn;
    this.heat = 0;
    this.offline = false;
    this.alarm = new Graphics();
    this.body = new Graphics();
    this.leds = new Graphics();
    this.siren = new Graphics();
    const sh = new Graphics();
    groundShadow(sh, 0.75, 0.22, 4, 3);
    this.c.addChild(sh, this.alarm, this.body, this.leds, this.siren);
    this.draw();
  }

  get base() {
    return this.offline ? 0x3e424c : this.heat > 0 ? ramp(HEAT, this.heat) : this.color;
  }

  draw() {
    const g = this.body.clear();
    const base = this.base;
    const H = this.rackH;
    box(g, -0.46, -0.46, 0.92, 0.92, 9, 0x5a6378);
    box(g, -0.38, -0.38, 0.76, 0.76, H, base, 9);
    const units = 5;
    const uh = (H - 22) / units;
    for (let i = 0; i < units; i++) {
      const z = 9 + 12 + i * uh;
      quadY(g, 0.38, -0.32, 0.32, z + 2, z + uh - 2, shade(base, 0.58));
      for (let k = 0; k < 4; k++) quadY(g, 0.38, 0.0 + k * 0.07, 0.04 + k * 0.07, z + 5, z + uh - 5, shade(base, 0.42));
      quadX(g, 0.38, -0.3, 0.3, z + uh / 2 - 1, z + uh / 2 + 1, shade(base, 0.55));
    }
    quadZ(g, 9 + H, -0.3, 0.3, -0.3, 0.3, shade(base, 1.08));
    this.drawLeds(true);
  }

  drawLeds(on) {
    const g = this.leds.clear();
    if (this.offline) return;
    const H = this.rackH;
    const uh = (H - 22) / 5;
    const col = this.heat < 0.33 ? this.ledOn : this.heat < 0.6 ? 0xffd23f : 0xff4040;
    for (let i = 0; i < 5; i++) {
      const z = 9 + 12 + i * uh + uh / 2;
      for (let k = 0; k < 3; k++) {
        const lit = on ? Math.random() > 0.25 : Math.random() > 0.8;
        quadY(g, 0.381, -0.27 + k * 0.07, -0.23 + k * 0.07, z - 2, z + 2, lit ? col : shade(col, 0.35));
      }
    }
  }

  setHeat(h) {
    this.heat = Math.max(0, Math.min(1, h));
    this.draw();
  }

  // Parpadeo de LEDs más rápido cuanto más caliente.
  idle(d) {
    let acc = 0;
    d.every((dt) => {
      if (this.c.destroyed) return true;
      acc += dt;
      if (acc > 260 - this.heat * 200) {
        acc = 0;
        this.drawLeds(true);
      }
    });
  }

  // Sirena roja encima del rack + halo intermitente en el suelo.
  setAlarm(d, on) {
    this.alarmOn = on;
    if (!on) {
      this.siren.clear();
      this.alarm.clear();
      return;
    }
    const top = 9 + this.rackH;
    let t = 0;
    d.every((dt) => {
      if (!this.alarmOn || this.siren.destroyed) return true;
      t += dt;
      const blink = Math.sin(t / 90) > 0;
      const s = this.siren.clear();
      const p = P(0, 0, top);
      s.ellipse(p.x, p.y, 10, 5).fill(0x30343f);
      s.roundRect(p.x - 7, p.y - 16, 14, 16, 7).fill(blink ? 0xff2d2d : 0x8a1616);
      if (blink) {
        s.circle(p.x, p.y - 9, 26).fill({ color: 0xff3030, alpha: 0.22 });
        s.circle(p.x, p.y - 9, 13).fill({ color: 0xff6060, alpha: 0.35 });
      }
      const a = this.alarm.clear();
      a.ellipse(0, 0, 70 + Math.sin(t / 140) * 8, 35 + Math.sin(t / 140) * 4).fill({ color: 0xff2a2a, alpha: blink ? 0.28 : 0.12 });
    });
  }

  setOffline(v) {
    this.offline = v;
    this.draw();
  }
}

const SCREEN = {
  on: [0x4d9dff, 0xcfe6ff],
  infected: [0xd62f27, 0xffc9c4],
  off: [0x20242f, 0x2d3240],
  error: [0xf1f3f7, 0xd62f27],
  ok: [0x27b463, 0xd3f8e1],
  wait: [0x8f9bb3, 0xe3e8f1],
};

export class PC extends Device {
  constructor(gx, gy, { screen = 'on', desk = 0xc99e74 } = {}) {
    super(gx, gy, 66);
    this.screen = screen;
    this.desk = desk;
    this.glow = new Graphics();
    this.g = new Graphics();
    this.overlay = new Graphics();
    const sh = new Graphics();
    groundShadow(sh, 0.6, 0.18, 3, 3);
    this.c.addChild(sh, this.glow, this.g, this.overlay);
    this.draw();
  }

  draw() {
    const g = this.g.clear();
    const infected = this.screen === 'infected';
    const frame = infected ? 0x7d2228 : 0x2b3142;
    const deskC = infected ? mix(this.desk, 0xd84a3a, 0.45) : this.desk;
    const legs = shade(deskC, 0.6);
    for (const [x, y] of [[-0.4, -0.26], [0.34, -0.26], [-0.4, 0.22], [0.34, 0.22]]) box(g, x, y, 0.06, 0.06, 16, legs, 0, { edge: false });
    box(g, -0.42, -0.28, 0.84, 0.56, 5, deskC, 16);
    // torre
    box(g, 0.2, -0.24, 0.15, 0.3, 30, frame, 21);
    quadY(g, 0.06, 0.23, 0.32, 40, 44, infected ? 0xff5a4a : 0x6fe39a);
    // monitor
    box(g, -0.13, -0.08, 0.06, 0.06, 9, 0x2b3142, 21);
    box(g, -0.36, -0.12, 0.5, 0.07, 32, frame, 28);
    const [sc, ln] = SCREEN[this.screen];
    quadY(g, -0.049, -0.33, 0.11, 31, 57, sc);
    if (this.screen === 'on' || this.screen === 'wait') {
      quadY(g, -0.048, -0.31, 0.09, 52, 55, ln, 0.9);
      for (let i = 0; i < 3; i++) quadY(g, -0.048, -0.29, -0.05 + (i % 2) * 0.1, 35 + i * 5, 37 + i * 5, ln, 0.8);
    } else if (infected) {
      for (let i = 0; i < 4; i++) quadY(g, -0.048, -0.31, -0.12 + (i % 3) * 0.08, 34 + i * 5, 36 + i * 5, ln, 0.9);
    }
    // teclado
    quadZ(g, 21.2, -0.34, 0.06, 0.06, 0.2, infected ? 0xf0c4bf : 0xe7eaf0);
    this.drawOverlay();
  }

  // Íconos sobre la pantalla (calavera, check, error).
  drawOverlay() {
    const o = this.overlay.clear();
    const p = P(-0.11, -0.049, 44);
    if (this.screen === 'infected') drawIcon(o, 'skull', 17, 0xffffff);
    else if (this.screen === 'error') drawIcon(o, 'cross', 14, 0xd62f27);
    else if (this.screen === 'ok') drawIcon(o, 'check', 15, 0xffffff);
    o.position.set(p.x, p.y);
  }

  setScreen(s) {
    this.screen = s;
    this.draw();
  }

  // Halo rojo pulsante bajo el equipo infectado.
  pulseGlow(d, color = 0xff2a2a) {
    let t = Math.random() * 1000;
    this.glowColor = color;
    d.every((dt) => {
      if (this.glow.destroyed) return true;
      t += dt;
      this.glow.clear();
      if (!this.glowColor) return;
      const k = 0.5 + 0.5 * Math.sin(t / 260);
      this.glow.ellipse(0, 0, 66 + k * 8, 33 + k * 4).fill({ color: this.glowColor, alpha: 0.28 + k * 0.17 });
      this.glow.ellipse(0, 0, 66 + k * 8, 33 + k * 4).stroke({ width: 2.5, color: this.glowColor, alpha: 0.75 });
    });
  }
}

export class Router extends Device {
  constructor(gx, gy, { color = 0x2d5b8c } = {}) {
    super(gx, gy, 62);
    const g = new Graphics();
    groundShadow(g, 0.62, 0.2, 3, 3);
    box(g, -0.42, -0.3, 0.84, 0.6, 22, color);
    quadY(g, 0.3, -0.38, 0.38, 6, 9, shade(color, 0.7));
    for (let i = 0; i < 6; i++) quadY(g, 0.301, -0.32 + i * 0.11, -0.27 + i * 0.11, 13, 17, i < 4 ? 0x58ff9a : 0xffd65a);
    for (const [x, y, hh] of [[-0.3, -0.18, 40], [0.0, -0.22, 46], [0.3, -0.18, 40]]) {
      const a = P(x, y, 22);
      const b = P(x, y, 22 + hh);
      g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 4, color: 0x1f2533, cap: 'round' });
      g.circle(b.x, b.y, 3.5).fill(0x1f2533);
    }
    this.c.addChild(g);
  }
}

export class Switch extends Device {
  constructor(gx, gy, { ports = 8, color = 0x30608f } = {}) {
    super(gx, gy, 34);
    this.n = ports;
    this.color = color;
    this.portColors = Array(ports).fill(0x58ff9a);
    this.g = new Graphics();
    this.ledG = new Graphics();
    const sh = new Graphics();
    groundShadow(sh, 0.8, 0.2, 3, 3);
    this.c.addChild(sh, this.g, this.ledG);
    const g = this.g;
    box(g, -0.66, -0.34, 1.32, 0.68, 20, color);
    quadZ(g, 20.1, -0.6, -0.2, -0.28, -0.18, shade(color, 1.4), 0.7);
    this.drawPorts();
  }

  drawPorts() {
    const g = this.ledG.clear();
    const span = 1.16 / this.n;
    for (let i = 0; i < this.n; i++) {
      const x = -0.58 + i * span;
      quadY(g, 0.341, x, x + span * 0.7, 3, 11, 0x141925);
      quadY(g, 0.342, x + span * 0.12, x + span * 0.55, 13, 16.5, this.portColors[i]);
    }
  }

  setPort(i, color) {
    this.portColors[i] = color;
    this.drawPorts();
  }
}

// Persona (cartelito 2D) con pies en (0,0). mood: neutral | happy | sad
export function drawPerson(g, { shirt = 0x3d7bd9, skin = 0xf0c08f, hair = 0x3a2a20, mood = 'neutral', pants = 0x2d3a5c } = {}) {
  g.clear();
  g.ellipse(0, 0, 16, 6).fill({ color: 0x1b2440, alpha: 0.2 });
  g.roundRect(-8, -24, 7, 24, 3).fill(pants);
  g.roundRect(1, -24, 7, 24, 3).fill(shade(pants, 0.85));
  g.roundRect(-12, -48, 24, 28, 9).fill(shirt);
  g.roundRect(-17, -46, 7, 21, 3.5).fill(shade(shirt, 0.8));
  g.roundRect(10, -46, 7, 21, 3.5).fill(shade(shirt, 0.8));
  g.circle(-13.5, -24, 3.5).fill(skin);
  g.circle(13.5, -24, 3.5).fill(skin);
  g.circle(0, -60, 11).fill(skin);
  g.arc(0, -61, 11.5, Math.PI * 1.02, Math.PI * 1.98).fill(hair);
  g.circle(-3.8, -60, 1.5).fill(INK);
  g.circle(3.8, -60, 1.5).fill(INK);
  if (mood === 'happy') g.arc(0, -56.5, 4, 0.15 * Math.PI, 0.85 * Math.PI).stroke({ width: 1.8, color: INK, cap: 'round' });
  else if (mood === 'sad') g.arc(0, -51.5, 4, 1.2 * Math.PI, 1.8 * Math.PI).stroke({ width: 1.8, color: INK, cap: 'round' });
  else g.moveTo(-3, -55).lineTo(3, -55).stroke({ width: 1.8, color: INK, cap: 'round' });
  return g;
}

// Usuario legítimo: persona de pie junto a su computadora.
export class User extends Device {
  constructor(gx, gy, opts = {}) {
    super(gx, gy, 76);
    this.opts = opts;
    this.pc = new PC(0, 0, { screen: 'on', desk: opts.desk ?? 0xd2b48c });
    this.pc.c.position.set(0, 0);
    this.person = new Graphics();
    const pp = P(0.66, -0.12);
    this.person.position.set(pp.x, pp.y);
    this.c.addChild(this.pc.c, this.person);
    this.setMood('neutral');
  }

  setMood(mood) {
    drawPerson(this.person, { ...this.opts, mood });
  }

  setScreen(s) {
    this.pc.setScreen(s);
  }
}

// Atacante: encapuchado detrás de su escritorio con laptop.
export class Hacker extends Device {
  constructor(gx, gy) {
    super(gx, gy, 92);
    this.glow = new Graphics();
    this.fig = new Graphics();
    this.desk = new Graphics();
    const sh = new Graphics();
    groundShadow(sh, 0.62, 0.22, 3, 3);
    this.c.addChild(sh, this.glow, this.fig, this.desk);
    const fp = P(-0.02, -0.42);
    this.fig.position.set(fp.x, fp.y);
    this.drawFigure(0);

    const g = this.desk;
    for (const [x, y] of [[-0.4, -0.24], [0.34, -0.24], [-0.4, 0.2], [0.34, 0.2]]) box(g, x, y, 0.06, 0.06, 18, 0x231f2e, 0, { edge: false });
    box(g, -0.42, -0.26, 0.84, 0.52, 5, 0x3b3350, 18);
    // laptop: base y tapa vista por detrás, con sticker de calavera
    box(g, -0.24, -0.22, 0.42, 0.24, 3, 0x4a4f60, 23);
    box(g, -0.24, 0.02, 0.42, 0.035, 28, 0x2b2f3b, 25);
    const s = P(-0.03, 0.056, 40);
    const st = new Graphics();
    st.circle(0, 0, 8).fill(0xe5352b);
    drawIcon(st, 'skull', 11, 0xffffff);
    st.position.set(s.x, s.y);
    // taza
    box(g, 0.24, -0.04, 0.08, 0.08, 9, 0xe5352b, 23);
    this.c.addChild(st);
  }

  drawFigure(t) {
    const g = this.fig.clear();
    const bob = Math.sin(t / 120) * 1.2;
    g.roundRect(-8, -24, 7, 24, 3).fill(0x1c1e26);
    g.roundRect(1, -24, 7, 24, 3).fill(0x16181f);
    g.roundRect(-14, -50, 28, 30, 10).fill(0x2a2d3a);
    g.moveTo(-6, -32).lineTo(6, -32).stroke({ width: 2, color: 0x3c4152 });
    // brazos tecleando
    g.roundRect(-18, -46 + bob, 8, 20, 4).fill(0x232632);
    g.roundRect(10, -46 - bob, 8, 20, 4).fill(0x232632);
    // capucha
    g.roundRect(-14, -78, 28, 32, 13).fill(0x2a2d3a);
    g.ellipse(0, -61, 8.5, 10).fill(0x0c0e13);
    g.circle(-3.4, -62, 1.9).fill(0xff3b3b);
    g.circle(3.4, -62, 1.9).fill(0xff3b3b);
    g.circle(-3.4, -62, 4).fill({ color: 0xff3b3b, alpha: 0.25 });
    g.circle(3.4, -62, 4).fill({ color: 0xff3b3b, alpha: 0.25 });
  }

  idle(d) {
    d.every((dt, time) => {
      if (this.fig.destroyed) return true;
      this.drawFigure(time);
      const k = 0.5 + 0.5 * Math.sin(time / 400);
      this.glow.clear().ellipse(0, 0, 62 + k * 6, 31 + k * 3).fill({ color: 0xe5352b, alpha: 0.12 + k * 0.08 });
    });
  }
}

// Nube flotante (Internet o proveedor cloud).
export class Cloud extends Device {
  constructor(gx, gy, { z = 150, color = 0xffffff, under = 0xc9d4e8, icon = 'globe', iconColor = 0x3d7bd9 } = {}) {
    super(gx, gy, z + 30);
    this.z = z;
    const sh = new Graphics();
    groundShadow(sh, 0.7, 0.1);
    this.float = new Container();
    const g = new Graphics();
    for (const [dx, dy, r] of [[-30, 4, 22], [30, 4, 22], [0, -12, 29], [0, 8, 24]]) g.circle(dx, dy + 5, r).fill(under);
    for (const [dx, dy, r] of [[-30, 0, 22], [30, 0, 22], [0, -14, 29], [0, 4, 24]]) g.circle(dx, dy, r).fill(color);
    g.circle(-10, -22, 9).fill({ color: 0xffffff, alpha: 0.35 });
    drawIcon(g, icon, 26, iconColor);
    this.float.addChild(g);
    this.float.y = -z;
    this.c.addChild(sh, this.float);
  }

  idle(d) {
    const ph = Math.random() * 6;
    d.every((dt, t) => {
      if (this.float.destroyed) return true;
      this.float.y = -this.z + Math.sin(t / 700 + ph) * 5;
    });
  }

  get top() {
    return { x: this.c.x, y: this.c.y - this.z - 40 };
  }

  get center() {
    return { x: this.c.x, y: this.c.y - this.z };
  }
}

// Muro de firewall a lo largo del eje y (plano x = cte), con ladrillos.
export class Firewall extends Device {
  constructor(gx, gy, len, { h = 56 } = {}) {
    super(gx, gy, h);
    const g = new Graphics();
    const y0 = -len / 2;
    box(g, -0.12, y0, 0.24, len, h, 0xb6512f);
    const rows = Math.floor(h / 9);
    for (let r = 0; r < rows; r++) {
      const z = r * 9;
      quadX(g, 0.12, y0, y0 + len, z, z + 1.2, 0xe9b59b, 0.75);
      const off = r % 2 ? 0.17 : 0;
      for (let y = y0 + off; y < y0 + len; y += 0.34) quadX(g, 0.12, y, y + 0.025, z, z + 9, 0xe9b59b, 0.6);
    }
    quadY(g, -y0, -0.12, 0.12, 0, h, 0x9c4426);
    const em = new Graphics();
    const p = P(0.13, 0, h * 0.55);
    em.circle(0, 0, 17).fill(0xffffff);
    drawIcon(em, 'flame', 24, 0xf06a1d);
    em.position.set(p.x, p.y);
    this.c.addChild(g, em);
    // los muros tapan la profundidad: que se dibujen después de lo que tienen detrás
    this.c.zIndex = gx + gy + len / 2;
  }
}
