# AGENTS.md · Vía al Cielo 3D

Lo lee el agente de IA (Claude Code u OpenCode) al empezar cada conversación. **Antes de tocar nada, lee `docs/diseno.md`**: el diseño manda. Si el código y el diseño no coinciden, se corrige uno de los dos y se apunta en «Decisiones».

Todo en **español**: código (variables, funciones, archivos), comentarios, commits y documentación. Los nombres de las librerías se quedan como son.

## El stack

- **Vite** sirve y compila. **TypeScript** estricto (`strict: true`). **Three.js** dibuja.
- **Supabase Realtime** (`@supabase/supabase-js`) para la carrera: solo presencia y difusión en un canal por sala, sin tablas.
- **Sin Rapier** de momento (decisión 019): el suelo y las colisiones son lógica propia en `src/reglas/torre.ts` y `src/jugador/control.ts`.
- **Vitest** para las pruebas de la lógica y **Playwright** (Chromium sin pantalla) para la captura.
- Sin motor de juego ni framework de interfaz (nada de React, Babylon.js, etc.).
- 1 unidad de Three.js = 1 metro.

## Cómo se organiza

```
src/
  main.ts    arranque: une escena, bucle e interfaz (poca lógica aquí)
  config.ts  TODOS los números que se ajustan jugando (velocidades, saltos, cámara…)
  nucleo/    bucle de paso fijo, entrada (teclado/ratón/mando → una misma estructura)
  jugador/   control.ts (movimiento, LÓGICA PURA) y personaje.ts (dibujo y animación)
  reglas/    mundo (todo lo que se pisa, choca y hace daño, de una semilla), pantallas (cada pantalla como etapa de la carrera), torre (el pozo), ladera (la montaña y el límite del mundo), aire (águilas y viento), vuelo (la avioneta de la cima), valencia (la ciudad y la estación), palau (la subida del Palau de les Arts), tren (el viaje a Madrid), madrid (la estación en trinchera, la escalera, la plaza y la Puerta de Europa), puerta (la subida de la torre, la azotea y el Portal), osos (los de la plaza de Madrid, que persiguen), ratpenat (los murciélagos entre los salientes del Palau), paris (París y la Torre Eiffel), eiffel (la subida de la torre, sus plataformas, la terraza y el Portal hacia Londres), gallos (los gallos voladores) y portalParis (el Portal de llegada, el de Madrid girado), londres (Londres y la subida de The Shard: sus balcones, el mirador y los dos Portales) y londresMarco (dónde está Londres), cuervos (los cuervos que se lanzan en picado), nuevaYork (Nueva York y la subida del Empire State: sus cuerpos escalonados, las terrazas, el mirador y los dos Portales) y nuevaYorkMarco (dónde está Nueva York), ratas (las de la avenida y las terrazas), subidaCara (los salientes en zigzag por una cara que se mete al subir: la Eiffel y The Shard), viajePortal (la escena del Portal), oficinas (dónde va cada mesa y oficinista tras el cristal de las torres), partida (vida, fragmentos, murciélagos), carrera… LÓGICA PURA: sin Three.js, sin DOM, sin red
  bots/      cerebro del escalador del ordenador y simulación de partidas (lógica pura)
  mundo/     escena (luces y ambiente de cada escenario), cámara, torre, cueva.ts, grieta.ts, adornos.ts, montana.ts, aire.ts (águilas, nieve y viento), avioneta.ts (la avioneta y el aeródromo), valencia.ts (la Ciudad de las Artes), palau.ts (los salientes y el mirador del Palau), estacion.ts (la estación de tren), tren.ts (el tren), madrid.ts (Madrid y la Puerta de Europa), puerta.ts (los salientes de la torre y el Portal), oficinas.ts (la gente trabajando tras el cristal), osos.ts (los osos de la plaza), paris.ts (París al atardecer, la Torre Eiffel con sus vigas y la terraza), parisLejos.ts (las vistas: el Sena, el Trocadero y los monumentos de lejos), valenciaLejos.ts (las vistas de Valencia: el Turia, el centro, el Àgora, el puerto) y madridLejos.ts (las de Madrid: la Castellana, el Bernabéu, Cibeles, el Retiro, el Palacio Real, la sierra), formas.ts (las formas comunes de las vistas), londres.ts (Londres bajo la lluvia y The Shard), londresLejos.ts (las vistas de Londres: el Támesis, el London Bridge, el Tower Bridge, el Big Ben, el London Eye, St Paul's, la Torre de Londres, el Gherkin), cuervos.ts (los cuervos), lluvia.ts (la llovizna), nuevaYork.ts (Nueva York al atardecer y el Empire State), ratas.ts (las ratas), gallos.ts (los gallos voladores) y paracaidas.ts (la vela y la mochila), particulas.ts (polvo, destellos, chispas, confeti y brillos de los Portales) y controles.ts (los banderines de los puntos de control), estrellas.ts (las estrellas de cima) y reacciones.ts (los emojis de la carrera) (Three.js)
  fisicas/   mundo Rapier, cápsula del escalador
  red/       protocolo.ts e interpolacion.ts (LÓGICA PURA), sala.ts (Supabase) y ranking.ts (el ranking mundial del 3D, en la API de Vía al Cielo, y el de este dispositivo; decisión 070)
  sonido/    sucesos.ts (qué suena en cada paso, LÓGICA PURA), sintetizador.ts (cómo suena, Web Audio), musica.ts (compone la música de cada escena con la semilla, LÓGICA PURA), instrumentos.ts (los instrumentos de la música y sus notas) y audio.ts (volumen, M, el reproductor de la música)
  modos/     cada modo de juego une reglas, red y pantalla (carrera.ts: la carrera en una sala; viaje.ts: el vuelo de la cima a Valencia; tren.ts: el tren de Valencia a Madrid; viajePortal.ts: el viaje por un Portal, de Madrid a París, de París a Londres y de Londres a Nueva York)
  idiomas/   los textos en castellano (es.ts, el de referencia), valencià (val.ts) e inglés (en.ts) e idioma.ts: `t('clave')`, el idioma elegido (clave `language`, como el 2D), los puestos y los nombres de pantallas y tipos de partida (decisión 072). **Ningún texto que se vea va suelto por el código**: va aquí, en los tres
  ui/        menús, HUD, contador de fps, paneles.ts (cómo se juega, el ranking y los créditos, para el menú y la pausa), fin.ts (el fin con el ranking), tactil.ts (los controles táctiles del móvil: joystick, saltar, cámara con el dedo)
public/modelos/ escalador.glb y escaladora.glb (Kenney, CC0) y su textura
public/musica/  la música de cada zona (generada por Gabi con Gemini; ver docs/creditos.md)
herramientas/  captura.mjs, simular.ts, prueba-red.mjs, sonidos.mjs
docs/          diseno.md, como-se-juega.md, creditos.md, sesiones/
```

- La **lógica avanza a paso fijo** de 1/60 s (`src/nucleo/bucle.ts`). Nunca se mueve nada con «velocidad × dt del fotograma»: se usa el `paso` que recibe `actualizar`, y en `pintar` solo se interpola con `alfa`.
- Las pruebas van junto al archivo que prueban: `algo.ts` → `algo.test.ts`. Todo lo de `src/reglas/` lleva pruebas.
- Presupuesto: 16 ms por fotograma, < 200 llamadas de dibujo, ~300 000 triángulos, texturas de 1024 px.

## Las órdenes

| Orden | Para qué |
|---|---|
| `npm install` | Instalar dependencias (y la primera vez: `npx playwright install chromium`) |
| `npm run dev` | Jugar en local con recarga automática |
| `npm run comprobar` | Comprobar los tipos de TypeScript |
| `npm test` | Pasar las pruebas |
| `npm run build` | Comprobar tipos y generar `dist/` para publicar |
| `npm run captura` | **Ver el juego**: abre Chromium sin pantalla y deja `capturas/captura.png`. Opciones: `--salida`, `--ancho`, `--alto`, `--espera` (ms), `--ruta` (por defecto `"?semilla=1&panel=1"`) y `--teclas` (pulsar antes de capturar: `"Space:60,_:400,Space:60"` = doble salto; `_` espera) |
| `npm run simular` | Simula subidas de la cueva con el escalador del ordenador y enseña una tabla (`npm run simular -- 50 20`: 50 torres, 20 murciélagos; `npm run simular -- 20 - 2`: la grieta, tramo 2, con sus murciélagos; `-- 20 - 3`: la ladera de la montaña, con sus 22 águilas y el viento; `-- 20 30 3`: con 30 águilas; `-- 20 - 4`: el Palau de les Arts, en Valencia, con sus 16 rat penats; `-- 20 - 5`: la Puerta de Europa, en Madrid; `-- 20 - 6`: la Torre Eiffel, en París, con sus 16 gallos; `-- 20 - 7`: The Shard, en Londres, con sus 16 cuervos; `-- 20 - 8`: el Empire State, en Nueva York, con sus 16 ratas). **Después de tocar números de `config.ts` o `REGLAS`, simula** |
| `npm run prueba-red` | **Prueba con dos navegadores** contra Supabase (Ana con la escaladora y Beto con el escalador): se ven, misma semilla, anfitrión, cada uno ve al otro con su aspecto, posición del rival, **una carrera entera** (salida, llegadas, fin y ganador) y relevo del anfitrión. Tarda ~12 minutos (8 etapas; juega en una ventana de 480 × 300, que con SwiftShader va a tiempo real, y la agranda para las capturas: decisión 074). **Mientras corre no se toca el repositorio** (Vite recargaría las páginas). Deja `capturas/red-ana.png`, `capturas/red-beto.png` y `capturas/red-carrera.png`. Necesita el `.env` |
| `npm run prueba-tarde` | **Entrar con la carrera en marcha** (decisión 067): Ana empieza una Rápida · España y París y, ya en Valencia, entra Beto: tiene que verla allí (no en la cueva), al mismo tiempo y siguiéndola, y jugar desde Madrid. ~2 minutos (también en ventana pequeña). Deja `capturas/tarde-beto.png`. Necesita el `.env`. **Después de tocar `modos/carrera.ts` o `red/`, pásala junto con `prueba-red`** |
| `npm run prueba-movil` | **El juego en el móvil** (decisión 069), como en un iPhone 13 tumbado: con Chromium (toques de verdad: el joystick anda, el botón salta, el dedo gira la cámara, texturas ligeras; y, decisión 071, dónde va cada botón, el joystick que no se engancha y el giro de pie a tumbado sin aviso de `resize`) y con **WebKit** (el motor de Safari: arranca sin errores). WebKit se instala una vez con `npx playwright install webkit`. Deja `capturas/movil-*.png`. **Después de tocar `ui/tactil.ts`, `nucleo/entrada.ts` o la escena, pásala** |
| `npm run sonidos` | Graba cada sonido del juego (y 14 s de la música de cada escena) en `capturas/sonidos/*.wav` (con el mismo código del juego) y enseña su duración, pico y volumen. Falla si alguno sale mudo, saturado o cortado. **Después de tocar `src/sonido/sintetizador.ts`, pásalo** (la IA no puede oír: lo mide) |
| `npm run desplegar` | *Pendiente*: subir `dist/` al servidor del centro (falta saber cómo) |

Parámetros de la dirección del juego (los atajos —`altura`, `valencia`, `madrid`, `paris`, `londres`, `nuevayork`, `portal`— y la consola `juego` **solo valen con `npm run dev`**: en el juego publicado se ignoran, decisión 062): `?semilla=N` (torre concreta), `?altura=M` (empieza en el primer saliente desde esa altura; `660` = en la cima, junto a la avioneta), `?valencia=1` (empieza ya en Valencia, al bajar de la avioneta; con `&altura=760`, a media subida del Palau; con `&altura=880`, en el mirador, para bajar en paracaídas), `?madrid=1` (empieza ya en Madrid, en el andén, al bajar del tren; con `&altura=990`, a media subida de la torre; con `&altura=1100`, en la azotea, delante del Portal), `?paris=1` (empieza ya en París, al pie de la rampa del Portal de llegada, mirando a la Torre Eiffel; con `&altura=1150`, subiendo la torre; con `&altura=1320`, en la terraza, delante del Portal hacia Londres), `?londres=1` (empieza ya en Londres, al pie de la rampa del Portal de llegada, mirando a The Shard; con `&altura=1440`, subiéndolo; con `&altura=1540`, en el mirador, delante del Portal hacia Nueva York), `?nuevayork=1` (empieza ya en Nueva York, al pie de la rampa del Portal de llegada, mirando al Empire State; con `&altura=1712`, subiéndolo; con `&altura=1760`, en el mirador, delante del Portal hacia Roma), `?madrid=1&portal=1`, `?paris=1&portal=1`, `?londres=1&portal=1` y `?nuevayork=1&portal=1` (arriba del todo de esa ciudad con sus 3 fragmentos: andando hacia la rampa se abre su Portal), `?portal=1` (en la azotea, con los 3 fragmentos de Madrid: andando hacia la rampa, el Portal se abre), `?aspecto=escaladora` (o `escalador`; sin él, el último elegido en el menú), `?panel=1` (panel de datos, también con **F3**: llamadas de dibujo, triángulos, semilla, altura y postura), `?tactil=1` (los controles táctiles y la escena ligera del móvil, en el ordenador: para probarlos), `?idioma=en` (o `val`, `es`: el juego en ese idioma, sin guardarlo; las herramientas abren el navegador en castellano).

- En la consola del navegador (y en la captura con `--js "…"`) está `juego`: `juego.partida`, `juego.escalador`, `juego.sonido` (`running` = ya suena; antes del primer clic o tecla es `sin crear`), `juego.girarCamara(giro, inclinacion)` (rad, para capturas), `juego.irAlPasillo()` (dentro de la grieta, delante del pasillo de salida), `juego.irALaCima()`, `juego.irAlPalau()` (en el zócalo, junto al primer saliente), `juego.irAlMirador()` (arriba del Palau: el aviso de la cima da el paracaídas), `juego.colocarCamara(giro, inclinacion)` (exacta, para capturas), `juego.volar()` (sube a la avioneta; `juego.volar(9)` empieza la escena en el segundo 9, para capturas con `--js`), `juego.viaje` (`montana`, `volando` o `valencia`), `juego.irAlTren()` (en Valencia, en el borde del andén: empieza el viaje en tren), `juego.viajarEnTren(9)` (la escena del tren desde el segundo 9), `juego.tren` (`valencia`, `viajando` o `madrid`), `juego.irAlPortal()` (en Madrid, en la azotea delante del Portal), `juego.cogerLlaves()` (da los 3 fragmentos de Madrid: la llave del Portal), `juego.abrirPortal(desde, quieto)` (lo abre desde ese segundo; con `quieto`, se queda en él: para capturas), `juego.portal` (−1 cerrado; si no, los segundos desde que empezó a abrirse), `juego.musica` (la música que suena: `cueva`, `valencia`, `paris`…), `juego.cruzarPortal(desde)` (el viaje a París por el Portal; `juego.cruzarPortal(1.2)`: ya en el túnel) y `juego.viajePortal` (`madrid`, `viajando` o `paris`), `juego.viajarALondres(desde)` (el viaje por el Portal de la Torre Eiffel a Londres) y `juego.viajeLondres` (`madrid` = aún en París, `viajando` o `paris` = ya en Londres), `juego.viajarANuevaYork(desde)` (el de The Shard a Nueva York) y `juego.viajeNuevaYork`, `juego.soltar('confeti')` (partículas junto al escalador: también `estrella`, `chispa`, `destello`, `vida`, `polvo`; decisión 063), `juego.particulas` (cuántas hay encendidas), `juego.memoria()` (los MB de geometría de cada parte de la escena y los de las texturas: para el móvil, decisión 069), `juego.danar(50)`, `juego.teletransportar(x, y, z)`, `juego.red`, `juego.carrera` y `juego.empezarCarrera(conOrdenador, tipo)` (el anfitrión; `tipo`: `rapida-0`, `rapida-1`, `maraton`…), `juego.irAEstrella(0)` (en la carrera, coge esa estrella de cima) y `juego.irAMeta()` (en la carrera, encima de la meta de la etapa en curso: para probar sin subir 220 m).
- Con `?sala=` la captura se da por lista en cuanto sale «Conectando…»: para pulsar algo en la sala de espera, espera antes (`--teclas "_:5000,Enter:60"`).
- Las pulsaciones (saltar) solo valen en el paso en que se leen; los números van a `src/config.ts`, nunca sueltos por el código.
- SwiftShader (la captura) va a 5-10 fps: el juego va «a cámara lenta» porque el bucle no recupera más de 5 pasos por fotograma. No sirve para medir rendimiento. Para mirar otra zona: `npm run captura -- --ruta "?semilla=1&altura=110&panel=1" --salida capturas/alto.png` (la grieta empieza en `altura=220`; con `altura=440` se empieza en la explanada de la montaña, a la salida del pasillo).
- La cámara del juego no mira mucho hacia arriba. Para ver un escenario desde el centro del pozo sirve una página temporal en la raíz servida por Vite (escena + `crearGrieta`/`crearCueva` + cámara colocada a mano) y una captura con Playwright; **se borra después**.

**Después de cada cambio visible, haz una captura y mírala** antes de decir que está hecho. Si la captura avisa de errores en la consola, arréglalos primero.

## Cómo se trabaja

- Una rama por tarea y una PR a `main`; nunca se trabaja directamente en `main`. Al cerrar cada sesión, etiqueta `sesion-0N` en `main`.
- Antes de la PR: `npm run build`, `npm test` y `npm run captura` sin errores.
- Cada sesión deja `docs/sesiones/sesion-0N.md`: qué se hizo, qué se le pidió a la IA y qué falló.
- **`docs/como-se-juega.md`** explica las reglas para jugadores (para la presentación y el vídeo): **cada cambio que se note jugando lo actualiza** (y su tabla de escenas, si hay una forma nueva de llegar a algo).
- Todo modelo, textura o sonido de fuera se apunta en `docs/creditos.md` con su origen y licencia.

## Lo que no se toca

- **Nada de Minecraft**: ni Steve, ni su aspecto, ni sus texturas o sonidos.
- **Recursos de fuera, solo con licencia libre (CC0)** y apuntados en `docs/creditos.md`. Nada de Mixamo (decisión 023).
- **Escenarios sin repetir**: una cueva oscura, una clara y luego exterior (decisión 024).
- **No se recrea otro juego existente** (nombre, personajes, arte, música, niveles).
- **La escala de metros y la velocidad máxima** (220 m por tramo, < 14 m/s): la API del ranking (`api-via-al-cielo`) las valida y rechazaría la partida.
- **Nada de claves en el repositorio**: `VITE_SUPABASE_URL` y `VITE_SUPABASE_CLAVE` (la *publishable*) van en `.env`, que git ignora. **La secret key no se usa nunca en el juego.** Sin `.env` el juego funciona en modo solo y la carrera sale desactivada.
- No añadir dependencias nuevas sin apuntar por qué en las decisiones de `docs/diseno.md`.
