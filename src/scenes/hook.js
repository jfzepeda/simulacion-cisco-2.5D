// Diapositiva de arranque: dos cifras sin contexto, para abrir la presentación.
const CLOUD = `<svg viewBox="0 0 64 40" width="150" aria-label="Cloudflare" role="img"><path fill="#f38020" d="M50 38H8a8 8 0 0 1-1-15.9A12 12 0 0 1 26 12a16 16 0 0 1 30 8 9 9 0 0 1-6 18z"/></svg>`;

export default {
  id: 'hook',
  kind: 'slide',
  title: 'Cifras',
  icon: 'cloud',
  color: '#f38020',
  tag: 'Para empezar',
  bounds: { x0: -100, x1: 100, y0: -100, y1: 100 },
  html: `
    <div class="hook">
      <div class="hook-row">${CLOUD}<span style="color:#f38020">197,400</span></div>
      <div class="hook-row"><span style="color:#000">17,000 CVE</span></div>
    </div>`,
  create() {
    return {};
  },
};
