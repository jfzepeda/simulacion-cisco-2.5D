const $ = (id) => document.getElementById(id);

const els = {
  chip: $('phase-chip'),
  title: $('scene-title'),
  tag: $('scene-tag'),
  stepper: $('stepper'),
  num: $('caption-num'),
  capTitle: $('caption-title'),
  capText: $('caption-text'),
  widgets: $('widgets'),
  cta: $('cta'),
};

function widget(title, cls) {
  const el = document.createElement('div');
  el.className = `widget ${cls}`;
  el.innerHTML = `<h3>${title}</h3>`;
  els.widgets.append(el);
  return el;
}

const ARC = (cx, cy, r, a0, a1) => {
  const p = (f) => [cx + r * Math.cos(Math.PI + f * Math.PI), cy + r * Math.sin(Math.PI + f * Math.PI)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
};

export const ui = {
  steps: [],

  setScene(scene) {
    document.documentElement.style.setProperty('--accent', scene.color);
    els.title.textContent = scene.title;
    els.tag.textContent = scene.tag;
  },

  setPhase(phase) {
    els.chip.textContent = phase === 'defense' ? 'Defensa' : 'Ataque';
    els.chip.classList.toggle('defense', phase === 'defense');
  },

  setSteps(steps) {
    this.steps = steps;
    els.stepper.innerHTML = steps.map((s, i) => `<li title="${s.title}"><span class="n">${i + 1}</span><span class="t">${s.title}</span></li>`).join('');
  },

  // Los guiones hacen `await ui.step(i)`: en modo paso a paso, gate() espera la barra espaciadora.
  async step(i) {
    if (i > 0) await this.gate?.();
    [...els.stepper.children].forEach((li, k) => {
      li.className = k < i ? 'done' : k === i ? 'active' : '';
    });
    const s = this.steps[i];
    els.num.textContent = i + 1;
    els.capTitle.textContent = s.title;
    els.capText.innerHTML = s.text;
  },

  finish(title, html) {
    [...els.stepper.children].forEach((li) => (li.className = 'done'));
    els.num.textContent = '✓';
    els.capTitle.textContent = title;
    els.capText.innerHTML = html;
  },

  idle(title, html) {
    [...els.stepper.children].forEach((li) => (li.className = ''));
    els.num.textContent = '·';
    els.capTitle.textContent = title;
    els.capText.innerHTML = html;
  },

  clearWidgets() {
    els.widgets.replaceChildren();
  },

  // Velocímetro semicircular verde→amarillo→rojo.
  gauge(title) {
    const el = widget(title, 'gauge');
    el.insertAdjacentHTML(
      'beforeend',
      `<svg viewBox="0 0 230 128" aria-hidden="true">
        <path d="${ARC(115, 112, 92, 0, 0.5)}" stroke="#2fbf71" stroke-width="16" fill="none"/>
        <path d="${ARC(115, 112, 92, 0.5, 0.78)}" stroke="#f2b31d" stroke-width="16" fill="none"/>
        <path d="${ARC(115, 112, 92, 0.78, 1)}" stroke="#e5352b" stroke-width="16" fill="none"/>
        <g class="needle" style="transform-origin:115px 112px;transition:transform .35s cubic-bezier(.3,1.4,.5,1)">
          <path d="M111 112 L115 30 L119 112 Z" fill="#1b2440"/>
        </g>
        <circle cx="115" cy="112" r="9" fill="#1b2440"/>
        <circle cx="115" cy="112" r="4" fill="#fff"/>
      </svg>
      <div class="gauge-value">$0</div>
      <div class="gauge-sub"></div>`,
    );
    const needle = el.querySelector('.needle');
    const val = el.querySelector('.gauge-value');
    const sub = el.querySelector('.gauge-sub');
    const api = {
      set(frac, value, subText = '') {
        const f = Math.max(0, Math.min(1, frac));
        needle.style.transform = `rotate(${-90 + f * 180}deg)`;
        val.textContent = value;
        val.style.color = f > 0.78 ? '#e5352b' : f > 0.5 ? '#c98a00' : '#1b2440';
        sub.textContent = subText;
      },
    };
    api.set(0, '$0');
    return api;
  },

  // Barra de nivel con textos a izquierda y derecha.
  meter(title) {
    const el = widget(title, 'meter');
    el.insertAdjacentHTML('beforeend', `<div class="meter-bar"><div class="meter-fill"></div></div><div class="meter-text"><span></span><span></span></div>`);
    const fill = el.querySelector('.meter-fill');
    const [l, r] = el.querySelectorAll('.meter-text span');
    return {
      set(frac, left, right, color) {
        fill.style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
        if (color) fill.style.background = color;
        l.textContent = left;
        r.textContent = right;
      },
    };
  },

  // Tabla pequeña (ARP, bindings). row(i, celdas, clase) la actualiza.
  table(title, head, rows) {
    const el = widget(title, 'tablew');
    const tbl = document.createElement('table');
    tbl.className = 'table';
    tbl.innerHTML = `<thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody></tbody>`;
    el.append(tbl);
    const body = tbl.querySelector('tbody');
    const api = {
      row(i, cells, cls = '') {
        let tr = body.children[i];
        if (!tr) {
          tr = document.createElement('tr');
          body.append(tr);
        }
        tr.className = cls;
        tr.innerHTML = cells.map((c) => `<td>${c}</td>`).join('');
      },
      // Reemplaza todas las filas: [[celdas, clase], ...]
      set(list) {
        body.replaceChildren();
        list.forEach(([cells, cls], i) => api.row(i, cells, cls));
      },
    };
    rows.forEach((r, i) => api.row(i, r));
    return api;
  },

  cta(label, onClick, cls = '') {
    els.cta.innerHTML = '';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    b.addEventListener('click', onClick, { once: true });
    els.cta.append(b);
  },

  hideCta() {
    els.cta.innerHTML = '';
  },
};
