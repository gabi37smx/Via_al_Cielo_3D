# Sesión 8 · Versión 1.0: de París a Nueva York, en el móvil y en tres idiomas

> Del 29 al 30-nov-2026 · etiquetas `sesion-08` y `v1.0.0` · PR #45 a #58 · decisiones 064 a 076

La sesión 7 acabó en lo alto de la Torre Eiffel, con 6 pantallas. En la sesión 8 el juego llega a **8 pantallas** (1760 m, de la cueva al mirador del Empire State), todas las ciudades tienen sus **vistas** desde arriba y el juego se puede jugar **en el móvil**, con el **menú y el ranking del 2D** y en **castellano, valencià e inglés**. Con eso sale la **versión 1.0.0**.

## Qué queda hecho

### Las pantallas nuevas y las vistas

| # | Pantalla | Altura | Lo nuevo | Decisiones |
|---|---|---|---|---|
| 4-5 | Valencia y Madrid | 660-1100 m | las **vistas** desde arriba: el Jardín del Turia, el centro histórico, el Àgora y el puerto; la Castellana, el Bernabéu, Cibeles, el Retiro, el Palacio Real y la sierra | 064 |
| 7 | Londres | 1320-1540 m | el viaje por el Portal de la Torre Eiffel, **The Shard** (la pirámide de cristal, sus balcones y su mirador), los **cuervos** que se lanzan en picado, la **llovizna** y, desde arriba, el Támesis, el Tower Bridge, el Big Ben y el London Eye | 065, 066 |
| 8 | Nueva York | 1540-1760 m | el viaje por el Portal de The Shard, el **Empire State** escalonado (terrazas en cada retranqueo y el mirador de la planta 86), las **ratas** de la avenida y las terrazas, el **atardecer dorado**, los taxis amarillos, el **toro de Wall Street**, un carrito de perritos y un autobús escolar y, desde arriba, Central Park, el Chrysler, Times Square, el Flatiron, el One World Trade Center, la **Estatua de la Libertad** y el puente de Brooklyn | 073, 075 |

### El juego

- **Entrar con la carrera en marcha** y un botón para **salir de la sala** (067): lo descubrió Gabi jugando con su hija.
- **Correr solo, solo por el suelo** (068): trepando, los 3 toques de W lo ponían a correr y se caía.
- **El juego en el móvil** (069, 071): joystick, botón de saltar, la cámara con el dedo y la escena más ligera (texturas por debajo de 80 MB, para el iPhone). Después, probándolo: el altavoz arriba, entre «Salir de la sala» y la pausa, y saltar en la esquina; la imagen ya no se achata al girar el móvil; y el joystick ya no se queda enganchado.
- **El menú, cómo se juega, el ranking y los créditos, como en el 2D** (070), con un **ranking mundial propio del 3D** en la API de Vía al Cielo y otro en el dispositivo.
- **Tres idiomas** (072): castellano, valencià e inglés, con las palabras del 2D, un selector que se despliega y el idioma guardado con la misma clave que el portfolio.
- **Ajustes** (076): el volumen de la música y el de los efectos, la sensibilidad de la cámara, invertirla y los fps; en el menú y en la pausa, guardados en el navegador. Lo pide el curso en la sesión 7 y faltaba.
- **Pruebas de red 3 veces más rápidas** (074).
- **Versión 1.0.0**: el número sale del `package.json` y se ve en los créditos y al pie del menú; el README, al día.

## Comprobaciones

- [x] **368 pruebas** (eran 319 al acabar la sesión 7).
- [x] **Carrera de 8 etapas con dos navegadores contra Supabase** (`npm run prueba-red`): salida, llegadas, los 5 viajes (avioneta, tren y tres Portales), puntos iguales en los dos (Beto 55) y relevo del anfitrión. Ahora tarda ~12 minutos (antes, ~35). De 4 pasadas, 3 enteras; 1 falló en la etapa 1 (Beto no contó como llegado tras el atajo `irAMeta`): no se ha encontrado la causa y la prueba enseña ahora el estado de Beto si vuelve a pasar.
- [x] **Entrar con la carrera en marcha** (`npm run prueba-tarde`).
- [x] **El juego en el móvil** (`npm run prueba-movil`): con toques de verdad en Chromium y arrancando en WebKit (el motor de Safari); el altavoz y el botón de saltar en su sitio, el joystick que no se engancha y el giro sin aviso de `resize`.
- [x] **El escalador del ordenador sube todas las pantallas**: The Shard y el Empire State, 100 de 100.
- [x] `npm run sonidos`: el graznido del cuervo, el chillido de la rata y las canciones de Gabi, sin fallos.
- [x] Capturas de cada pantalla y de cada idioma, y Gabi lo probó en el móvil y en el juego publicado.

## Qué se le pidió a la IA

1. «Antes de Londres, deja Madrid y Valencia como París, con las vistas desde arriba».
2. Londres: eligió «The Shard», «los cuervos de la Torre» y «lluvia, con un Portal a Nueva York arriba»; y en las vistas, «alguna cabina típica y los principales monumentos».
3. Arreglos tras jugar con su hija: poder entrar en una carrera ya empezada, salir de la sala y que no se ponga a correr trepando.
4. «No hay teclas ni teclado» en el iPhone: joystick, botón de saltar, cámara con el dedo. Y después: «cambia el botón del altavoz entre salir sala y el pause», «al pasar a horizontal se queda el personaje achatado», «el joystick se había quedado como enganchado».
5. «Lo mismo que en el juego en 2D: el menú, cómo se juega, el score o ranking».
6. Los idiomas, «como en el 2D»; y «en vertical el de inglés se corta: que se vea el español y al pulsar se despliegue».
7. Nueva York: eligió «el Empire State», «ratas, como el 2D» y «el atardecer dorado», con su propia música; y después, «molaría ver la estatua de la libertad o alguna cosa más así típica»: el toro, el carrito y el autobús.
8. «¿Qué le queda a las pruebas?» (la de red tardaba ~35 minutos).
9. Revisar los requisitos del curso (la página del proyecto «Chispa»): faltaban los ajustes y la versión 1.0.

## Qué falló y cómo se arregló

- **El escalador del ordenador no subía el Empire State (0 de 20)**: iba al medio de cada terraza, a más de lo que salta, y se quedaba parado delante del borde. Ahora va justo detrás del borde: 100 de 100. Lo descubrió la simulación antes de jugarlo.
- **La fachada del Empire State salía lisa**: primero, las caras miraban hacia dentro (el orden de los vértices) y, después, la función común `juntar` quitaba las coordenadas de textura. La torre se junta sin ella.
- **La prueba de red se rompió por tocar un archivo mientras corría**, otra vez (ya pasó en la sesión 7): Vite recargó las páginas a media carrera. Lección repetida: mientras corre, nada se toca; lo que haya que escribir, fuera del repositorio.
- **La prueba de red tardaba ~35 minutos**. Se sospechó de un cambio del juego, pero medido no era: la ventana de 960 × 600 hacía ir a SwiftShader a ~7 fotogramas por segundo. Con 480 × 300 va a tiempo real.
- **En la carrera, las bandas del viaje por el Portal se quedaban encima de la etapa siguiente** (lo enseñó la captura del podio): al dar el viaje por acabado no se quitaban.
- **La caja del menú se salía de la pantalla con el móvil de pie** (medía 424 px en una pantalla de 390): las cajas ahora cuentan su relleno en el ancho.
- **Una prueba lenta (las ráfagas de viento) se pasaba de los 5 s** con el ordenador ocupado: más margen.
- **Las vistas de Nueva York no se veían**: a la distancia de verdad, la bruma dorada y los rascacielos las tapaban. Se acercó todo y la estatua es un 30 % más grande.
- **En los ajustes, la casilla de los fps no cambiaba**: el aviso `input` de la casilla llega antes que su `change` y el repintado la devolvía a como estaba.
- **Una sospecha que no era**: se pensó que mirar el tamaño de la pantalla en cada fotograma frenaba el juego. Medido antes de tocar nada, iba igual de rápido.

## Lo que queda (para después de la 1.0)

- **Publicarlo en el servidor del centro** (`titan`): falta saber cómo se suben los archivos.
- **Preguntar al profesor si Rapier es obligatorio** (el caso «Chispa» lo usa; aquí las físicas son propias, decisión 019).
- **El fallo de vez en cuando de la prueba de red** (la llegada de Beto en la etapa 1).
- **Roma** y las demás ciudades, por el Portal del mirador del Empire State.
