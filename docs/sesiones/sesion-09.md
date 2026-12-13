# Sesión 9 · Versión 1.1: Roma y El Cairo, nada se atraviesa, 8 jugadores y La Expedición

> Del 30-nov al 6-dic-2026 (cerrada el 13-dic) · etiquetas `sesion-09` y `v1.1.0` · PR #59 a #95 y la de este cierre · decisiones 077 a 118

La sesión 8 acabó con la versión 1.0.0 en lo alto del Empire State (8 pantallas). La sesión 9 trae **Roma** y **El Cairo**, las pantallas 9 y 10. Después, con el **plan de pulido** que pidió Gabi el 3-dic, consigue que **nada se atraviese** y añade el **lobo**, que primero prueba el juego y luego te acompaña. Las ciudades bajan a **150 m** y llegan la **calidad gráfica** para ordenadores viejos y la **carrera de 8 jugadores** con enlaces directos entre navegadores. Por último, la Fase 3: **monedas, la tienda «La Cordada» y La Expedición**, la subida con historia. Con eso sale la **versión 1.1.0**.

## Qué queda hecho

### Las pantallas nuevas

| # | Pantalla | Altura (hoy) | Lo nuevo | Decisiones |
|---|---|---|---|---|
| 9 | Roma | 1410-1560 m | el viaje por el Portal del Empire State, el **Coliseo** (2,5 veces el de verdad: tres pisos de arcos, sus cornisas y lo alto del muro, con la arena y sus galerías dentro), encima el **andamio de la restauración** con sus plataformas y, arriba, el Portal hacia El Cairo; los **gatos romanos** de la plaza, las cornisas y el andamio; el **mediodía de sol**; en la plaza, el Arco de Constantino, pinos piñoneros, Vespas y un Fiat 500 | 077 |
| 10 | El Cairo | 1560-1710 m | el viaje por el Portal del Coliseo, la **Gran Pirámide** (se sube por la cara sur, de terraza en terraza, hasta la cúspide truncada con el trípode y el Portal hacia Tokio), la **Esfinge**, Kefrén y Micerino; los **camellos** (−20, como en el 2D); la **calima del desierto**; y las vistas: el Nilo con sus faluchos, la Torre de El Cairo, la Ciudadela con la mezquita de Muhammad Ali | 079 |

- **Roma por dentro y desde arriba** (078), tras probarla Gabi: la arena se juega (gradas en escalones, el laberinto del hipogeo, el escenario con dos gladiadores, una cuadriga, estandartes «SPQR») y se sale por **dos puertas** con carteles de **SALIDA · EXIT**; desde arriba, el Foro, el Palatino, el Altar de la Patria, el Panteón, el Tíber, el Castel Sant'Angelo y San Pedro; los gatos con **patas al galope** y un **«¡miau, miau!»** de verdad.
- Lo más alto del juego pasa a la cúspide de la Gran Pirámide. La carrera tiene 10 etapas; la Rápida · Europa I, 3 (Londres, Nueva York y Roma), y hay una Rápida · Europa II (de momento, El Cairo).
- **Correr solo, manteniendo la tecla** (080): en vez de 3 toques (que unas veces arrancaba y otras no), se mantiene pulsada W, A, S o D (o una flecha) por el suelo y a los 0,7 s sale corriendo hacia ese lado, también hacia atrás, hasta pulsar cualquier tecla.

### Nada se atraviesa (puntos 1 y 2 del plan de pulido)

- **Sin crampones fuera de la montaña** (081).
- **Lo más alto que un escalón es pared** (082): muros, aceras, bordillos, el andén… y la regla mira el **contorno del cuerpo**, no solo el centro.
- **Lo de las calles choca** (083): taxis, el toro, farolas, cabinas, Vespas, puestos… con **obstáculos comunes** que usan a la vez el dibujo y las reglas (`reglas/obstaculos.ts`), así no pueden ir por separado. En Nueva York, Londres, Roma, El Cairo y Valencia; y en París, Madrid y la cueva (088).
- **Los salientes tienen grosor** (084): su canto no se atraviesa de lado y **chocan con la cabeza** (085). Para que eso no tape ningún salto, las subidas en zigzag se recolocan (tras un giro, el siguiente va al lado del descansillo) y queda la **regla de diseño** que toda pantalla nueva tiene que pasar (`reglas/techos.test.ts`, en `AGENTS.md`). Las **paradas** también tienen grosor (088) y **no se cabe debajo del siguiente saliente**: los que suben mucho son bloques gruesos (117).
- **Los animales esquivan** (086): no atraviesan nada, y las ratas tienen patas. La **avioneta** choca pieza a pieza y se puede subir encima (087).
- **El toro de Wall Street**, de bronce y entero para subirse; el aro, el ojo y las barandillas del Portal no se atraviesan (089).
- **Ver los choques con F4** (104): alrededor del escalador, en verde lo que se pisa con su grosor, en rojo por donde no puede ir y en amarillo su cilindro.

### La cámara

- **La cámara girada a mano se queda** donde la dejas (090) y, **trepando**, vuelve sola detrás y se aleja para ver los salientes (102).
- **No se mete en lo macizo** de ninguna ciudad (093), ni en el Palau con el paracaídas, que ahora lleva la senyera (091).
- **Tiembla al recibir un golpe** (105), con una casilla en Ajustes para quitarlo.

### El lobo

- **El lobo probador** (092): `npm run lobo`, sin IA ni gasto. Sube las 10 pantallas y pasea 90 s por el suelo de cada una, y apunta en `informes/lobo.md` lo que falla (atravesar, atascos, la cámara metida en algo…).
- **El lobo compañero** (094): jugando solo, un lobo con pañuelo de la senyera que te sigue. Después, más redondo y suave (096), con **patas de lobo**, de tres trozos, rodilla delante y paso con cinemática inversa (116).

### Las ciudades, a 150 m (punto 6)

- Se probó un **ascensor** en la Torre Eiffel (095) y se quitó (096): quedaba raro y los fragmentos de la parte que subía se quedaban abajo. En su lugar, **las 7 ciudades miden 150 m** (097), con cada edificio a escala; la cueva, la grieta y la montaña siguen en 220. Arreglos del recorte: el cristal de The Shard (100) y el obelisco de Madrid (101).

### Más realistas

- **Murciélagos** de cuerpo fino, con orejas y alas de membrana (098); las águilas, los gallos y los cuervos **pasan entre los peldaños** a la altura del cuerpo, como los rat penats (099).
- **Todos los animales del suelo van a por ti** (112), de uno en uno y cada jugador el suyo; los camellos tienen rodilla y pisan, y los cuervos son nuevos.

### Calidad gráfica y 8 jugadores (punto 5 y Fase 2)

- **Calidad Auto, Baja, Media y Alta** en Ajustes (106), con **niveles de detalle** y sombras solo donde se notan. `npm run medir` dice lo que cuesta dibujar cada pantalla.
- **Rapier no es obligatorio** (103): lo confirmó Edu. Siguen las físicas propias.
- **Enlaces directos entre navegadores** (107, WebRTC). Supabase gratis deja 100 mensajes por segundo para todo el proyecto, y con 4 personas ya se pasaba. Ahora los estados van de navegador a navegador y Supabase queda para las señales y de reserva.
- **Carrera de 8 jugadores** (108), con 7 rivales del ordenador (Roca, Grieta, Pico, Cumbre, Sílex, Brisa y Cuarzo), salida en dos filas y 8 colores.

### La Fase 3: monedas, tienda y La Expedición

- **Monedas y tienda de aspectos** (109), en todos los modos. Gabi decidió que lo que **ayuda a subir** (el lobo que ayuda, la comida) vaya **solo en La Expedición**, para que la carrera y el modo normal sigan siendo justos.
- **La Expedición · El Sello del Cielo** (110): la misma subida con historia, jugando solo. Hay que encontrar 10 piezas, una por pantalla; sin vida, se vuelve al principio de la ciudad; no hay ranking y el progreso se guarda. Las piezas están **escondidas detrás de algo**, hay **una pista** al empezar y, a los 30 s, **el lobo te lleva** si pulsas L (111).
- **Los poderes del lobo** (113): sube de nivel con las piezas. Con 2 **espanta** a los animales del suelo, con 5 te **rescata** de una caída grande por ciudad y con 8, el doble. A las aves también las espanta, **aullando**, con ondas como en un estanque (118).
- **Vendedores de comida típica** (114): horchata con fartons, bocadillo de calamares, crêpe, fish and chips, perrito caliente, pizza y falafel. Cuestan 10 monedas y dan +30 de vida.
- **La tienda es una pantalla** (115): «La Cordada», con lo que se vende expuesto y Rosa, la tendera.
- **Versión 1.1.0** (este cierre): `package.json`, README al día y los créditos en `CREDITOS.md`, en la raíz, como pide el curso.

## Comprobaciones

- [x] **604 pruebas** (eran 368 al acabar la sesión 8), todas pasan el 13-dic.
- [x] **El escalador del ordenador sube las 10 pantallas**: 20 de 20 en cada una después de cada cambio de choques y con las ciudades a 150 m (~57 s por ciudad, antes ~85); 50 de 50 con los animales esquivando.
- [x] **El lobo probador**, sin incidencias en las ciudades tras los arreglos de la cámara.
- [x] **La regla de diseño** (`reglas/techos.test.ts`): ningún techo tapa un salto y no se cabe debajo del siguiente saliente, en todas las subidas.
- [x] **Carrera de 10 etapas con dos navegadores** (`npm run prueba-red`), con el enlace directo abierto y también con `--reserva`, todo por Supabase.
- [x] **Ocho navegadores en una sala** (`npm run prueba-ocho`): los 28 enlaces directos, los 8 se ven y un noveno no cabe.
- [x] **`npm run medir`**: en Baja, la mitad de llamadas de dibujo (31-76) y cada fotograma 2-3 veces más rápido; en Alta, la mitad de triángulos que antes.
- [x] **`npm run prueba-movil`**, `npm run sonidos` y capturas de cada cosa nueva; Gabi lo probó todo antes de cada fusión.

## Qué se le pidió a la IA

1. Roma: «el Coliseo», «gatos romanos, como el 2D» y «mediodía de sol»; tras probarla, «desde arriba Roma es muy simple», «he saltado dentro del Coliseo y ya no se puede salir» y «que hagan el sonido identificable de gato, miau miau».
2. El Cairo: «la Gran Pirámide», «camellos, como el 2D» y «calima del desierto».
3. «Para correr, que sea manteniendo pulsada la tecla de dirección… y corra hasta que se pulse alguna tecla».
4. El plan de pulido (3-dic): «que no se pueda atravesar los objetos, los bloques o escalones de todas las pantallas, los muros y paredes, las aceras y bordillos…», «que respetemos las leyes de la física», cámara que no vuelva sola, recortar pantallas, modos, el toro y los murciélagos, calidad para PCs viejos y 8 jugadores.
5. «Que los animales no los atraviesen sino que los esquiven, para que quede real, en todos los países».
6. «Giro con el ratón, miro a un sitio, empiezo a correr y el personaje corre hacia donde estaba antes enfocado».
7. El lobo: un probador que juegue solo y luego un compañero («¿el lobo ya es un NPC que va conmigo?»).
8. «No sé si sería mejor recortar los metros que el ascensor; crea uno de prueba, lo probamos y decidimos». Después: «el ascensor queda raro; le bajamos un poco la altura de las pantallas, adaptas el edificio y ya».
9. Del vídeo 17 de Edu: «enséñame los colliders», niveles de detalle y sombras solo donde se notan.
10. La Fase 3: monedas primero, luego La Expedición («El Sello del Cielo»), después los PNJ; «que estén un poco más escondidas detrás de algo», «solo los osos y los cuervos van a por ti; deberían ir todos», los poderes del lobo, el vendedor de comida típica, «que la tienda sea como otra pantalla… con un PNJ como tendero», «las patas se mueven como las de persona», «el escalón 16 al 17 en la grieta es inalcanzable» y que el lobo aullara como un lobo.
11. «Revisa todas las exigencias del curso, las que cumplimos y las que no» (13-dic), y «cierra la sesión 9 con la 1.1.0».

## Qué falló y cómo se arregló

- **Todas las pruebas fallaban desde el Git Bash de Windows** («Vitest failed to find the current suite»): con la ruta `/c/Users/…` Vitest se carga dos veces. Desde PowerShell pasan todas.
- **Quien saltaba a la arena del Coliseo no podía salir** (lo encontró Gabi): el muro no tenía puertas y lo de dentro era solo dibujo.
- **En la pirámide no se cogía ningún fragmento**: flotaban pegados a la cara y los salientes salen casi 5 m. Lo descubrió la simulación.
- **Con el cabezazo encendido, en 7 de las 10 pantallas el escalador del ordenador no llegaba arriba** (0 de 20): en los zigzag el saliente de arriba tapaba el salto. Se recolocaron las subidas y nació la regla de diseño.
- **Medio cuerpo (35 cm) se metía en el andén y los bordillos**: los choques miraban solo el centro.
- **En 30 torres, 16 recorridos de ratas y 12 de gatos cruzaban algo** (taxis, farolas, Vespas). Ahora ninguno.
- **Cayendo pegado a una pared inclinada, el escalador se metía 10-17 cm** (lo encontró el lobo probador): los choques se miraban antes de bajar.
- **La cámara se metía en la Esfinge** y en cosas de Roma, París y Nueva York (también lo vio el lobo probador).
- **El ascensor de prueba dejaba atrás los fragmentos** de la parte que subía, y quedaba raro: se quitó y se recortaron las ciudades.
- **Tras el recorte, el cristal de The Shard y el obelisco de Madrid seguían con sus números de antes** (el cristal hasta 268 m; el obelisco, más alto que las torres). Ahora sus medidas salen de las reglas.
- **Al esquivar, los voladores ya no se acercaban a nadie** y no quitaban vida: ahora pasan entre los peldaños, a la altura del cuerpo.
- **Los murciélagos costaban 110 000 triángulos en todas las pantallas**, también donde no hay: lo enseñó `npm run medir`.
- **Supabase gratis no daba para 8**: 100 mensajes por segundo para todo el proyecto, contando cada entrega. De ahí los enlaces directos.
- **El puesto del vendedor se atravesaba**: el choque devolvía solo hacia dónde empujar, sin sacar al cuerpo de dentro.
- **El escalón 16-17 de la grieta era inalcanzable**: saltando con la tecla de avanzar pulsada, el escalador se metía debajo del siguiente y se daba con la cabeza. Una prueba con la física de verdad encontró 44 de 879 saltos imposibles.
- **El aullido parecía «un fantasma asustando»**: duraba 3 s y temblaba. Ahora pasa de la «A» a la «U» en 2,2 s.
- **El formateador `prettier` reformateaba todo `main.ts`**: el repositorio no lo usa, así que no se pasa.

## Lo que queda (para después de la 1.1)

- **Publicarlo en el servidor del centro** (`titan`): falta saber cómo se suben los archivos.
- **La reconexión**: si la conexión se corta a mitad de la carrera, no se vuelve a entrar solo.
- **Probar los enlaces directos en la red de clase.**
- **La Fase 3 sigue**: La Expedición en red, hablar con el lobo (I15), darle de comer (I17) y la tienda a lo grande, con estilos y eventos (I14).
- **El ranking en Roma y El Cairo** puede enseñar una pantalla menos (la API no sabe que las ciudades miden 150 m).
- **La rúbrica de la sesión 8** (release y defensa): el 13-dic, aún sin publicar.
