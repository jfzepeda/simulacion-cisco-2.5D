import { Container, Graphics } from 'pixi.js';
import { GREEN, Hacker, INK, MONO, PC, RED, Server, Switch, User, badge, text } from '../engine/art.js';
import { Pool, floatBadge, label, rev, say, setupIsland, term, via, wire } from './common.js';

const YELLOW = 0xf2b31d;
const BLUE = 0x3d7bd9;
const TEAL = 0x0f7d67;

const hex = () => Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0');
const randMac = () => `${hex()}:${hex()}:${hex()}`;

// Fantasma = equipo inventado con una MAC falsa.
function ghost(mac) {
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

export default {
  id: 'dhcp',
  title: 'DHCP starvation',
  icon: 'db',
  color: '#0f7d67',
  tag: 'Deja sin red a equipos nuevos',
  intro: 'El atacante pide direcciones IP con miles de MAC falsas hasta vaciar el servidor DHCP. Cuando llega un equipo real, ya no hay IP para él.',
  bounds: { x0: -520, x1: 730, y0: -110, y1: 565 },

  attackSteps: [
    { title: 'Así funciona DHCP', text: 'Un equipo nuevo pide IP en cuatro mensajes (DORA): <code>DISCOVER</code> → <code>OFFER</code> → <code>REQUEST</code> → <code>ACK</code>. El servidor le presta una dirección de su pool.' },
    { title: 'MACs falsas', text: 'El atacante corre un script que inventa direcciones MAC al azar. Para el servidor, cada una parece un equipo distinto.' },
    { title: 'Pide IPs sin parar', text: 'Manda miles de <code>DISCOVER</code>, uno por cada MAC falsa. El servidor reparte una IP a cada «fantasma» y el pool se va vaciando.' },
    { title: 'Pool agotado', text: 'Todas las direcciones quedaron prestadas a MACs que no existen. El servidor DHCP ya no tiene nada que ofrecer.' },
    { title: 'Equipo real sin IP', text: 'Llega una computadora legítima, pide IP… y nadie le responde. Se autoasigna una <code>169.254.x.x</code> (APIPA) y se queda sin red: ataque a la <b>disponibilidad</b>.' },
  ],

  defenseSteps: [
    { title: 'DHCP snooping', text: 'El switch solo confía en el puerto donde está el servidor DHCP real y limita cuántos mensajes DHCP por segundo acepta de los demás puertos.' },
    { title: 'Límite de MAC por puerto', text: 'Con <i>port-security</i> cada puerto acepta como máximo 2 MAC. Si aparecen más, se considera violación y el puerto se apaga.' },
    { title: 'Puerto apagado', text: 'El atacante vuelve a intentarlo: a la tercera MAC el switch detecta la violación y pone el puerto en <code>err-disabled</code>. Sus peticiones ya no pasan.' },
    { title: 'Se liberan las IPs', text: 'Se borran los préstamos falsos (<code>clear ip dhcp binding *</code>) y las direcciones vuelven al pool.' },
    { title: 'Equipo real conectado', text: 'La computadora legítima repite DORA y ahora sí recibe su IP. Vuelve a tener red.' },
  ],

  create(ctx) {
    const { d, fx, ui, world, labels } = ctx;
    setupIsland(ctx, 11, 10, [[1, 1, 8, 9]], [
      ['tree', 9.2, 1.2, 1.1], ['tree', 10.2, 3.4], ['tree', 9.6, 8.6, 1.2], ['tree', 0.5, 0.6], ['bush', 8.8, 7.4], ['bush', 0.5, 9.4],
      ['rock', 10.3, 6.4], ['bush', 4.4, 9.5], ['tree', 10.3, 9.5, 0.9],
    ]);

    const server = new Server(5.0, 1.3, { h: 84, color: 0x1d6b5c, ledOn: 0x7dffcf });
    const sw = new Switch(5.2, 4.8);
    const pc1 = new PC(1.6, 3.4);
    const pc2 = new PC(2.6, 8.2, { screen: 'off' });
    const hacker = new Hacker(6.6, 8.2);
    const newbie = new User(8.6, 5.4, { shirt: 0xe0802a, hair: 0x6b3b1f });
    world.addChild(server.c, sw.c, pc1.c, pc2.c, hacker.c);
    server.idle(d);
    hacker.idle(d);

    const W = {
      d: wire(ctx, [[5.0, 1.3], [5.0, 4.5]]),
      p1: wire(ctx, [[1.6, 3.4], [1.6, 5.0], [4.6, 5.0]]),
      p2: wire(ctx, [[2.6, 8.2], [2.6, 5.25], [4.6, 5.25]]),
      a: wire(ctx, [[6.6, 8.2], [6.6, 5.0], [5.8, 5.0]]),
    };
    const R = { d: W.d.pts, p1: W.p1.pts, p2: W.p2.pts, a: W.a.pts };
    const PORT = { d: 0, p1: 1, p2: 2, a: 3, n: 4 };
    const swPoint = { x: sw.c.x, y: sw.c.y - 30 };

    label(ctx, server, 'Servidor DHCP', '192.168.1.1', TEAL, 30);
    label(ctx, sw, 'Switch', null, 0x30608f, 24);
    label(ctx, pc1, 'PC 1', '192.168.1.100', 0x5b6785, 26);
    label(ctx, pc2, 'PC 2', 'sin IP', 0x5b6785, 26);
    label(ctx, hacker, 'Atacante', null, RED, 28);

    const pool = new Pool(ctx, { x: server.c.x - 170, y: server.c.y - 240 }, 24, 100);
    pool.set(0, 'real');
    const tie = new Graphics();
    tie.moveTo(pool.c.x + pool.w / 2 - 4, pool.c.y + pool.h - 10).lineTo(server.c.x - 18, server.c.y - server.h + 12).stroke({ width: 2, color: TEAL, alpha: 0.5 });
    labels.addChildAt(tie, 0);

    const send = (route, opts) => fx.path(route, { speed: 300, scale: 1.25, ...opts });

    async function flyChip(from, to, color, lbl) {
      const c = new Container();
      const g = new Graphics();
      g.roundRect(-11, -7 + 2, 22, 14, 3).fill({ color: INK, alpha: 0.2 });
      g.roundRect(-11, -7, 22, 14, 3).fill(color);
      g.roundRect(-9, -5, 18, 3, 1.5).fill({ color: 0xffffff, alpha: 0.45 });
      const t = text(lbl, { size: 11, color, weight: '800' });
      t.anchor.set(0.5, 1);
      t.y = -9;
      t.style.stroke = { color: 0xffffff, width: 3 };
      c.addChild(g, t);
      fx.add(c);
      const cx = (from.x + to.x) / 2;
      const cy = Math.min(from.y, to.y) - 70;
      await d.anim(820, (k) => {
        if (c.destroyed) return;
        const u = 1 - k;
        c.position.set(u * u * from.x + 2 * u * k * cx + k * k * to.x, u * u * from.y + 2 * u * k * cy + k * k * to.y);
      });
      fx.kill(c);
    }

    let meter;
    let leases;
    const L = [];
    const showLeases = () => leases.set(L.slice(-4));
    const updateMeter = () => {
      const f = pool.free();
      meter.set(f / 24, `${f} / 24 libres`, '.100 – .123', f === 0 ? '#e5352b' : f < 8 ? '#e0a21b' : '#0f7d67');
    };

    // DORA completo de un equipo legítimo.
    async function dora(dev, route, mac, name, port) {
      dev.setScreen('wait');
      const toSrv = rev(R.d);
      await send(route, { color: YELLOW, label: 'DISCOVER' });
      fx.ripple(swPoint, { color: YELLOW, rx: 110 });
      await send(toSrv, { color: YELLOW, label: 'DISCOVER' });
      const i = pool.take('real');
      updateMeter();
      await send(via(R.d, rev(route)), { color: GREEN, label: `OFFER .${100 + i}` });
      await send(via(route, toSrv), { color: YELLOW, label: 'REQUEST' });
      await send(via(R.d, rev(route)), { color: GREEN, label: 'ACK' });
      await flyChip(pool.chipPos(i), dev.at(70), BLUE, `.${100 + i}`);
      L.push([[pool.ip(i), mac, name], 'good']);
      showLeases();
      dev.setScreen(dev.setMood ? 'ok' : 'on');
      dev.setMood?.('happy');
      sw.setPort(port, 0x58ff9a);
      label(ctx, dev, name, pool.ip(i), dev.setMood ? 0x1f7a4f : 0x5b6785, dev.setMood ? 30 : 26);
      fx.float(dev.at(dev.h + 10), pool.ip(i), { color: BLUE, size: 13 });
    }

    async function fakeLease(mac) {
      await send(via(R.a, rev(R.d)), { color: RED, label: mac, speed: 420 });
      const i = pool.take('fake');
      if (i < 0) return;
      updateMeter();
      L.push([[pool.ip(i), mac, 'falso'], 'bad']);
      showLeases();
      fx.burst(server.at(60), RED, 5, 18);
      await flyChip(pool.chipPos(i), hacker.at(80), RED, `.${100 + i}`);
    }

    const ghosts = [];
    const GHOST_AT = [[-103, -15], [-73, -70], [-95, 32], [97, -25], [137, 25], [150, -45]];
    let warn;

    return {
      async attack() {
        ui.step(0);
        meter = ui.meter('IPs libres en el pool');
        leases = ui.table('Préstamos del servidor DHCP', ['IP', 'MAC', 'Equipo'], []);
        L.push([['192.168.1.100', '11:11:11', 'PC 1'], 'good']);
        showLeases();
        updateMeter();
        sw.setPort(PORT.p2, 0x3a4050);
        await d.wait(600);
        await dora(pc2, R.p2, '22:22:22', 'PC 2', PORT.p2);
        await d.wait(900);

        ui.step(1);
        await term(ctx, hacker, ['$ yersinia dhcp -attack 1', 'DISCOVER con MAC aleatoria…', 'enviando sin parar'], { title: 'atacante', hold: 700 });
        for (const [dx, dy] of GHOST_AT) {
          const g = ghost(randMac());
          g.position.set(hacker.c.x + dx, hacker.c.y + dy);
          labels.addChild(g);
          fx.pop(g);
          ghosts.push(g);
          const ph = Math.random() * 6;
          const y0 = g.y;
          d.every((dt, t) => {
            if (g.destroyed) return true;
            g.y = y0 + Math.sin(t / 300 + ph) * 4;
          });
          await d.wait(260);
        }
        await say(ctx, hacker, 'Cada MAC falsa parece un equipo distinto', { icon: 'bug', iconColor: 0x7a5cf0, ms: 2000 });

        ui.step(2);
        const total = pool.free();
        const jobs = [];
        for (let k = 0; k < total; k++) {
          const mac = randMac();
          const g = ghosts[k % ghosts.length];
          g.children[1].text = mac;
          fx.burst({ x: g.x, y: g.y - 14 }, 0xa98bff, 5, 16);
          jobs.push(fakeLease(mac));
          await d.wait(Math.max(130, 560 - k * 26));
        }
        await Promise.all(jobs);

        ui.step(3);
        warn = floatBadge(ctx, server, badge('warn', RED, 28), 14);
        fx.burst({ x: pool.c.x, y: pool.c.y + pool.h / 2 }, RED, 16, 90);
        await say(ctx, server, 'Pool agotado: 0 direcciones libres', { icon: 'warn', iconColor: RED, ms: 2400, dy: 40 });

        ui.step(4);
        world.addChild(newbie.c);
        newbie.c.scale.set(0.01);
        await d.anim(450, (t) => newbie.c.scale.set(Math.max(0.01, t)), 'back');
        W.n = wire(ctx, [[8.6, 5.4], [8.6, 4.7], [5.9, 4.7]]);
        R.n = W.n.pts;
        label(ctx, newbie, 'Equipo nuevo', 'sin IP', 0x5b6785, 30);
        await d.wait(500);
        for (let r = 0; r < 2; r++) {
          newbie.setScreen('wait');
          await send(R.n, { color: YELLOW, label: 'DISCOVER' });
          await send(rev(R.d), { color: YELLOW, label: 'DISCOVER' });
          fx.burst(server.at(60), 0x8a8f9c, 6, 18);
          fx.float(server.at(server.h + 40), 'no hay IPs', { color: RED, size: 14 });
          await d.wait(800);
          fx.float(newbie.at(newbie.h + 10), 'sin respuesta…', { color: 0x5b6785, size: 12 });
          await d.wait(500);
        }
        newbie.setScreen('error');
        newbie.setMood('sad');
        sw.setPort(PORT.n, 0xffb020);
        label(ctx, newbie, 'Equipo nuevo', '169.254.37.12 (APIPA)', RED, 30);
        await say(ctx, newbie, 'Sin IP → sin red ni Internet', { icon: 'cross', iconColor: RED, ms: 2600 });
      },

      async defense() {
        ui.step(0);
        await term(ctx, sw, ['Switch(config)# ip dhcp snooping', 'Switch(config)# ip dhcp snooping vlan 10', 'Switch(config-if)# ip dhcp snooping trust', '   ! Gi0/1 → servidor DHCP', 'Switch(config-if)# ip dhcp snooping limit rate 5'], { title: 'Switch · Cisco IOS', hold: 900 });
        sw.setPort(PORT.d, 0x4d9dff);
        for (const p of [PORT.p1, PORT.p2, PORT.a, PORT.n]) sw.setPort(p, 0xffc53d);
        floatBadge(ctx, sw, badge('shield', 0x2f6fd6, 32), 26);
        fx.float(server.at(server.h + 40), 'puerto confiable', { color: TEAL, size: 13, ms: 1500 });
        await d.wait(1600);

        ui.step(1);
        await term(ctx, sw, ['Switch(config-if)# switchport port-security', 'Switch(config-if)# switchport port-security maximum 2', 'Switch(config-if)# switchport port-security violation shutdown'], { title: 'Switch · Cisco IOS', hold: 1000 });
        fx.float(sw.at(sw.h + 70), 'máx. 2 MAC por puerto', { color: 0x2f6fd6, size: 14, ms: 1600 });
        await d.wait(1200);

        ui.step(2);
        term(ctx, hacker, ['$ yersinia dhcp -attack 1', 'enviando…'], { title: 'atacante', hold: 400 });
        await d.wait(600);
        for (let k = 0; k < 5; k++) {
          if (k > 2) {
            fx.burst(R.a[0], RED, 8, 26);
            fx.float({ x: R.a[0].x, y: R.a[0].y - 20 }, 'puerto apagado', { color: RED, size: 12 });
            await d.wait(500);
            continue;
          }
          await send(R.a, { color: RED, label: randMac() });
          if (k < 2) {
            fx.float(swPoint, `MAC ${k + 1}/2`, { color: 0xb07d00, size: 14 });
            await d.wait(250);
            continue;
          }
          fx.burst(swPoint, RED, 20, 60);
          sw.setPort(PORT.a, 0xff3b30);
          W.a.g.alpha = 0.3;
          for (const g of ghosts) fx.fadeOut(g, 400);
          await term(ctx, sw, ['%PORT_SECURITY-2-PSECURE_VIOLATION', 'Fa0/4 → err-disabled'], { title: 'log', color: 0xffb86b, hold: 900 });
        }

        ui.step(3);
        await term(ctx, server, ['# clear ip dhcp binding *', 'préstamos falsos liberados'], { title: 'Servidor DHCP', hold: 600 });
        for (let i = 0; i < pool.n; i++) {
          if (pool.state[i] !== 'fake') continue;
          pool.set(i, 'free');
          updateMeter();
          await d.wait(70);
        }
        L.splice(0, L.length, ...L.filter(([, cls]) => cls === 'good'));
        showLeases();
        fx.kill(warn);
        await d.wait(900);

        ui.step(4);
        label(ctx, newbie, 'Equipo nuevo', 'pidiendo IP…', 0x5b6785, 30);
        await dora(newbie, R.n, '33:33:33', 'Equipo nuevo', PORT.n);
        await say(ctx, newbie, '¡Conectado!', { icon: 'check', iconColor: GREEN, ms: 2000 });
      },
    };
  },
};
