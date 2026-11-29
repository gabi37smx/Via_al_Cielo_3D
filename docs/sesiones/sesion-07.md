# Sesión 7 · De la cueva a París

> Del 27 al 29-nov-2026 · etiqueta `sesion-07` · PR #18 a #43 · decisiones 036 a 063

La sesión 6 dejó pendientes el sonido, las partículas, la grieta y el aire libre, el ranking, los controles táctiles y los ajustes. En la sesión 7 se hicieron el sonido, las partículas, la grieta y el aire libre, y además el juego creció hasta tener **6 pantallas**: de una torre de 220 m se pasó a un viaje de 1320 m de la cueva a lo alto de la Torre Eiffel. La carrera se juega ahora en todas ellas, por etapas.

## Qué queda hecho

### Las pantallas (cada una, una etapa de la carrera)

| # | Pantalla | Altura | Lo nuevo | Decisiones |
|---|---|---|---|---|
| 1 | La cueva | 0-220 m | adornos (estalactitas, cristales, charcos) | 039 |
| 2 | La grieta | 220-440 m | cueva clara con luz de arriba y su pasillo de salida | 038 |
| 3 | La montaña | 440-660 m | ladera nevada, cuñas de hielo que resbalan, borde de la cima, crampones, **águilas**, viento y nieve | 040-042 |
| 4 | Valencia | 660-880 m | la **avioneta** de la cima a Valencia, la subida del **Palau de les Arts**, los **rat penats** entre sus salientes, el **paracaídas** y la estación | 043, 045, 046, 054 |
| 5 | Madrid | 880-1100 m | el **tren**, la plaza, los **osos** que persiguen, la **Puerta de Europa** con gente en las oficinas y el **Portal** en su azotea: cerrado, sus llaves son los 3 fragmentos y se abre con un chorro de energía sobre la rampa | 047, 049-053 |
| 6 | París | 1100-1320 m | el viaje por el Portal, el Campo de Marte al atardecer, la **Torre Eiffel** (pata, dos plataformas y columna), los **gallos** voladores, los tejados abuhardillados, el **Sena**, el Trocadero y los monumentos a lo lejos, y el **Portal hacia Londres** en la terraza | 055, 059-061 |

### El juego

- **Pausa con P** (036) y **correr solo** con 3 toques de W, A o D (044).
- **Multijugador en todas las pantallas, por etapas** (048, PR #30-#32): rondas y viajes compartidos, rescate del que se queda atrás, puntos por etapa y por bloque, modos (Rápida · Naturaleza, Rápida · España y París, Maratón), estrellas de cima, espectador (C) y reacciones (1-4), y entrar con la carrera en marcha.
- **Sonido** (037, 056-058): todos los efectos se fabrican con Web Audio; el «¡au!» al hacerse daño; el rugido del oso, el chillido de los murciélagos y el canto de los gallos; y la **música de Gabi** (cuatro canciones generadas con Gemini, una por zona, que se funden al cambiar). La música compuesta por el juego queda de reserva.
- **Partículas** (063): polvo del color del sitio, destellos de fragmentos y estrellas, chispas en los golpes, confeti en las cimas y la meta, y brillos en los Portales abiertos. Un solo enjambre de 900 puntos en una llamada de dibujo.
- **Atajos para probar y grabar** (060, 062): `?madrid=1&portal=1`, `?paris=1&altura=1320`… Solo funcionan con `npm run dev`: en el juego publicado se ignoran, para que nadie haga trampa. La lista completa está en un documento privado que no se sube.

## Comprobaciones

- [x] **319 pruebas** (eran 103 al acabar la sesión 6).
- [x] **Carrera de 6 etapas con dos navegadores contra Supabase** (`npm run prueba-red`): salida, llegadas, viajes (avioneta, tren y Portal), puntos iguales en los dos (Beto 41) y relevo del anfitrión.
- [x] **El escalador del ordenador sube todas las pantallas**: `npm run simular -- 100 - 6` (la Torre Eiffel), 100/100; el Palau con sus rat penats, 100/100.
- [x] Capturas de cada pantalla, mirando que no salgan errores en la consola.
- [x] `npm run sonidos`: ningún sonido sale mudo ni saturado, y las cuatro canciones se cargan y se decodifican.
- [x] La versión publicada (`dist` servida con `vite preview`) no acepta atajos ni tiene consola `juego`.
- [x] Probado en clase el 27-nov: el multijugador con `preview --host` funciona.

## Qué se le pidió a la IA

Gabi fue jugando y pidiendo cada paso. Entre lo más importante:

1. «Seguimos con la grieta, la montaña…» y, después, una ciudad por pantalla: Valencia (con la avioneta y el paracaídas), Madrid (con el tren) y París (por el Portal).
2. El Portal: «cerrado cuando llegas», «los tres artefactos son la llave», «al llegar a la rampa se abre y sale una columna de agua/energía hacia el personaje, como en la serie»; las marcas de las ciudades por tandas y en «un dorado tirando a rojizo».
3. «Gente en alguna oficina, en algunos pisos, no en todos, para no gastar tantos recursos»; osos en la plaza de Madrid y murciélagos entre los salientes del Palau sin atravesarlos.
4. «Quita el sonido de fondo como de máquinas que molesta mucho»; un «¡au!» y los sonidos de los animales «sin ser demasiado pesados»; la música, primero compuesta («sosa») y al final la suya, generada con Gemini.
5. Atajos para probar cada Portal sin jugar todo, apuntados en un documento que no se suba; y que en el juego publicado no funcionen.
6. París con sus tejados, el Sena, los jardines y monumentos a lo lejos; y terminar con las partículas.

## Qué falló y cómo se arregló

- **La rampa del Portal resbalaba como el hielo**: el suelo ahora dice si resbala (`Suelo.resbala`) y solo resbala la montaña.
- **El chorro del Portal no se veía**: un brillo de borde (fresnel) más fuerte.
- **El escalador del ordenador no podía subir la Torre Eiffel (0 de 30)**: el límite de las patas valía hasta los 46 m y le cerraba el paso. Ahora solo vale en el suelo, y sube 100 de 100.
- **Un hueco del último trozo de la Eiffel podía ser de 6 m** (imposible de saltar): se rehicieron los pasos.
- **París no cargaba** al juntar los tejados abuhardillados con las cajas de los edificios (`mergeGeometries` necesita piezas del mismo tipo), y lo mismo con las cintas del Sena: ahora se juntan todas igual.
- **Los edificios lejanos flotaban sobre el cielo** porque el suelo de París se acababa; la arena del Campo de Marte tapaba el río.
- **La prueba de red falló dos veces por tocar archivos mientras corría** (Vite recargaba la página). Lección: no se toca el repositorio mientras corre, y se lee el resultado **antes** de abrir la PR (la #39 se abrió antes de tiempo y hubo que corregir su descripción).
- **Gabi no podía correr con 3 toques** (PR #27): más margen entre toques y la hora de la tecla, no la de cuando se lee.
- **La música compuesta sonaba «sosa»**: primero se hizo más actual (batería, bajo, motivo con gancho) y al final se cambió por la de Gabi, más baja (al 25 %) porque viene muy fuerte.

## Limitaciones que quedan

- **Londres aún no existe**: al cruzar su Portal sale «muy pronto».
- Las mismas de la sesión 6 en la carrera: los tiempos los manda cada jugador y no hay árbitro.
- La captura sin tarjeta gráfica va a 1-5 fps: no sirve para medir el rendimiento; hay que medirlo jugando.

## Pendiente para la sesión 8

**Londres** (pantalla 7, por el Portal de la terraza de la Torre Eiffel, con su animal), el ranking mundial en modo solo, los controles táctiles, la ayuda y los ajustes, y publicar el juego en el servidor del centro (`npm run desplegar`).
