// Reloj propio de cada corrida: todo (esperas, tweens, bucles) avanza con él,
// así la pausa congela la escena y al reiniciar se descarta el director entero.
const EASE = {
  linear: (t) => t,
  in: (t) => t * t * t,
  out: (t) => 1 - (1 - t) ** 3,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
};

// Un director descartado devuelve esta promesa: el guion viejo se queda esperando para siempre.
const HANG = new Promise(() => {});

export class Director {
  constructor(ticker) {
    this.ticker = ticker;
    this.time = 0;
    this.paused = false;
    this.dead = false;
    this.speed = 1;
    this.tasks = new Set();
    this._tick = (tk) => this.tick(tk.deltaMS);
    ticker.add(this._tick);
  }

  tick(ms) {
    if (this.paused || this.dead) return;
    const dt = Math.min(ms, 50) * this.speed;
    this.time += dt;
    for (const task of [...this.tasks]) {
      if (this.dead) return;
      if (task(dt, this.time) === true) this.tasks.delete(task);
    }
  }

  dispose() {
    this.dead = true;
    this.tasks.clear();
    this.ticker.remove(this._tick);
  }

  // Tarea por cuadro; devuelve true para terminar. Retorna la función para detenerla.
  every(fn) {
    if (this.dead) return () => {};
    this.tasks.add(fn);
    return () => this.tasks.delete(fn);
  }

  // Llama fn cada `ms` milisegundos (de reloj de escena).
  loop(ms, fn) {
    let acc = 0;
    return this.every((dt) => {
      acc += dt;
      while (acc >= ms) {
        acc -= ms;
        fn();
      }
    });
  }

  wait(ms) {
    if (this.dead) return HANG;
    return new Promise((res) => {
      let e = 0;
      this.tasks.add((dt) => {
        e += dt;
        if (e >= ms) {
          res();
          return true;
        }
      });
    });
  }

  // Progreso 0→1 con easing; fn(t) se llama cada cuadro.
  anim(ms, fn, ease = 'inOut') {
    if (this.dead) return HANG;
    const E = EASE[ease];
    return new Promise((res) => {
      let e = 0;
      this.tasks.add((dt) => {
        e += dt;
        const k = Math.min(1, e / ms);
        fn(E(k), k);
        if (k >= 1) {
          res();
          return true;
        }
      });
    });
  }

  tween(obj, to, ms, ease = 'inOut') {
    const from = {};
    for (const k in to) from[k] = obj[k];
    return this.anim(
      ms,
      (t) => {
        if (obj.destroyed) return;
        for (const k in to) obj[k] = from[k] + (to[k] - from[k]) * t;
      },
      ease,
    );
  }
}
