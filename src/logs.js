// Ventana flotante "Mostrar logs": captura estilo Wireshark + consola (router, switch o servidor).
const $ = (id) => document.getElementById(id);
const win = $('logwin');
const btn = $('btn-logs');
const bar = $('logwin-bar');
const wsWrap = $('ws-wrap');
const wsBody = $('ws-body');
const cli = $('cli');
const status = $('logwin-status');
const filterBox = $('logwin-filter');
const where = $('logwin-where');
const tabs = [...win.querySelectorAll('[role="tab"]')];

const MAX = 400; // filas visibles; las más viejas se descartan
let count = 0;
let cfg = null;
let clock = () => 0;
let tab = 'ws';

// Añade al final y sigue al último renglón solo si el usuario ya estaba abajo.
function append(box, list, el) {
  const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  list.append(el);
  if (list.children.length > MAX) list.firstElementChild.remove();
  if (atBottom) box.scrollTop = box.scrollHeight;
}

function setTab(t) {
  tab = t;
  for (const b of tabs) b.setAttribute('aria-selected', String(b.dataset.tab === t));
  wsWrap.hidden = t !== 'ws';
  filterBox.hidden = t !== 'ws';
  cli.hidden = t !== 'cli';
  where.textContent = cfg ? (t === 'ws' ? cfg.capture : cfg.console) : '';
  const box = t === 'ws' ? wsWrap : cli;
  box.scrollTop = box.scrollHeight;
}

function updateStatus() {
  status.textContent = `Paquetes capturados: ${count.toLocaleString('es-MX')} · mostrando los últimos ${Math.min(count, MAX)}`;
}

export const logs = {
  // cfg: { filter, capture, console, mac } o null (diapositivas: sin logs).
  reset(config, clk) {
    cfg = config;
    clock = clk;
    count = 0;
    wsBody.replaceChildren();
    cli.replaceChildren();
    btn.hidden = !cfg;
    if (!cfg) {
      this.show(false);
      return;
    }
    $('logwin-filter-text').textContent = cfg.filter;
    win.classList.toggle('no-mac', !cfg.mac);
    setTab(tab);
    updateStatus();
  },

  show(on) {
    win.hidden = !on;
    btn.textContent = on ? 'Ocultar logs' : 'Mostrar logs';
    btn.setAttribute('aria-expanded', String(on));
    if (on) setTab(tab);
  },

  // Fila de Wireshark. cls colorea como las reglas por defecto (tcp, syn, http, arp, dhcp, tls, bad).
  pkt(src, dst, mac, proto, info, cls = proto.toLowerCase()) {
    if (!cfg) return;
    count++;
    const tr = document.createElement('tr');
    tr.className = cls;
    for (const [i, v] of [count, (clock() / 1000).toFixed(6), src, dst, mac, proto, info].entries()) {
      const td = document.createElement('td');
      td.textContent = v;
      if (i === 4) td.className = 'mac';
      tr.append(td);
    }
    append(wsWrap, wsBody, tr);
    updateStatus();
  },

  // Líneas de consola. cls: cmd | ok | warn | bad | note
  cli(lines, cls = '') {
    if (!cfg) return;
    for (const line of lines.split('\n')) {
      const div = document.createElement('div');
      div.className = cls;
      div.textContent = line || ' ';
      append(cli, cli, div);
    }
  },
};

btn.addEventListener('click', () => logs.show(win.hidden));
$('logwin-close').addEventListener('click', () => logs.show(false));
for (const b of tabs) b.addEventListener('click', () => setTab(b.dataset.tab));

// Arrastrar la ventana desde la barra superior.
bar.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  const r = win.getBoundingClientRect();
  const dx = e.clientX - r.left;
  const dy = e.clientY - r.top;
  bar.setPointerCapture(e.pointerId);
  const move = (ev) => {
    win.style.left = `${Math.max(0, Math.min(innerWidth - 80, ev.clientX - dx))}px`;
    win.style.top = `${Math.max(0, Math.min(innerHeight - 40, ev.clientY - dy))}px`;
    win.style.right = 'auto';
  };
  bar.addEventListener('pointermove', move);
  bar.addEventListener('pointerup', () => bar.removeEventListener('pointermove', move), { once: true });
});
