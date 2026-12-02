import { Container, Graphics } from 'pixi.js';
import { Firewall, GREEN, Hacker, PC, RED, Router, Server, Switch, badge, text } from '../engine/art.js';
import { P } from '../engine/iso.js';
import { floatBadge, label, rev, setupIsland, via, wire } from './common.js';

const point = (n, title, txt, color) =>
  `<div class="slide-card" style="--c:${color}"><span class="num">${n}</span><strong>${title}</strong><span class="txt">${txt}</span></div>`;

// Letrero de madera clavado en el pasto.
function sign(gx, gy, str) {
  const c = new Container();
  const p = P(gx, gy);
  c.position.set(p.x, p.y);
  c.zIndex = gx + gy;
  const g = new Graphics();
  g.ellipse(0, 2, 46, 12).fill({ color: 0x1b2440, alpha: 0.16 });
  g.roundRect(-34, -58, 7, 60, 3).fill(0x7a4e2d);
  g.roundRect(27, -58, 7, 60, 3).fill(0x7a4e2d);
  g.roundRect(-78, -96, 156, 46, 9).fill(0x6b4226);
  g.roundRect(-78, -100, 156, 46, 9).fill(0xa8703f);
  g.roundRect(-72, -95, 144, 36, 6).stroke({ width: 2, color: 0xc98f58 });
  const t = text(str, { size: 19, color: 0xffffff, weight: '800' });
  t.anchor.set(0.5);
  t.position.set(0, -77);
  c.addChild(g, t);
  return c;
}

export default {
  id: 'outro',
  kind: 'slide',
  title: 'Conclusiones',
  icon: 'flag',
  color: '#1b2440',
  tag: 'Cierre',
  bounds: { x0: -470, x1: 470, y0: -10, y1: 490 },
  html: `
    <span class="slide-kicker">Cierre</span>
    <h2>Conclusiones</h2>
    <div class="slide-cards">
      ${point('1', 'Cada ataque afecta algo distinto', 'DDoS y DHCP starvation atacan la <b>disponibilidad</b>; ARP spoofing, la <b>confidencialidad</b>.', '#3d4fd6')}
      ${point('2', 'Los protocolos que no verifican son el punto débil', 'ARP y DHCP confían en cualquiera que responda o que pida una dirección.', '#b4471c')}
      ${point('3', 'La defensa se configura en el switch y en el firewall', 'DAI, DHCP snooping y port-security en el switch; filtrado y rate limiting en el firewall.', '#0f7d67')}
    </div>
    <p class="slide-thanks">Gracias <span>· ¿Preguntas?</span></p>`,

  // Diorama: la misma red, ya protegida.
  create(ctx) {
    const { d, fx, world } = ctx;
    setupIsland(ctx, 9, 9, [[1, 1, 9, 6]], [
      ['tree', 0.6, 0.6, 1.1], ['tree', 3.2, 8.4, 1.1], ['tree', 8.4, 6.6, 0.9], ['bush', 0.6, 4.0], ['bush', 5.4, 8.5], ['rock', 0.6, 6.0], ['bush', 7.2, 6.9],
    ]);

    const sw = new Switch(4.5, 4.5);
    const router = new Router(6.6, 2.4);
    const web = new Server(8.0, 1.0);
    const wall = new Firewall(7.2, 1.1, 1.6, { h: 50 });
    wall.c.zIndex = 8.9; // delante del router, detrás del servidor
    const pcs = [new PC(2.0, 3.2), new PC(2.4, 6.4)];
    const hacker = new Hacker(8.0, 8.4);
    world.addChild(sw.c, router.c, web.c, wall.c, hacker.c, ...pcs.map((p) => p.c), sign(1.4, 8.1, '¿Preguntas?'));
    web.idle(d);
    hacker.idle(d);

    const W = {
      p0: wire(ctx, [[2.0, 3.2], [2.0, 4.4], [3.9, 4.4]]),
      p1: wire(ctx, [[2.4, 6.4], [2.4, 4.7], [3.9, 4.7]]),
      a: wire(ctx, [[8.0, 8.4], [8.0, 4.8], [5.1, 4.8]]),
      r: wire(ctx, [[6.6, 2.4], [6.6, 4.4], [5.1, 4.4]]),
      s: wire(ctx, [[6.6, 2.4], [8.0, 2.4], [8.0, 1.0]]),
    };
    W.a.g.alpha = 0.35;
    sw.setPort(0, 0x4d9dff);
    sw.setPort(3, 0xff3b30);

    floatBadge(ctx, sw, badge('shield', 0x2f6fd6, 32), 24);
    floatBadge(ctx, web, badge('check', GREEN, 26), 18);
    for (const p of pcs) floatBadge(ctx, p, badge('check', GREEN, 24), 12);
    floatBadge(ctx, hacker, badge('cross', RED, 26), 16);
    label(ctx, sw, 'Switch', 'DAI · DHCP snooping · port-security', 0x30608f, 24);
    label(ctx, wall, 'Firewall', 'filtrado + rate limiting', 0xb6512f, 40);
    label(ctx, hacker, 'Atacante', 'puerto bloqueado', RED, 28);
    label(ctx, router, 'Router', null, 0x2d5b8c, 26);

    // Tráfico legítimo que llega; el del atacante muere en el switch.
    let k = 0;
    d.loop(1500, async () => {
      const pc = k++ % 2 ? W.p1.pts : W.p0.pts;
      await fx.path(via(pc, rev(W.r.pts)), { color: 0x3d7bd9, speed: 260, scale: 1.2 });
      await fx.path(W.s.pts, { color: GREEN, speed: 260, scale: 1.2 });
    });
    d.loop(1900, async () => {
      await fx.path(W.a.pts, { color: RED, speed: 220, scale: 1.2 });
      const p = { x: sw.c.x, y: sw.c.y - 28 };
      fx.burst(p, RED, 10, 30);
      fx.float(p, 'DROP', { color: RED, size: 13, rise: 30 });
    });

    return {};
  },
};
