# Sesión 12 · La Expedición en grupo

> Empezada el 19-dic-2026 · abierta · etiqueta `v1.5.0` · PR #115 a #117 · decisiones 135 a 137

Lo que quedaba del plan de la sesión 11: jugar La Expedición con amigos, no solo en solitario.

## Qué queda hecho

- **La Expedición en grupo** (135), de 2 a 8 en una sala. Las piezas del Sello son de todos; hay un lobo, que va con quien lo llama; sin vida vuelve solo quien la pierde; y a la ciudad siguiente se pasa cuando están todos. El progreso se guarda en cada navegador, aparte del de en solitario.
  - El menú pasa a tener **«Con amigos»**: 🏁 Crear carrera, 🧭 Crear Expedición y Unirse (vale para las dos).
  - Se puede entrar tarde, recargar la página o perder la conexión sin quedarse fuera.
- **Los enlaces directos no se rinden** (136): con 8 jugadores, algunos se quedaban sin enlace directo toda la partida.
- **Versión 1.5.0** (19-dic), con la sesión aún abierta: lleva La Expedición en grupo, que Gabi probó antes, los arreglos de la montaña y la cueva (132-134) y la 136.
- **Dar de comer al lobo** (137, idea I17): un hueso en el puesto de cada ciudad (H, 10 monedas). Hasta la siguiente, espanta el doble de a menudo y rescata una vez más.

## Comprobaciones

- [x] **751 pruebas** (19 nuevas: las reglas del grupo, el lobo por la red, lo guardado y las llamadas de los enlaces).
- [x] **`npm run prueba-grupo`** (nueva, tres navegadores), todo bien: la misma torre, la pieza de todos, sin vida vuelve solo uno, el tren y el Portal cuando están todos, entrar tarde, recargar la página y un corte de conexión.
- [x] La carrera sigue igual: `prueba-recarga`, `prueba-tarde`, `prueba-corte` y `prueba-red -- --corta`, todo bien. Y `prueba-movil`.
- [x] `npm run build` y `npm run captura` sin errores. Capturas de la llegada, la espera en el tren, Madrid, París, el menú y el panel del grupo.
- [x] `npm run prueba-ocho`: fallaba 3 de 4 veces (136); con el arreglo, 4 de 4 con los 28 enlaces. Y otra vez `prueba-grupo`, `prueba-corte` y `prueba-recarga`, todo bien.
- [x] El hueso del lobo: 4 pruebas nuevas (755 en total), `prueba-grupo` con tres comprobaciones más (no se lo puede dar quien no lo tiene al lado, vale para todos y no gasta de más) y capturas de cómo se lo come.
- [ ] Jugarla con personas de verdad.

## Qué se le pidió a la IA

1. «Fusiona la 114 y las tuyas, perfecto»: cerrar la sesión 11 y hacer La Expedición en red con las cinco decisiones que había propuesto la IA.
2. «Sí, pasa la prueba de 8 y publica la v1.5.0».
3. «Vamos a darle de comer al lobo, y a mejorar la tienda». Eligió: el hueso da energía en esa ciudad (no experiencia); en la tienda, gorros, camisetas con dibujo, accesorios y cosas para el lobo, con los eventos solo en sus fechas y precios de 60 a 150.

## Qué falló y cómo se arregló

- **Nadie podía moverse en la sala.** La carrera se montaba en cualquier sala, también en la de La Expedición, y tenía a todos quietos en su sala de espera. Lo vio la primera pasada de `prueba-grupo`; los tipos y las demás pruebas estaban bien.
- **Aparecían todos en el mismo punto**, unos dentro de otros. La prueba salía bien; se vio en la captura. Ahora se separan al llegar, y la prueba lo mide.
- **El viaje por el Portal se hacía dos veces.** Al llegar a París, durante un paso el juego aún creía estar en Madrid, con todos preparados, y volvía a empezar la escena. La prueba lo daba por bueno (acababan en París); se vio porque en la captura seguían encima una de otra. Ahora la prueba cuenta los viajes.
- **El código de la sala salía el último** de las tarjetas, detrás de la historia. Ahora, el primero.
- **La prueba pedía una caída que no mata**: 60 m, y solo quitan vida las de más de 90.
- **Con 8, no se abrían todos los enlaces directos** (136). La IA primero lo achacó al PC con una sola medida de cada versión; al repetir se vio que fallaba casi siempre, y al registrar cada llamada, por qué.

## Lo que queda

- **Probarla con personas de verdad**, en casa y en la red de clase.
- **La Fase 3 sigue**: hablar con el lobo (I15) y la tienda a lo grande (I14).
- **Publicarlo en el servidor del centro** (`titan`).
