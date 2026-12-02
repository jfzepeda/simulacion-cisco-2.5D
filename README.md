# Tres ataques a una red · Simulación

Simulación gráfica en 2.5D (vista isométrica) de los tres ataques que reprodujimos en el laboratorio de Cisco: **DDoS**, **ARP spoofing** y **DHCP starvation**. Cada simulación muestra el ataque paso a paso y después cómo se defiende.

Hecha con [PixiJS v8](https://pixijs.com) y [Vite](https://vite.dev). Todos los equipos, personajes e íconos están dibujados en código; no hay imágenes.

> Material educativo. Todo se hizo en un entorno controlado, con permiso y sin tocar redes reales. Las IPs, MACs y dominios que aparecen son de ejemplo.

## Requisitos

- Node.js `^20.19` o `>=22.12`
- [pnpm](https://pnpm.io) (`npm install -g pnpm` o `corepack enable`)
- Un navegador moderno (Chrome, Edge, Firefox, Safari)

## Cómo correrla

```bash
pnpm app
```

Instala las dependencias, levanta el servidor y abre la simulación en el navegador (normalmente http://localhost:5173). Para detenerla, `Ctrl + C` en la terminal.

Si las dependencias ya están instaladas y no quieres que se abra el navegador: `pnpm dev`.

Para generar la versión estática:

```bash
pnpm build     # genera la carpeta dist/
pnpm preview   # la sirve localmente para revisarla
```

La carpeta `dist/` se puede subir tal cual a cualquier hosting estático.

## Cómo se usa

- **Barra lateral:** arriba la **Introducción** (de qué trata, los tres ataques y el equipo; cada tarjeta abre su simulación), luego los tres ataques y al final las **Conclusiones**. Las dos diapositivas tienen debajo una isla 2.5D animada.
- **Iniciar simulación:** arranca el ataque. Abajo se ven los pasos numerados y la explicación de cada uno.
- **Ver cómo se defiende →:** aparece al terminar el ataque y continúa con la defensa sobre la misma escena.
- **Pausa / Continuar:** congela la animación, útil para explicar un paso con calma.
- **Paso a paso (por defecto):** la simulación se detiene al terminar cada paso numerado. La **barra espaciadora** (o el botón «Siguiente paso») pasa al siguiente. La barra espaciadora también activa el botón principal de abajo: Iniciar, Ver cómo se defiende y Repetir.
- **Automático:** con el botón encendido los pasos avanzan solos, sin esperar. Se puede encender o apagar en cualquier momento.
- **Reiniciar:** vuelve a empezar el ataque desde cero.
- **Mostrar logs:** abre una ventana flotante (se arrastra desde su barra y se redimensiona desde la esquina) con dos pestañas que se llenan en vivo:
  - **Wireshark:** la captura de paquetes. En DDoS, la ráfaga de `SYN` y `GET` de los bots; en ARP spoofing, las respuestas ARP falsas marcadas como IP duplicada; en DHCP starvation, un `DISCOVER` tras otro, cada uno con una MAC distinta.
  - **Consola:** lo que se vería en el servidor, el router o el switch. En DDoS, el access log de nginx y los avisos del kernel; en ARP spoofing, `arp -a` y `show ip arp` con dos IPs que comparten la misma MAC; en DHCP starvation, el debug del servidor DHCP, `show ip dhcp pool` agotado y la violación de port-security.
- **Velocidad:** agrega `?speed=` a la URL, por ejemplo `http://localhost:5173/?speed=1.5` (más rápido) o `?speed=0.75` (más lento).

> Las fuentes (DM Sans y JetBrains Mono) se cargan de Google Fonts. Sin internet se usa la fuente del sistema y la simulación funciona igual.

## Qué muestra cada simulación

### DDoS · ataca la disponibilidad

**Ataque:** tráfico normal → el hacker infecta PCs con rayos y aparece un script sobre cada una → se ponen rojas y forman una botnet → fija el servidor como objetivo → manda la orden de ataque → inundación de peticiones: el servidor pasa de azul a amarillo, naranja, rojo y alerta → un cliente legítimo recibe `503` → la nube autoescala y el velocímetro de la factura se dispara → colapso total.

**Defensa:** el proveedor cloud detecta el ataque → firewall que filtra por origen → rate limiting (`429 Too Many Requests`) → modo bajo ataque con CAPTCHA (los bots fallan, la persona pasa) → servicio restablecido y factura normal.

### ARP spoofing · ataca la confidencialidad

**Ataque:** red normal con la tabla ARP de la víctima → la víctima pregunta por broadcast quién es el router → el atacante responde que él es el router → la caché queda envenenada → hombre en el medio: el atacante lee las credenciales y reenvía el tráfico → la víctima no nota nada.

**Defensa:** DHCP snooping arma la tabla de confianza → Dynamic ARP Inspection en el switch → el ARP falso se descarta y se registra → la caché se corrige → el tráfico vuelve a ir directo al router.

### DHCP starvation · deja sin red a equipos nuevos

**Ataque:** cómo funciona DHCP (DISCOVER → OFFER → REQUEST → ACK) → el atacante inventa MACs falsas (fantasmas) → pide IPs sin parar y el pool se vacía → pool agotado → un equipo real llega y se queda con una IP `169.254.x.x` (APIPA), sin red.

**Defensa:** DHCP snooping con puerto de confianza → port-security con máximo 2 MAC por puerto → a la tercera MAC el puerto del atacante queda `err-disabled` → se liberan las IPs robadas → el equipo real obtiene su IP.

## Estructura

```
index.html          Layout: barra lateral, escenario, narración
src/
  main.js           Arranque de Pixi, cámara, navegación y flujo ataque → defensa
  ui.js             Parte HTML: pasos, narración, botones y widgets (velocímetro, medidores, tablas)
  logs.js           Ventana flotante de logs (Wireshark y consola)
  style.css         Estilos (paleta de la presentación)
  engine/
    iso.js          Proyección isométrica y primitivas (cajas, caras)
    art.js          Isla, árboles y equipos dibujados (servidor, PC, router, switch, hacker…)
    fx.js           Efectos: paquetes, rayos, globos, terminales, ondas, humo
    director.js     Reloj de la escena: esperas y animaciones pausables
  scenes/
    intro.js  outro.js         Diapositivas de introducción y conclusiones
    ddos.js  arp.js  dhcp.js   Guion de cada simulación
    common.js                  Ayudas compartidas por las escenas
```

## Equipo

Juan Felipe Zepeda · Matías Hidalgo · Daniel Rodríguez · Mateo Flores Caballero · Pablo Ramírez
