# Sesión 12 · La Expedición en grupo

> Empezada el 19-dic-2026 · abierta · decisión 135

Lo que quedaba del plan de la sesión 11: jugar La Expedición con amigos, no solo en solitario.

## Qué queda hecho

- **La Expedición en grupo** (135), de 2 a 8 en una sala. Las piezas del Sello son de todos; hay un lobo, que va con quien lo llama; sin vida vuelve solo quien la pierde; y a la ciudad siguiente se pasa cuando están todos. El progreso se guarda en cada navegador, aparte del de en solitario.
  - El menú pasa a tener **«Con amigos»**: 🏁 Crear carrera, 🧭 Crear Expedición y Unirse (vale para las dos).
  - Se puede entrar tarde, recargar la página o perder la conexión sin quedarse fuera.

## Comprobaciones

- [x] **749 pruebas** (17 nuevas: las reglas del grupo, el lobo por la red y lo guardado).
- [x] **`npm run prueba-grupo`** (nueva, tres navegadores), todo bien: la misma torre, la pieza de todos, sin vida vuelve solo uno, el tren y el Portal cuando están todos, entrar tarde, recargar la página y un corte de conexión.
- [x] La carrera sigue igual: `prueba-recarga`, `prueba-tarde`, `prueba-corte` y `prueba-red -- --corta`, todo bien. Y `prueba-movil`.
- [x] `npm run build` y `npm run captura` sin errores. Capturas de la llegada, la espera en el tren, Madrid, París, el menú y el panel del grupo.
- [ ] `npm run prueba-ocho`: el PC se quedó sin memoria con los 8 navegadores. Pendiente, con todo lo demás cerrado.
- [ ] Jugarla con personas de verdad.

## Qué se le pidió a la IA

1. «Fusiona la 114 y las tuyas, perfecto»: cerrar la sesión 11 y hacer La Expedición en red con las cinco decisiones que había propuesto la IA.

## Qué falló y cómo se arregló

- **Nadie podía moverse en la sala.** La carrera se montaba en cualquier sala, también en la de La Expedición, y tenía a todos quietos en su sala de espera. Lo vio la primera pasada de `prueba-grupo`; los tipos y las demás pruebas estaban bien.
- **Aparecían todos en el mismo punto**, unos dentro de otros. La prueba salía bien; se vio en la captura. Ahora se separan al llegar, y la prueba lo mide.
- **El viaje por el Portal se hacía dos veces.** Al llegar a París, durante un paso el juego aún creía estar en Madrid, con todos preparados, y volvía a empezar la escena. La prueba lo daba por bueno (acababan en París); se vio porque en la captura seguían encima una de otra. Ahora la prueba cuenta los viajes.
- **El código de la sala salía el último** de las tarjetas, detrás de la historia. Ahora, el primero.
- **La prueba pedía una caída que no mata**: 60 m, y solo quitan vida las de más de 90.

## Lo que queda

- **Probarla con personas de verdad**, en casa y en la red de clase.
- **La Fase 3 sigue**: hablar con el lobo (I15), darle de comer (I17) y la tienda a lo grande (I14).
- **Publicarlo en el servidor del centro** (`titan`).
