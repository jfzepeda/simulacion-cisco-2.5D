import { Cloud, GREEN, Hacker, PC, RED, Switch, Router, User, badge } from '../engine/art.js';
import { floatBadge, label, rev, say, setupIsland, term, via, wire } from './common.js';

const BLUE = 0x3d7bd9;
const YELLOW = 0xf2b31d;

export default {
  id: 'arp',
  title: 'ARP spoofing',
  icon: 'link',
  color: '#b4471c',
  tag: 'Ataca la confidencialidad',
  intro: 'ARP no verifica quién responde. El atacante se hace pasar por el router y el tráfico de la víctima pasa por él.',
  bounds: { x0: -520, x1: 730, y0: -120, y1: 565 },

  attackSteps: [
    { title: 'Red normal', text: 'La víctima navega: sus paquetes van al switch y de ahí al router (<code>192.168.1.1</code>), que los saca a Internet. Para eso guarda en su <b>tabla ARP</b> qué MAC tiene el router.' },
    { title: 'La víctima pregunta', text: 'La entrada ARP caduca y la víctima pregunta a toda la red (broadcast): <i>«¿Quién tiene 192.168.1.1?»</i>. Todos los equipos reciben la pregunta.' },
    { title: 'El atacante responde', text: 'El router contesta, pero el atacante también… y no deja de contestar: <i>«Yo soy 192.168.1.1, mi MAC es EE:EE:EE»</i>. Hace lo mismo con el router, haciéndose pasar por la víctima.' },
    { title: 'Caché envenenada', text: 'ARP no verifica quién responde: la víctima acepta la última respuesta. Ahora asocia la IP del router con la MAC del atacante.' },
    { title: 'Hombre en el medio', text: 'Todo el tráfico de la víctima pasa primero por el atacante, que lo lee (usuarios, contraseñas, cookies) y lo reenvía al router.' },
    { title: 'Nadie lo nota', text: 'La víctima sigue teniendo Internet, así que no sospecha nada. Se rompió la <b>confidencialidad</b>.' },
  ],

  defenseSteps: [
    { title: 'DHCP snooping', text: 'El switch aprende qué IP y MAC le dio el DHCP a cada puerto y arma una tabla de confianza (<i>bindings</i>). El puerto del router se marca como confiable.' },
    { title: 'Dynamic ARP Inspection', text: 'Con <code>ip arp inspection vlan 10</code> el switch revisa cada respuesta ARP de los puertos no confiables contra esa tabla.' },
    { title: 'ARP falso descartado', text: 'La respuesta del atacante dice «192.168.1.1 está en EE:EE:EE», pero la tabla dice otra cosa: el switch la descarta y registra la violación.' },
    { title: 'Caché corregida', text: 'La respuesta legítima del router sí coincide con la tabla y pasa. La víctima vuelve a tener la MAC correcta del router.' },
    { title: 'Tráfico directo', text: 'El tráfico vuelve a ir directo al router; el atacante ya no ve nada. Extra: usar HTTPS/VPN cifra el contenido aunque alguien lo intercepte.' },
  ],

  create(ctx) {
    const { d, fx, ui, world } = ctx;
    setupIsland(ctx, 11, 10, [[1, 1, 8, 9]], [
      ['tree', 9.2, 1.2, 1.1], ['tree', 10.2, 3.4], ['tree', 9.6, 8.6, 1.2], ['tree', 0.5, 0.6], ['bush', 8.8, 5.6], ['bush', 0.5, 9.4],
      ['rock', 10.3, 6.4], ['bush', 4.4, 9.5], ['tree', 10.3, 9.5, 0.9],
    ]);

    const router = new Router(5.0, 1.4);
    const sw = new Switch(5.2, 4.8);
    const victim = new User(1.6, 3.4, { shirt: 0x3d7bd9 });
    const other = new PC(2.6, 8.2);
    const hacker = new Hacker(6.6, 8.2);
    const net = new Cloud(3.2, 0.2, { z: 130 });
    world.addChild(router.c, sw.c, victim.c, other.c, hacker.c, net.c);
    hacker.idle(d);
    net.idle(d);

    const W = {
      v: wire(ctx, [[1.6, 3.4], [1.6, 5.0], [4.6, 5.0]]),
      r: wire(ctx, [[5.0, 1.4], [5.0, 4.5]]),
      o: wire(ctx, [[2.6, 8.2], [2.6, 5.25], [4.6, 5.25]]),
      a: wire(ctx, [[6.6, 8.2], [6.6, 5.0], [5.8, 5.0]]),
    };
    const R = { v: W.v.pts, r: W.r.pts, o: W.o.pts, a: W.a.pts };
    const PORT = { r: 0, v: 1, o: 2, a: 3 };

    label(ctx, victim, 'Víctima', '192.168.1.20 · BB:BB:BB', 0x2f5fb3, 30);
    label(ctx, router, 'Router (gateway)', '192.168.1.1 · AA:AA:AA', 0x2d5b8c, 26);
    label(ctx, other, 'PC', '192.168.1.30 · CC:CC:CC', 0x5b6785, 26);
    label(ctx, hacker, 'Atacante', '192.168.1.66 · EE:EE:EE', RED, 28);
    label(ctx, sw, 'Switch', null, 0x30608f, 24);
    label(ctx, net, 'Internet', null, 0x5b6785, -net.z + 44);

    const send = (route, opts) => fx.path(route, { speed: 280, scale: 1.3, ...opts });
    const vToR = via(R.v, rev(R.r));
    const rToV = rev(vToR);
    const swPoint = { x: sw.c.x, y: sw.c.y - 30 };

    // Viaje completo a Internet y de regreso (pasando por el atacante si mitm).
    async function browse(lbl = 'HTTP', mitm = false, inspect = null) {
      victim.setScreen('wait');
      if (mitm) {
        await send(via(R.v, rev(R.a)), { color: BLUE, label: lbl });
        if (inspect) await inspect();
        else {
          fx.float(hacker.at(hacker.h + 20), 'leído', { color: RED, size: 13 });
          await d.wait(250);
        }
        await send(via(R.a, rev(R.r)), { color: BLUE, label: lbl });
      } else {
        await send(vToR, { color: BLUE, label: lbl });
      }
      await fx.packet(router.at(50), net.center, { color: BLUE, arc: 30, speed: 320 });
      await fx.packet(net.center, router.at(50), { color: GREEN, arc: 30, speed: 320 });
      if (mitm) {
        await send(via(R.r, rev(R.a)), { color: GREEN, label: 'resp' });
        await send(via(R.a, rev(R.v)), { color: GREEN, label: 'resp' });
      } else {
        await send(rToV, { color: GREEN, label: 'resp' });
      }
      victim.setScreen('ok');
      victim.setMood('happy');
    }

    // Pregunta ARP de la víctima difundida a todos los puertos.
    async function arpRequest() {
      victim.setScreen('wait');
      const b = fx.bubble({ x: victim.top.x, y: victim.top.y - 8 }, '¿Quién tiene 192.168.1.1?\nAvisen a 192.168.1.20', { border: YELLOW, icon: 'globe', iconColor: YELLOW });
      await send(R.v, { color: YELLOW, label: 'ARP ¿?' });
      fx.ripple(swPoint, { color: YELLOW, rx: 120 });
      fx.float(swPoint, 'broadcast', { color: 0xb07d00, size: 13 });
      await Promise.all([send(rev(R.r), { color: YELLOW, label: 'ARP ¿?' }), send(rev(R.o), { color: YELLOW, label: 'ARP ¿?' }), send(rev(R.a), { color: YELLOW, label: 'ARP ¿?' })]);
      fx.float(other.at(other.h + 10), 'no soy yo', { color: 0x5b6785, size: 12 });
      fx.fadeOut(b, 250);
    }

    let vTable;
    let rTable;
    const marks = [];

    return {
      async attack() {
        ui.step(0);
        vTable = ui.table('Tabla ARP · Víctima', ['IP', 'MAC', ''], [['192.168.1.1', 'AA:AA:AA', 'router']]);
        vTable.row(0, ['192.168.1.1', 'AA:AA:AA', 'router'], 'good');
        await d.wait(400);
        await browse();
        await d.wait(300);
        await browse();
        await d.wait(600);

        ui.step(1);
        vTable.row(0, ['192.168.1.1', '¿?', 'caducó'], '');
        await d.wait(700);
        await arpRequest();
        await d.wait(300);

        ui.step(2);
        await send(via(R.r, rev(R.v)), { color: GREEN, label: 'ARP' });
        vTable.row(0, ['192.168.1.1', 'AA:AA:AA', 'router'], 'good');
        fx.float(victim.at(victim.h + 10), 'router: AA:AA:AA', { color: GREEN, size: 12 });
        const t = term(ctx, hacker, ['$ arpspoof -i eth0 -t 192.168.1.20 192.168.1.1', '192.168.1.1 is-at EE:EE:EE', '192.168.1.1 is-at EE:EE:EE', '192.168.1.1 is-at EE:EE:EE'], { title: 'atacante', hold: 800 });
        await d.wait(1600);
        const spam = (async () => {
          for (let i = 0; i < 7; i++) {
            send(via(R.a, rev(R.v)), { color: RED, label: 'ARP' });
            if (i % 2) send(via(R.a, rev(R.r)), { color: RED, label: 'ARP' });
            await d.wait(480);
          }
        })();
        await t;
        await say(ctx, hacker, 'Yo soy 192.168.1.1.\nMi MAC es EE:EE:EE', { icon: 'warn', iconColor: RED, border: RED, ms: 2200 });
        await spam;
        await d.wait(900);

        ui.step(3);
        vTable.row(0, ['192.168.1.1', 'EE:EE:EE', '¡atacante!'], 'bad flash');
        rTable = ui.table('Tabla ARP · Router', ['IP', 'MAC', ''], [['192.168.1.20', 'EE:EE:EE', '¡atacante!']]);
        rTable.row(0, ['192.168.1.20', 'EE:EE:EE', '¡atacante!'], 'bad flash');
        marks.push(floatBadge(ctx, victim, badge('warn', RED, 26), 16), floatBadge(ctx, router, badge('warn', RED, 26), 14));
        await say(ctx, victim, 'ARP no verifica: acepta la última respuesta', { icon: 'warn', iconColor: RED, ms: 2600, dy: 44 });

        ui.step(4);
        const mitm = fx.link(victim.at(40), hacker.at(50), { color: RED, arc: 30, alpha: 0.5, dash: 8 });
        const mitm2 = fx.link(hacker.at(50), router.at(30), { color: RED, arc: 40, alpha: 0.5, dash: 8 });
        await browse('POST /login', true, async () => {
          const eye = badge('eye', RED, 30);
          eye.position.set(hacker.top.x + 38, hacker.top.y - 6);
          fx.add(eye);
          fx.pop(eye);
          await term(ctx, hacker, ['capturado ↓', 'POST /login', 'usuario=juan', 'clave=Tec2026!'], { title: 'wireshark', color: 0xffd36b, hold: 1400 });
          fx.float(hacker.at(hacker.h + 30), 'Credenciales robadas', { color: RED, size: 14, ms: 1600 });
          fx.fadeOut(eye, 300);
        });
        await d.wait(300);
        await browse('GET /correo', true);

        ui.step(5);
        say(ctx, victim, 'Todo funciona normal…', { icon: 'check', iconColor: GREEN, ms: 2200, dy: 44 });
        await browse('HTTP', true);
        await d.wait(400);
        await browse('cookies', true);
        fx.fadeOut(mitm, 300);
        fx.fadeOut(mitm2, 300);
        await d.wait(500);
      },

      async defense() {
        ui.step(0);
        await term(ctx, sw, ['Switch(config)# ip dhcp snooping', 'Switch(config)# ip dhcp snooping vlan 10', 'Switch(config-if)# ip arp inspection trust', '   ! Gi0/1 → router (confiable)'], { title: 'Switch · Cisco IOS', hold: 900 });
        const bind = ui.table('Bindings · DHCP snooping', ['IP', 'MAC', 'Puerto'], [
          ['192.168.1.1', 'AA:AA:AA', 'Gi0/1 ✓'],
          ['192.168.1.20', 'BB:BB:BB', 'Fa0/2'],
          ['192.168.1.30', 'CC:CC:CC', 'Fa0/3'],
          ['192.168.1.66', 'EE:EE:EE', 'Fa0/4'],
        ]);
        bind.row(0, ['192.168.1.1', 'AA:AA:AA', 'Gi0/1 ✓'], 'good');
        sw.setPort(PORT.r, 0x4d9dff);
        fx.float(router.at(router.h + 10), 'puerto confiable', { color: 0x2d5b8c, size: 13 });
        await d.wait(1500);

        ui.step(1);
        await term(ctx, sw, ['Switch(config)# ip arp inspection vlan 10'], { title: 'Switch · Cisco IOS', hold: 600 });
        floatBadge(ctx, sw, badge('shield', 0x2f6fd6, 32), 26);
        fx.float(sw.at(sw.h + 70), 'DAI activo', { color: 0x2f6fd6, size: 15, ms: 1600 });
        await d.wait(1600);

        ui.step(2);
        const t = term(ctx, hacker, ['$ arpspoof -t 192.168.1.20 192.168.1.1', '192.168.1.1 is-at EE:EE:EE'], { title: 'atacante', hold: 600 });
        await d.wait(900);
        for (let i = 0; i < 3; i++) {
          await send(R.a, { color: RED, label: 'ARP' });
          fx.burst(swPoint, RED, 12, 36);
          fx.float(swPoint, 'DROP', { color: RED, size: 15, rise: 36 });
          if (i === 0) {
            bind.row(3, ['192.168.1.66', 'EE:EE:EE', 'Fa0/4'], 'bad flash');
            await say(ctx, sw, '192.168.1.1 ≠ EE:EE:EE → descartado', { icon: 'cross', iconColor: RED, border: RED, ms: 2000, dy: 46 });
          }
        }
        await t;
        sw.setPort(PORT.a, 0xff3b30);
        W.a.g.alpha = 0.35;
        await term(ctx, sw, ['%SW_DAI-4-DHCP_SNOOPING_DENY:', '1 Invalid ARP on Fa0/4', '(192.168.1.1 / EE:EE:EE)'], { title: 'log', color: 0xffb86b, hold: 1200 });

        ui.step(3);
        vTable.row(0, ['192.168.1.1', '¿?', 'reintenta'], '');
        await arpRequest();
        await send(R.r, { color: GREEN, label: 'ARP' });
        fx.float(swPoint, 'coincide ✓', { color: GREEN, size: 14 });
        await send(rev(R.v), { color: GREEN, label: 'ARP' });
        vTable.row(0, ['192.168.1.1', 'AA:AA:AA', 'router'], 'good');
        rTable.row(0, ['192.168.1.20', 'BB:BB:BB', 'víctima'], 'good');
        for (const m of marks) fx.fadeOut(m, 300);
        fx.float(victim.at(victim.h + 10), 'router: AA:AA:AA', { color: GREEN, size: 13 });
        await d.wait(1200);

        ui.step(4);
        say(ctx, hacker, 'No llega nada… 0 paquetes', { icon: 'cross', iconColor: RED, ms: 2400 });
        await browse('POST /login');
        await d.wait(300);
        const lock = badge('lock', GREEN, 26);
        lock.position.set(victim.top.x + 34, victim.top.y - 4);
        fx.add(lock);
        fx.pop(lock);
        fx.float(victim.at(victim.h + 40), 'HTTPS: cifrado', { color: GREEN, size: 13 });
        await browse('HTTPS');
        await d.wait(600);
      },
    };
  },
};
