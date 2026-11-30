# Sesión 9 · Roma (en curso)

> Desde el 30-nov-2026 · rama `sesion-09/roma` · decisiones 077 y 078

La sesión 8 acabó con la versión 1.0.0 en lo alto del Empire State (8 pantallas, 1760 m). La sesión 9 empieza por **Roma**, la pantalla 9, que cierra el bloque «Europa I».

## Qué queda hecho

| # | Pantalla | Altura | Lo nuevo | Decisiones |
|---|---|---|---|---|
| 9 | Roma | 1760-1980 m | el viaje por el Portal del Empire State, el **Coliseo** (2,5 veces el de verdad: tres pisos de arcos, sus cornisas y lo alto del muro, con la arena y sus galerías dentro), encima el **andamio de la restauración** con sus plataformas y, arriba, el Portal hacia El Cairo; los **gatos romanos** de la plaza, las cornisas y el andamio; el **mediodía de sol**; en la plaza, el Arco de Constantino, pinos piñoneros, Vespas y un Fiat 500 | 077 |

- **Roma por dentro y desde arriba** (078), tras probarla Gabi: la arena se juega (gradas en escalones, el laberinto del hipogeo, el escenario con dos gladiadores, una cuadriga, estandartes «SPQR») y se sale por **dos puertas** con carteles de **SALIDA · EXIT**; desde arriba, el Foro, el Palatino, el Altar de la Patria, el Panteón, el Tíber, el Castel Sant'Angelo y San Pedro, y la ciudad con tejados de teja y cúpulas; los gatos con **patas al galope** y un **«¡miau, miau!»** de verdad.
- Lo más alto del juego pasa a Roma: «¡Lo más alto!» sale arriba del andamio.
- La carrera tiene 9 etapas; la Rápida · Europa I, 3 (Londres, Nueva York y Roma).

## Comprobaciones

- [x] **387 pruebas** (eran 368 al acabar la sesión 8).
- [x] El escalador del ordenador sube el Coliseo: 30 de 30 (79 s de media).
- [x] `npm run sonidos`: el maullido y la música de Roma, sin fallos.
- [x] Capturas: la llegada, el andamio y la plataforma de arriba con el Portal; el viaje desde el Empire State; la puerta por dentro y por fuera, la arena, los carteles (también en inglés), un gato al galope y las vistas.
- [x] `npm run prueba-movil`: las texturas en 59,5 MB y sin errores en Chromium ni en WebKit.
- [x] **Carrera de 9 etapas con dos navegadores** (`npm run prueba-red`): los 6 viajes (avioneta, tren y cuatro Portales, el último a Roma), puntos iguales en los dos (Beto 61) y relevo del anfitrión; el podio, arriba del andamio del Coliseo.

## Qué se le pidió a la IA

1. Roma: eligió «el Coliseo», «gatos romanos, como el 2D» y «mediodía de sol». Después: «sigue con Roma que estabas creando».
2. Antes de la PR, tras probarla: «desde arriba del Coliseo Roma es muy simple, sin ningún monumento más», «he saltado dentro del Coliseo y ya no se puede salir; está guay ir por dentro: podrías poner algo en la arena y algunos carteles de *exit*», «los gatos van flotando sin patas» y «que hagan el sonido identificable de gato, miau miau».

## Qué falló y cómo se arregló

- **Todas las pruebas fallaban desde el Git Bash de Windows** («Vitest failed to find the current suite»), también las antiguas: con la ruta `/c/Users/…` (la unidad en minúscula) Vitest se carga dos veces. Desde PowerShell pasan todas.
- **La red verde del andamio teñía de verde toda la arena** al subir (tenía un paño por detrás): ahora solo va a los lados.
- **La tarantela de reserva no cuadraba**: sus ritmos no sumaban los 2 compases de 6/8. Una prueba nueva lo mira en todos los estilos.
- **Quien saltaba a la arena no podía salir** (lo encontró Gabi): el muro no tenía puertas y los muros del hipogeo eran solo dibujo. Ahora hay dos puertas con carteles y todo lo de dentro se pisa y choca.
- **Los carteles salían lisos**: `juntar` quita las coordenadas de textura (otra vez, como en el Empire State).
- **Las vistas se perdían en la bruma** y la plaza de San Pedro caía en el río: se acercó la otra orilla.
