# Sesión 10 · La reconexión (en curso)

> Desde el 13-dic-2026 · decisión 119

La sesión 9 acabó con la versión 1.1.0. Al repasar lo que pide el curso, lo único de su versión 1.0 que faltaba era la **reconexión**: si a uno se le cortaba la conexión a mitad de la carrera, al volver se quedaba atrás.

## Qué queda hecho

- **Si se corta la conexión, se vuelve a la carrera** (119). Se sigue jugando, con un aviso y una línea roja en la lista de la sala, y los demás ven un 📡 junto a tu nombre. Al volver te pones al día solo (llegadas, puntos y, si la etapa ya acabó, su marcador) sin volver a la salida. Quien vuelve no vuelve a mandar y los enlaces directos se rehacen.

## Comprobaciones

- [x] **611 pruebas** (eran 604 al cerrar la sesión 9).
- [x] **`npm run prueba-corte`** (nueva), entera a la primera: a Beto se le va la red en Valencia y a Ana, la anfitriona, en Madrid; los dos vuelven al día, con los mismos puntos, y la carrera sigue hasta París.
- [x] Lo de antes sigue igual: `npm run prueba-red` (la carrera de 10 etapas, los mismos puntos en los dos), `npm run prueba-tarde` (entrar con la carrera en marcha) y `npm run prueba-ocho` (8 en una sala), sin un fallo.

## Qué se le pidió a la IA

1. «Revisa todas las exigencias» del curso y, de lo que faltaba, «ponte con la reconexión».

## Qué falló y cómo se arregló

- **Antes de tocar nada se midió** con dos navegadores, cortando la red a uno: nadie se enteraba del corte, quien volvía se quedaba en la etapa vieja sin sus puntos, el enlace directo no se rehacía y la anfitriona, al volver, recuperaba el mando con la carrera atrasada.
- **Supabase tardaba ~40 s en notar el corte** (su latido va cada 25 s): ahora, cada 5 s.
