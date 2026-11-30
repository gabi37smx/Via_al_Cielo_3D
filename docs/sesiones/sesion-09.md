# Sesión 9 · Roma (en curso)

> Desde el 30-nov-2026 · PR #59 (Roma), #60 (El Cairo) y la de correr manteniendo la tecla · decisiones 077 a 080

La sesión 8 acabó con la versión 1.0.0 en lo alto del Empire State (8 pantallas, 1760 m). La sesión 9 trae **Roma**, la pantalla 9, que cierra el bloque «Europa I», y **El Cairo**, la 10, que abre «Europa II».

## Qué queda hecho

| # | Pantalla | Altura | Lo nuevo | Decisiones |
|---|---|---|---|---|
| 9 | Roma | 1760-1980 m | el viaje por el Portal del Empire State, el **Coliseo** (2,5 veces el de verdad: tres pisos de arcos, sus cornisas y lo alto del muro, con la arena y sus galerías dentro), encima el **andamio de la restauración** con sus plataformas y, arriba, el Portal hacia El Cairo; los **gatos romanos** de la plaza, las cornisas y el andamio; el **mediodía de sol**; en la plaza, el Arco de Constantino, pinos piñoneros, Vespas y un Fiat 500 | 077 |
| 10 | El Cairo | 1980-2200 m | el viaje por el Portal del Coliseo, la **Gran Pirámide** (220 m, con su pendiente de verdad: se sube por la cara sur, de terraza en terraza, hasta la cúspide truncada con el trípode y el Portal hacia Tokio), la **Esfinge**, Kefrén y Micerino; los **camellos** (−20, como en el 2D); la **calima del desierto**; y las vistas: el Nilo con sus faluchos, la Torre de El Cairo, la Ciudadela con la mezquita de Muhammad Ali | 079 |

- **Roma por dentro y desde arriba** (078), tras probarla Gabi: la arena se juega (gradas en escalones, el laberinto del hipogeo, el escenario con dos gladiadores, una cuadriga, estandartes «SPQR») y se sale por **dos puertas** con carteles de **SALIDA · EXIT**; desde arriba, el Foro, el Palatino, el Altar de la Patria, el Panteón, el Tíber, el Castel Sant'Angelo y San Pedro, y la ciudad con tejados de teja y cúpulas; los gatos con **patas al galope** y un **«¡miau, miau!»** de verdad.
- Lo más alto del juego pasa a la cúspide de la Gran Pirámide, en El Cairo.
- La carrera tiene 10 etapas; la Rápida · Europa I, 3 (Londres, Nueva York y Roma), y hay una Rápida · Europa II (de momento, El Cairo).
- **Correr solo, manteniendo la tecla** (080): en vez de 3 toques (que unas veces arrancaba y otras no), se mantiene pulsada W, A, S o D (o una flecha) por el suelo y, a los 0,7 s, sale corriendo hacia ese lado y sigue aunque se suelte, hasta pulsar cualquier tecla. Ahora también hacia atrás.

## Comprobaciones

- [x] **400 pruebas** (eran 368 al acabar la sesión 8).
- [x] El escalador del ordenador sube el Coliseo (30 de 30, 79 s) y la Gran Pirámide (100 de 100, 90 s).
- [x] `npm run sonidos`: el maullido, el bramido del camello y la música de Roma y la de El Cairo, sin fallos.
- [x] Capturas: la llegada, el andamio y la plataforma de arriba con el Portal; el viaje desde el Empire State; la puerta por dentro y por fuera, la arena, los carteles (también en inglés), un gato al galope y las vistas.
- [x] `npm run prueba-movil`: las texturas en 61,8 MB y sin errores en Chromium ni en WebKit.
- [x] Capturas de El Cairo: la llegada, la subida, la cúspide, un camello, la Esfinge, las vistas y el viaje desde el Coliseo.
- [x] Correr manteniendo la tecla, en Chromium por el Campo de Marte: con D y con la flecha de arriba mantenidas 1,5 s sigue a 10 m/s después de soltar; Espacio lo para; mantenida 0,3 s solo anda. **403 pruebas**.
- [x] **Carrera de 10 etapas con dos navegadores** (`npm run prueba-red`): los 7 viajes (avioneta, tren y cinco Portales, el último de Roma a El Cairo), puntos iguales en los dos (Beto 69) y relevo del anfitrión; 63 comprobaciones, ninguna fallida.

## Qué se le pidió a la IA

1. Roma: eligió «el Coliseo», «gatos romanos, como el 2D» y «mediodía de sol». Después: «sigue con Roma que estabas creando».
2. Antes de la PR, tras probarla: «desde arriba del Coliseo Roma es muy simple, sin ningún monumento más», «he saltado dentro del Coliseo y ya no se puede salir; está guay ir por dentro: podrías poner algo en la arena y algunos carteles de *exit*», «los gatos van flotando sin patas» y «que hagan el sonido identificable de gato, miau miau».
3. «Sigue con El Cairo»: eligió «la Gran Pirámide», «camellos, como el 2D» y «calima del desierto».
4. «Para correr, en lugar de pulsar tres veces, que hay veces que funciona y otras que no, cuando estés por el suelo, que sea manteniendo pulsada la tecla de dirección en cualquiera de los 4 sentidos, las flechas o las teclas de desplazarse, y corra hasta que se pulse alguna tecla».

## Qué falló y cómo se arregló

- **Todas las pruebas fallaban desde el Git Bash de Windows** («Vitest failed to find the current suite»), también las antiguas: con la ruta `/c/Users/…` (la unidad en minúscula) Vitest se carga dos veces. Desde PowerShell pasan todas.
- **La red verde del andamio teñía de verde toda la arena** al subir (tenía un paño por detrás): ahora solo va a los lados.
- **La tarantela de reserva no cuadraba**: sus ritmos no sumaban los 2 compases de 6/8. Una prueba nueva lo mira en todos los estilos.
- **Quien saltaba a la arena no podía salir** (lo encontró Gabi): el muro no tenía puertas y los muros del hipogeo eran solo dibujo. Ahora hay dos puertas con carteles y todo lo de dentro se pisa y choca.
- **Los carteles salían lisos**: `juntar` quita las coordenadas de textura (otra vez, como en el Empire State).
- **Las vistas se perdían en la bruma** y la plaza de San Pedro caía en el río: se acercó la otra orilla.
- **En la pirámide no se cogía ningún fragmento**: flotaban pegados a la cara y los salientes salen casi 5 m (la cara se mete mucho). Lo descubrió la simulación.
- **La Esfinge parecía un tótem** y sus patas se atravesaban: se rehízo con las proporciones de la de verdad.
- **Los salientes de la pirámide no se distinguían de la cara** (los dos color arena).
