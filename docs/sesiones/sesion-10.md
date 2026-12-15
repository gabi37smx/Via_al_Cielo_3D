# Sesión 10 · Versión 1.2: la reconexión, el juego instalable y los bloques gruesos

> Del 13 al 15-dic-2026 · etiquetas `sesion-10` y `v1.2.0` · PR #97 a #99 y la de este cierre · decisiones 119, 120 y 121

La sesión 9 acabó con la versión 1.1.0. Al repasar lo que pide el curso, lo único de su versión 1.0 que faltaba era la **reconexión**: si a uno se le cortaba la conexión a mitad de la carrera, al volver se quedaba atrás. Después, la tarea del curso pidió que el juego fuera **instalable**, y al probar el .exe Gabi encontró que en La Expedición los **bloques gruesos** se atravesaban. Con eso sale la **versión 1.2.0**, con el .exe adjunto en su release.

## Qué queda hecho

- **Si se corta la conexión, se vuelve a la carrera** (119). Se sigue jugando, con un aviso y una línea roja en la lista de la sala, y los demás ven un 📡 junto a tu nombre. Al volver te pones al día solo (llegadas, puntos y, si la etapa ya acabó, su marcador) sin volver a la salida. Quien vuelve no vuelve a mandar y los enlaces directos se rehacen.
- **El juego, instalable** (120), porque la tarea del curso pide «un ejecutable o instalable». Hay dos formas:
  - **La app del navegador:** «📲 Instalar» en el menú de Chrome o Edge, con icono nuevo, y abre también sin red.
  - **Un .exe de Windows** (Electron, portable) con el juego dentro: se juega en cualquier ordenador, también fuera del instituto, y en red con quien juega en el navegador.
- **Los bloques gruesos ya no se atraviesan** (121). En todas las pantallas, la parte de abajo de los bloques altos (hasta 1,9 m de grueso) no chocaba, y la cabeza se metía en su borde al saltar pegado a ellos. Ya dentro, se atravesaban y se caía. Ahora chocan enteros y, si saltas con medio cuerpo debajo, el juego te aparta un poco y subes por su pared.

## Comprobaciones

- [x] **622 pruebas** (eran 604 al cerrar la sesión 9: 611 con la reconexión, 7 del trabajador de la app instalable y 4 de los bloques gruesos).
- [x] **`npm run prueba-instalable`** (nueva). Comprueba la app del navegador (instalable para Chrome, guarda el juego y vuelve a abrir sin red) y el .exe empaquetado (`-- --exe`: abre, lee modelos y música, guarda, se juega solo y entra en una sala con un navegador: se ven los dos).
- [x] Bloques gruesos (121): saltando como una persona en 4 torres de la cueva y la grieta, ningún salto acaba dentro de un bloque (antes, 288 de 384 a los altos de la cueva). `npm run simular` 20/20 y el lobo probador igual que antes.
- [x] **`npm run prueba-corte`** (nueva), entera a la primera: a Beto se le va la red en Valencia y a Ana, la anfitriona, en Madrid; los dos vuelven al día, con los mismos puntos, y la carrera sigue hasta París.
- [x] Lo de antes sigue igual: `npm run prueba-red` (la carrera de 10 etapas, los mismos puntos en los dos), `npm run prueba-tarde` (entrar con la carrera en marcha) y `npm run prueba-ocho` (8 en una sala), sin un fallo.

## Qué se le pidió a la IA

1. «Revisa todas las exigencias» del curso y, de lo que faltaba, «ponte con la reconexión».
2. «En Aula en la nube pone que tiene que tener un ejecutable o instalable; ahora para las pruebas paso el enlace con la dirección a la que se conectan, pero cuando esté en el servidor, ¿qué?». La respuesta: en titan, la dirección es fija y la red no pasa por titan. Para lo de instalable, Gabi eligió **las dos**, la app del navegador y el .exe, en una rama con su PR.
3. «En modo Expedición aún hay bloques que se atraviesan y me caigo, no consigo salir de la cueva… me trabo siempre en los bloques que son muy gordos y que están más altos; no sé si seré yo que salto mal».

## Qué falló y cómo se arregló

- **Antes de tocar nada se midió** con dos navegadores, cortando la red a uno: nadie se enteraba del corte, quien volvía se quedaba en la etapa vieja sin sus puntos, el enlace directo no se rehacía y la anfitriona, al volver, recuperaba el mando con la carrera atrasada.
- **Supabase tardaba ~40 s en notar el corte** (su latido va cada 25 s): ahora, cada 5 s.
- **Sin red, la app no arrancaba** (120). La página salía, pero no el código: el servidor marca los archivos con `Vary: Origin`, los `<script crossorigin>` mandan Origin y el trabajador no los encontraba en lo guardado. Ahora busca sin mirar `Vary`. La prueba nueva lo encontró a la primera.
- **La música de la primera partida no se guardaba**: la página de la primera visita no pasaba por el trabajador. Ahora la toma al activarse.
- **Electron ya no se baja con `npm install`** (desde la versión 45): hace falta `npx install-electron` la primera vez.
- **Los bloques gruesos se atravesaban** (121). No era que Gabi saltara mal. Desde la 117 los bloques miden hasta 1,9 m, pero el escalador solo buscaba su canto 1 m por encima de la cabeza, y la cabeza solo chocaba con lo que tenía encima del centro del cuerpo. La prueba de la 117 lo daba por bueno porque, atravesando el bloque, a veces se acababa encima. Lo encontró una simulación que salta como una persona.

## Lo que queda (para después de la 1.2)

- **Volver tras recargar la página** (119): quien recarga entra como alguien nuevo y pierde sus puntos. Se podría guardar su id en el navegador.
- **Publicarlo en el servidor del centro** (`titan`): falta saber cómo se suben los archivos y si su certificado deja instalar la app del navegador.
- **Preguntar al profesor** si le vale la app del navegador como «instalable» o quiere el .exe (están las dos).
- **Probar los enlaces directos en la red de clase.**
- **La Fase 3 sigue**: La Expedición en red, hablar con el lobo (I15), darle de comer (I17) y la tienda a lo grande (I14).
- **La rúbrica de la sesión 8** (release y defensa): aún sin publicar.
