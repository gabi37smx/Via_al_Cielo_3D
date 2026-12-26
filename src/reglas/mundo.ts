/*
 * El MUNDO entero de una semilla: lo que se pisa, por dónde no se pasa y los
 * peligros, de la cueva a Madrid. LÓGICA PURA. Lo usan main.ts (el jugador),
 * los rivales del ordenador y las pantallas de la carrera (pantallas.ts):
 * todos con las mismas reglas.
 */
import type { Suelo } from '../jugador/control.ts';
import { CIMA, alturaSueloLadera, alturaTechoLadera, generarLadera, limiteMundo, obstaculosPinos, type Ladera, type Limite } from './ladera.ts';
import { aMundoMadrid, enMadrid } from './madrid.ts';
import { alturaSueloMadridConPuerta, generarFragmentosPuerta, generarPuerta, limiteMadridConPuerta, type Puerta } from './puerta.ts';
import { generarFragmentosPalau, generarPalau, type Palau } from './palau.ts';
import { REGLAS, generarFragmentos, generarFragmentosLadera, generarMurcielagos, murcielagosDelTramo, type Peligros } from './partida.ts';
import { generarAguilas, type Aguila } from './aire.ts';
import { generarRatPenats } from './ratpenat.ts';
import { generarGallos, type Gallo } from './gallos.ts';
import { aMundoParis, enParis } from './paris.ts';
import { alturaSueloEiffelMundo, generarEiffel, generarFragmentosEiffel, limiteEiffelMundo, type Eiffel } from './eiffel.ts';
import { alturaSueloParisConPortal, limiteParisConPortal } from './portalParis.ts';
import { aMundoLondres, alturaSueloLondres, enLondres, generarFragmentosShard, generarShard, limiteLondres, type Shard } from './londres.ts';
import { generarCuervos, type Cuervo } from './cuervos.ts';
import { aMundoNuevaYork, alturaSueloNuevaYork, enNuevaYork, generarEmpire, generarFragmentosEmpire, limiteNuevaYork, type Empire } from './nuevaYork.ts';
import { generarRatas, type Rata } from './ratas.ts';
import { aMundoRoma, alturaSueloRoma, enRoma, generarColiseo, generarFragmentosColiseo, limiteRoma, type Coliseo } from './roma.ts';
import { generarGatos, type Gato } from './gatos.ts';
import { aMundoElCairo, alturaSueloElCairo, enElCairo, generarFragmentosPiramide, generarPiramide, limiteElCairo, type Piramide } from './elCairo.ts';
import { generarCamellos, type Camello } from './camellos.ts';
import { aMundoTokio, alturaSueloTokio, enTokio, generarFragmentosPagoda, generarPagoda, limiteTokio, type Pagoda } from './tokio.ts';
import { generarGrullas, type Grulla } from './grullas.ts';
import { alturaSueloRio, aMundoRio, enRio, generarCorcovado, generarFragmentosCorcovado, limiteRio, type Corcovado } from './rio.ts';
import { generarTucanes, type Tucan } from './tucanes.ts';
import { alturaSueloSidney, aMundoSidney, enSidney, generarFragmentosOpera, generarOpera, limiteSidney, type Opera } from './sidney.ts';
import { generarCanguros, type Canguro } from './canguros.ts';
import { alturaSueloMarrakech, aMundoMarrakech, enMarrakech, generarFragmentosKoutoubia, generarKoutoubia, limiteMarrakech, type Koutoubia } from './marrakech.ts';
import { generarMonos, type Mono } from './monos.ts';
import { alturaSueloMachuPicchu, aMundoMachuPicchu, enMachuPicchu, generarFragmentosHuayna, generarHuayna, limiteMachuPicchu, type Huayna } from './machuPicchu.ts';
import { generarLlamas, type Llama } from './llamas.ts';
import { alturaSueloRusia, aMundoRusia, crearLimiteRusia, enRusia, generarFragmentosSanBasilio, generarSanBasilio, patinaRusia, type SanBasilio } from './rusia.ts';
import { generarZorros, type Zorro } from './zorros.ts';
import { alturaSueloGrecia, aMundoGrecia, crearLimiteGrecia, enGrecia, generarAcropolis, generarFragmentosAcropolis, type Acropolis } from './grecia.ts';
import { generarBuhos, type Buho } from './buhos.ts';
import { alturaSueloChina, aMundoChina, enChina, generarFragmentosMuralla, generarMuralla, limiteChina, type Muralla } from './china.ts';
import { generarPandas, type Panda } from './pandas.ts';
import { alturaSueloIndia, aMundoIndia, crearLimiteIndia, enIndia, generarFragmentosHawa, generarHawa, type HawaMahal } from './india.ts';
import { alturaSueloMexico, aMundoMexico, enMexico, generarFragmentosKukulcan, generarKukulcan, limiteMexico, type Kukulcan } from './mexico.ts';
import { generarJaguares, type Jaguar } from './jaguares.ts';
import { generarPavos, type Pavo } from './pavos.ts';
import { alturaSueloTorre, generarTramo, type Tramo } from './torre.ts';
import { generarLoDificil, type LoDificil } from './dureza.ts';
import { aMundoValencia, alturaSueloValencia, enValencia, grosorAvionetaValencia, limiteValencia } from './valencia.ts';
import { obstaculosCima } from './vuelo.ts';
import { fueraDeObstaculos, grosorObstaculos, sueloObstaculos } from './obstaculos.ts';
import { adornosDelSuelo, obstaculosCueva } from './adornosCueva.ts';
import { grosorAcropolis, grosorColiseo, grosorCorcovado, grosorEiffel, grosorEmpire, grosorHawa, grosorHuayna, grosorKoutoubia, grosorKukulcan, grosorLadera, grosorMuralla, grosorOpera, grosorPagoda, grosorPalau, grosorPiramide, grosorPuerta, grosorSanBasilio, grosorShard, grosorTorre } from './grosores.ts';

export interface Mundo {
  semilla: number;
  /** El pozo: la cueva (0) y la grieta (1). */
  tramos: Tramo[];
  /** La ladera de la montaña (tramo 3). */
  ladera: Ladera;
  /** La subida del Palau de les Arts (tramo 4, Valencia). */
  palau: Palau;
  /** La subida de la torre de la Puerta de Europa (tramo 5, Madrid). */
  puerta: Puerta;
  /** La subida de la Torre Eiffel (París, decisión 059). */
  eiffel: Eiffel;
  /** La subida de The Shard (Londres, decisión 065). */
  shard: Shard;
  /** La subida del Empire State (Nueva York, decisión 073). */
  empire: Empire;
  /** La subida del Coliseo y su andamio (Roma, decisión 077). */
  coliseo: Coliseo;
  /** La subida de la Gran Pirámide (El Cairo, decisión 079). */
  piramide: Piramide;
  /** La subida de la pagoda de Asakusa (Tokio, decisión 128). */
  pagoda: Pagoda;
  /** La subida del Corcovado (Río, decisión 130). */
  corcovado: Corcovado;
  /** La subida de la Ópera (Sídney, decisión 140). */
  opera: Opera;
  /** La subida de la Koutoubia (Marrakech, decisión 144). */
  koutoubia: Koutoubia;
  /** La subida del Huayna Picchu (Machu Picchu, decisión 145). */
  huayna: Huayna;
  /** La subida de la Catedral de San Basilio (Rusia, decisión 146). */
  sanBasilio: SanBasilio;
  /** La subida de la Acrópolis (Grecia, decisión 150). */
  acropolis: Acropolis;
  /** La subida de la Gran Muralla (China, decisión 151). */
  muralla: Muralla;
  /** La subida del Hawa Mahal (la India, decisión 152), con sus repisas y su viento. */
  hawa: HawaMahal;
  /** La subida de la pirámide de Kukulcán (México, decisión 153), con su viento. */
  kukulcan: Kukulcan;
  /** Dónde se pisa en (x, z) sin pasar de `techo`, en cualquier sitio del mundo (y dónde resbala: solo en el hielo de la montaña). */
  suelo: Suelo;
  /** Por dónde no se puede pasar, en cualquier sitio del mundo. */
  limite: Limite;
  /** Fragmentos, murciélagos (en el pozo y el Palau), águilas (en la montaña), gallos (en la Torre Eiffel), cuervos (en The Shard), ratas (en Nueva York), gatos (en Roma), camellos (en El Cairo), grullas (en Tokio), tucanes (en Río), canguros (en Sídney), monos (en Marrakech), llamas (en Machu Picchu), zorros (en Rusia), búhos (en Grecia), pandas (en China), pavos reales (en la India) y jaguares (en México). */
  peligros: Peligros & { aguilas: Aguila[]; gallos: Gallo[]; cuervos: Cuervo[]; ratas: Rata[]; gatos: Gato[]; camellos: Camello[]; grullas: Grulla[]; tucanes: Tucan[]; canguros: Canguro[]; monos: Mono[]; llamas: Llama[]; zorros: Zorro[]; buhos: Buho[]; pandas: Panda[]; pavos: Pavo[]; jaguares: Jaguar[] };
  /** Desde El Cairo: los bloques que se caen y el tramo de cada animal grande (decisión 141). */
  dificil: LoDificil;
}

export function crearMundo(semilla: number): Mundo {
  const tramos = [0, 1].map((i) => generarTramo(semilla, i));
  const ladera = generarLadera(semilla);
  const palau = generarPalau(semilla);
  const puerta = generarPuerta(semilla);
  const eiffel = generarEiffel(semilla);
  const shard = generarShard(semilla);
  const empire = generarEmpire(semilla);
  const coliseo = generarColiseo(semilla);
  const piramide = generarPiramide(semilla);
  const pagoda = generarPagoda(semilla);
  const corcovado = generarCorcovado(semilla);
  const opera = generarOpera(semilla);
  const koutoubia = generarKoutoubia(semilla);
  const huayna = generarHuayna(semilla);
  const sanBasilio = generarSanBasilio(semilla);
  const limiteRusia = crearLimiteRusia(sanBasilio);
  const acropolis = generarAcropolis(semilla);
  const limiteGrecia = crearLimiteGrecia(acropolis);
  const muralla = generarMuralla(semilla);
  const hawa = generarHawa(semilla);
  const kukulcan = generarKukulcan(semilla);
  const limiteIndia = crearLimiteIndia(hawa);
  const limiteLadera = limiteMundo(ladera);
  // La avioneta de la cima, pieza a pieza (decisión 087): sus alas se pisan y no se atraviesan.
  const avioneta = obstaculosCima(ladera);
  const cercaDeLaCima = (y: number) => y > CIMA - 1 && y < CIMA + 4;
  // Los pinos de la explanada (decisión 133): ni se atraviesan ni se pisan.
  const pinos = obstaculosPinos(ladera);
  const entreLosPinos = (y: number) => y > ladera.base - 1 && y < ladera.base + 13;
  // Los cofres y las estalagmitas de la cueva oscura (decisión 088): los cofres se pisan.
  const baseCueva = tramos[0]!.base;
  const cueva = obstaculosCueva(adornosDelSuelo(tramos[0]!), baseCueva);
  const enLaCueva = (y: number) => y < tramos[0]!.rellano;
  const limiteMontana: Limite = (p, y) => {
    let choque = cercaDeLaCima(y) ? fueraDeObstaculos(avioneta, p, y - CIMA) : null;
    if (enLaCueva(y)) choque = fueraDeObstaculos(cueva, p, y - baseCueva) ?? choque;
    if (entreLosPinos(y)) choque = fueraDeObstaculos(pinos, p, y - ladera.base) ?? choque;
    return limiteLadera(p, y) ?? choque;
  };
  const sueloAvioneta = (x: number, z: number, techo: number) =>
    Math.max(techo >= CIMA ? CIMA + sueloObstaculos(avioneta, x, z, techo - CIMA) : -Infinity, baseCueva + sueloObstaculos(cueva, x, z, techo - baseCueva));
  const grosorAvioneta = (x: number, z: number, arriba: number) =>
    cercaDeLaCima(arriba) ? grosorObstaculos(avioneta, x, z, arriba - CIMA) : enLaCueva(arriba) ? grosorObstaculos(cueva, x, z, arriba - baseCueva) : 0;
  const mundo: Omit<Mundo, 'dificil'> = {
    semilla,
    tramos,
    ladera,
    palau,
    puerta,
    eiffel,
    shard,
    empire,
    coliseo,
    piramide,
    pagoda,
    corcovado,
    opera,
    koutoubia,
    huayna,
    sanBasilio,
    acropolis,
    muralla,
    hawa,
    kukulcan,
    suelo: Object.assign(
      (x: number, z: number, techo: number) =>
        enMadrid(x, z)
          ? alturaSueloMadridConPuerta(puerta, x, z, techo)
          : enParis(x, z)
            ? Math.max(alturaSueloParisConPortal(x, z, techo), alturaSueloEiffelMundo(eiffel, x, z, techo))
          : enLondres(x, z)
            ? alturaSueloLondres(shard, x, z, techo)
          : enNuevaYork(x, z)
            ? alturaSueloNuevaYork(empire, x, z, techo)
          : enRoma(x, z)
            ? alturaSueloRoma(coliseo, x, z, techo)
          : enElCairo(x, z)
            ? alturaSueloElCairo(piramide, x, z, techo)
          : enTokio(x, z)
            ? alturaSueloTokio(pagoda, x, z, techo)
          : enRio(x, z)
            ? alturaSueloRio(corcovado, x, z, techo)
          : enSidney(x, z)
            ? alturaSueloSidney(opera, x, z, techo)
          : enMarrakech(x, z)
            ? alturaSueloMarrakech(koutoubia, x, z, techo)
          : enMachuPicchu(x, z)
            ? alturaSueloMachuPicchu(huayna, x, z, techo)
          : enRusia(x, z)
            ? alturaSueloRusia(sanBasilio, x, z, techo)
          : enGrecia(x, z)
            ? alturaSueloGrecia(acropolis, x, z, techo)
          : enChina(x, z)
            ? alturaSueloChina(muralla, x, z, techo)
          : enIndia(x, z)
            ? alturaSueloIndia(hawa, x, z, techo)
          : enMexico(x, z)
            ? alturaSueloMexico(kukulcan, x, z, techo)
          : enValencia(x, z)
            ? alturaSueloValencia(x, z, techo, palau)
            : Math.max(alturaSueloTorre(tramos, x, z, techo), alturaSueloLadera(ladera, x, z, techo), sueloAvioneta(x, z, techo)),
      // Solo hay hielo en la montaña: en las ciudades, las cuestas (la rampa del Portal) no resbalan.
      {
        resbala: (x: number, z: number) => !enMadrid(x, z) && !enValencia(x, z) && !enParis(x, z) && !enLondres(x, z) && !enNuevaYork(x, z) && !enRoma(x, z) && !enElCairo(x, z) && !enTokio(x, z) && !enRio(x, z) && !enSidney(x, z) && !enMarrakech(x, z) && !enMachuPicchu(x, z) && !enRusia(x, z) && !enGrecia(x, z) && !enChina(x, z) && !enIndia(x, z) && !enMexico(x, z),
        // La pista de patinaje de la Plaza Roja (decisión 146): llana, pero resbala.
        patina: patinaRusia,
        // El techo del pasillo que sale a la montaña (decisión 132): está en el centro del mundo, lejos de las ciudades.
        techo: (x: number, z: number) => alturaTechoLadera(ladera, x, z),
        // Lo grueso de cada saliente (decisión 084): su canto choca y, saltando por debajo, la cabeza.
        grosor: (x: number, z: number, arriba: number) =>
          enMadrid(x, z)
            ? grosorPuerta(puerta, x, z, arriba)
            : enParis(x, z)
              ? grosorEiffel(eiffel, x, z, arriba)
              : enLondres(x, z)
                ? grosorShard(shard, x, z, arriba)
                : enNuevaYork(x, z)
                  ? grosorEmpire(empire, x, z, arriba)
                  : enRoma(x, z)
                    ? grosorColiseo(coliseo, x, z, arriba)
                    : enElCairo(x, z)
                      ? grosorPiramide(piramide, x, z, arriba)
                      : enTokio(x, z)
                        ? grosorPagoda(pagoda, x, z, arriba)
                      : enRio(x, z)
                        ? grosorCorcovado(corcovado, x, z, arriba)
                      : enSidney(x, z)
                        ? grosorOpera(opera, x, z, arriba)
                      : enMarrakech(x, z)
                        ? grosorKoutoubia(koutoubia, x, z, arriba)
                      : enMachuPicchu(x, z)
                        ? grosorHuayna(huayna, x, z, arriba)
                      : enRusia(x, z)
                        ? grosorSanBasilio(sanBasilio, x, z, arriba)
                      : enGrecia(x, z)
                        ? grosorAcropolis(acropolis, x, z, arriba)
                      : enChina(x, z)
                        ? grosorMuralla(muralla, x, z, arriba)
                      : enIndia(x, z)
                        ? grosorHawa(hawa, x, z, arriba)
                      : enMexico(x, z)
                        ? grosorKukulcan(kukulcan, x, z, arriba)
                      : enValencia(x, z)
                        ? grosorPalau(palau, x, z, arriba) || grosorAvionetaValencia(x, z, arriba)
                        : grosorTorre(tramos, x, z, arriba) || grosorLadera(ladera, x, z, arriba) || grosorAvioneta(x, z, arriba),
      },
    ),
    limite: (p, y, a) =>
      enMadrid(p.x, p.z) ? limiteMadridConPuerta(p, y, a) : enParis(p.x, p.z) ? limiteEiffelMundo(p, y, a) ?? limiteParisConPortal(p, y) : enLondres(p.x, p.z) ? limiteLondres(p, y, a) : enNuevaYork(p.x, p.z) ? limiteNuevaYork(p, y, a) : enRoma(p.x, p.z) ? limiteRoma(p, y, a) : enElCairo(p.x, p.z) ? limiteElCairo(p, y, a) : enTokio(p.x, p.z) ? limiteTokio(p, y, a) : enRio(p.x, p.z) ? limiteRio(p, y, a) : enSidney(p.x, p.z) ? limiteSidney(p, y, a) : enMarrakech(p.x, p.z) ? limiteMarrakech(p, y, a) : enMachuPicchu(p.x, p.z) ? limiteMachuPicchu(p, y, a) : enRusia(p.x, p.z) ? limiteRusia(p, y, a) : enGrecia(p.x, p.z) ? limiteGrecia(p, y, a) : enChina(p.x, p.z) ? limiteChina(p, y, a) : enIndia(p.x, p.z) ? limiteIndia(p, y, a) : enMexico(p.x, p.z) ? limiteMexico(p, y, a) : enValencia(p.x, p.z) ? limiteValencia(p, y) : limiteMontana(p, y),
    peligros: {
      fragmentos: [
        ...tramos.flatMap((t) => generarFragmentos(semilla, t)),
        ...generarFragmentosLadera(semilla, ladera),
        ...generarFragmentosPalau(semilla, palau, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoValencia(f.x, f.z) })),
        ...generarFragmentosPuerta(semilla, puerta, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoMadrid(f.x, f.z) })),
        ...generarFragmentosEiffel(semilla, eiffel, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoParis(f.x, f.z) })),
        ...generarFragmentosShard(semilla, shard, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoLondres(f.x, f.z) })),
        ...generarFragmentosEmpire(semilla, empire, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoNuevaYork(f.x, f.z) })),
        ...generarFragmentosColiseo(semilla, coliseo, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoRoma(f.x, f.z) })),
        ...generarFragmentosPiramide(semilla, piramide, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoElCairo(f.x, f.z) })),
        ...generarFragmentosPagoda(semilla, pagoda, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoTokio(f.x, f.z) })),
        ...generarFragmentosCorcovado(semilla, corcovado, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoRio(f.x, f.z) })),
        ...generarFragmentosOpera(semilla, opera, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoSidney(f.x, f.z) })),
        ...generarFragmentosKoutoubia(semilla, koutoubia, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoMarrakech(f.x, f.z) })),
        ...generarFragmentosHuayna(semilla, huayna, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoMachuPicchu(f.x, f.z) })),
        ...generarFragmentosSanBasilio(semilla, sanBasilio, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoRusia(f.x, f.z) })),
        ...generarFragmentosAcropolis(semilla, acropolis, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoGrecia(f.x, f.z) })),
        ...generarFragmentosMuralla(semilla, muralla, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoChina(f.x, f.z) })),
        ...generarFragmentosHawa(semilla, hawa, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoIndia(f.x, f.z) })),
        ...generarFragmentosKukulcan(semilla, kukulcan, REGLAS.fragmentosPorTramo).map((f) => ({ ...f, ...aMundoMexico(f.x, f.z) })),
      ],
      // Los de la cueva y la grieta y, en Valencia, los rat penats entre los salientes del Palau.
      murcielagos: [...tramos.flatMap((t) => generarMurcielagos(semilla, t, murcielagosDelTramo(t.indice))), ...generarRatPenats(semilla, palau)],
      // Fuera, en la montaña, águilas (y viento: lo pone pasoCorredor con la ladera).
      aguilas: generarAguilas(semilla, ladera),
      // Y en la Torre Eiffel, gallos voladores.
      gallos: generarGallos(semilla, eiffel),
      // Y en The Shard, los cuervos.
      cuervos: generarCuervos(semilla, shard),
      // Y en Nueva York, las ratas (por la avenida y por las terrazas del Empire State).
      ratas: generarRatas(semilla, empire),
      // Y en Roma, los gatos (por la plaza, las cornisas del Coliseo y el andamio).
      gatos: generarGatos(semilla, coliseo),
      // Y en El Cairo, los camellos (por el desierto y por las terrazas de la pirámide).
      camellos: generarCamellos(semilla, piramide),
      // Y en Tokio, las grullas (por la cara de la pagoda).
      grullas: generarGrullas(semilla, pagoda),
      // Y en Río, los tucanes (por la cara del Corcovado).
      tucanes: generarTucanes(semilla, corcovado),
      // Y en Sídney, los canguros (por el muelle y los miradores de la Ópera).
      canguros: generarCanguros(semilla, opera),
      // Y en Marrakech, los monos (por la plaza y los balcones de la Koutoubia).
      monos: generarMonos(semilla, koutoubia),
      // Y en Machu Picchu, las llamas (por el camino inca, la plaza y los andenes del Huayna Picchu).
      llamas: generarLlamas(semilla, huayna),
      // Y en Rusia, los zorros (por la Plaza Roja y las galerías de San Basilio).
      zorros: generarZorros(semilla, sanBasilio),
      // Y en Grecia, los búhos (en sus repisas, por toda la subida de la Acrópolis).
      buhos: generarBuhos(acropolis),
      // Y en China, los pandas (por el pueblo y los adarves de la Muralla).
      pandas: generarPandas(semilla, muralla),
      // Y en la India, los pavos reales, en sus repisas del Hawa Mahal.
      pavos: generarPavos(hawa),
      // Y en México, los jaguares (por la explanada y las terrazas de la pirámide).
      jaguares: generarJaguares(semilla, kukulcan),
    },
  };
  return { ...mundo, dificil: generarLoDificil(semilla, mundo, mundo.peligros.fragmentos) };
}
