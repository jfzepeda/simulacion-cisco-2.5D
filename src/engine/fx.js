import { Container, Graphics, GraphicsContext } from 'pixi.js';
import { INK, MONO, badge, drawIcon, text } from './art.js';
import { shade } from './iso.js';

const envCache = new Map();
function envelope(color) {
  if (!envCache.has(color)) {
    const ctx = new GraphicsContext();
    ctx.roundRect(-10, -6, 20, 14, 3).fill({ color: 0x000000, alpha: 0.18 });
    ctx.roundRect(-10, -8, 20, 14, 3).fill(color);
    ctx.roundRect(-10, -8, 20, 14, 3).stroke({ width: 1.5, color: shade(color, 0.6) });
    ctx.moveTo(-9, -7).lineTo(0, 0).lineTo(9, -7).stroke({ width: 1.5, color: 0xffffff, alpha: 0.9 });
    envCache.set(color, ctx);
  }
  return envCache.get(color);
}

const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

export class FX {
  constructor(layer, d) {
    this.layer = layer;
    this.d = d;
  }

  add(c) {
    this.layer.addChild(c);
    return c;
  }

  kill(c) {
    if (c && !c.destroyed) c.destroy({ children: true });
  }

  async pop(c, ms = 320) {
    c.scale.set(0.01);
    await this.d.anim(ms, (t) => !c.destroyed && c.scale.set(Math.max(0.01, t)), 'back');
  }

  async fadeOut(c, ms = 300) {
    await this.d.anim(ms, (t) => !c.destroyed && (c.alpha = 1 - t));
    this.kill(c);
  }

  makePacket(color, label) {
    const c = new Container();
    c.addChild(new Graphics(envelope(color)));
    if (label) {
      const t = text(label, { size: 10, color: shade(color, 0.55), weight: '800' });
      t.anchor.set(0.5, 1);
      t.y = -10;
      c.addChild(t);
    }
    return this.add(c);
  }

  // Paquete que vuela en arco de `from` a `to`. Resuelve con el paquete si keep, si no lo destruye.
  async packet(from, to, { color = 0x3d7bff, label, arc = 50, ms, speed = 420, keep = false, scale = 1 } = {}) {
    const c = this.makePacket(color, label);
    c.scale.set(scale);
    const time = ms ?? (dist(from, to) / speed) * 1000;
    const cx = (from.x + to.x) / 2;
    const cy = (from.y + to.y) / 2 - arc;
    c.position.set(from.x, from.y);
    await this.d.anim(
      time,
      (t) => {
        if (c.destroyed) return;
        const u = 1 - t;
        c.x = u * u * from.x + 2 * u * t * cx + t * t * to.x;
        c.y = u * u * from.y + 2 * u * t * cy + t * t * to.y;
      },
      'linear',
    );
    if (keep) return c;
    this.kill(c);
  }

  // Paquete que recorre una polilínea (cables) a velocidad constante.
  async path(points, { color = 0x3d7bff, label, speed = 260, keep = false, scale = 1 } = {}) {
    const c = this.makePacket(color, label);
    c.scale.set(scale);
    const segs = [];
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      const l = dist(points[i - 1], points[i]);
      segs.push([points[i - 1], points[i], total, l]);
      total += l;
    }
    c.position.set(points[0].x, points[0].y - 10);
    await this.d.anim(
      (total / speed) * 1000,
      (t) => {
        if (c.destroyed) return;
        const s = t * total;
        const seg = segs.find(([, , o, l]) => s <= o + l) ?? segs[segs.length - 1];
        const [a, b, o, l] = seg;
        const k = l ? (s - o) / l : 1;
        c.x = a.x + (b.x - a.x) * k;
        c.y = a.y + (b.y - a.y) * k - 10;
      },
      'linear',
    );
    if (keep) return c;
    this.kill(c);
  }

  // Rayo en zigzag que parpadea entre dos puntos.
  async beam(from, to, { color = 0xff2e2e, ms = 650, width = 3 } = {}) {
    const g = this.add(new Graphics());
    const n = Math.max(6, Math.round(dist(from, to) / 28));
    await this.d.anim(
      ms,
      (t) => {
        if (g.destroyed) return;
        g.clear();
        const head = Math.min(1, t * 2.2);
        const pts = [];
        for (let i = 0; i <= n; i++) {
          const k = (i / n) * head;
          const j = i === 0 || i === n ? 0 : (Math.random() - 0.5) * 18;
          pts.push(from.x + (to.x - from.x) * k + j, from.y + (to.y - from.y) * k + j * 0.6 - Math.sin(k * Math.PI) * 30);
        }
        const a = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
        g.poly(pts, false).stroke({ width: width * 4, color, alpha: 0.22 * a, join: 'round', cap: 'round' });
        g.poly(pts, false).stroke({ width, color, alpha: a, join: 'round', cap: 'round' });
        g.poly(pts, false).stroke({ width: 1, color: 0xffffff, alpha: 0.8 * a, join: 'round', cap: 'round' });
      },
      'linear',
    );
    this.kill(g);
  }

  // Estallido de partículas (paquete destruido, impacto).
  burst(p, color = 0xff3b30, n = 10, spread = 46) {
    const g = this.add(new Graphics());
    const parts = Array.from({ length: n }, () => {
      const a = Math.random() * Math.PI * 2;
      const s = spread * (0.5 + Math.random() * 0.6);
      return [Math.cos(a) * s, Math.sin(a) * s * 0.7 - 10, 2 + Math.random() * 3];
    });
    this.d.anim(
      520,
      (t) => {
        if (g.destroyed) return;
        g.clear();
        g.circle(p.x, p.y, 6 + t * 18).stroke({ width: 3 * (1 - t), color, alpha: 1 - t });
        for (const [dx, dy, r] of parts) g.circle(p.x + dx * t, p.y + dy * t + t * t * 20, r * (1 - t * 0.6)).fill({ color, alpha: 1 - t });
      },
      'out',
    ).then(() => this.kill(g));
  }

  // Texto que sube y se desvanece.
  float(p, str, { color = INK, size = 16, rise = 44, ms = 1100 } = {}) {
    const t = this.add(text(str, { size, color, weight: '800' }));
    t.anchor.set(0.5);
    t.position.set(p.x, p.y);
    t.style.stroke = { color: 0xffffff, width: 4 };
    this.d.anim(ms, (k) => {
      if (t.destroyed) return;
      t.y = p.y - rise * k;
      t.alpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    }, 'out').then(() => this.kill(t));
  }

  // Globo de diálogo con la punta en p. Devuelve el contenedor (usar fadeOut para quitarlo).
  bubble(p, str, { color = INK, border = 0xffffff, bg = 0xffffff, wrap = 230, size = 13, icon, iconColor = 0xe5352b, font } = {}) {
    const c = new Container();
    const t = text(str, { size, color, weight: '700', wrap, align: 'left', ...(font ? { font } : {}) });
    const padX = 12;
    const iconW = icon ? 26 : 0;
    const w = t.width + padX * 2 + iconW;
    const h = Math.max(t.height + 16, icon ? 36 : 0);
    const g = new Graphics();
    g.roundRect(-w / 2, -h - 12 + 3, w, h, 12).fill({ color: 0x1b2440, alpha: 0.16 });
    g.roundRect(-w / 2, -h - 12, w, h, 12).fill(bg);
    g.poly([-8, -13, 8, -13, 0, -2]).fill(bg);
    if (border !== bg) g.roundRect(-w / 2, -h - 12, w, h, 12).stroke({ width: 2, color: border });
    c.addChild(g);
    if (icon) {
      const ic = badge(icon, iconColor, 22);
      ic.position.set(-w / 2 + padX + 10, -h / 2 - 12);
      c.addChild(ic);
    }
    t.position.set(-w / 2 + padX + iconW, -h - 12 + (h - t.height) / 2);
    c.addChild(t);
    c.position.set(p.x, p.y);
    this.add(c);
    this.pop(c);
    return c;
  }

  // Ventanita de terminal que escribe líneas. Devuelve { c, done } (done: promesa al terminar).
  terminal(p, lines, { title = 'terminal', color = 0x7dff9b, width } = {}) {
    const c = new Container();
    const body = text(lines.join('\n'), { size: 11.5, color, weight: '500', font: MONO, align: 'left' });
    const w = width ?? Math.max(150, body.width + 24);
    const h = body.height + 40;
    const g = new Graphics();
    g.roundRect(-w / 2, -h - 12 + 4, w, h, 10).fill({ color: 0x000000, alpha: 0.25 });
    g.roundRect(-w / 2, -h - 12, w, h, 10).fill({ color: 0x131824, alpha: 0.96 });
    g.roundRect(-w / 2, -h - 12, w, 20, 10).fill(0x232b3c);
    g.rect(-w / 2, -h - 12 + 12, w, 8).fill(0x232b3c);
    g.poly([-7, -13, 7, -13, 0, -3]).fill({ color: 0x131824, alpha: 0.96 });
    [0xff5f57, 0xfebc2e, 0x28c840].forEach((col, i) => g.circle(-w / 2 + 12 + i * 11, -h - 2, 3.5).fill(col));
    const tt = text(title, { size: 10, color: 0x9aa6c0, weight: '700', font: MONO });
    tt.anchor.set(0.5, 0.5);
    tt.position.set(10, -h - 2);
    body.position.set(-w / 2 + 12, -h - 12 + 28);
    const full = lines.join('\n');
    body.text = '';
    c.addChild(g, tt, body);
    c.position.set(p.x, p.y);
    this.add(c);
    this.pop(c, 260);
    const done = this.d.anim(Math.max(500, full.length * 28), (k) => {
      if (!body.destroyed) body.text = full.slice(0, Math.ceil(full.length * k));
    }, 'linear');
    return { c, done };
  }

  // Onda expansiva isométrica (broadcast, pulso de comando).
  async ripple(p, { color = 0xff2e2e, rx = 140, ms = 900, width = 3 } = {}) {
    const g = this.add(new Graphics());
    await this.d.anim(ms, (t) => {
      if (g.destroyed) return;
      g.clear().ellipse(p.x, p.y, rx * t, rx * 0.5 * t).stroke({ width: width * (1 - t) + 1, color, alpha: 1 - t });
    }, 'out');
    this.kill(g);
  }

  // Mira giratoria sobre un objetivo.
  target(p, { color = 0xe5352b, size = 64 } = {}) {
    const c = new Container();
    const g = new Graphics();
    drawIcon(g, 'target', size, color);
    c.addChild(g);
    c.position.set(p.x, p.y);
    this.add(c);
    this.pop(c, 400);
    this.d.every((dt, t) => {
      if (g.destroyed) return true;
      g.rotation = t / 900;
      const k = 1 + Math.sin(t / 160) * 0.06;
      g.scale.set(k);
    });
    return c;
  }

  // Humo continuo saliendo de un punto mientras alive() sea verdadero.
  smoke(p, alive, { color = 0x5b5f6b, rate = 120 } = {}) {
    const puffs = [];
    const g = this.add(new Graphics());
    let acc = 0;
    this.d.every((dt) => {
      if (g.destroyed) return true;
      acc += dt;
      if (alive() && acc > rate) {
        acc = 0;
        puffs.push({ x: p.x + (Math.random() - 0.5) * 30, y: p.y, life: 0, r: 6 + Math.random() * 6, vx: (Math.random() - 0.3) * 14 });
      }
      g.clear();
      for (const f of puffs) {
        f.life += dt / 1800;
        f.y -= dt * 0.04;
        f.x += (f.vx * dt) / 1000;
        if (f.life < 1) g.circle(f.x, f.y, f.r * (1 + f.life * 2)).fill({ color, alpha: 0.45 * (1 - f.life) });
      }
      while (puffs.length && puffs[0].life >= 1) puffs.shift();
    });
    return g;
  }

  // Línea discontinua animada (enlace C2, flujo de datos).
  link(a, b, { color = 0xe5352b, width = 2, dash = 10, alpha = 0.8, arc = 0 } = {}) {
    const g = this.add(new Graphics());
    const L = dist(a, b);
    const n = Math.max(2, Math.floor(L / dash));
    const pt = (k) => {
      const u = 1 - k;
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2 - arc;
      return [u * u * a.x + 2 * u * k * cx + k * k * b.x, u * u * a.y + 2 * u * k * cy + k * k * b.y];
    };
    this.d.every((dt, t) => {
      if (g.destroyed) return true;
      g.clear();
      const off = (t / 40) % 2;
      for (let i = 0; i < n; i += 2) {
        const k0 = Math.min(1, (i + off) / n);
        const k1 = Math.min(1, (i + off + 1) / n);
        const [x0, y0] = pt(k0);
        const [x1, y1] = pt(k1);
        g.moveTo(x0, y0).lineTo(x1, y1);
      }
      g.stroke({ width, color, alpha, cap: 'round' });
    });
    return g;
  }
}
