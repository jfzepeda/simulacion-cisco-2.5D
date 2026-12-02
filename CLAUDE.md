# CLAUDE.md

Simulación educativa en 2.5D (isométrica) de tres ataques de red: DDoS, ARP spoofing y DHCP starvation. Cada uno tiene un ataque y una defensa. Basada en la presentación `Tres ataques a una red.pdf` (paleta, textos y defensas salen de ahí).

## Stack y comandos

- Vite + PixiJS v8, JavaScript vanilla (ES modules). Excepción: la diapositiva «Equipo» monta con React un componente shadcn en `src/components/ui/` (TSX, Tailwind v4 sin preflight en `src/tailwind.css`; los tokens de shadcn apuntan a la paleta de `style.css`).
- Gestor de paquetes: **pnpm** (`pnpm-lock.yaml`). No uses npm ni yarn: crearían otro lockfile.
- `pnpm app` (instala, levanta y abre el navegador) · `pnpm dev` · `pnpm build` · `pnpm preview`.
- No hay tests ni linter. `pnpm build` es la verificación mínima de sintaxis; lo demás se verifica viendo la simulación.
- Textos de UI, narración y comentarios en **español**.

## Arquitectura

- `src/main.js` carga una escena: destruye la anterior, crea un `Director` **nuevo por corrida**, arma las capas y llama a `scene.create(ctx)`. El flujo es: Iniciar → `attack()` → botón «Ver cómo se defiende» → `defense()` → «Repetir».
- `src/ui.js` es todo lo HTML: pasos, narración, botones y widgets (`gauge`, `meter`, `table`). Los widgets se apilan arriba a la derecha del canvas.
- `src/logs.js` es la ventana flotante «Mostrar logs» (pestañas Wireshark y Consola). Se vacía en cada `load()`; guarda las últimas 400 filas/líneas.
- `SCENES = [team, intro, ddos, arp, dhcp, outro]`. Equipo, Introducción y Conclusiones son **diapositivas** (`kind: 'slide'`): HTML arriba (`#slide`) e isla 2.5D animada debajo; ocultan narración, Pausa, Reiniciar y logs. Una tarjeta con `data-go="<id>"` abre esa escena.
- `src/engine/` es el motor: `iso.js` (proyección), `art.js` (dibujo de equipos e íconos), `fx.js` (efectos), `director.js` (reloj).
- `src/scenes/*.js` son los guiones; `common.js` reúne ayudas compartidas (`label`, `term`, `say`, `wire`, `via`, `rev`, `floatBadge`, `pill`, `Pool`, `captchaCard`, `ghost`).

### Contrato de una escena

```js
export default {
  id, title, icon /* 'bolt' | 'link' | 'db' */, color /* CSS */, tag, intro,
  bounds: { x0, x1, y0, y1 },          // rectángulo del mundo que la cámara encuadra
  logs: { filter, capture, console, mac }, // textos de la ventana de logs; mac=false oculta la columna MAC
  attackSteps: [{ title, text }],       // text admite HTML (<code>, <b>, <i>)
  defenseSteps: [{ title, text }],
  create(ctx) { /* construye la escena */ return { async attack() {}, async defense() {} }; },
};
```

- `ctx` = `{ d, fx, ui, log, ground, world, labels, fxLayer, zoom, focus, unfocus }`.
- `log.pkt(origen, destino, macOrigen, protocolo, info, clase)` agrega una fila de Wireshark (clases: `tcp syn http arp dhcp tls bad`; por defecto el protocolo en minúsculas). `log.cli(texto, clase)` agrega líneas a la consola (`\n` separa líneas; clases: `cmd ok warn bad note`). El tiempo sale del director.
- Diapositiva: `{ id, kind: 'slide', title, icon, color, tag, bounds, html, create(ctx) { return {}; } }`. Si `create` devuelve `dispose`, `load()` lo llama antes de cambiar de escena (así se desmonta React). Sus animaciones en bucle usan `d.loop` / `d.every`.
- Cada `ui.step(i)` del guion debe corresponder al índice de `attackSteps` / `defenseSteps`, y se llama **con `await`**: en modo paso a paso (el predeterminado) `ui.step(i>0)` espera la barra espaciadora o el botón «Siguiente paso» (`ui.gate` en `main.js`). Sin `await` el guion no se detiene.
- Para agregar una escena: crea el archivo, impórtalo en `SCENES` de `main.js` y, si necesitas otro ícono en la barra lateral, agrégalo a `ICONS`.

## Reglas que no son obvias

- **Todo el tiempo pasa por el director** (`d.wait`, `d.anim`, `d.tween`, `d.every`, `d.loop`). Nunca uses `setTimeout`, `setInterval` ni `requestAnimationFrame`: se saltarían la pausa, la velocidad y el reinicio.
- **Reiniciar no lanza errores.** El director descartado devuelve una promesa que nunca se resuelve (`HANG`), así que el guion viejo se queda detenido en su `await`. Por eso `main.js` compara `r !== run` después de cada `await`.
- **Las tareas por cuadro deben revisar `destroyed`** y devolver `true` para terminar. Llamar `clear()` sobre un `Graphics` destruido truena en Pixi v8 (ejemplo: `Server.idle`).
- **Coordenadas:** `P(x, y, z)` en `iso.js` convierte casillas (x, y) y altura en píxeles (z) a pantalla, con `TW=96`, `TH=48`. Cada equipo dibuja en coordenadas locales con origen en el centro de su casilla a nivel del suelo. Usa `dev.at(dz)` y `dev.top` para anclar efectos.
- **Capas:** `ground` (isla, cables) → `world` (equipos, ordenados por `zIndex = gx + gy`) → `labels` (etiquetas, pool) → `fxLayer` (paquetes, globos, terminales). Para objetos largos el `zIndex` automático falla; asígnalo a mano (`Firewall` en `ddos.js` usa `12.9`).
- **Caras visibles de una caja:** la izquierda es el plano `y = cte` (`quadY`) y la derecha el plano `x = cte` (`quadX`). Pantallas, puertos y LEDs van en la cara izquierda.
- **Pixi v8:** `arc()` sin `moveTo()` antes traza una línea desde el origen; ya causó una línea suelta en el domo de DDoS.
- **`bounds` deja margen a la derecha** para que los widgets no tapen la escena. Si mueves equipos hacia la esquina derecha de la isla, revisa que no queden bajo el velocímetro o las tablas, también en 1280×720.
- **Cables por equipo con `wire()`**, para poder atenuarlos (`W.a.g.alpha`) cuando se apaga un puerto. Las rutas de paquetes se componen con `via(rutaA, rev(rutaB))`.
- **`[hidden]` lleva `display: none !important`** en `style.css`: sin eso, un elemento con `display: grid/flex` ignora el atributo `hidden`.
- El canvas sigue al `#viewport` con un `ResizeObserver` (no solo al resize de la ventana): al ocultar la narración en las diapositivas el viewport crece.
- `main.js` espera a que carguen las fuentes (`document.fonts.load`) antes de iniciar Pixi; si se agrega una fuente nueva, súmala ahí.

## Cómo verificar cambios visuales

- Corre `pnpm dev` y recorre ataque y defensa completos de la escena tocada. Usa `?speed=3` para ir rápido.
- Selectores útiles para automatizar (por ejemplo con puppeteer-core y el Chrome del sistema, que no está en las dependencias): `#cta button`, `.nav-item[data-id="intro|ddos|arp|dhcp|outro"]`, `.slide-card[data-go]`, `#btn-pause`, `#btn-restart`, `#btn-logs`, `[data-tab="ws|cli"]`, `#btn-auto` (púlsalo para que la corrida avance sola; si no, cada paso espera la tecla Espacio).

- La barra espaciadora hace clic en `#cta button` y se bloquea su efecto normal en botones enfocados (se usa Enter para ellos).
- Revisa que la consola no tenga errores, sobre todo al reiniciar o cambiar de escena a media corrida.
