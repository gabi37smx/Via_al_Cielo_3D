# Sesión 11 · Recargar la página sin perder la carrera

> Desde el 15-dic-2026 · en curso · PR #101 y la de los rivales transparentes · decisiones 122, 123 y 124

La sesión 10 cerró la versión 1.2.0 con una cosa en «Lo que queda»: si a mitad de la carrera alguien **recargaba la página** (o la cerraba y volvía), entraba en la sala como alguien nuevo. Miraba la etapa en curso, jugaba desde la siguiente y perdía sus puntos. La reconexión de la 119 solo servía si se cortaba la red con la página abierta.

## Qué queda hecho

- **Si recargas la página, vuelves como el mismo** (122). El navegador recuerda el código de la sala, quién eras y, cada segundo, por dónde ibas. Al recargar entras con el mismo id: juegas la etapa en curso desde donde estabas, con tus puntos (o en la meta con tu tiempo, si ya habías llegado). Si eras el anfitrión, ya no lo eres, como al volver de un corte.
  - Si habías entrado desde el menú, la página **vuelve sola a la sala**. Si cerraste la pestaña y vuelves antes de 10 minutos, el menú trae el código ya escrito.
  - **Otra pestaña del mismo navegador es otro jugador**: antes de usar el id guardado se pregunta a las demás pestañas.
  - Con «Salir de la sala» (o desde la pausa) el juego olvida quién eras.
- **Los rivales, medio transparentes** (123). En la carrera, tu escalador se ve entero y los demás (personas y del ordenador), medio transparentes, para que no tapen los salientes. Al que sigues con la cámara lo ves entero.
- **La lista de la sala cuenta a los que corren** (124). Con 7 del ordenador, quien entraba con la carrera en marcha veía «9/8». Ahora pone «8/8», y quien mira la etapa sale con un 👁, sin contar.
- **Sin ver la cueva al entrar** (123). Al entrar en una sala con la carrera en marcha, «Conectando con la sala…» sigue delante hasta estar en la pantalla de la etapa. Antes se veía un momento la sala de espera de la cueva.

## Comprobaciones

- [x] **628 pruebas** (622 al cerrar la sesión 10; 6 nuevas en `red/vuelta.test.ts`).
- [x] **`npm run prueba-recarga`** (nueva, ~4 minutos), todo bien: Beto recarga en Madrid y vuelve jugando, donde estaba y con los mismos puntos que Ana, que sigue mandando, y el enlace directo se rehace; Ana, la anfitriona, recarga ya en la meta y vuelve llegada, sin mandar, y los dos pasan a París con los mismos puntos. Otra pestaña de Beto no es Beto, y al salir con el botón lo olvida.
- [x] Lo de antes sigue igual: `npm run prueba-corte`, `npm run prueba-tarde`, `npm run prueba-ocho` (28 de 28 enlaces) y `npm run prueba-red` (la carrera de 10 etapas).
- [x] `npm run build` y `npm run captura` sin errores.
- [x] Rivales transparentes y entrada sin cueva (123): `npm run prueba-tarde` con tres comprobaciones nuevas (ni un fotograma de la sala de espera al entrar; a quien sigues, entero; a los demás, a 0,4), `npm run prueba-recarga` y `npm run prueba-ocho` otra vez, todo bien. Capturas de la carrera con los del ordenador en la cueva.
- [x] La lista de la sala (124), en `npm run prueba-tarde`: «8/8» y Beto con 👁 mientras mira; «8/8» y sin 👁 en Madrid.

## Qué se le pidió a la IA

1. «Ponte con lo de recargar la página» (lo que quedaba de la sesión 10).
2. «Lánzalas mañana»: las pruebas largas, al día siguiente y de una en una.
3. Tras probar la 122: «cuando alguien se une a la sala… he escogido Egipto, que solo tiene una carrera; primero me muestra por una fracción de segundo la cueva y enseguida se pasa a Egipto», y «que el jugador de cada uno sea normal y los otros semitransparentes… para que no tapen tanto los bloques a los que hay que saltar».
4. Sobre lo que encontró la IA: «mira las dos… lo del Cairo, en cuanto pongamos las pantallas que faltan, se soluciona… entonces sería lo de los bots, que es para 8 jugadores: arregla eso».

## Qué falló y cómo se arregló

- **El mismo id, dos veces a la vez.** La página nueva entra en la sala antes de que Supabase dé por ida la vieja, y la vieja decía que había llegado la primera: volvía a mandar. Ahora, en la presencia, vale la entrada más nueva.
- **Dos pestañas con el mismo jugador.** Al duplicar una pestaña se copia lo guardado en ella, y las dos entraban como el mismo. Ahora se pregunta antes a las demás pestañas (con un `BroadcastChannel`, que funciona también sin HTTPS, como en clase).
- **La cueva al entrar** (123): se reprodujo antes de tocar nada, con dos navegadores y la Rápida de El Cairo. Quien entraba veía la sala de espera hasta que el anfitrión contestaba «¿cómo va?».
- **Los clones del escalador comparten materiales**: hacer transparente a un rival habría hecho transparente también al tuyo. Cada rival se hace sus propios materiales la primera vez.
- **El PC se quedó sin memoria** lanzando todas las pruebas con navegadores seguidas. Se lanzaron al día siguiente, de una en una.

## Lo que queda

- **Publicarlo en el servidor del centro** (`titan`).
- **Preguntar al profesor** si le vale la app del navegador como «instalable» o quiere el .exe.
- **Probar los enlaces directos en la red de clase.**
- **La Fase 3 sigue**: La Expedición en red, hablar con el lobo (I15), darle de comer (I17) y la tienda a lo grande (I14).
