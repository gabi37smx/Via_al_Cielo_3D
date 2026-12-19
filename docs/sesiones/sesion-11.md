# Sesión 11 · Recargar la página sin perder la carrera

> Del 15 al 19-dic-2026 · etiquetas `sesion-11`, `v1.2.1`, `v1.2.2`, `v1.3.0` y `v1.4.0` · PR #101 a #113 y la de este cierre · decisiones 122 a 134

La sesión 10 cerró la versión 1.2.0 con una cosa en «Lo que queda»: si a mitad de la carrera alguien **recargaba la página** (o la cerraba y volvía), entraba en la sala como alguien nuevo. Miraba la etapa en curso, jugaba desde la siguiente y perdía sus puntos. La reconexión de la 119 solo servía si se cortaba la red con la página abierta.

## Qué queda hecho

- **Si recargas la página, vuelves como el mismo** (122). El navegador recuerda el código de la sala, quién eras y, cada segundo, por dónde ibas. Al recargar entras con el mismo id: juegas la etapa en curso desde donde estabas, con tus puntos (o en la meta con tu tiempo, si ya habías llegado). Si eras el anfitrión, ya no lo eres, como al volver de un corte.
  - Si habías entrado desde el menú, la página **vuelve sola a la sala**. Si cerraste la pestaña y vuelves antes de 10 minutos, el menú trae el código ya escrito.
  - **Otra pestaña del mismo navegador es otro jugador**: antes de usar el id guardado se pregunta a las demás pestañas.
  - Con «Salir de la sala» (o desde la pausa) el juego olvida quién eras.
- **Los rivales, medio transparentes** (123). En la carrera, tu escalador se ve entero y los demás (personas y del ordenador), medio transparentes, para que no tapen los salientes. Al que sigues con la cámara lo ves entero.
- **La lista de la sala cuenta a los que corren** (124). Con 7 del ordenador, quien entraba con la carrera en marcha veía «9/8». Ahora pone «8/8», y quien mira la etapa sale con un 👁, sin contar.
- **Salir al menú jugando solo** (125). Jugando solo y en La Expedición, arriba a la izquierda, un botón **☰ Menú (P)** abre la pausa, con «← Salir al menú». Antes solo se llegaba con P, y nada lo decía.
- **Ya no se queda atravesado en los bloques** (125): colgado de un borde, el cuerpo queda delante de la pared y no medio metido en ella (pasaba en el 14-27 % de los saltos en las ciudades); cayendo pegado a un saliente que está contra una pared inclinada (la montaña, el Palau), la pared ya no te mete dentro; y las torres KIO de Madrid chocan también a la altura de la cabeza.
- **Sin ver la cueva al entrar** (123). Al entrar en una sala con la carrera en marcha, «Conectando con la sala…» sigue delante hasta estar en la pantalla de la etapa. Antes se veía un momento la sala de espera de la cueva.
- **Versión 1.2.1** (17-dic), con la sesión aún abierta: lleva lo de la 122 a la 125, y su release, el .exe de Windows hecho con ese código (el .exe de la 1.2.0 era del 15-dic y no traía la transparencia ni los arreglos de los bloques).
- **Lo que se ve es lo que choca** (126). La roca de los salientes de la cueva, la grieta y la montaña es irregular pero ya no se sale de lo que choca (por abajo sobresalía hasta 45 cm en los bloques gordos), y el escalador se ve del alto de su cuerpo (antes la cabeza asomaba 20 cm por encima y se metía en los bloques). El puesto del vendedor de La Expedición ya no hace que, mientras lo tocas, no se mire el resto del mundo.
- **Nunca dentro de algo macizo** (126): una ley física nueva. Si por lo que sea el cuerpo acaba dentro de un bloque (la foto de Gabi en el Palau), en el paso siguiente sale al sitio libre más cerca: encima o a un lado. Antes, quien ya estaba dentro no se frenaba y lo atravesaba.
- **El lobo juega a lo loco** (126): `npm run lobo` también juega partidas de 5 s con teclas al azar desde cada saliente, como una persona, y apunta si el cuerpo acaba atravesado en un bloque. Una prueba lo hace en todas las pantallas de `ESCENARIOS`: las que se añadan, también.
- **Versión 1.2.2** (18-dic), con la sesión aún abierta: lleva la 126 (nada se atraviesa, ni se flota dentro de una losa), que Gabi probó antes en el .exe y vio bien.
- **Caída lenta jugando solo** (127): a partir de 6 m, la caída se frena y la cámara mira desde arriba, para buscar un saliente y agarrarse. En la carrera, no.
- **Tokio, la pantalla 11** (128): la pagoda de Asakusa al amanecer, entre cerezos. Se descansa en sus tejados, que se pisan inclinados, y entre los salientes planean grullas. La Expedición tiene 11 piezas y acaba aquí; arriba espera el Portal hacia Río.
- **Tokio, pulida tras probarla** (129): castillo, Shinjuku, Gran Buda, noria, bahía y tren bala; la vendedora, en kimono. La calidad Auto se recupera si el PC estaba ocupado, y en el ordenador los monumentos se ven siempre.
- **Versión 1.3.0** (18-dic), con la sesión aún abierta: lleva Tokio (128 y 129) y la caída lenta (127), que Gabi probó antes.
- **Río, la pantalla 12** (130): el Corcovado al atardecer de carnaval, con miradores para descansar y el Cristo arriba; tucanes rápidos, en grupitos; Dandara, la del açaí, vestida de carnaval. La Expedición tiene 12 piezas y acaba aquí; su bloque queda completo.
- **Versión 1.4.0** (18-dic), con la sesión aún abierta: lleva Río (130), que Gabi probó antes. Repasado el menú: todo tenía ya las 12 pantallas; solo «Cómo se juega» decía que todas miden 220 m (las ciudades, 150).
- **Los bloques, con un nombre de verdad** (131): «Europa II» no tenía ninguna ciudad de Europa. Ahora es «Mundo I»; «Europa I», «De Londres a Roma», y la «Copa Europa», «Copa Cinco Continentes».
- **El pasillo de la montaña, sin atravesar nada** (132): la cámara ya no se mete en la roca a la salida del pasillo (440 m) ni por sus paredes, y con el doble salto la cabeza se para en el techo. Si una pared deja la cámara pegada al escalador, no se le dibuja (antes el casco tapaba la pantalla).
- **La salida de la cueva, dibujada donde choca** (133): la pared de fuera ya no sobresale de su choque, el pasillo encaja con las dos paredes sin huecos, rozar sus esquinas no te cambia de sitio y los pinos de la explanada chocan.
- **Nada te cambia de sitio de golpe** (134): el hueco del frente del Palau se cierra con una vidriera; en Valencia se puede caer en los tejados y en la cúpula del Hemisfèric, y el agua te lleva a la orilla; la cámara ya no se pega a la torre de Madrid.

## Comprobaciones

- [x] **628 pruebas** (622 al cerrar la sesión 10; 6 nuevas en `red/vuelta.test.ts`).
- [x] **`npm run prueba-recarga`** (nueva, ~4 minutos), todo bien: Beto recarga en Madrid y vuelve jugando, donde estaba y con los mismos puntos que Ana, que sigue mandando, y el enlace directo se rehace; Ana, la anfitriona, recarga ya en la meta y vuelve llegada, sin mandar, y los dos pasan a París con los mismos puntos. Otra pestaña de Beto no es Beto, y al salir con el botón lo olvida.
- [x] Lo de antes sigue igual: `npm run prueba-corte`, `npm run prueba-tarde`, `npm run prueba-ocho` (28 de 28 enlaces) y `npm run prueba-red` (la carrera de 10 etapas).
- [x] `npm run build` y `npm run captura` sin errores.
- [x] Rivales transparentes y entrada sin cueva (123): `npm run prueba-tarde` con tres comprobaciones nuevas (ni un fotograma de la sala de espera al entrar; a quien sigues, entero; a los demás, a 0,4), `npm run prueba-recarga` y `npm run prueba-ocho` otra vez, todo bien. Capturas de la carrera con los del ordenador en la cueva.
- [x] La lista de la sala (124), en `npm run prueba-tarde`: «8/8» y Beto con 👁 mientras mira; «8/8» y sin 👁 en Madrid.
- [x] Los bloques (125), con una herramienta que salta como una persona entre los salientes de las 10 pantallas (unos 7 000-15 000 saltos por pantalla): **de 4,8 % (Valencia), 8,7 % (montaña) y 14-27 % colgado a 0 en todas**, llegando igual que antes. **632 pruebas** (4 nuevas, y fallan con el código de antes). `npm run simular`, 20/20 en 9 pantallas; en Roma, 18/20, igual que con `main` (las torres 12 y 15: no es de este cambio). Capturas del botón ☰ Menú y de la pausa que abre.
- [x] Lo que se ve y lo que choca (126): a lo loco, **0 de 5 704 partidas** con el cuerpo dentro de un bloque en las 10 pantallas (ya con la física de la 125), pero en la cueva el 10 % tenía en algún momento la cabeza dibujada dentro (de 1,5 a 1,7 m). Las 3 rocas bajaban hasta 1,24 veces su grosor (la caja que choca, 1); ahora caben en ella. `npm run lobo -- 2`: 2/2 en las 10 pantallas, **0 atravesados en 4 296 partidas a lo loco**. **662 pruebas** (la de flotar en la losa, nueva; las 20 de `bots/aLoLoco.test.ts`, 4 de `mundo/torre.test.ts`, 1 del vigilante y 4 de la ley nueva y el zócalo en `jugador/control.test.ts`; `rivalesOrdenador` se pasa de 30 s con todas a la vez, como en main, y sola pasa). La ley nueva, en el Palau: metido a mano 388 veces, sale en el primer paso las 388; `npm run simular` y el lobo, igual que antes. Capturas de la cueva antes y después (el escalador, algo más pequeño y con los pies donde estaban).
- [x] La caída lenta (127): 4 pruebas nuevas en `jugador/control.test.ts` (**666**), unas 3 500 caídas medidas en las 10 pantallas (en la cueva, de 98 m de media a 27) y capturas en París y en la cueva.
- [x] Tokio (128): `npm run simular -- 20 - 11`, 20/20; `npm run lobo -- 3 11`, 3/3 y sin fallos en 552 partidas a lo loco; 16 pruebas nuevas (`reglas/tokio.test.ts` y `reglas/grullas.test.ts`); `npm run sonidos` (la grulla y la música) y `npm run medir` (125 llamadas de dibujo, 141 000 triángulos); capturas de la llegada, la subida, los tejados, la terraza con el Portal abierto, el viaje y el puesto de dango.
- [x] Tokio pulida (129): 2 pruebas nuevas de la calidad Auto; medido con la tarjeta gráfica de verdad, a 60 fps, pierde 1-3 fotogramas de 722 (París, 2); capturas de cada monumento y del kimono.
- [x] Río (130): `npm run simular -- 20 - 12`, 20/20 (55 s de media, 1,9 golpes); `npm run lobo -- 3 12`, 3/3 y sin fallos en 576 partidas a lo loco; 16 pruebas nuevas (**704**); `npm run sonidos` (el tucán y la samba); 118 llamadas de dibujo y 221 000 triángulos; con la tarjeta gráfica de verdad, a 60 fps, pierde 0-2 fotogramas de 721, como Tokio; capturas de la llegada, las casas, la subida, los miradores, la terraza hacia los cuatro lados, el viaje, la vendedora y el final. `npm run prueba-red`, la carrera de 12 etapas con dos navegadores, todo bien (tarda ya ~18 minutos).

## Qué se le pidió a la IA

1. «Ponte con lo de recargar la página» (lo que quedaba de la sesión 10).
2. «Lánzalas mañana»: las pruebas largas, al día siguiente y de una en una.
3. Tras probar la 122: «cuando alguien se une a la sala… he escogido Egipto, que solo tiene una carrera; primero me muestra por una fracción de segundo la cueva y enseguida se pasa a Egipto», y «que el jugador de cada uno sea normal y los otros semitransparentes… para que no tapen tanto los bloques a los que hay que saltar».
4. Sobre lo que encontró la IA: «mira las dos… lo del Cairo, en cuanto pongamos las pantallas que faltan, se soluciona… entonces sería lo de los bots, que es para 8 jugadores: arregla eso».
5. Probando el .exe 1.2.0 (18-dic): «¿por qué cuando pones jugar solo no tienes la opción de salir al menú como en los otros?», «he creado una sala y a los otros no se ven transparentes», y que en Londres, la cueva, Valencia y Madrid «se queda el personaje atravesado en medio del bloque… como si fuera mago que atraviesa la materia… si saltas a medias que no llega se queda atravesado», y que en las torres KIO «aún te metes un poco dentro».
6. Con la 1.2.1 (17-dic): «aún jugando en la Expedición atraviesas bloques; envía al lobo a jugar a todas y repasa que no se atraviesen más bloques, para que ya funcionen bien en todas, las pantallas de ahora y las futuras».
7. Con una foto del Palau (medio cuerpo dentro de un bloque): «en Valencia sigue atravesando… habría que revisar las leyes físicas, o no sé, tú que sabes más, cómo lo evitamos».
9. Con el .exe nuevo: «mira el juego que estoy ejecutando en Valencia y me dices qué pasa en el escalín» (lo miré en su pantalla: flotando dentro de una losa); y luego, con capturas: «en Madrid también se atraviesa uno», «otra en Nueva York».
8. «Acabo de probar con la 1.2.1.exe y le sigue pasando en Valencia: en el primer bloque gordo se queda metido.» Y: «borra los otros exe… con dejar el último bueno sobra, ¿no?».
10. Con la 1.2.2 ya bien (18-dic): «cuando caes de una altura grande, que caiga como a cámara lenta, para que así puedas ver si hay peldaños a los que cogerse… por lo menos cuando juegas solo».
11. «Empieza con Tokio» (18-dic). Entre las opciones que le di: la pagoda de Asakusa, amanecer rosa y cerezos, grullas y una pieza más del Sello, la 11.
12. Tras probarla: «no se ve ningún monumento más de Tokio», «el tendero con traje típico, sin el casco», «se ve como a trompicones» y «sigue para que quede perfecto».
13. «Publica la 1.3.0 y luego empieza con Río» (18-dic). Entre las opciones que le di: el Corcovado y el Cristo, atardecer de carnaval, tucanes y açaí.
14. La canción de Río y Sídney, que generó con Gemini y dejó junto a las otras.
15. Con la 1.4.0 casi lista: «no hay ninguna ciudad de Europa en Europa II… ciudades del mundo, o algo así, lo que se te ocurra», y publicarla después.
16. «Qué sigue ahora en el juego 3D» y, con el plan propuesto (la cámara del pasillo, cerrar la sesión 11 y La Expedición en red): «sigamos el plan».
17. Probando el pasillo: «aún atraviesa las paredes, se mete dentro y luego sale, como si fuera mago o fantasma», y el hueco entre el pasillo, la pared de la cueva y la bóveda.
18. «Ahora sí ya está bien», y arreglar antes de cerrar los dos fallos que el lobo había visto en Madrid y Valencia; luego, La Expedición en red.

## Qué falló y cómo se arregló

- **El mismo id, dos veces a la vez.** La página nueva entra en la sala antes de que Supabase dé por ida la vieja, y la vieja decía que había llegado la primera: volvía a mandar. Ahora, en la presencia, vale la entrada más nueva.
- **Dos pestañas con el mismo jugador.** Al duplicar una pestaña se copia lo guardado en ella, y las dos entraban como el mismo. Ahora se pregunta antes a las demás pestañas (con un `BroadcastChannel`, que funciona también sin HTTPS, como en clase).
- **La cueva al entrar** (123): se reprodujo antes de tocar nada, con dos navegadores y la Rápida de El Cairo. Quien entraba veía la sala de espera hasta que el anfitrión contestaba «¿cómo va?».
- **Los clones del escalador comparten materiales**: hacer transparente a un rival habría hecho transparente también al tuyo. Cada rival se hace sus propios materiales la primera vez.
- **«Atravesado en el bloque», sin que la física lo viera** (125). La prueba de la 121 contaba los pasos con el cuerpo dentro, pero no estando colgado: justo donde pasaba. Midiendo también colgado salió el 14-27 %. El sitio donde se cuelga se calculaba en la dirección en que se iba, no la de la pared.
- **La pared inclinada te metía en el saliente** (125), y la vuelta atrás de la 121 no lo veía porque estabas dentro a la vez a la altura de antes y a la nueva. Además, al apartarte, la pared te colocaba sin mirar si te volvía a meter. Al arreglarlo, la pared de la avioneta sacaba de debajo del ala a quien saltaba allí (lo vio la prueba de la avioneta): ahora no se acepta que la pared te lleve más lejos de tu radio.
- **Los rivales no se veían transparentes en el .exe**: el 1.2.0 es del 15-dic y la transparencia (123) entró el 17-dic. Hay que volver a fabricar el .exe.
- **El PC se quedó sin memoria** lanzando todas las pruebas con navegadores seguidas. Se lanzaron al día siguiente, de una en una.
- **La física ya no dejaba meterse en nada, pero se veía** (126): lo dibujado era más grande que lo que choca (la roca por abajo, el escalador por arriba). Las pruebas miraban solo la física. Ahora una mira la roca y el escalador toma su alto del cuerpo.
- **Hacer el cuerpo de 1,7 rompía las subidas** (126): con 20 cm más de cabeza, la regla de los techos (085) y la de los bloques gruesos (121) fallaban. Se hizo al revés: el muñeco, al alto del cuerpo.
- **Al principio no se encontró por dónde se entraba en la foto** (126): el lobo juega a lo loco desde los salientes, y el agujero estaba abajo, en el **zócalo** del Palau. La regla 6b no frenaba a quien ya rozaba algo y, corriendo pegado al zócalo, se metía entero (74 de 3 000 partidas con la 1.2.1). Gabi lo volvió a ver con la 1.2.1; atacando el primer bloque gordo desde la plaza salió. Arreglado: un paso nunca te mete más de lo que estabas, y la ley nueva cuenta también lo que llega hasta el suelo (0 de 3 000).
- **Flotando dentro de una losa** (126): el .exe con el arreglo del zócalo aún dejaba quedarse flotando con los pies un escalón por debajo de la cara de arriba de un saliente, en las 10 pantallas (2-13 % de las partidas a lo loco). Ni la ley nueva ni el lobo lo veían: los dos daban por bueno lo que quedaba a un escalón o menos. Se vio mirando la pantalla de Gabi con el juego abierto.
- **El lobo daba por empujón resbalar por una pared inclinada** (126): cayendo a 30 m/s pegado a la concha del Palau, la pared aparta medio metro por paso. Ahora se descuenta lo que aparta una pared así por metro de caída.
- **El juego no arrancaba** al programar la caída lenta (127): el aviso se usaba antes de declararse. Las 666 pruebas pasaban (miran la lógica, no `main.ts`); lo vio la captura.

- **Los trompicones de Tokio eran de la IA** (129): mientras Gabi jugaba, corría la prueba en red en su PC. Al mirar por qué, salieron dos fallos del juego: la calidad Auto no se recuperaba nunca y, en Baja, desaparecían los monumentos.
- **Río, al mirarlo en las capturas** (130): la roca parecía madera (la textura seguía la forma de la montaña y las vetas salían torcidas), el Cristo era tan alto (42 m) que desde la terraza no se le veían ni la cabeza ni los brazos, y la balaustrada tapaba Maracanã y la catedral. Ahora las vetas caen a plomo, el Cristo mide 27 m y lo bajo está a más de 430 m. Las pruebas no ven nada de esto: hay que mirarlo.
- **Las texturas pesaban demasiado en el móvil** (130): 86 MB, con el límite en 80. No era solo Río: se había ido sumando y `npm run prueba-movil` no se pasaba desde hacía pantallas. La más grande era la vela del paracaídas.
- **La cámara del pasillo escondía otro fallo** (132): buscando por qué se metía en la roca, salió que el doble salto atravesaba el techo, y la cámara iba detrás. Una prueba vieja daba por bueno estar a 5 m de altura dentro de un pasillo de 4. Y al arreglarlo, la captura enseñó el casco tapando toda la pantalla.
- **La IA dio el pasillo por arreglado y no lo estaba** (133): las pruebas y el lobo salían limpios porque solo miran los choques, y lo que estaba mal era el dibujo (1,5 m más ancho que su choque). Lo vio Gabi en cuanto lo jugó.
- **«Un par de empujones» eran 12,6 m** (134): la IA los dio por pequeños sin mirar cuánto movían. Al medirlos salió el fallo del Palau y, buscando más iguales, los tejados de Valencia.

## Lo que queda

- **Publicarlo en el servidor del centro** (`titan`).
- **Preguntar al profesor** si le vale la app del navegador como «instalable» o quiere el .exe.
- **Probar los enlaces directos en la red de clase.**
- **La Fase 3 sigue**: La Expedición en red, hablar con el lobo (I15), darle de comer (I17) y la tienda a lo grande (I14).
