# Sesión 10 · La reconexión y el juego instalable (en curso)

> Desde el 13-dic-2026 · decisiones 119 y 120

La sesión 9 acabó con la versión 1.1.0. Al repasar lo que pide el curso, lo único de su versión 1.0 que faltaba era la **reconexión**: si a uno se le cortaba la conexión a mitad de la carrera, al volver se quedaba atrás.

## Qué queda hecho

- **Si se corta la conexión, se vuelve a la carrera** (119). Se sigue jugando, con un aviso y una línea roja en la lista de la sala, y los demás ven un 📡 junto a tu nombre. Al volver te pones al día solo (llegadas, puntos y, si la etapa ya acabó, su marcador) sin volver a la salida. Quien vuelve no vuelve a mandar y los enlaces directos se rehacen.
- **El juego, instalable** (120), porque la tarea del curso pide «un ejecutable o instalable». Hay dos formas:
  - **La app del navegador:** «📲 Instalar» en el menú de Chrome o Edge, con icono nuevo, y abre también sin red.
  - **Un .exe de Windows** (Electron, portable) con el juego dentro: se juega en cualquier ordenador, también fuera del instituto, y en red con quien juega en el navegador.

## Comprobaciones

- [x] **618 pruebas** (eran 604 al cerrar la sesión 9: 611 con la reconexión y 7 del trabajador de la app instalable).
- [x] **`npm run prueba-instalable`** (nueva). Comprueba la app del navegador (instalable para Chrome, guarda el juego y vuelve a abrir sin red) y el .exe empaquetado (`-- --exe`: abre, lee modelos y música, guarda, se juega solo y entra en una sala con un navegador: se ven los dos).
- [x] **`npm run prueba-corte`** (nueva), entera a la primera: a Beto se le va la red en Valencia y a Ana, la anfitriona, en Madrid; los dos vuelven al día, con los mismos puntos, y la carrera sigue hasta París.
- [x] Lo de antes sigue igual: `npm run prueba-red` (la carrera de 10 etapas, los mismos puntos en los dos), `npm run prueba-tarde` (entrar con la carrera en marcha) y `npm run prueba-ocho` (8 en una sala), sin un fallo.

## Qué se le pidió a la IA

1. «Revisa todas las exigencias» del curso y, de lo que faltaba, «ponte con la reconexión».
2. «En Aula en la nube pone que tiene que tener un ejecutable o instalable; ahora para las pruebas paso el enlace con la dirección a la que se conectan, pero cuando esté en el servidor, ¿qué?». La respuesta: en titan, la dirección es fija y la red no pasa por titan. Para lo de instalable, Gabi eligió **las dos**, la app del navegador y el .exe, en una rama con su PR.

## Qué falló y cómo se arregló

- **Antes de tocar nada se midió** con dos navegadores, cortando la red a uno: nadie se enteraba del corte, quien volvía se quedaba en la etapa vieja sin sus puntos, el enlace directo no se rehacía y la anfitriona, al volver, recuperaba el mando con la carrera atrasada.
- **Supabase tardaba ~40 s en notar el corte** (su latido va cada 25 s): ahora, cada 5 s.
- **Sin red, la app no arrancaba** (120). La página salía, pero no el código: el servidor marca los archivos con `Vary: Origin`, los `<script crossorigin>` mandan Origin y el trabajador no los encontraba en lo guardado. Ahora busca sin mirar `Vary`. La prueba nueva lo encontró a la primera.
- **La música de la primera partida no se guardaba**: la página de la primera visita no pasaba por el trabajador. Ahora la toma al activarse.
- **Electron ya no se baja con `npm install`** (desde la versión 45): hace falta `npx install-electron` la primera vez.
