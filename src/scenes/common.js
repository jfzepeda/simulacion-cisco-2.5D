import { Container, Graphics } from 'pixi.js';
import { INK, MONO, drawCable, drawIcon, makeBush, makeIsland, makeRock, makeTree, tag, text } from '../engine/art.js';

// Isla + decoración. deco: [['tree'|'bush'|'rock', gx, gy, escala?], ...]
export function setupIsland(ctx, N, M, floors, deco) {
  ctx.ground.addChild(makeIsland(N, M, floors));
  const make = { tree: makeTree, bush: makeBush, rock: makeRock };
  for (const [kind, x, y, s] of deco) ctx.world.addChild(make[kind](x, y, s));
  const cables = new Graphics();
  ctx.ground.addChild(cables);
  return cables;
}

// Etiqueta bajo un equipo; se reemplaza si ya había una.
export function label(ctx, dev, title, sub, color = INK, dy = 30) {
  dev.tagC?.destroy({ children: true });
  const t = tag(title, sub, color);
  t.position.set(dev.c.x, dev.c.y + dy);
  ctx.labels.addChild(t);
  dev.tagC = t;
  return t;
}

export const rev = (pts) => [...pts].reverse();

// Une dos rutas de cable que se encuentran en el switch: a (equipo→switch) + b invertida (switch→equipo).
export const via = (...routes) => routes.flatMap((r, i) => (i === 0 ? r : r.slice(1)));

// Terminal sobre un equipo: escribe, espera `hold` ms y se desvanece (si fade).
export async function term(ctx, dev, lines, { title, color, hold = 1400, dy = 8, fade = true, width } = {}) {
  const p = dev.top;
  const t = ctx.fx.terminal({ x: p.x, y: p.y - dy }, lines, { title, color, width });
  await t.done;
  await ctx.d.wait(hold);
  if (fade) await ctx.fx.fadeOut(t.c, 250);
  return t.c;
}

// Globo sobre un equipo que dura `ms` y luego se va.
export async function say(ctx, dev, str, { ms = 1800, dy = 8, ...opts } = {}) {
  const p = dev.top;
  const b = ctx.fx.bubble({ x: p.x, y: p.y - dy }, str, opts);
  await ctx.d.wait(ms);
  await ctx.fx.fadeOut(b, 220);
}

// Insignia flotante que sube y baja sobre un equipo; devuelve el contenedor.
export function floatBadge(ctx, dev, badgeC, dy = 18) {
  const p = dev.top;
  badgeC.position.set(p.x, p.y - dy);
  ctx.labels.addChild(badgeC);
  ctx.fx.pop(badgeC);
  const ph = Math.random() * 6;
  ctx.d.every((dt, t) => {
    if (badgeC.destroyed) return true;
    badgeC.y = p.y - dy + Math.sin(t / 380 + ph) * 3;
  });
  return badgeC;
}

// Tarjeta de CAPTCHA genérica ("No soy un robot").
export function captchaCard() {
  const c = new Container();
  const g = new Graphics();
  g.roundRect(-62, -18 + 3, 124, 36, 8).fill({ color: 0x000000, alpha: 0.18 });
  g.roundRect(-62, -18, 124, 36, 8).fill(0xffffff);
  g.roundRect(-62, -18, 124, 36, 8).stroke({ width: 1.5, color: 0xd3d9e6 });
  const box = new Graphics();
  box.roundRect(-52, -9, 18, 18, 4).stroke({ width: 2, color: 0x8a94ab });
  const t = text('No soy un robot', { size: 11, color: INK, weight: '700' });
  t.position.set(-28, -8);
  c.addChild(g, box, t);
  c.mark = (ok) => {
    box.clear().roundRect(-52, -9, 18, 18, 4).fill(ok ? 0x22b35e : 0xe5352b);
    const ic = new Graphics();
    drawIcon(ic, ok ? 'check' : 'cross', 14, 0xffffff);
    ic.position.set(-43, 0);
    c.addChild(ic);
  };
  return c;
}

// Pool de IPs como tarjeta con fichas de colores (para DHCP).
export class Pool {
  constructor(ctx, at, n, first, { cols = 6 } = {}) {
    this.n = n;
    this.first = first;
    this.state = Array(n).fill('free');
    this.c = new Container();
    this.cols = cols;
    const rows = Math.ceil(n / cols);
    this.w = cols * 22 + 20;
    this.h = rows * 18 + 40;
    const g = new Graphics();
    g.roundRect(-this.w / 2, 3, this.w, this.h, 12).fill({ color: 0x1b2440, alpha: 0.15 });
    g.roundRect(-this.w / 2, 0, this.w, this.h, 12).fill({ color: 0xffffff, alpha: 0.96 });
    const t = text('Pool de IPs', { size: 11, color: 0x5b6785, weight: '800' });
    t.position.set(-this.w / 2 + 10, 6);
    const t2 = text(`.${first}–.${first + n - 1}`, { size: 10, color: 0x5b6785, weight: '500', font: MONO });
    t2.anchor.set(1, 0);
    t2.position.set(this.w / 2 - 10, 7);
    this.chips = new Graphics();
    this.c.addChild(g, t, t2, this.chips);
    this.c.position.set(at.x, at.y);
    ctx.labels.addChild(this.c);
    this.draw();
  }

  chipPos(i) {
    const x = -this.w / 2 + 10 + (i % this.cols) * 22 + 9;
    const y = 30 + Math.floor(i / this.cols) * 18 + 6;
    return { x: this.c.x + x, y: this.c.y + y };
  }

  draw() {
    const g = this.chips.clear();
    const col = { free: 0x2fbf71, real: 0x3d7bd9, fake: 0xe5352b };
    this.state.forEach((s, i) => {
      const x = -this.w / 2 + 10 + (i % this.cols) * 22;
      const y = 30 + Math.floor(i / this.cols) * 18;
      g.roundRect(x, y, 18, 12, 3).fill(col[s]);
      g.roundRect(x + 2, y + 2, 14, 3, 1.5).fill({ color: 0xffffff, alpha: 0.4 });
    });
  }

  free() {
    return this.state.filter((s) => s === 'free').length;
  }

  // Toma la siguiente IP libre; devuelve su índice o -1.
  take(kind) {
    const i = this.state.indexOf('free');
    if (i >= 0) {
      this.state[i] = kind;
      this.draw();
    }
    return i;
  }

  set(i, kind) {
    this.state[i] = kind;
    this.draw();
  }

  ip(i) {
    return `192.168.1.${this.first + i}`;
  }
}

// Píldora de estado (CPU, pool…) que se actualiza en vivo.
export function pill(ctx, at) {
  const c = new Container();
  const bg = new Graphics();
  const t = text('', { size: 12, color: 0xffffff, weight: '800' });
  t.anchor.set(0.5);
  c.addChild(bg, t);
  c.position.set(at.x, at.y);
  ctx.labels.addChild(c);
  let last = '';
  return {
    c,
    set(str, color) {
      if (str + color === last) return;
      last = str + color;
      t.text = str;
      const w = t.width + 20;
      bg.clear().roundRect(-w / 2, -12 + 2, w, 24, 12).fill({ color: 0x1b2440, alpha: 0.18 });
      bg.roundRect(-w / 2, -12, w, 24, 12).fill(color);
    },
  };
}

// Cable propio (se puede atenuar). Devuelve { g, pts } con los puntos en coordenadas de mundo.
export function wire(ctx, gridPts, color) {
  const g = new Graphics();
  ctx.ground.addChild(g);
  return { g, pts: drawCable(g, gridPts, color) };
}

// Fantasma = equipo inventado con una MAC falsa.
export function ghost(mac) {
  const c = new Container();
  const g = new Graphics();
  g.ellipse(0, 6, 13, 4).fill({ color: INK, alpha: 0.12 });
  g.moveTo(-13, 0)
    .lineTo(-13, -22)
    .arc(0, -22, 13, Math.PI, 0)
    .lineTo(13, 0)
    .lineTo(8.5, -5)
    .lineTo(4.3, 0)
    .lineTo(0, -5)
    .lineTo(-4.3, 0)
    .lineTo(-8.5, -5)
    .closePath()
    .fill({ color: 0xa98bff, alpha: 0.9 });
  g.circle(-4.8, -23, 3.4).fill(0xffffff);
  g.circle(4.8, -23, 3.4).fill(0xffffff);
  g.circle(-4, -22.5, 1.6).fill(INK);
  g.circle(5.6, -22.5, 1.6).fill(INK);
  const t = text(mac, { size: 9.5, color: 0x5b3fd0, weight: '700', font: MONO });
  t.anchor.set(0.5, 0);
  t.y = 8;
  c.addChild(g, t);
  return c;
}
