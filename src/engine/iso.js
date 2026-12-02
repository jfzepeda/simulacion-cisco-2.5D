// Proyección isométrica 2:1. x, y en casillas; z en píxeles hacia arriba.
export const TW = 96;
export const TH = 48;
const HW = TW / 2;
const HH = TH / 2;

export const P = (x, y, z = 0) => ({ x: (x - y) * HW, y: (x + y) * HH - z });

const flat = (...points) => points.flatMap((p) => [p.x, p.y]);

export function shade(c, f) {
  let r = (c >> 16) & 255;
  let g = (c >> 8) & 255;
  let b = c & 255;
  if (f < 1) {
    r *= f;
    g *= f;
    b *= f;
  } else {
    const t = f - 1;
    r += (255 - r) * t;
    g += (255 - g) * t;
    b += (255 - b) * t;
  }
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
}

export function mix(a, b, t) {
  const ch = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

// Color interpolado sobre una lista de paradas [[t, color], ...].
export function ramp(stops, t) {
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      const [t1, c1] = stops[i];
      return mix(c0, c1, (t - t0) / (t1 - t0));
    }
  }
  return stops[stops.length - 1][1];
}

// Caja isométrica: cara superior, cara frontal izquierda (plano y+d) y frontal derecha (plano x+w).
export function box(g, x, y, w, d, h, color, z = 0, o = {}) {
  const top = o.top ?? shade(color, 1.16);
  const left = o.left ?? color;
  const right = o.right ?? shade(color, 0.76);
  const A = P(x, y, z + h);
  const B = P(x + w, y, z + h);
  const C = P(x + w, y + d, z + h);
  const D = P(x, y + d, z + h);
  const B0 = P(x + w, y, z);
  const C0 = P(x + w, y + d, z);
  const D0 = P(x, y + d, z);
  g.poly(flat(D, C, C0, D0)).fill(left);
  g.poly(flat(C, B, B0, C0)).fill(right);
  g.poly(flat(A, B, C, D)).fill(top);
  if (o.edge !== false) {
    g.moveTo(D.x, D.y).lineTo(C.x, C.y).lineTo(B.x, B.y).stroke({ width: 1, color: 0xffffff, alpha: 0.28 });
  }
  return g;
}

// Rectángulo sobre la cara izquierda (plano y = cte).
export function quadY(g, y, x0, x1, z0, z1, color, alpha = 1) {
  return g.poly(flat(P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1))).fill({ color, alpha });
}

// Rectángulo sobre la cara derecha (plano x = cte).
export function quadX(g, x, y0, y1, z0, z1, color, alpha = 1) {
  return g.poly(flat(P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1))).fill({ color, alpha });
}

// Rectángulo horizontal (plano z = cte).
export function quadZ(g, z, x0, x1, y0, y1, color, alpha = 1) {
  return g.poly(flat(P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z))).fill({ color, alpha });
}

// Sombra suave sobre el suelo.
export function groundShadow(g, rx, alpha = 0.18, dx = 0, dy = 0) {
  return g.ellipse(dx, dy, rx * HW, rx * HH).fill({ color: 0x1b2440, alpha });
}
