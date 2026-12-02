import { Graphics } from 'pixi.js';
import { Hacker, PC, RED, Router, Server, badge } from '../engine/art.js';
import { P } from '../engine/iso.js';
import { floatBadge, ghost, label, setupIsland } from './common.js';

const COLOR = { ddos: 0x3d4fd6, arp: 0xb4471c, dhcp: 0x0f7d67 };

const card = (id, n, name, txt, what, color) =>
  `<button type="button" class="slide-card" data-go="${id}" style="--c:${color}">
    <span class="num">${n}</span><strong>${name}</strong><span class="txt">${txt}</span><em>${what}</em>
  </button>`;

// Rombo de color en el piso que marca la zona de cada ataque.
function pad(g, cx, cy, r, color) {
  const pts = [P(cx - r, cy - r), P(cx + r, cy - r), P(cx + r, cy + r), P(cx - r, cy + r)].flatMap((p) => [p.x, p.y]);
  g.poly(pts).fill({ color, alpha: 0.16 });
  g.poly(pts).stroke({ width: 3, color, alpha: 0.55 });
}

export default {
  id: 'intro',
  kind: 'slide',
  title: 'Introducción',
  icon: 'book',
  color: '#1b2440',
  tag: 'De qué trata',
  bounds: { x0: -430, x1: 430, y0: -50, y1: 450 },
  html: `
    <span class="slide-kicker">Laboratorio de redes · Cisco</span>
    <h2>Tres ataques a una red</h2>
    <p class="lead">Reproducimos en un laboratorio de Cisco tres ataques a una red: cómo funcionan, qué parte de la seguridad rompen y cómo se evitan. Elige uno para ver su simulación.</p>
    <div class="slide-cards">
      ${card('ddos', '01', 'DDoS', 'Saturar un servicio hasta que deje de responder', 'Disponibilidad', '#3d4fd6')}
      ${card('arp', '02', 'ARP spoofing', 'Ponernos en medio de dos equipos que hablan entre sí', 'Confidencialidad', '#b4471c')}
      ${card('dhcp', '03', 'DHCP starvation', 'Acabarnos las direcciones IP que reparte la red', 'Disponibilidad', '#0f7d67')}
    </div>
    <div class="slide-foot">
      <strong>Juan Felipe Zepeda · Matías Hidalgo · Daniel Rodríguez · Mateo Flores Caballero · Pablo Ramírez</strong>
      <span>Entorno controlado · con permiso · sin redes reales</span>
    </div>`,

  // Diorama: una zona por ataque, con animaciones en bucle.
  create(ctx) {
    const { d, fx, world, ground } = ctx;
    setupIsland(ctx, 8, 8, [], [
      ['tree', 0.7, 0.7, 1.1], ['tree', 2.6, 0.6, 0.9], ['tree', 7.3, 7.3, 1.1], ['tree', 7.4, 5.2, 0.9],
      ['bush', 0.6, 3.2], ['bush', 3.4, 7.4], ['bush', 5.6, 7.3], ['rock', 4.6, 0.6], ['rock', 0.6, 4.6],
    ]);
    const pads = new Graphics();
    ground.addChild(pads);
    pad(pads, 1.5, 6.5, 1.1, COLOR.ddos);
    pad(pads, 4.0, 4.0, 1.35, COLOR.arp);
    pad(pads, 6.5, 1.5, 1.1, COLOR.dhcp);

    // DDoS: servidor que se calienta con peticiones que llegan del cielo.
    const web = new Server(1.5, 6.5);
    world.addChild(web.c);
    web.idle(d);
    d.every((dt, t) => web.setHeat(0.45 + 0.42 * Math.sin(t / 1400)));
    d.loop(240, () => {
      const from = { x: web.c.x - 120 - Math.random() * 140, y: web.c.y - 230 - Math.random() * 50 };
      const to = { x: web.c.x + (Math.random() - 0.5) * 40, y: web.c.y - 40 - Math.random() * 60 };
      fx.packet(from, to, { color: RED, arc: 20, speed: 480 }).then(() => fx.burst(to, 0xff9a2e, 4, 14));
    });
    floatBadge(ctx, web, badge('bolt', COLOR.ddos, 34), 22);
    label(ctx, web, 'DDoS', 'servidor saturado', COLOR.ddos, 30);

    // ARP spoofing: el tráfico de la víctima al router pasa por el atacante.
    const victim = new PC(3.0, 5.0);
    const router = new Router(5.0, 3.0);
    const hacker = new Hacker(4.25, 4.25);
    world.addChild(victim.c, router.c, hacker.c);
    hacker.idle(d);
    d.loop(2600, async () => {
      await fx.packet(victim.at(50), hacker.at(70), { color: 0x3d7bd9, arc: 40, speed: 260 });
      fx.float(hacker.at(hacker.h + 10), 'leído', { color: RED, size: 13 });
      await fx.packet(hacker.at(70), router.at(40), { color: 0x3d7bd9, arc: 40, speed: 260 });
    });
    floatBadge(ctx, hacker, badge('link', COLOR.arp, 34), 22);
    label(ctx, hacker, 'ARP spoofing', 'hombre en el medio', COLOR.arp, 30);

    // DHCP starvation: el servidor reparte IPs a fantasmas con MAC falsa.
    const dhcp = new Server(6.5, 1.5, { h: 84, color: 0x1d6b5c, ledOn: 0x7dffcf });
    world.addChild(dhcp.c);
    dhcp.idle(d);
    const ghosts = [[-72, -34], [76, -26], [92, 22]].map(([dx, dy], i) => {
      const g = ghost(['3A:91:F2', '7C:0D:11', 'B4:5E:08'][i]);
      g.position.set(dhcp.c.x + dx, dhcp.c.y + dy);
      ctx.labels.addChild(g);
      const y0 = g.y;
      d.every((dt, t) => {
        if (g.destroyed) return true;
        g.y = y0 + Math.sin(t / 320 + i * 2) * 4;
      });
      return g;
    });
    let ip = 100;
    d.loop(650, () => {
      const g = ghosts[ip % ghosts.length];
      fx.packet(dhcp.at(70), { x: g.x, y: g.y - 30 }, { color: RED, label: `.${ip}`, arc: 50, speed: 300 });
      ip = ip >= 123 ? 100 : ip + 1;
    });
    floatBadge(ctx, dhcp, badge('db', COLOR.dhcp, 34), 22);
    label(ctx, dhcp, 'DHCP starvation', 'pool vacío', COLOR.dhcp, 30);

    return {};
  },
};
