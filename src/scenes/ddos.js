import { Graphics } from 'pixi.js';
import { Cloud, Firewall, GREEN, Hacker, PC, RED, Server, User, badge } from '../engine/art.js';
import { P } from '../engine/iso.js';
import { captchaCard, floatBadge, label, pill, say, setupIsland, term } from './common.js';

const BOTS = [[2.6, 3.0], [4.9, 1.8], [4.3, 5.3], [6.6, 4.3], [4.1, 8.4], [6.9, 7.6]];
const BLUE = 0x3d7bd9;

// Direcciones de documentación (TEST-NET): no existen en internet.
const SRV = '203.0.113.10';
const CLIENT = '198.51.100.23';
const ATTACKER = '192.0.2.66';
const BOT_IP = ['192.0.2.11', '192.0.2.37', '192.0.2.58', '198.51.100.74', '198.51.100.91', '198.51.100.120'];
const port = () => 49152 + Math.floor(Math.random() * 16000);
const SYN = (sp) => `${sp} → 80 [SYN] Seq=0 Win=64240 Len=0`;

const jitter = (p, r) => ({ x: p.x + (Math.random() - 0.5) * r, y: p.y + (Math.random() - 0.5) * r * 0.6 });
const money = (v) => `$${Math.round(v).toLocaleString('en-US')}/h`;

export default {
  id: 'ddos',
  title: 'DDoS',
  icon: 'bolt',
  color: '#3d4fd6',
  tag: 'Ataca la disponibilidad',
  intro: 'Muchos equipos mandan peticiones al mismo servidor al mismo tiempo, hasta que ya no puede atender a nadie.',
  bounds: { x0: -560, x1: 840, y0: -20, y1: 625 },
  logs: { filter: 'tcp.port == 80', capture: 'Captura en eth0 del servidor web · 203.0.113.10', console: 'Servidor web (nginx, kernel) y borde del proveedor', mac: false },

  attackSteps: [
    { title: 'Tráfico normal', text: 'Un cliente legítimo pide la página (<code>GET /</code>) y el servidor responde <code>200 OK</code>. Todo funciona.' },
    { title: 'Infección', text: 'El atacante lanza malware a equipos vulnerables de la red. Cada uno ejecuta el script y queda bajo su control: se vuelve un <b>bot</b>.' },
    { title: 'Botnet lista', text: 'Los equipos infectados (en rojo) se reportan al servidor de comando y control (C2) del atacante y esperan órdenes. Sus dueños no se enteran.' },
    { title: 'Elige el objetivo', text: 'El atacante escanea y fija a la víctima: el servidor web <code>203.0.113.10</code>.' },
    { title: 'Orden de ataque', text: 'Desde el C2 manda una sola orden a todos los bots a la vez: inundar el servidor con peticiones.' },
    { title: 'Inundación', text: 'Miles de peticiones por segundo. El servidor se calienta: CPU, memoria y conexiones al límite. Amarillo → naranja → rojo → alerta.' },
    { title: 'Cliente rechazado', text: 'Un usuario real intenta entrar, pero el servidor está saturado y su petición se pierde: <code>503 Service Unavailable</code>.' },
    { title: 'Autoescalado', text: 'La nube levanta más instancias para dejar pasar a los usuarios reales. La factura se dispara… y los bots saturan también las nuevas.' },
    { title: 'Colapso', text: 'Se alcanza el límite y el servicio cae por completo. Nadie puede entrar: ataque a la <b>disponibilidad</b> logrado.' },
  ],

  defenseSteps: [
    { title: 'Detección', text: 'El proveedor cloud (CDN / anti-DDoS) analiza el tráfico: miles de peticiones idénticas desde pocas IPs. No es tráfico humano.' },
    { title: 'Firewall por origen', text: 'Se bloquean las IPs de la botnet en el firewall del borde. Las peticiones mueren antes de llegar, y el servidor se reinicia.' },
    { title: 'Rate limiting', text: 'Límite de peticiones por IP (p. ej. 10 por segundo). Lo que se pasa del límite recibe <code>429 Too Many Requests</code>.' },
    { title: 'Modo bajo ataque', text: 'Cada visitante debe pasar un desafío (CAPTCHA) antes de llegar al servidor. Los bots no lo resuelven; las personas sí.' },
    { title: 'Servicio restablecido', text: 'El servidor se enfría, las instancias extra se apagan y la factura vuelve a la normalidad. El cliente legítimo entra sin problema.' },
  ],

  create(ctx) {
    const { d, fx, ui, world, labels, log } = ctx;
    // Línea del access log de nginx; la hora avanza con el reloj de la escena.
    const access = (ip, code) =>
      `${ip} - - [02/Dec/2026:${new Date(Date.UTC(2026, 11, 2, 20, 5) + d.time).toISOString().slice(11, 19)} +0000] "GET / HTTP/1.1" ${code} ${code === 200 ? 5120 : 197} "${ip === CLIENT ? 'Mozilla/5.0 (Windows NT 10.0)' : 'python-requests/2.31'}"`;
    setupIsland(ctx, 12, 11, [[8, 0, 12, 6]], [
      ['tree', 0.7, 0.8, 1.1], ['tree', 0.6, 5.6], ['tree', 0.6, 10.3, 1.2], ['tree', 2.2, 10.3, 0.9],
      ['bush', 7.6, 10.3], ['bush', 0.6, 2.8], ['bush', 11.3, 7.2], ['rock', 3.4, 0.5], ['rock', 9.6, 10.4], ['bush', 7.2, 0.6],
    ]);

    const hacker = new Hacker(1.6, 8.4);
    const server = new Server(10, 3);
    const replicas = [new Server(11.1, 1.9), new Server(8.9, 4.1)];
    const bots = BOTS.map(([x, y]) => new PC(x, y));
    const user = new User(9.6, 8.6, { shirt: 0x2f9e6e });
    world.addChild(hacker.c, server.c, user.c, ...bots.map((b) => b.c));
    hacker.idle(d);
    server.idle(d);
    label(ctx, server, 'Servidor web', 'tienda.example · 203.0.113.10', 0x2f4279, 34);
    label(ctx, hacker, 'Atacante', null, RED, 30);
    label(ctx, user, 'Cliente legítimo', null, 0x1f7a4f, 34);

    const cpu = pill(ctx, server.at(server.h + 18));
    cpu.set('CPU 8% · 40 req/s', 0x1f7a4f);

    // Motor de la inundación: S.rate peticiones/s, el destino depende de S.mode.
    const S = { mode: 'flood', rate: 0, targets: [server], blocked: 0, counter: null };
    let acc = 0;
    d.every((dt) => {
      if (S.rate <= 0) return;
      acc += dt;
      const gap = 1000 / S.rate;
      while (acc >= gap) {
        acc -= gap;
        shoot();
      }
    });

    const wallPoint = (b) => {
      const t = (8 - b.gx) / (10 - b.gx);
      const y = Math.min(5.7, Math.max(1.3, b.gy + t * (3 - b.gy)));
      return P(8, y, 14 + Math.random() * 34);
    };

    // Lo que ve la captura del servidor cuando le llega una petición de bot.
    function logHit(ip) {
      const sp = port();
      log.pkt(ip, SRV, '', 'TCP', SYN(sp), 'syn');
      if (server.offline) {
        log.pkt(SRV, ip, '', 'TCP', `80 → ${sp} [RST, ACK] Seq=1 Ack=1 Win=0 Len=0`, 'bad');
        return;
      }
      if (server.heat > 0.6 && shots % 3 === 0) log.pkt(ip, SRV, '', 'TCP', `[TCP Retransmission] ${SYN(sp)}`, 'bad');
      log.pkt(ip, SRV, '', 'HTTP', 'GET / HTTP/1.1');
      if (shots % 8 === 0) log.cli(access(ip, server.heat > 0.6 ? 503 : 200), server.heat > 0.6 ? 'bad' : '');
    }

    let shots = 0;
    function shoot() {
      shots++;
      const i = Math.floor(Math.random() * bots.length);
      const b = bots[i];
      const ip = BOT_IP[i];
      const from = b.at(48);
      if (S.mode === 'flood') {
        const tgt = S.targets[Math.floor(Math.random() * S.targets.length)];
        const to = jitter(tgt.at(30 + Math.random() * 70), 26);
        fx.packet(from, to, { color: RED, arc: 50 + Math.random() * 70, speed: 560, label: shots % 4 === 0 ? 'GET' : undefined }).then(() => {
          fx.burst(to, tgt.offline ? 0x8a8f9c : 0xff9a2e, 4, 18);
          logHit(ip);
        });
        return;
      }
      const wp = wallPoint(b);
      fx.packet(from, wp, { color: RED, arc: 40 + Math.random() * 40, speed: 560 }).then(() => {
        S.blocked += 1;
        S.counter?.set(Math.min(1, S.blocked / 400), `${(S.blocked * 120).toLocaleString('es-MX')} bloqueadas`, 'firewall + límite');
        const pass = S.mode !== 'wall' && shots % 5 === 0;
        // El borde filtra: el servidor ya no ve esas peticiones, solo queda el registro del borde.
        if (!pass && shots % 3 === 0) {
          log.cli(
            S.mode === 'wall'
              ? `edge-fw: DROP src=${ip} dst=${SRV} proto=TCP dpt=80 regla=deny-botnet`
              : `edge: limiting requests, excess: 10.000 by zone "perip", client: ${ip} → 429`,
            'warn',
          );
        }
        if (pass && S.mode === 'captcha') log.cli(`edge: challenge fallido · client: ${ip} · no llega al servidor`, 'warn');
        if (pass && S.mode === 'ratelimit') {
          log.pkt(ip, SRV, '', 'HTTP', 'GET / HTTP/1.1');
          log.pkt(SRV, ip, '', 'HTTP', 'HTTP/1.1 200 OK  (text/html)  · dentro del límite');
        }
        if (!pass) {
          fx.burst(wp, RED, 6, 22);
          if (S.mode === 'ratelimit' && shots % 3 === 0) fx.float(wp, '429', { color: RED, size: 14, rise: 30, ms: 800 });
          else if (S.mode === 'wall' && shots % 4 === 0) fx.float(wp, '✕', { color: RED, size: 16, rise: 24, ms: 700 });
          return;
        }
        // Las pocas que pasan el límite: en modo CAPTCHA chocan con el desafío.
        const edge = jitter(server.at(46), 20);
        edge.x -= 96;
        fx.packet(wp, edge, { color: 0xff8a3d, arc: 30, speed: 360 }).then(() => {
          if (S.mode === 'captcha') {
            const card = captchaCard();
            card.scale.set(0.7);
            card.position.set(edge.x - 20, edge.y - 30);
            fx.add(card);
            card.mark(false);
            fx.burst(edge, RED, 6, 18);
            d.wait(650).then(() => fx.fadeOut(card, 200));
          } else {
            fx.burst(edge, 0xffb020, 4, 14);
          }
        });
      });
    }

    async function userRequest(outcome) {
      user.setScreen('wait');
      user.setMood('neutral');
      const from = user.at(64);
      const to = server.at(64);
      const sp = port();
      await fx.packet(from, to, { color: BLUE, label: 'GET /', arc: 90, speed: 340 });
      log.pkt(CLIENT, SRV, '', 'TCP', SYN(sp), 'syn');
      log.pkt(CLIENT, SRV, '', 'HTTP', 'GET / HTTP/1.1');
      if (outcome === 'ok') {
        log.pkt(SRV, CLIENT, '', 'HTTP', 'HTTP/1.1 200 OK  (text/html)');
        log.cli(access(CLIENT, 200), 'ok');
        fx.burst(to, BLUE, 6, 18);
        await fx.packet(to, from, { color: GREEN, label: '200 OK', arc: 90, speed: 340 });
        user.setScreen('ok');
        user.setMood('happy');
        fx.float(user.at(user.h + 10), '200 OK', { color: GREEN });
        return;
      }
      fx.burst(to, RED, 10, 30);
      fx.float(to, 'cola llena', { color: RED, size: 13 });
      log.pkt(CLIENT, SRV, '', 'TCP', `[TCP Retransmission] ${SYN(sp)}`, 'bad');
      await d.wait(700);
      log.pkt(SRV, CLIENT, '', 'HTTP', 'HTTP/1.1 503 Service Unavailable', 'bad');
      log.cli(access(CLIENT, 503), 'bad');
      log.cli('! cliente legítimo rechazado', 'note');
      await fx.packet(to, from, { color: 0x9aa3b5, label: '503', arc: 90, speed: 300 });
      user.setScreen('error');
      user.setMood('sad');
      await say(ctx, user, 'Error 503 · Servicio no disponible', { icon: 'cross', iconColor: RED, ms: 1900 });
    }

    async function infect(b, i) {
      await fx.beam(hacker.at(72), b.at(48), { ms: 620 });
      fx.burst(b.at(44), RED, 12);
      const t = fx.terminal({ x: b.top.x, y: b.top.y - 4 }, ['> bot.exe', '> conectando a C2… ok'], { title: `pc-${i + 1}`, color: 0xff8a80 });
      await t.done;
      await d.wait(350);
      b.setScreen('infected');
      b.pulseGlow(d);
      fx.float(b.at(78), 'INFECTADO', { color: RED, size: 13 });
      await fx.fadeOut(t.c, 220);
      b.mark = floatBadge(ctx, b, badge('skull', RED, 22), 12);
    }

    const c2 = [];
    let gauge;

    return {
      async attack() {
        await ui.step(0);
        await d.wait(500);
        await userRequest('ok');
        await d.wait(400);
        await userRequest('ok');
        await d.wait(900);

        await ui.step(1);
        await term(ctx, hacker, ['$ ./propagar.sh 10.0.0.0/24', 'escaneando la red…', '6 equipos vulnerables'], { title: 'atacante', hold: 500 });
        for (const [i, b] of bots.entries()) {
          infect(b, i);
          await d.wait(700);
        }
        await d.wait(2300);

        await ui.step(2);
        for (const b of bots) c2.push(fx.link(hacker.at(80), b.at(70), { color: RED, arc: 46, alpha: 0.55 }));
        await say(ctx, hacker, '6 bots en línea, esperando órdenes', { icon: 'bug', iconColor: RED, ms: 2600 });

        await ui.step(3);
        const scan = term(ctx, hacker, ['$ nmap -p80,443 tienda.example', '80/tcp   open  http', '443/tcp  open  https', 'objetivo: 203.0.113.10'], { title: 'atacante', hold: 600 });
        await d.wait(900);
        for (const dp of [80, 443]) {
          const sp = port();
          log.pkt(ATTACKER, SRV, '', 'TCP', `${sp} → ${dp} [SYN] Seq=0 Win=1024 Len=0`, 'syn');
          log.pkt(SRV, ATTACKER, '', 'TCP', `${dp} → ${sp} [SYN, ACK] Seq=0 Ack=1 Win=65160 Len=0`, 'syn');
          log.pkt(ATTACKER, SRV, '', 'TCP', `${sp} → ${dp} [RST] Seq=1 Win=0 Len=0`, 'syn');
        }
        log.cli('! escaneo de puertos desde 192.0.2.66 (nmap -sS)', 'note');
        const scanLink = fx.link(hacker.at(84), server.at(90), { color: 0xffa000, arc: 120, dash: 6, alpha: 0.95, width: 2.5 });
        await scan;
        await ctx.focus(server.at(70), 1.55, 1000);
        const tgt = fx.target(server.at(66), { size: 96 });
        fx.float(server.at(150), 'OBJETIVO FIJADO', { color: RED, size: 15, ms: 1600 });
        await d.wait(1700);
        await ctx.unfocus(900);
        fx.kill(scanLink);

        await ui.step(4);
        await term(ctx, hacker, ['$ c2 attack 203.0.113.10', '    --flood http --hilos 500'], { title: 'C2', hold: 300 });
        fx.ripple(hacker.at(0), { rx: 170, color: RED });
        await Promise.all(
          bots.map((b, i) =>
            d
              .wait(i * 110)
              .then(() => fx.packet(hacker.at(84), b.at(70), { color: 0x8b1010, label: 'ATACAR', arc: 46, speed: 480 }))
              .then(() => {
                fx.ripple(b.at(0), { rx: 80, color: RED, ms: 600 });
                fx.float(b.at(92), '¡OK!', { color: RED, size: 12 });
              }),
          ),
        );
        await d.wait(600);

        await ui.step(5);
        fx.fadeOut(tgt, 400);
        S.rate = 5;
        let stage = -1;
        const stages = [
          [0.33, 'Se calienta'],
          [0.6, 'Muy cargado'],
          [0.85, '¡Al límite!'],
        ];
        await d.anim(
          10500,
          (t) => {
            S.rate = 5 + t * 45;
            const h = t * 0.95;
            server.setHeat(h);
            const load = Math.round(8 + t * 92);
            cpu.set(`CPU ${load}% · ${Math.round(40 + t * t * 48000).toLocaleString('es-MX')} req/s`, h < 0.33 ? 0x1f7a4f : h < 0.6 ? 0xb07d00 : RED);
            const s = stages.findLastIndex(([v]) => h >= v);
            if (s > stage) {
              stage = s;
              log.cli(
                [
                  'kernel: TCP: request_sock_TCP: Possible SYN flooding on port 80. Sending cookies.',
                  'nginx: [alert] 1024 worker_connections are not enough',
                  'kernel: load average: 38.12, 21.40, 9.87 · CPU 100% · 0 MB libres',
                ][s],
                s === 0 ? 'warn' : 'bad',
              );
              fx.float(server.at(server.h + 46), stages[s][1], { color: s === 0 ? 0xc99400 : s === 1 ? 0xe0701b : RED, size: 15, ms: 1500 });
            }
          },
          'linear',
        );
        server.setAlarm(d, true);
        await say(ctx, server, '¡ALERTA! Saturado', { icon: 'warn', iconColor: RED, dy: 44, ms: 1700 });

        await ui.step(6);
        await userRequest('fail');
        await d.wait(500);

        await ui.step(7);
        gauge = ui.gauge('Factura cloud · por hora');
        gauge.set(0.04, money(12), '1 instancia');
        await d.wait(700);
        for (const [k, r] of replicas.entries()) {
          world.addChild(r.c);
          r.idle(d);
          r.c.scale.set(0.01);
          await d.anim(450, (t) => r.c.scale.set(Math.max(0.01, t)), 'back');
          fx.float(r.at(r.h + 20), '+1 instancia', { color: BLUE, size: 14 });
          log.cli(`autoscaler: CPU 100% > 70% durante 60 s → scale-out a ${k + 2} instancias`, 'warn');
          S.targets.push(r);
          const [b0, b1] = k === 0 ? [12, 180] : [180, 720];
          await d.anim(1300, (t) => gauge.set(0.04 + (k + t) * 0.18, money(b0 + (b1 - b0) * t), `${k + 2} instancias`), 'out');
        }
        userRequest('fail');
        await d.anim(
          5200,
          (t) => {
            for (const r of replicas) r.setHeat(0.2 + t * 0.78);
            const n = Math.round(3 + t * 21);
            gauge.set(0.4 + t * 0.52, money(720 + t * t * 7900), `${n} instancias · CPU 100%`);
          },
          'linear',
        );
        for (const r of replicas) r.setAlarm(d, true);
        await d.wait(1200);

        await ui.step(8);
        gauge.set(1, money(9800), 'Límite de presupuesto alcanzado');
        log.cli('autoscaler: límite de presupuesto alcanzado ($9,800/h) · no se crean más instancias', 'bad');
        log.cli('kernel: Out of memory: Killed process 1312 (nginx) total-vm:2048000kB\nsystemd: nginx.service: Failed with result \'oom-kill\'.', 'bad');
        for (const [i, srv] of [replicas[0], server, replicas[1]].entries()) {
          const x0 = srv.c.x;
          await d.anim(500, (t) => (srv.c.x = x0 + Math.sin(t * 60) * 4 * (1 - t)), 'linear');
          srv.setAlarm(d, false);
          srv.setOffline(true);
          fx.burst(srv.at(70), 0xff7a1a, 22, 90);
          fx.burst(srv.at(100), 0x4a4f5a, 14, 70);
          fx.smoke(srv.at(srv.h - 10), () => srv.offline && !srv.c.destroyed);
          fx.float(srv.at(srv.h + 30), 'OFFLINE', { color: 0x3e424c, size: 16, ms: 1800 });
          await d.wait(i === 1 ? 200 : 350);
        }
        cpu.set('OFFLINE · 0 respuestas', 0x3e424c);
        S.rate = 18;
        await d.wait(900);
        await userRequest('fail');
        await d.wait(600);
      },

      async defense() {
        await ui.step(0);
        const provider = new Cloud(9.4, 2.2, { z: 400, color: 0xffb547, under: 0xe58e1f, icon: 'shield', iconColor: 0xffffff });
        world.addChild(provider.c);
        provider.idle(d);
        await d.tween(provider, { z: 225 }, 1300, 'out');
        label(ctx, provider, 'Proveedor cloud · anti-DDoS', null, 0xb8650a, -provider.z + 46);
        fx.ripple(provider.center, { color: 0xff9a1f, rx: 260, ms: 1200 });
        const marks = bots.map((b) => fx.link(provider.center, b.at(70), { color: 0xff9a1f, arc: 0, dash: 8, alpha: 0.7, width: 2 }));
        bots.forEach((b, i) => d.wait(i * 120).then(() => fx.float(b.at(100), 'IP sospechosa', { color: 0xc46a00, size: 12, ms: 1600 })));
        log.cli('edge: anomalía · 48 000 req/s hacia 203.0.113.10 desde 6 IPs · user-agent python-requests', 'warn');
        await say(ctx, provider, 'Tráfico anómalo: 48 000 req/s desde 6 IPs', { icon: 'warn', iconColor: 0xe58e1f, ms: 2600, dy: 4 });
        marks.forEach((m) => fx.fadeOut(m, 300));

        await ui.step(1);
        const wall = new Firewall(8, 3.5, 5);
        wall.c.zIndex = 12.9; // delante de los bots, detrás del servidor
        world.addChild(wall.c);
        wall.c.scale.y = 0.01;
        S.mode = 'wall';
        S.rate = 24;
        S.counter = ui.meter('Peticiones filtradas');
        await d.anim(800, (t) => (wall.c.scale.y = Math.max(0.01, t)), 'back');
        label(ctx, wall, 'Firewall', 'deny botnet', 0xb6512f, 46);
        await term(ctx, provider, ['firewall: deny 6 IPs de la botnet', 'filtro por origen + reputación', 'estado: ACTIVO'], { title: 'borde', hold: 900, dy: 0 });
        // Sin basura entrando, el servidor reinicia y se enfría.
        log.cli(`edge-fw: regla deny-botnet ACTIVA · ${BOT_IP.join(', ')}`, 'ok');
        cpu.set('Reiniciando…', 0x5b6785);
        await d.wait(600);
        log.cli('systemd: Started nginx.service - A high performance web server.', 'ok');
        server.setOffline(false);
        server.setHeat(0.55);
        for (const r of replicas) fx.fadeOut(r.c, 600);
        S.targets = [server];
        gauge.set(0.2, money(160), 'reduciendo instancias');
        await d.anim(2200, (t) => {
          server.setHeat(0.55 - t * 0.3);
          cpu.set(`CPU ${Math.round(60 - t * 30)}%`, 0xb07d00);
        });

        await ui.step(2);
        S.mode = 'ratelimit';
        log.cli('edge: limit_req zone=perip rate=10r/s · lo que excede → 429 Too Many Requests', 'ok');
        await say(ctx, provider, 'Máx. 10 req/s por IP → 429 Too Many Requests', { icon: 'bolt', iconColor: 0xe58e1f, ms: 3200, dy: 4 });
        await d.anim(1500, (t) => {
          server.setHeat(0.25 - t * 0.1);
          cpu.set(`CPU ${Math.round(30 - t * 10)}%`, 0x1f7a4f);
        });

        await ui.step(3);
        S.mode = 'captcha';
        log.cli('edge: modo bajo ataque · cada visitante resuelve un desafío antes de llegar al servidor', 'ok');
        const dome = new Graphics();
        const dc = server.at(40);
        dome.ellipse(dc.x, dc.y, 110, 96).fill({ color: 0x5aa0ff, alpha: 0.12 });
        dome.ellipse(dc.x, dc.y, 110, 96).stroke({ width: 3, color: 0x5aa0ff, alpha: 0.6 });
        dome.moveTo(dc.x + 90 * Math.cos(Math.PI * 1.15), dc.y + 90 * Math.sin(Math.PI * 1.15)).arc(dc.x, dc.y, 90, Math.PI * 1.15, Math.PI * 1.45).stroke({ width: 5, color: 0xffffff, alpha: 0.6, cap: 'round' });
        labels.addChild(dome);
        fx.pop(dome, 500);
        dome.pivot.set(dc.x, dc.y);
        dome.position.set(dc.x, dc.y);
        fx.float(server.at(server.h + 60), 'MODO BAJO ATAQUE', { color: 0x2f6fd6, size: 15, ms: 1800 });
        await d.wait(1600);
        // El usuario real resuelve el desafío.
        const card = captchaCard();
        card.position.set(user.top.x, user.top.y - 30);
        fx.add(card);
        await fx.pop(card);
        await d.wait(900);
        card.mark(true);
        log.cli(`edge: challenge superado · client: ${CLIENT} · reenviado al servidor`, 'ok');
        fx.float(user.at(user.h + 60), 'Humano ✓', { color: GREEN, size: 14 });
        await d.wait(700);
        fx.fadeOut(card, 250);
        await userRequest('ok');
        await d.wait(900);

        await ui.step(4);
        gauge.set(0.04, money(14), '1 instancia · normal');
        log.cli('autoscaler: CPU 8% → scale-in a 1 instancia\n! servicio restablecido', 'ok');
        S.rate = 10;
        server.setAlarm(d, false);
        await say(ctx, hacker, '¿¡Por qué ya no cae!?', { icon: 'cross', iconColor: RED, ms: 1800 });
        await d.anim(2600, (t) => {
          S.rate = 10 * (1 - t);
          server.setHeat(0.15 * (1 - t));
          cpu.set(`CPU ${Math.round(20 - t * 12)}% · normal`, 0x1f7a4f);
        });
        c2.forEach((l) => fx.fadeOut(l, 500));
        S.rate = 0;
        await userRequest('ok');
        await d.wait(300);
        await userRequest('ok');
        await d.wait(600);
      },
    };
  },
};
