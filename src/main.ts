import { pedirToken, puntuacion } from './red/ranking.ts';
import * as THREE from 'three';
import { crearControlesTactiles, esTactil } from './ui/tactil.ts';
import { sePuedeCorrer } from './nucleo/correrSolo.ts';
import { quitarAtajos } from './nucleo/atajos.ts';
import './estilo.css';
import { CONFIG } from './config.ts';
import { enCaidaGrande, progresoPostura, type Ordenes, type Suelo } from './jugador/control.ts';
import { cargarModelos, crearPersonaje } from './jugador/personaje.ts';
import { ENVIOS_POR_SEGUNDO, generarCodigo, leerAspecto, limpiarNombre, normalizarCodigo, type LoboRed } from './red/protocolo.ts';
import { ErrorSala, configuracionRed, unirseASala, type Sala } from './red/sala.ts';
import { defenderId, guardarVuelta, idLibre, idParaVolver, olvidarVuelta, sitioParaVolver, vueltaDeLaPestana, vueltaDelNavegador, vueltaVigente, type Vuelta } from './red/vuelta.ts';
import { crearRivales } from './mundo/rivales.ts';
import { crearListaJugadores } from './ui/jugadores.ts';
import { aspectoGuardado, mostrarMenu, type Eleccion } from './ui/menu.ts';
import { crearPantallaCompleta } from './ui/pantallaCompleta.ts';
import { prepararInstalacion } from './nucleo/instalar.ts';
import { crearBotonSonido } from './ui/botonSonido.ts';
import { crearAudio } from './sonido/audio.ts';
import { crearOido, sonidosDelPaso } from './sonido/sucesos.ts';
import { PASO, crearBucle } from './nucleo/bucle.ts';
import { crearEntrada } from './nucleo/entrada.ts';
import { REGLAS, avesCerca, golpeDeAnimal, murcielagoCerca, type Jugada } from './reglas/partida.ts';
import { BASE_LADERA, CIMA, TUNEL, aLocal, aMundo, alturaEnSaliente, centroSaliente, conCrampones, dCara, ejes, salidaLadera, type Limite } from './reglas/ladera.ts';
import { ventajaGrande } from './reglas/animalGrande.ts';
import { crearDureza, rachaDe } from './reglas/dureza.ts';
import { crearAnimalGrande } from './mundo/animalGrande.ts';
import { crearBloquesQueCaen } from './mundo/bloques.ts';
import { CARRERA, crearCorredor, pasoCorredor, ponerEnEtapa, type Corredor, type PasoCorredor } from './reglas/carrera.ts';
import { crearMundo } from './reglas/mundo.ts';
import type { Rodaje } from './nucleo/rodaje.ts';
import { crearPantallas, tiposDePartida, type Pantalla, type Transicion } from './reglas/pantallas.ts';
import { DURACION_TREN } from './reglas/tren.ts';
import { crearCarreraEnSala } from './modos/carrera.ts';
import { crearPantallaCarrera } from './ui/carrera.ts';
import { crearExpedicionEnGrupo } from './modos/expedicionEnGrupo.ts';
import { estadoInicial, sitioDeCapitulo, type EstadoGrupo } from './reglas/grupo.ts';
import { crearMenuPausa } from './ui/pausa.ts';
import { BASE_PANTALLA, ESCENARIOS, posicionSaliente, puntoDeSalida, tramoEnAltura } from './reglas/torre.ts';
import { aplicarALaPagina, nombreEscenario, t, type Clave } from './idiomas/idioma.ts';
import { ajustes, alCambiarAjustes } from './nucleo/ajustes.ts';
import { CALIDADES, PERFILES, empezarAuto, nivelInicial, pasoAuto, type Calidad, type Nivel } from './nucleo/calidad.ts';
import { crearCamaraTerceraPersona, giroHaciaPared } from './mundo/camara.ts';
import { crearCueva } from './mundo/cueva.ts';
import { crearEscena, mezclaEscenario, mezclaExterior } from './mundo/escena.ts';
import { crearMontana } from './mundo/montana.ts';
import { crearEstalactitas, crearGrieta } from './mundo/grieta.ts';
import { crearAdornos } from './mundo/adornos.ts';
import { crearFragmentos } from './mundo/objetos.ts';
import { crearMonedas } from './mundo/monedas.ts';
import { cogerMonedas, generarMonedas } from './reglas/monedas.ts';
import { crearCofres } from './mundo/cofres.ts';
import { choquesDeCofres, cogerCofres, generarCofres } from './reglas/cofres.ts';
import { CUERDA, PIOLETS, ciudadNueva, crearEquipo, puedeTrepar } from './reglas/equipo.ts';
import { crearCuerdaVista } from './mundo/cuerda.ts';
import { alCambiarCartera, cambiosDeLook, cartera, colorMochila, comprar, guardarCartera, prendasDeLook, sumarMonedas } from './nucleo/tienda.ts';
import { encontrarPieza, expedicionGuardada, gruposGuardados, guardarExpedicion, guardarGrupo, llegarACapitulo, nuevaExpedicion, selloCompleto, tienePieza, type Expedicion } from './nucleo/expedicion.ts';
import { SELLO, sitioDePieza, tocaPieza, type Pieza } from './reglas/sello.ts';
import { crearPiezaSello } from './mundo/sello.ts';
import { crearHistoria } from './ui/historia.ts';
import type { Lugar } from './reglas/torre.ts';
import { crearMurcielagos } from './mundo/murcielagos.ts';
import { crearAguilas, crearNieve } from './mundo/aire.ts';
import { aguilaCerca, rafagaEn } from './reglas/aire.ts';
import { crearSombra } from './mundo/sombra.ts';
import { crearTexturaRoca } from './mundo/texturas.ts';
import { crearTorre } from './mundo/torre.ts';
import { crearPantallaFin, guardarRecord, leerRecord } from './ui/fin.ts';
import { crearAerodromo, crearAvioneta } from './mundo/avioneta.ts';
import { crearValencia } from './mundo/valencia.ts';
import { crearPantallaVuelo } from './ui/vuelo.ts';
import { crearViaje } from './modos/viaje.ts';
import { DURACION_VUELO, tocaAvioneta } from './reglas/vuelo.ts';
import { aLocalValencia, aMundoValencia, enEstacion, enValencia, llegadaValencia } from './reglas/valencia.ts';
import { GIRO_CHINA, GIRO_EL_CAIRO, GIRO_GRECIA, GIRO_INDIA, GIRO_LONDRES, GIRO_MACHU_PICCHU, GIRO_MADRID, GIRO_MARRAKECH, GIRO_MEXICO, GIRO_NUEVA_YORK, GIRO_PALAU, GIRO_PARIS, GIRO_RIO, GIRO_ROMA, GIRO_RUSIA, GIRO_SIDNEY, GIRO_TOKIO, GIRO_VALENCIA, acortarDeLugar, enElExterior, giroEnCiudad, giroEnValencia, giroFueraDe, trepandoParaCamara } from './reglas/vistaCamara.ts';
import { CIMA_PALAU, PALAU, Z_MIRADOR, zInterior } from './reglas/palau.ts';
import { crearParacaidas } from './mundo/paracaidas.ts';
import { crearMadrid } from './mundo/madrid.ts';
import { crearParis } from './mundo/paris.ts';
import { crearLondres } from './mundo/londres.ts';
import { crearCuervos } from './mundo/cuervos.ts';
import { crearLluvia } from './mundo/lluvia.ts';
import { cuervoCerca } from './reglas/cuervos.ts';
import { crearNuevaYork } from './mundo/nuevaYork.ts';
import { crearRatas } from './mundo/ratas.ts';
import { posicionRata, rataCerca } from './reglas/ratas.ts';
import { crearRoma } from './mundo/roma.ts';
import { crearGatos } from './mundo/gatos.ts';
import { gatoCerca, posicionGato } from './reglas/gatos.ts';
import { crearElCairo } from './mundo/elCairo.ts';
import { crearCamellos } from './mundo/camellos.ts';
import { camelloCerca, posicionCamello } from './reglas/camellos.ts';
import { crearTokio } from './mundo/tokio.ts';
import { crearGrullas } from './mundo/grullas.ts';
import { crearConfeti, crearAzahar, crearFloresJacaranda, crearNieveMoscu, crearPolvosHoli, crearPetalosCempasuchil, crearPetalos } from './mundo/petalos.ts';
import { grullaCerca } from './reglas/grullas.ts';
import {
  CIMA_TOKIO,
  INDICE_TOKIO,
  PORTAL_LLEGADA_TOKIO,
  PORTAL_RIO,
  SUELO_TOKIO,
  aLocalTokio,
  aMarcoDeRio,
  aMundoTokio,
  enTokio,
  llegadaPortalTokio,
  puntoEnParada as puntoEnParadaTokio,
  zCaraSalientePagoda,
} from './reglas/tokio.ts';
import { crearRio } from './mundo/rio.ts';
import { crearTucanes } from './mundo/tucanes.ts';
import { tucanCerca } from './reglas/tucanes.ts';
import {
  CIMA_RIO,
  INDICE_RIO,
  PORTAL_LLEGADA_RIO,
  PORTAL_SIDNEY,
  SUELO_RIO,
  aLocalRio,
  aMarcoDeSidney,
  aMundoRio,
  enRio,
  llegadaPortalRio,
  puntoEnParada as puntoEnParadaRio,
  zCaraSalienteCorcovado,
} from './reglas/rio.ts';
import { crearSidney } from './mundo/sidney.ts';
import { crearCanguros } from './mundo/canguros.ts';
import { canguroCerca, maneraCanguro, posicionCanguro } from './reglas/canguros.ts';
import {
  CIMA_SIDNEY,
  INDICE_SIDNEY,
  PORTAL_LLEGADA_SIDNEY,
  PORTAL_MARRAKECH,
  SUELO_SIDNEY,
  aLocalSidney,
  aMarcoDeMarrakech,
  aMundoSidney,
  enSidney,
  llegadaPortalSidney,
  puntoEnParada as puntoEnParadaSidney,
  zCaraSalienteOpera,
} from './reglas/sidney.ts';
import { crearMarrakech } from './mundo/marrakech.ts';
import { crearMonos } from './mundo/monos.ts';
import { maneraMono, monoCerca, posicionMono } from './reglas/monos.ts';
import {
  CIMA_MARRAKECH,
  INDICE_MARRAKECH,
  PORTAL_LLEGADA_MARRAKECH,
  PORTAL_MACHU_PICCHU,
  SUELO_MARRAKECH,
  aLocalMarrakech,
  aMarcoDeMachuPicchu,
  aMundoMarrakech,
  enMarrakech,
  llegadaPortalMarrakech,
  puntoEnParada as puntoEnParadaMarrakech,
  zCaraSalienteKoutoubia,
} from './reglas/marrakech.ts';
import { crearMachuPicchu } from './mundo/machuPicchu.ts';
import { crearLlamas } from './mundo/llamas.ts';
import { LLAMAS, crearEscupitajo, llamaCerca, maneraLlama, pasoEscupitajo, posicionLlama, reiniciarEscupitajo } from './reglas/llamas.ts';
import {
  CIMA_MACHU_PICCHU,
  INDICE_MACHU_PICCHU,
  PORTAL_LLEGADA_MACHU_PICCHU,
  PORTAL_RUSIA,
  SUELO_MACHU_PICCHU,
  aLocalMachuPicchu,
  aMarcoDeRusia,
  aMundoMachuPicchu,
  enMachuPicchu,
  llegadaPortalMachuPicchu,
  puntoEnParada as puntoEnParadaMachuPicchu,
  zCaraSalienteHuayna,
} from './reglas/machuPicchu.ts';
import { crearGrecia } from './mundo/grecia.ts';
import { crearBuhos } from './mundo/buhos.ts';
import { PAVOS, EN_LA_INDIA, aireDelHawa } from './reglas/pavos.ts';
import { crearIndia } from './mundo/india.ts';
import { crearPavos } from './mundo/pavos.ts';
import { crearRayasDeViento } from './mundo/vientoCiudad.ts';
import {
  CIMA_INDIA,
  INDICE_INDIA,
  PORTAL_LLEGADA_INDIA,
  PORTAL_MEXICO,
  SUELO_INDIA,
  aLocalIndia,
  aMarcoDeMexico,
  aMundoIndia,
  enIndia,
  llegadaPortalIndia,
  puntoEnParada as puntoEnParadaIndia,
  zCaraSalienteHawa,
} from './reglas/india.ts';
import { loMiras, maneraJaguar, posicionJaguar } from './reglas/jaguares.ts';
import { crearMexico } from './mundo/mexico.ts';
import { crearJaguares } from './mundo/jaguares.ts';
import {
  CIMA_MEXICO,
  INDICE_MEXICO,
  PORTAL_CANADA,
  PORTAL_LLEGADA_MEXICO,
  SUELO_MEXICO,
  aLocalMexico,
  aMarcoDeCanada,
  aMundoMexico,
  enMexico,
  llegadaPortalMexico,
  puntoEnParada as puntoEnParadaMexico,
  zCaraSalienteKukulcan,
} from './reglas/mexico.ts';
import { BUHOS, aireDeLaAcropolis, crearPicado, espantarBuhos, pasoPicado, reiniciarPicado } from './reglas/buhos.ts';
import {
  CIMA_GRECIA,
  INDICE_GRECIA,
  PORTAL_CHINA,
  PORTAL_LLEGADA_GRECIA,
  SUELO_GRECIA,
  aLocalGrecia,
  aMarcoDeChina,
  aMundoGrecia,
  enGrecia,
  llegadaPortalGrecia,
  puntoEnParada as puntoEnParadaGrecia,
  zCaraSalienteAcropolis,
} from './reglas/grecia.ts';
import { crearChina } from './mundo/china.ts';
import { crearPandas } from './mundo/pandas.ts';
import { estaPintada } from './mundo/formas.ts';
import { PANDAS, crearRodar, maneraPanda, pandaCerca, pasoRodar, posicionPanda, reiniciarRodar } from './reglas/pandas.ts';
import {
  CIMA_CHINA,
  INDICE_CHINA,
  PORTAL_INDIA,
  PORTAL_LLEGADA_CHINA,
  SUELO_CHINA,
  aLocalChina,
  aMarcoDeIndia,
  aMundoChina,
  enChina,
  llegadaPortalChina,
  puntoEnParada as puntoEnParadaChina,
  zCaraSalienteMuralla,
} from './reglas/china.ts';
import { crearRusia } from './mundo/rusia.ts';
import { crearZorros } from './mundo/zorros.ts';
import { crearGente } from './mundo/gente.ts';
import { ROPA, ROPA_INVIERNO } from './mundo/ropaGente.ts';
import { centroGente, sitioGente } from './reglas/genteCiudades.ts';
import type { Estorbo } from './reglas/gente.ts';
import { ZORROS, crearSalto, maneraZorro, pasoSalto, posicionZorro, reiniciarSalto, zorroCerca } from './reglas/zorros.ts';
import {
  CIMA_RUSIA,
  INDICE_RUSIA,
  PORTAL_GRECIA,
  PORTAL_LLEGADA_RUSIA,
  SUELO_RUSIA,
  aLocalRusia,
  aMarcoDeGrecia,
  aMundoRusia,
  enRusia,
  llegadaPortalRusia,
  puntoEnParada as puntoEnParadaRusia,
  zCaraSalienteSanBasilio,
} from './reglas/rusia.ts';
import {
  CIMA_EL_CAIRO,
  INDICE_EL_CAIRO,
  PORTAL_LLEGADA_EL_CAIRO,
  PORTAL_TOKIO,
  SUELO_EL_CAIRO,
  aLocalElCairo,
  aMarcoDeTokio,
  aMundoElCairo,
  enElCairo,
  llegadaPortalElCairo,
  puntoEnParada as puntoEnParadaElCairo,
  zCaraSalientePiramide,
} from './reglas/elCairo.ts';
import {
  CIMA_ROMA,
  INDICE_ROMA,
  PARADAS_ROMA,
  PORTAL_EL_CAIRO,
  PORTAL_LLEGADA_ROMA,
  SUELO_ROMA,
  aLocalRoma,
  aMarcoDeElCairo,
  aMundoRoma,
  enRoma,
  llegadaPortalRoma,
  puntoEnParada,
  zCaraSalienteRoma,
} from './reglas/roma.ts';
import {
  CIMA_NUEVA_YORK,
  INDICE_NUEVA_YORK,
  PORTAL_LLEGADA_NUEVA_YORK,
  PORTAL_ROMA,
  SUELO_NUEVA_YORK,
  aLocalNuevaYork,
  aMarcoDeRoma,
  aMundoNuevaYork,
  enNuevaYork,
  llegadaPortalNuevaYork,
  puntoEnTerraza,
  zCaraSalienteEmpire,
} from './reglas/nuevaYork.ts';
import {
  CIMA_LONDRES,
  INDICE_LONDRES,
  PORTAL_LLEGADA_LONDRES,
  PORTAL_NUEVA_YORK,
  SOBRE_EL_MIRADOR,
  SUELO_LONDRES,
  aLocalLondres,
  aMarcoDeNuevaYork,
  aMundoLondres,
  caraShard,
  enLondres,
  llegadaPortalLondres,
  zCaraSalienteShard,
} from './reglas/londres.ts';
import { crearParticulas } from './mundo/particulas.ts';
import { crearGallos } from './mundo/gallos.ts';
import { galloCerca } from './reglas/gallos.ts';
import { CIMA_PARIS, INDICE_PARIS, PORTAL_LONDRES, aMarcoDeLondres, caraEiffel, zCaraSaliente } from './reglas/eiffel.ts';
import { estiloDelTramo } from './sonido/musica.ts';
import { crearViajePortal } from './modos/viajePortal.ts';
import { PORTAL_PARIS, SUELO_PARIS, aLocalParis, aMundoParis, enParis } from './reglas/paris.ts';
import { llegadaPortalParis } from './reglas/portalParis.ts';
import { VIAJE_PORTAL, faseLlegadaParis } from './reglas/viajePortal.ts';
import { crearBanderines } from './mundo/controles.ts';
import { crearOsosVista } from './mundo/osos.ts';
import { crearLoboVista } from './mundo/loboCompanero.ts';
import { crearOndasAullido } from './mundo/ondasAullido.ts';
import { abalanzarse, comerAqui, crearCompanero, guiarA, pasoCompanero, sitioDetras } from './bots/companero.ts';
import { OSOS, ahuyentarOso, crearOsos, osoCazandoCerca, osoPersiguiendoCerca } from './reglas/osos.ts';
import { VENDEDORES, aLaVenta, chocaPuesto, comprarComida, vendedorDe, type Vendedor } from './reglas/vendedores.ts';
import { crearVendedores } from './mundo/vendedores.ts';
import { PODERES_LOBO, comprarHueso, nivelLobo, poderesLobo, subeDeNivel, tocaAhuyentar, type PoderesLobo } from './reglas/poderesLobo.ts';
import { ESPANTO, espantar, olvidarHuidas, type Espantadas } from './reglas/espanto.ts';
import { ACECHO, ahuyentarAcecho, cazadorAcecho, conDesvio, crearAcecho, golpeoAcecho, pasoAcecho, reiniciarAcecho, type AnimalAcecho } from './reglas/acecho.ts';
import { crearEstrellasDeCima } from './mundo/estrellas.ts';
import { REACCIONES, crearBocadillos } from './mundo/reacciones.ts';
import { crearTren } from './mundo/tren.ts';
import { crearViajeEnTren } from './modos/tren.ts';
import { tocaTren } from './reglas/tren.ts';
import { ALTURA_PASARELA, CENTRO_ANILLO, CIMA_PUERTA, INDICE_PUERTA, LLAVES_PORTAL, PORTAL, Z_CARA, faseApertura, llavesPortal, llegaALaRampa, tocaPortal } from './reglas/puerta.ts';
import { SUELO_MADRID, aLocalMadrid, aMundoMadrid, enMadrid, enTrinchera, llegadaMadrid, lugarEn } from './reglas/madrid.ts';
import { crearContadorFps } from './ui/fps.ts';
import { crearHud } from './ui/hud.ts';
import { crearPanel } from './ui/panel.ts';
import { crearVerChoques } from './mundo/verChoques.ts';
import { traumaDeDanio } from './mundo/temblor.ts';

/*
 * Parámetros de la dirección (útiles para probar y para la captura):
 *   ?semilla=1234   torre concreta (sin ella, una al azar) → modo solo sin menú
 *   ?altura=60      empieza en el primer saliente a partir de esa altura (m)
 *   ?panel=1        abre el panel de datos (también con F3)
 *   ?choques=1      enseña lo que choca alrededor del escalador (también con F4; solo con `npm run dev`, decisión 104)
 *   ?solo=1         modo solo sin pasar por el menú
 *   ?sala=ABCD&nombre=Ana   entra directamente en esa sala (la crea si está vacía)
 *                           (con &expedicion=N, si está vacía, de La Expedición en grupo por el capítulo N; decisión 135)
 *   ?aspecto=escaladora     sube la escaladora (sin él, el último elegido en el menú)
 *   ?altura=660             empieza en la cima, junto a la avioneta
 *   ?valencia=1             empieza ya en Valencia, al bajar de la avioneta
 *   ?madrid=1               empieza ya en Madrid, en el andén, al bajar del tren
 *   ?paris=1                empieza ya en París, al pie de la rampa del Portal de llegada (con &altura=1200, subiendo la Torre Eiffel; con 1320, en la terraza)
 *   ?madrid=1&portal=1      arriba del todo de la ciudad con los 3 fragmentos de allí: andando hacia la rampa se abre su Portal
 *   ?paris=1&portal=1       (lo mismo en la terraza de la Torre Eiffel, con los de París: el Portal hacia Londres)
 *   ?londres=1              empieza ya en Londres, al pie de la rampa del Portal de llegada (con &altura=1400, subiendo The Shard;
 *                           con 1540, en el mirador; con &portal=1, en el mirador con los 3 de Londres: el Portal hacia Nueva York)
 *   ?nuevayork=1            empieza ya en Nueva York, al pie de la rampa del Portal de llegada (con &altura=1700, subiendo el
 *                           Empire State; con 1760, en el mirador; con &portal=1, en el mirador con los 3 de Nueva York: el Portal hacia Roma)
 *   ?roma=1                 empieza ya en Roma, al pie de la rampa del Portal de llegada (con &altura=1900, subiendo el Coliseo
 *                           o su andamio; con 1980, arriba del todo; con &portal=1, arriba con los 3 de Roma: el Portal hacia El Cairo)
 *   ?elcairo=1              empieza ya en El Cairo, al pie de la rampa del Portal de llegada (con &altura=1642, subiendo la Gran
 *                           Pirámide; con 1710, en la cúspide; con &portal=1, en la cúspide con los 3 de El Cairo: el Portal hacia Tokio)
 *   ?tokio=1                empieza ya en Tokio, al pie de la rampa del Portal de llegada (con &altura=1790, subiendo la pagoda;
 *                           con 1860, en su terraza; con &portal=1, en la terraza con los 3 de Tokio: el Portal hacia Río)
 *   ?rio=1                  empieza ya en Río, al pie de la rampa del Portal de llegada (con &altura=1940, subiendo el Corcovado;
 *                           con 2010, a los pies del Cristo; con &portal=1, allí con los 3 de Río: el Portal hacia Sídney)
 *   ?sidney=1               empieza ya en Sídney, al pie de la rampa del Portal de llegada (con &altura=2090, subiendo la Ópera;
 *                           con 2160, en su terraza; con &portal=1, allí con los 3 de Sídney: el Portal hacia Marrakech)
 *   ?marrakech=1            empieza ya en Marrakech, al pie de la rampa del Portal de llegada (con &altura=2240, subiendo la Koutoubia;
 *                           con 2310, en su terraza; con &portal=1, allí con los 3 de Marrakech: el Portal hacia Machu Picchu)
 *   ?machupicchu=1          empieza ya en Machu Picchu, al pie de la rampa del Portal de llegada (con &altura=2390, subiendo el Huayna Picchu;
 *                           con 2460, en su cumbre; con &portal=1, allí con los 3 de Machu Picchu: el Portal hacia Rusia)
 *   ?rusia=1                empieza ya en Rusia, al pie de la rampa del Portal de llegada (con &altura=2540, subiendo San Basilio;
 *                           con 2610, en su cumbre; con &portal=1, allí con los 3 de Rusia: el Portal hacia Grecia)
 *   ?grecia=1               empieza ya en Grecia, al pie de la rampa del Portal de llegada (con &altura=2690, subiendo la Acrópolis;
 *                           con 2760, en su cumbre; con &portal=1, allí con los 3 de Grecia: el Portal hacia China)
 *   ?china=1                empieza ya en China, al pie de la rampa del Portal de llegada (con &altura=2840, subiendo la Gran Muralla;
 *                           con 2910, en su cumbre; con &portal=1, allí con los 3 de China: el Portal hacia la India)
 *   ?india=1                empieza ya en la India, al pie de la rampa del Portal de llegada (con &altura=2990, subiendo el Hawa Mahal;
 *                           con 3060, en su cumbre; con &portal=1, allí con los 3 de la India: el Portal hacia México)
 *   ?mexico=1               empieza ya en México, al pie de la rampa del Portal de llegada (con &altura=3140, subiendo la pirámide;
 *                           con 3210, en su cumbre; con &portal=1, allí con los 3 de México: el Portal hacia Canadá)
 *                           (con &altura=990, ya subiendo la torre; con &altura=1100, en la azotea, junto al Portal)
 */
const parametros = new URLSearchParams(location.search);
// El idioma (decisión 072): el de la página y su título, desde el principio.
aplicarALaPagina();
/** El nombre de una ciudad del juego en el idioma de ahora (los de ESCENARIOS son internos, en castellano). */
const ciudad = (nombre: (typeof ESCENARIOS)[number]) => nombreEscenario(ESCENARIOS.indexOf(nombre));
// Los atajos (?paris=1, ?altura=…, ?portal=1…) solo valen con `npm run dev`: en el juego publicado, fuera (decisión 062).
quitarAtajos(parametros, import.meta.env.DEV);
// ?portal=1: arriba del todo de la ciudad (sin ciudad, Madrid) con los 3 fragmentos de allí, la llave de su Portal
// (?madrid=1&portal=1: la azotea de la Puerta de Europa; ?paris=1&portal=1: la terraza de la Torre Eiffel).
let alturaInicial = Number(parametros.get('altura')) || (parametros.has('portal') ? (parametros.has('mexico') ? CIMA_MEXICO : parametros.has('india') ? CIMA_INDIA : parametros.has('china') ? CIMA_CHINA : parametros.has('grecia') ? CIMA_GRECIA : parametros.has('rusia') ? CIMA_RUSIA : parametros.has('machupicchu') ? CIMA_MACHU_PICCHU : parametros.has('marrakech') ? CIMA_MARRAKECH : parametros.has('sidney') ? CIMA_SIDNEY : parametros.has('rio') ? CIMA_RIO : parametros.has('tokio') ? CIMA_TOKIO : parametros.has('elcairo') ? CIMA_EL_CAIRO : parametros.has('roma') ? CIMA_ROMA : parametros.has('nuevayork') ? CIMA_NUEVA_YORK : parametros.has('londres') ? CIMA_LONDRES : parametros.has('paris') ? CIMA_PARIS : CIMA_PUERTA) : 0);
/**
 * La ciudad en la que se empieza (o null: en la cueva, o a `alturaInicial` en la montaña). Con `npm run dev`, la de
 * la dirección (?paris=1…; ?portal=1 solo, Madrid); en La Expedición, la del capítulo que se juega (decisión 110).
 */
const CIUDADES_INICIO: readonly Lugar[] = ['mexico', 'india', 'china', 'grecia', 'rusia', 'machupicchu', 'marrakech', 'sidney', 'rio', 'tokio', 'elcairo', 'roma', 'nuevayork', 'londres', 'paris', 'madrid', 'valencia'];
let ciudadInicial: Lugar | null = CIUDADES_INICIO.find((c) => parametros.has(c)) ?? (parametros.has('portal') ? 'madrid' : null);
const semillaPropia = Number(parametros.get('semilla')) || Math.floor(Math.random() * 1e9);
const configRed = configuracionRed();
const menu = document.querySelector<HTMLElement>('#menu')!;
// Pantalla completa (botón y tecla F): disponible ya en el menú.
const pantallaCompleta = crearPantallaCompleta(document.querySelector<HTMLButtonElement>('#pantalla-completa')!);
// ¿Se juega con los dedos? (móvil o tablet: controles en la pantalla y todo más ligero, decisión 069)
const tactil = esTactil();
// La app instalable (decisión 120): el trabajador que guarda el juego y el botón «📲 Instalar» del menú.
const instalacion = prepararInstalacion();
const extrasMenu = { pantallaCompleta, tactil, instalacion };
// Sonido (botón y tecla M): también en el menú, para que el primer clic ya lo active.
const audio = crearAudio();
crearBotonSonido(document.querySelector<HTMLButtonElement>('#sonido')!, audio);
// Los ajustes (decisión 076): los volúmenes y los fps, al momento (también los guardados, al empezar).
alCambiarAjustes((a) => {
  audio.ponerVolumenes(a.musica, a.efectos);
  document.querySelector<HTMLElement>('#fps')!.style.visibility = a.mostrarFps ? '' : 'hidden';
});

// 1 · ¿Solo o en una sala?
let eleccion: Eleccion;
const codigoUrl = normalizarCodigo(parametros.get('sala') ?? '');
if (codigoUrl) eleccion = { modo: 'unirse', codigo: codigoUrl, nombre: limpiarNombre(parametros.get('nombre') ?? '') };
// ?expedicion=N: La Expedición por el capítulo N (solo hasta el último al que se ha llegado: no es un atajo).
else if (parametros.has('expedicion')) eleccion = { modo: 'expedicion', pantalla: Number(parametros.get('expedicion')) || 0, nueva: false };
// ?tienda: directo a la tienda (decisión 115).
else if (parametros.has('tienda')) eleccion = { modo: 'tienda' };
else if (['semilla', 'altura', 'solo', 'valencia', 'madrid', 'portal', 'paris', 'londres', 'nuevayork', 'roma', 'elcairo', 'tokio', 'rio', 'sidney', 'marrakech', 'machupicchu', 'rusia', 'grecia', 'china', 'india', 'mexico'].some((p) => parametros.has(p))) eleccion = { modo: 'solo' };
// Se ha recargado la página estando en una sala a la que se entró desde el menú (decisión 122): de vuelta a ella.
else if (configRed && vueltaVigente(vueltaDeLaPestana(), Date.now())) {
  const v = vueltaDeLaPestana()!;
  eleccion = { modo: 'unirse', codigo: v.codigo, nombre: limpiarNombre(v.nombre) };
} else eleccion = await mostrarMenu(menu, configRed !== null, '', extrasMenu);

/** Escalador o escaladora: el de la dirección (?aspecto=) o el último elegido en el menú. */
function elegirAspecto() {
  return parametros.has('aspecto') ? leerAspecto(parametros.get('aspecto')) : aspectoGuardado();
}

// La tienda «La Cordada» (decisión 115): su propia pantalla, sin torre. Al salir, de vuelta al menú (se recarga la página
// sin lo que hubiera en la dirección: así el juego empieza limpio).
if (eleccion.modo === 'tienda') {
  const { jugarTienda } = await import('./tienda/jugarTienda.ts');
  await jugarTienda({
    lienzo: document.querySelector<HTMLCanvasElement>('#lienzo')!,
    tactil,
    aspecto: elegirAspecto(),
    menu,
    sonar: (s) => audio.sonar(s),
    alSalir: () => location.assign(location.pathname),
  });
  // Se queda aquí hasta salir (y al salir se recarga la página).
  await new Promise(() => {});
}

let sala: Sala | null = null;
/** Lo guardado de la vez anterior en esta sala, si se vuelve a ella con el mismo id (decisión 122): por dónde iba. */
let vueltaAlEntrar: Vuelta | null = null;
/**
 * Si la sala que se crea es de La Expedición (decisión 135): por dónde se empieza, con las piezas que ya tenía ese
 * grupo, y su torre. Quien se une a una que ya existe no lo usa: va donde vaya el grupo.
 */
function grupoParaCrear(e: Eleccion, vuelta: Vuelta | null): { estado: EstadoGrupo; semilla: number } | null {
  const guardados = gruposGuardados();
  let guardado = null;
  let pedido = 0;
  if (e.modo === 'crear' && e.grupo) {
    guardado = guardados.find((g) => g.semilla === e.grupo!.semilla) ?? null;
    pedido = e.grupo.pantalla;
  } else if (e.modo === 'unirse' && vuelta?.capitulo !== undefined) {
    // Se ha recargado la página y ya no queda nadie en la sala: la misma Expedición, donde estaba.
    guardado = guardados[0] ?? null;
    pedido = vuelta.capitulo;
  } else if (e.modo === 'unirse' && parametros.has('expedicion')) pedido = Number(parametros.get('expedicion')) || 0;
  else return null;
  // Con `npm run dev`, cualquier capítulo; en el juego publicado, hasta el último al que ha llegado ese grupo.
  const tope = import.meta.env.DEV ? SELLO.piezas - 1 : (guardado?.alcanzada ?? 0);
  return { estado: estadoInicial(Math.min(Math.max(Math.floor(pedido), 0), tope), guardado?.piezas, guardado?.comio), semilla: guardado?.semilla ?? semillaPropia };
}
while (eleccion.modo === 'crear' || eleccion.modo === 'unirse') {
  const codigo = eleccion.modo === 'crear' ? generarCodigo() : eleccion.codigo;
  try {
    menu.hidden = false;
    menu.innerHTML = `<div class="menu-caja"><p>${t('conectando', { codigo })}</p></div>`;
    if (!configRed) throw new ErrorSala(t('sinSupabase'));
    // ¿Ya se estaba en esta sala hace poco (recargando o cerrando y volviendo)? Con el mismo id, si otra pestaña no lo usa.
    const pestana = vueltaDeLaPestana();
    const navegador = vueltaDelNavegador();
    let volverComo = eleccion.modo === 'unirse' ? idParaVolver(codigo, pestana, navegador, Date.now()) : null;
    if (volverComo && !(await idLibre(volverComo))) volverComo = null;
    vueltaAlEntrar = volverComo ? ([pestana, navegador].find((v) => v?.id === volverComo) ?? null) : null;
    // ?red=supabase: sin enlaces directos, todo por la reserva (para probarla; decisión 107).
    const grupoNuevo = grupoParaCrear(eleccion, vueltaAlEntrar);
    sala = await unirseASala(configRed, codigo, eleccion.nombre, grupoNuevo?.semilla ?? semillaPropia, elegirAspecto(), parametros.get('red') === 'supabase', cartera().puesto, volverComo, grupoNuevo?.estado ?? null);
    // «Conectando…» sigue delante hasta saber si hay una carrera en marcha (decisión 123): si no, se vería
    // un momento la sala de espera de la cueva antes de saltar a la pantalla de la etapa. Lo quita `alEntrar`.
    break;
  } catch (e) {
    eleccion = await mostrarMenu(menu, configRed !== null, e instanceof Error ? e.message : String(e), extrasMenu);
  }
}
/**
 * LA EXPEDICIÓN (decisión 110): el progreso guardado (su torre, el capítulo más alto y las piezas del Sello); null
 * jugando solo normal o en la carrera. `capitulo`: la pantalla que se juega ahora (0 = la cueva … 9 = El Cairo).
 */
let expedicion: Expedicion | null = null;
let capitulo = 0;
/** ¿La sala es de carreras? (si no, es de La Expedición en grupo: se juega como en solitario, pero juntos; decisión 135) */
const salaDeCarrera = sala !== null && !sala.yo.expedicion;
/** Guarda el progreso: el de la Expedición en solitario o, en una sala, el de este grupo (van aparte). */
function guardarProgreso() {
  if (!expedicion) return;
  if (sala) guardarGrupo(expedicion, sala.miembros().flatMap((m) => (m.id !== sala!.yo.id ? [m.nombre] : [])));
  else guardarExpedicion(expedicion);
}
if (sala?.yo.expedicion) {
  const g = sala.yo.expedicion;
  capitulo = g.capitulo;
  // Al recargar en la montaña, cada uno a su altura (en las ciudades van todos en la misma).
  const iba = vueltaAlEntrar?.capitulo;
  if (iba !== undefined && sitioDeCapitulo(iba) === sitioDeCapitulo(capitulo)) capitulo = iba;
  // Las piezas del grupo y, si ya se había jugado en esta torre, las que se tenían guardadas.
  const guardada = gruposGuardados().find((x) => x.semilla === sala!.semilla);
  expedicion = llegarACapitulo(guardada ?? nuevaExpedicion(sala.semilla), capitulo);
  for (const p of g.piezas) expedicion = encontrarPieza(expedicion, p);
  expedicion = { semilla: expedicion.semilla, alcanzada: expedicion.alcanzada, piezas: expedicion.piezas, completada: expedicion.completada, ...(g.comio >= 0 ? { comio: g.comio } : {}) };
  guardarProgreso();
  empezarEnCapitulo(capitulo);
} else if (eleccion.modo === 'expedicion') {
  expedicion = (eleccion.nueva ? null : expedicionGuardada()) ?? nuevaExpedicion(semillaPropia);
  // Con `npm run dev`, cualquier capítulo (para probar); en el juego publicado, solo hasta el último alcanzado.
  const pedido = Math.min(Math.max(Math.floor(eleccion.pantalla), 0), SELLO.piezas - 1);
  if (import.meta.env.DEV) expedicion = llegarACapitulo(expedicion, pedido);
  capitulo = Math.min(pedido, expedicion.alcanzada);
  guardarExpedicion(expedicion);
  empezarEnCapitulo(capitulo);
}
/** Dónde empieza cada capítulo de La Expedición: en la cueva, a la altura de la grieta o de la explanada, o en su ciudad. */
function empezarEnCapitulo(n: number) {
  const ciudades: (Lugar | null)[] = [null, null, null, 'valencia', 'madrid', 'paris', 'londres', 'nuevayork', 'roma', 'elcairo', 'tokio', 'rio', 'sidney', 'marrakech', 'machupicchu', 'rusia', 'grecia', 'china', 'india', 'mexico'];
  ciudadInicial = ciudades[n] ?? null;
  alturaInicial = n === 1 || n === 2 ? BASE_PANTALLA[n]! : 0;
}
// En una sala, la torre es la del anfitrión; en La Expedición, la suya (las piezas siguen donde estaban).
const semilla = sala?.semilla ?? expedicion?.semilla ?? semillaPropia;
/** Puesto en la sala (0 = anfitrión): cada uno sale desde un sitio distinto. */
const puesto = sala ? Math.max(sala.miembros().findIndex((m) => m.id === sala.yo.id), 0) : 0;

const lienzo = document.querySelector<HTMLCanvasElement>('#lienzo')!;
// En el móvil (pantalla táctil): la escena más ligera y los controles en la pantalla (decisión 069).
// La calidad gráfica (decisión 106): la de Ajustes o, para probar, ?calidad=baja|media|alta|auto (no se guarda).
const calidadUrl = parametros.get('calidad') as Calidad | null;
const calidadPedida = (): Calidad => (calidadUrl && CALIDADES.includes(calidadUrl) ? calidadUrl : ajustes().calidad);
let nivelGrafico: Nivel = nivelInicial(calidadPedida(), tactil);
let calidadAuto = empezarAuto(tactil);
const mundo = crearEscena(lienzo, PERFILES[nivelGrafico]);
const entrada = crearEntrada(lienzo);
const controlesTactiles = tactil
  ? crearControlesTactiles(document.querySelector<HTMLElement>('#tactil')!, {
      mover: (x, y) => entrada.ponerJoystick(x, y),
      mirar: (dx, dy) => entrada.mirar(dx, dy),
    })
  : null;
const fps = crearContadorFps(document.querySelector<HTMLElement>('#fps')!);
const panel = crearPanel(document.querySelector<HTMLElement>('#panel')!, mundo.renderer, parametros.has('panel'));
const hud = crearHud(document.querySelector<HTMLElement>('#hud')!);
const fin = crearPantallaFin(document.querySelector<HTMLElement>('#fin')!, {
  // Volver a jugar (o, llegando a lo más alto, seguir jugando).
  alVolver: (victoria) => {
    pausa.bloquear(false);
    if (!victoria) reiniciar();
  },
  alMenu: () => (location.href = location.pathname), // sin parámetros: vuelve el menú de inicio
});
/** El token del ranking mundial de esta partida (decisión 070): se pide al empezar a jugar solo; null si no hay. */
let tokenRanking: string | null = null;
let partidaDelToken = 0;
/** Pide un token nuevo (al empezar cada partida jugando solo). */
function pedirTokenRanking() {
  tokenRanking = null;
  const esta = ++partidaDelToken;
  void pedirToken().then((t) => {
    if (esta === partidaDelToken) tokenRanking = t;
  });
}
/** Lo que se manda al ranking: los metros y la pantalla de la partida, y su token. */
function rankingDePartida() {
  return { ...puntuacion(jugador.partida.alturaMaxima, tramoAlcanzado), token: tokenRanking };
}
/** Jugando solo: acaba la partida ya (desde la pausa) y sale el fin, con el ranking. */
function terminarPartida() {
  const p = jugador.partida;
  if (sala || p.terminada) return;
  p.terminada = true;
  pausa.bloquear(true);
  const recordNuevo = guardarRecord(p.alturaMaxima);
  fin.mostrar({ altura: p.alturaMaxima, fragmentos: p.recogidos.length, segundos: p.tiempo, record: leerRecord(), recordNuevo, ranking: rankingDePartida() });
}
entrada.alPulsar('F3', panel.alternar);
window.addEventListener('resize', mundo.redimensionar);

// El mundo (reglas/mundo.ts): la cueva (0-220 m), la grieta (220-440 m) y,
// saliendo por el pasillo, la ladera de la montaña (440-660 m). De la cima se
// va en avioneta a Valencia (tramo 4) y de allí en tren a Madrid (tramo 5),
// que están lejos. Lo que se pisa, lo que choca y los peligros son los mismos
// para el jugador y para los rivales del ordenador.
const reglasMundo = crearMundo(semilla);
const { tramos, ladera, palau, limite, peligros } = reglasMundo;
/** Lo difícil desde El Cairo (decisión 141), lo de este jugador: sus bloques caídos y su animal grande. Nuevo en cada partida. */
let dureza = crearDureza(reglasMundo);
let avisoBloque = false;
/** Lo que chocan los cofres con monedas (decisión 142): se ponen con las monedas, más abajo. */
let choqueCofres: ReturnType<typeof choquesDeCofres> | null = null;
/** El suelo, sin los bloques que se le han caído a este jugador y con los cofres. */
const suelo: Suelo = Object.assign((x: number, z: number, techo: number) => Math.max(dureza.suelo(x, z, techo), choqueCofres?.suelo(x, z, techo) ?? -Infinity), {
  ...(reglasMundo.suelo.resbala && { resbala: reglasMundo.suelo.resbala }),
  ...(reglasMundo.suelo.patina && { patina: reglasMundo.suelo.patina }),
  ...(reglasMundo.suelo.techo && { techo: reglasMundo.suelo.techo }),
  grosor: (x: number, z: number, arriba: number) => choqueCofres?.grosor(x, z, arriba) || (reglasMundo.suelo.grosor?.(x, z, arriba) ?? 0),
  tiembla: (x: number, z: number, y: number) => dureza.suelo.tiembla?.(x, z, y) ?? false,
  falta: (x: number, z: number, y: number) => dureza.suelo.falta?.(x, z, y) ?? false,
});
// Ver los choques (decisión 104): solo para probar, con `npm run dev`.
const verChoques = crearVerChoques(suelo, limite);
if (import.meta.env.DEV) {
  mundo.escena.add(verChoques.grupo);
  entrada.alPulsar('F4', () => verChoques.alternar());
  if (parametros.get('choques') === '1') verChoques.alternar(true);
}
const tramo = tramos[0]!;
/** Las pantallas de la carrera (decisión 048): cada una, una etapa. */
const pantallas = crearPantallas(reglasMundo);
/** La cuerda y los piolets (decisión 143): solo ayudan en La Expedición, y si se llevan puestos. Nuevos en cada partida. */
const apoyosDeLaTorre = pantallas.flatMap((p) => p.apoyos);
let equipo = crearEquipo(apoyosDeLaTorre);
/** Si hay pared para trepar delante (se mira cada pocos pasos) y si ya se ha dicho cómo en esta partida. */
let paredParaTrepar = false;
let pistaPiolets = false;
let pasosPared = 0;
/** Los banderines de los puntos de control (solo en la carrera, los de la etapa en curso). */
const banderines = crearBanderines(pantallas);
/** Las estrellas de cima (solo en la carrera, las de la etapa en curso que aún no has cogido). */
const estrellasCima = crearEstrellasDeCima(pantallas);
/** Las reacciones (emojis encima de la cabeza) de la carrera. */
const bocadillos = crearBocadillos();
const ejesLadera = ejes(ladera);
/** Fuera, la cámara va detrás del escalador, mirando a la montaña (hacia +N). Los giros de cada sitio, en reglas/vistaCamara.ts. */
const giroFuera = giroFueraDe(ladera);
/** ¿Está en el pasillo o fuera? (ahí la cámara mira a la montaña, no a la pared del pozo) */
const fuera = (x: number, z: number, y: number) => enElExterior(ladera, x, z, y);
mundo.orientarSol(ejesLadera.nx, ejesLadera.nz);
// Lo que se pisa siempre es más claro que la pared, para verlo de un vistazo.
const roca = crearTexturaRoca({ oscuro: '#2b2620', claro: '#8c7f6c' });
const piedra = crearTexturaRoca({ oscuro: '#6b6356', claro: '#d9cdb4', semilla: 7, relieve: 4 });
const rocaGrieta = crearTexturaRoca({ oscuro: '#8c7b66', claro: '#cdbda5', semilla: 11 });
const piedraGrieta = crearTexturaRoca({ oscuro: '#7d7a72', claro: '#efebe2', semilla: 13, relieve: 4 });
const montana = {
  roca: crearTexturaRoca({ oscuro: '#7b848f', claro: '#cfd6de', semilla: 17 }),
  nieve: crearTexturaRoca({ oscuro: '#d5dee8', claro: '#ffffff', semilla: 19, relieve: 1 }),
  piedra: crearTexturaRoca({ oscuro: '#b9c2cc', claro: '#f7f9fb', semilla: 23, relieve: 3 }),
};
const fragmentos = crearFragmentos(peligros.fragmentos);
// Las monedas (decisión 109): sobre los salientes de las 10 pantallas, las mismas para todos los de la torre.
const monedasTorre = generarMonedas(semilla, pantallas, peligros.fragmentos);
const monedas = crearMonedas(monedasTorre);
/** Las monedas cogidas en esta partida (al volver a empezar, vuelven todas). */
let monedasCogidas = new Set<number>();
// Los cofres (decisión 142): uno o dos por pantalla, apartados del camino. También vuelven en cada partida.
const cofresTorre = generarCofres(reglasMundo, pantallas);
choqueCofres = choquesDeCofres(cofresTorre);
const cofres = crearCofres(cofresTorre);
let cofresCogidos = new Set<number>();
// El acecho (decisión 112): las ratas, los gatos, los camellos, los canguros, los monos, las llamas, los zorros y los pandas que te ven salen de su recta a por ti (de uno en uno).
// Como los osos, cada jugador el suyo: a los rivales del ordenador les siguen pasando por su recta.
const acecho = crearAcecho();
// El escupitajo de la llama que te persigue (decisión 145): amaga, escupe recto y, si no te apartas, te da.
const escupitajo = crearEscupitajo();
/** ¿Es una llama ese animal del acecho? */
const esLlama = (id: number) => peligros.llamas.some((c) => c.id === id);
// El salto del zorro que te persigue (decisión 146): se agacha, salta en arco hacia donde estabas y, si no te apartas, te pilla.
const salto = crearSalto();
/** ¿Es un zorro ese animal del acecho? */
const esZorro = (id: number) => peligros.zorros.some((c) => c.id === id);
// Los búhos de Grecia (decisión 150): uno te mira, gira la cabeza y se lanza en picado hacia donde estabas.
const picado = crearPicado();
const aireBuhos = aireDeLaAcropolis(reglasMundo.acropolis);
// Los pavos reales de la India (decisión 152): el mismo vuelo, con otros números y en su fachada (`picado` sirve para los dos: nunca se está en ambas).
const airePavos = aireDelHawa(reglasMundo.hawa);
// El rodar del panda que te persigue (decisión 151): se hace una bola y rueda recto hacia donde estabas; se esquiva de lado o saltando.
const rodar = crearRodar();
/** ¿Es un panda ese animal del acecho? */
const esPanda = (id: number) => peligros.pandas.some((c) => c.id === id);
/** ¿Es un jaguar ese animal del acecho? */
const esJaguar = (id: number) => peligros.jaguares.some((c) => c.id === id);
/** El jaguar que te acecha y que ahora mismo miras (su id): clavado en el sitio, sin hacerte nada (decisión 153). */
let jaguarQuieto: number | null = null;
/** El último jaguar del que se avisó, para no repetirlo mientras sea el mismo. */
let jaguarAvisado: number | null = null;
/** Cuándo se puede volver a escribir el aviso (s de partida): entre medias, solo gruñe. */
let otroAvisoJaguar = 0;
/** La racha de viento de donde está este jugador (null: ahí no sopla). Decisión 152. */
let racha: ReturnType<typeof rachaDe> = null;
// Las aves que ha espantado el lobo aullando (decisión 118): mientras huyen, no golpean.
const espantadas: Espantadas = new Map();
/** Los animales del suelo cerca del escalador, donde estarían en su recta en `t`. */
function animalesAcecho(t: number): AnimalAcecho[] {
  const e = jugador.escalador;
  const lista: AnimalAcecho[] = [];
  const meter = (id: number, p: { x: number; y: number; z: number }, manera: AnimalAcecho['manera']) => {
    if (Math.hypot(p.x - e.x, p.z - e.z) < 40) lista.push({ id, x: p.x, y: p.y, z: p.z, manera });
  };
  for (const r of peligros.ratas) meter(r.id, posicionRata(r, t), ACECHO.rata);
  for (const g of peligros.gatos) meter(g.id, posicionGato(g, t), ACECHO.gato);
  for (const c of peligros.camellos) meter(c.id, posicionCamello(c, t), ACECHO.camello);
  for (const c of peligros.canguros) {
    const p = posicionCanguro(c, t);
    meter(c.id, p, maneraCanguro(p));
  }
  for (const c of peligros.monos) {
    const p = posicionMono(c, t);
    meter(c.id, p, maneraMono(p));
  }
  // Las llamas: pastando o escupiendo, se quedan donde están (decisión 145).
  for (const c of peligros.llamas) {
    const p = posicionLlama(c, t);
    meter(c.id, p, maneraLlama(p, escupitajo.fase !== 'nada' && escupitajo.llama === c.id));
  }
  // Los zorros: escuchando, agachados o en el aire, no avanzan por su cuenta (decisión 146).
  for (const c of peligros.zorros) {
    const p = posicionZorro(c, t);
    meter(c.id, p, maneraZorro(p, salto.fase !== 'nada' && salto.zorro === c.id));
  }
  // Los pandas: hechos una bola o rodando, no avanzan por su cuenta (decisión 151).
  for (const c of peligros.pandas) meter(c.id, posicionPanda(c, t), maneraPanda(rodar.fase !== 'nada' && rodar.panda === c.id));
  // Los jaguares: el que te persigue no avanza mientras lo miras, ni le arrastra su ronda (decisión 153).
  for (const c of peligros.jaguares) {
    const antes = lista.length;
    meter(c.id, posicionJaguar(c, t), maneraJaguar(jaguarQuieto === c.id));
    if (lista.length > antes) lista[antes]!.antes = posicionJaguar(c, t - PASO);
  }
  return lista;
}
/** Dónde estaba cada uno (los demás, el lobo y los animales) y cuándo, para saber hacia dónde va. */
const estorbosAntes = new Map<string, { x: number; z: number; t: number }>();
/** De quién se aparta la gente de la ciudad (decisión 148), en el mundo: de ti, de los demás escaladores, del lobo y de los animales del suelo. */
function deQuienSeApartan(segundos: number): (Estorbo & { y: number })[] {
  const e = jugador.escalador;
  const lista: (Estorbo & { y: number })[] = jugador.reaparecerEn > 0 ? [] : [{ x: pintado.x, y: pintado.y, z: pintado.z, vx: e.vx, vz: e.vz }];
  const ahora = performance.now() / 1000;
  const meter = (id: string, x: number, y: number, z: number, gordo = 0) => {
    const antes = estorbosAntes.get(id);
    const dt = antes ? ahora - antes.t : 0;
    const v = antes && dt > 0.001 ? { vx: (x - antes.x) / dt, vz: (z - antes.z) / dt } : { vx: 0, vz: 0 };
    estorbosAntes.set(id, { x, z, t: ahora });
    // Un salto muy grande es que ha aparecido ahí: no viene corriendo.
    lista.push({ x, y, z, gordo, ...(Math.hypot(v.vx, v.vz) < 20 ? v : { vx: 0, vz: 0 }) });
  };
  for (const r of rivales.cuerpos()) meter(r.id, r.donde.x, r.donde.y, r.donde.z);
  if (conLobo()) meter('lobo', companero.cuerpo.x, companero.cuerpo.y, companero.cuerpo.z);
  // Los animales que andan por el suelo de esta ciudad (los de las demás están a kilómetros), con su desvío si persiguen a alguien.
  const animal = (id: number, p: { x: number; y: number; z: number; rumbo: number }, gordo: number) => {
    if (Math.abs(p.x - e.x) > 1000 || Math.abs(p.y - e.y) > 100) return;
    const q = conDesvio(p, acecho.desvios.get(id));
    meter(`animal${id}`, q.x, p.y, q.z, gordo);
  };
  for (const c of peligros.ratas) animal(c.id, posicionRata(c, segundos), 0);
  for (const c of peligros.gatos) animal(c.id, posicionGato(c, segundos), 0);
  for (const c of peligros.camellos) animal(c.id, posicionCamello(c, segundos), 0.9);
  for (const c of peligros.canguros) animal(c.id, posicionCanguro(c, segundos), 0.3);
  for (const c of peligros.monos) animal(c.id, posicionMono(c, segundos), 0);
  for (const c of peligros.llamas) animal(c.id, posicionLlama(c, segundos), 0.4);
  for (const c of peligros.zorros) animal(c.id, posicionZorro(c, segundos), 0);
  for (const c of peligros.pandas) animal(c.id, posicionPanda(c, segundos), 0.4);
  for (const c of peligros.jaguares) animal(c.id, posicionJaguar(c, segundos), 0.4);
  if (enMadrid(e.x, e.z)) {
    for (const o of manada.osos) {
      const w = aMundoMadrid(o.x, o.z);
      meter(`oso${o.id}`, w.x, SUELO_MADRID, w.z, 0.4);
    }
  }
  return lista;
}
/** ¿Puede estar un animal en (x, z), a su altura? Su mismo suelo (sin tirarse de una cornisa) y nada que choque. */
function puedeIrAnimal(x: number, z: number, y: number): boolean {
  const E = CONFIG.escalador;
  return Math.abs(suelo(x, z, y + E.escalon) - y) <= E.escalon && limiteConPortales({ x, z }, y + 0.1) === null;
}
// La Expedición (decisión 110): la pieza del Sello del capítulo (si aún no se tiene) y las tarjetas de la historia.
const piezaVista = crearPiezaSello();
const historia = crearHistoria();
let pieza: Pieza | null = null;
/** Ya se ha contado lo de mitad de subida y lo de arriba de este capítulo. */
let pruebaContada = false;
let arribaContado = false;
/** La introducción (de qué va el Sello), solo la primera vez. */
let introContada = false;
/** Lo que se lleva buscando la pieza en este capítulo (s) y si el lobo ya ha ofrecido llevarte (decisión 111). */
let buscandoPieza = 0;
let loboOfrecido = false;
const textoPista = (p: Pieza) => t(`expPista_${p.pista}` as Clave);
/** Los poderes del lobo (decisión 113): solo en La Expedición (donde va siempre), y según las piezas encontradas. */
const poderes = (): PoderesLobo | null => (expedicion ? poderesLobo(nivelLobo(expedicion.piezas.length), loboComido()) : null);
/** ¿Ha comido el lobo en esta ciudad? (decisión 137; en grupo, se lo dé quien se lo dé) */
const loboComido = (): boolean => (grupo ? grupo.loboComido() : expedicion?.comio === capitulo);
/** Lo que le falta al lobo para poder volver a espantar a un animal (s). */
let recargaLobo = 0;
/** El vendedor de la ciudad en la que se juega (decisión 114; solo en La Expedición), si ya ha saludado y lo que falta para poder volver a comprar (s). */
let vendedor: Vendedor | null = null;
let vendedorPintado = false;
let saludado = false;
let esperaCompra = 0;
/** B (o tocar su tarjeta): comprarle la comida al vendedor, si estás en su puesto. */
function comprarAlVendedor() {
  if (!vendedor || carrera || esperaCompra > 0) return;
  const e = jugador.escalador;
  if (!aLaVenta(vendedor, e.x, e.y, e.z)) return;
  esperaCompra = VENDEDORES.espera;
  const comida = t(`comida_${vendedor.comida}` as Clave);
  const r = comprarComida(cartera().monedas, jugador.partida.vida, REGLAS.vidaMaxima);
  if (r.resultado === 'comido') {
    guardarCartera({ ...cartera(), monedas: r.monedas });
    jugador.partida.vida = r.vida;
    hud.avisar(t('vendeComido', { comida, vida: VENDEDORES.vida }), 'bueno');
    audio.sonar('vidaExtra');
    particulas.soltar('vida', e.x, e.y + REGLAS.centroCuerpo, e.z);
    // Te la da: sale del mostrador y vuela hasta tus manos.
    vendedoresVista.dar();
  } else if (r.resultado === 'faltan') hud.avisar(t('vendeFaltan', { n: VENDEDORES.precio - cartera().monedas }), 'malo');
  else hud.avisar(t('vendeLleno'), 'info');
}
entrada.alPulsar('KeyB', comprarAlVendedor);
/** El lobo ya ha comido: se guarda, puede volver a espantar antes y tiene un rescate más. */
function loboSaciado(rescatesAntes: number) {
  if (!expedicion) return;
  expedicion = { ...expedicion, comio: capitulo };
  guardarProgreso();
  jugador.partida.rescatesCaida = (jugador.partida.rescatesCaida ?? 0) + Math.max((poderes()?.rescates ?? 0) - rescatesAntes, 0);
  recargaLobo = Math.min(recargaLobo, poderes()?.recarga ?? 0);
}
/** H (o tocar su tarjeta): comprarle el hueso al lobo en el puesto del vendedor (decisión 137). */
function darDeComerAlLobo() {
  if (!vendedor || !expedicion || carrera || esperaCompra > 0) return;
  const e = jugador.escalador;
  if (!aLaVenta(vendedor, e.x, e.y, e.z)) return;
  esperaCompra = VENDEDORES.espera;
  const r = comprarHueso(cartera().monedas, loboComido());
  if (r.resultado === 'lleno') return hud.avisar(t('loboLleno'), 'info');
  // En grupo hay un lobo para todos: se le da de comer a quien lo tiene al lado.
  if (grupo && !grupo.loboConmigo()) return hud.avisar(t('loboConOtro', { nombre: grupo.nombreDelLobo() }), 'info');
  if (r.resultado === 'faltan') return hud.avisar(t('vendeFaltan', { n: PODERES_LOBO.precioHueso - cartera().monedas }), 'malo');
  guardarCartera({ ...cartera(), monedas: r.monedas });
  const antes = poderes()?.rescates ?? 0;
  const sabia = nivelLobo(expedicion.piezas.length) >= 2;
  grupo?.darDeComer();
  loboSaciado(antes);
  const l = companero.cuerpo;
  if (Math.hypot(l.x - e.x, l.z - e.z) > CONFIG.companero.comerDesde || Math.abs(l.y - e.y) > 1) traerLobo();
  vendedoresVista.dar({
    donde: () => l,
    alLlegar() {
      comerAqui(companero, e.x, e.z, CONFIG.companero.comer);
      loboVista.comer(CONFIG.companero.comer);
      audio.sonar('roer');
      particulas.soltar('vida', l.x, l.y + 0.8, l.z);
    },
  });
  historia.contar(t('loboComeTitulo'), t(sabia ? 'loboCome' : 'loboComeNivel1'));
}
entrada.alPulsar('KeyH', darDeComerAlLobo);
/** L (o tocar la tarjeta): que el lobo te lleve a la pieza; antes de tiempo, te repite la pista. */
function pedirLobo() {
  if (!expedicion || carrera) return;
  // En grupo (decisión 135) hay uno para todos: si va con otro, viene contigo (y, si ya llevas un rato buscando, te guía).
  if (grupo && !grupo.loboConmigo()) {
    grupo.llamarAlLobo();
    if (!pieza || buscandoPieza < CONFIG.expedicion.esperaLobo) return;
  }
  if (!pieza) return;
  if (buscandoPieza < CONFIG.expedicion.esperaLobo) {
    historia.contar(t('expLoboTitulo'), t('expLoboTodavia', { pista: textoPista(pieza) }));
    return;
  }
  guiarA(companero, { x: pieza.x, y: pieza.y - SELLO.altura, z: pieza.z });
  audio.sonar('ladrido', 0.6);
  historia.contar(t('expLoboTitulo'), t('expLoboBusca'));
}
entrada.alPulsar('KeyL', pedirLobo);
const tituloCapitulo = (n: number) => t('expCapitulo', { n: n + 1, ciudad: nombreEscenario(n) });
/** Al empezar un capítulo: su pieza (si aún no se tiene) y la tarjeta de llegada. */
function empezarCapitulo() {
  if (!expedicion) return;
  // Escondida detrás de algo (decisión 111): la cueva necesita sus estalagmitas (las del primer tramo).
  pieza = tienePieza(expedicion, capitulo) ? null : sitioDePieza(semilla, pantallas[capitulo]!, suelo, limite, tramos[0]);
  piezaVista.colocar(pieza);
  pruebaContada = arribaContado = false;
  buscandoPieza = 0;
  loboOfrecido = false;
  guiarA(companero, null);
  // El vendedor de esta ciudad (se pinta en el siguiente fotograma).
  vendedor = vendedorDe(capitulo, pantallas[capitulo]!.base);
  vendedorPintado = false;
  saludado = false;
  // Los rescates del lobo (nivel 3), en cada ciudad de nuevo.
  jugador.partida.rescatesCaida = poderes()?.rescates ?? 0;
  recargaLobo = 0;
  // Y la cuerda, otra vez entera (decisión 143).
  ciudadNueva(equipo);
  // En grupo (decisión 135), lo primero, el código de la sala: hay que decírselo a los demás.
  if (!introContada && grupo && sala) {
    const nombres = grupo.nombres();
    historia.contar(t('grupoSala', { codigo: sala.codigo }), nombres.length > 0 ? t('grupoUnido', { nombres: nombres.join(', ') }) : t('grupoInvita'));
  }
  if (!introContada && capitulo === 0 && expedicion.piezas.length === 0) historia.contar(t('expTitulo'), t('expIntro'));
  introContada = true;
  historia.contar(tituloCapitulo(capitulo), t(`expLlegada${capitulo}` as Clave));
  if (pieza) historia.contar(t('expPistaTitulo'), textoPista(pieza));
}
/** Lo de arriba del capítulo (y, si se ha dejado la pieza abajo, un aviso). */
function contarArriba() {
  if (!expedicion || arribaContado) return;
  arribaContado = true;
  historia.contar(tituloCapitulo(capitulo), t(`expArriba${capitulo}` as Clave));
  if (!tienePieza(expedicion, capitulo)) historia.contar(tituloCapitulo(capitulo), t('expSinPieza', { ciudad: nombreEscenario(capitulo) }));
}
/** Con las piezas nuevas, ¿sube de nivel el lobo? (decisión 113) */
function contarNivelLobo(antes: number, rescatesAntes: number) {
  const nivel = subeDeNivel(antes, expedicion!.piezas.length);
  if (!nivel) return;
  audio.sonar('aullido', 0.8);
  historia.contar(t('expLoboNivelTitulo', { n: nivel }), t(`expLoboNivel${nivel}` as Clave));
  jugador.partida.rescatesCaida = (jugador.partida.rescatesCaida ?? 0) + Math.max((poderes()?.rescates ?? 0) - rescatesAntes, 0);
}
/** La pieza de este capítulo ya está encontrada: deja de verse y el lobo, de llevarte. */
function quitarPieza() {
  pieza = null;
  piezaVista.colocar(null);
  guiarA(companero, null);
}
/** Cada paso de La Expedición: coger la pieza y contar la prueba (a media subida) y lo de arriba. */
function pasoExpedicion(paso: number) {
  if (!expedicion) return;
  const e = jugador.escalador;
  const p = pantallas[capitulo]!;
  // Buscando la pieza por el suelo: pasado un rato, el lobo ofrece llevarte; si subes, deja de llevarte.
  if (pieza) {
    const enElSuelo = e.y < p.base + CONFIG.expedicion.alturaGuia;
    if (enElSuelo) buscandoPieza += paso;
    if (!enElSuelo && companero.guia) guiarA(companero, null);
    if (!loboOfrecido && (conLobo() || grupo) && enElSuelo && buscandoPieza >= CONFIG.expedicion.esperaLobo) {
      loboOfrecido = true;
      audio.sonar('aullido', 0.7);
      historia.contar(t('expLoboTitulo'), t(conLobo() ? 'expLoboOfrece' : 'grupoLoboLlama'), pedirLobo);
    }
  }
  // El vendedor: al llegar a su puesto saluda y ofrece; al irse lejos, la próxima vez vuelve a saludar.
  esperaCompra = Math.max(esperaCompra - paso, 0);
  if (vendedor) {
    if (!saludado && aLaVenta(vendedor, e.x, e.y, e.z)) {
      saludado = true;
      const c = vendedor.comida;
      const ofertas = [
        () =>
          historia.contar(
            t(`vendedor_${c}` as Clave),
            `${t(`saludo_${c}` as Clave)} ${t('vendeOferta', { comida: t(`comida_${c}` as Clave), precio: VENDEDORES.precio, vida: VENDEDORES.vida })}`,
            comprarAlVendedor,
          ),
      ];
      // Y el hueso del lobo (decisión 137); con la vida llena, lo primero: lo tuyo no te hace falta.
      if (!loboComido() && (conLobo() || grupo)) {
        const hueso = () => historia.contar(t('loboHambreTitulo'), t('loboHambre', { precio: PODERES_LOBO.precioHueso }), darDeComerAlLobo, () => !loboComido());
        if (jugador.partida.vida >= REGLAS.vidaMaxima) ofertas.unshift(hueso);
        else ofertas.push(hueso);
      }
      for (const contar of ofertas) contar();
    } else if (saludado && Math.hypot(e.x - vendedor.x, e.z - vendedor.z) > VENDEDORES.lejos) saludado = false;
  }
  if (pieza && tocaPieza(pieza, { x: e.x, y: e.y + REGLAS.centroCuerpo, z: e.z })) {
    const antes = expedicion.piezas.length;
    const rescatesAntes = poderes()?.rescates ?? 0;
    expedicion = encontrarPieza(expedicion, pieza.pantalla);
    guardarProgreso();
    grupo?.juntarPiezas(expedicion.piezas);
    particulas.soltar('estrella', pieza.x, pieza.y, pieza.z);
    audio.sonar('estrella');
    historia.contar(t('expPiezaTitulo', { n: expedicion.piezas.length, total: SELLO.piezas }), t('expPieza', { ciudad: nombreEscenario(capitulo) }));
    // Con las piezas, el lobo sube de nivel (decisión 113): lo cuenta y, si ahora rescata, ya en esta ciudad.
    contarNivelLobo(antes, rescatesAntes);
    quitarPieza();
    finalSiToca();
  }
  const subido = jugador.partida.alturaMaxima;
  if (!pruebaContada && subido >= p.base + (p.meta - p.base) / 2) {
    pruebaContada = true;
    historia.contar(tituloCapitulo(capitulo), t(`expPrueba${capitulo}` as Clave));
  }
  if (!arribaContado && e.enSuelo && subido >= p.meta - 0.5) contarArriba();
}
/** En lo más alto (lo alto de la pirámide de Kukulcán, en México): con las 20 piezas, el final; si no, cuántas faltan. */
function finalExpedicion() {
  if (!expedicion) return;
  if (selloCompleto(expedicion)) {
    expedicion = { ...expedicion, completada: true };
    guardarProgreso();
    historia.contar(t('expFinalTitulo'), t('expFinal'));
    audio.sonar('victoria');
    confeti(true);
  } else historia.contar(t('expTitulo'), t('expFaltan', { n: SELLO.piezas - expedicion.piezas.length }));
}
/** Ya se había llegado a lo más alto y faltaba esta pieza (bajando a por ella o, en grupo, la encuentra otro): el final. */
function finalSiToca() {
  if (expedicion && !expedicion.completada && cimaKukulcanAlcanzada && selloCompleto(expedicion)) finalExpedicion();
}
const murcielagos = crearMurcielagos(peligros.murcielagos);
const aguilas = crearAguilas(peligros.aguilas);
const nieve = crearNieve();
// Lo de la montaña (de la cueva a la cima): en Valencia se esconde.
const deLaMontana = [
  crearCueva(roca, tramo),
  crearTorre(tramo, piedra),
  crearEstalactitas(tramo, 0x5a5146, 2201), // el techo de la cueva
  crearGrieta(rocaGrieta, tramos[1]!, { angulo: ladera.angulo, ancho: TUNEL.ancho + 0.2, desde: BASE_LADERA - 0.5, hasta: BASE_LADERA + TUNEL.alto }),
  crearTorre(tramos[1]!, piedraGrieta),
  // Fósiles, esqueletos, cráneos, cofres… (solo se ven: no se pisan).
  crearAdornos(tramo, { semilla: 5101, dinosaurios: 3, personas: 5, amonites: 0, craneos: 14, delSuelo: true, hueso: 0xd8cdb0 }),
  crearAdornos(tramos[1]!, { semilla: 5102, dinosaurios: 1, personas: 2, amonites: 10, craneos: 8, delSuelo: false, hueso: 0xeae2cf }),
  crearMontana(ladera, montana),
  crearAerodromo(ladera),
  aguilas.grupo,
  nieve.grupo,
];
const valencia = crearValencia(palau);
const madrid = crearMadrid(reglasMundo.puerta);
// París (decisión 055): al otro lado del Portal de Madrid.
const paris = crearParis(reglasMundo.eiffel);
// Los gallos voladores de la Torre Eiffel (decisión 059): solo se ven en París.
const gallos = crearGallos(peligros.gallos);
// Londres (decisión 065): The Shard, sus cuervos y la llovizna (solo se ven allí).
const londres = crearLondres(reglasMundo.shard);
const cuervos = crearCuervos(peligros.cuervos);
const lluvia = crearLluvia();
// Nueva York (decisión 073): el Empire State y sus ratas (solo se ven allí).
const nuevaYork = crearNuevaYork(reglasMundo.empire);
const ratas = crearRatas(peligros.ratas);
// Roma (decisión 077): el Coliseo, su andamio y sus gatos (solo se ven allí).
const roma = crearRoma(reglasMundo.coliseo, { salida: t('cartelSalida'), subida: t('cartelSubida') });
const gatos = crearGatos(peligros.gatos);
/** Los puestos de los salientes de una pantalla que se caen: los dibuja mundo/bloques.ts. */
const seCaenEn = (indice: number): ReadonlySet<number> => new Set(reglasMundo.dificil.bloques.filter((b) => b.indice === indice).map((b) => b.id % 1000));
// El Cairo (decisión 079): la Gran Pirámide, el desierto de Guiza y sus camellos (solo se ven allí).
const elCairo = crearElCairo(reglasMundo.piramide, seCaenEn(INDICE_EL_CAIRO));
const camellos = crearCamellos(peligros.camellos);
// Tokio (decisión 128): la pagoda de Asakusa al amanecer, sus grullas y los pétalos de los cerezos (solo se ven allí).
const tokio = crearTokio(reglasMundo.pagoda, seCaenEn(INDICE_TOKIO));
const grullas = crearGrullas(peligros.grullas);
const petalos = crearPetalos();
// Río (decisión 130): el Corcovado y el Cristo al atardecer de carnaval, sus tucanes y el confeti (solo se ven allí).
const rio = crearRio(reglasMundo.corcovado, seCaenEn(INDICE_RIO));
const tucanes = crearTucanes(peligros.tucanes);
const confetiRio = crearConfeti();
// Sídney (decisión 140): la Ópera y el Harbour Bridge al atardecer, sus canguros y las flores de jacaranda (solo se ven allí).
const sidney = crearSidney(reglasMundo.opera, seCaenEn(INDICE_SIDNEY));
const canguros = crearCanguros(peligros.canguros);
const floresSidney = crearFloresJacaranda();
// Marrakech (decisión 144): la Koutoubia y la plaza al anochecer, sus monos y el azahar de los naranjos (solo se ven allí).
const marrakech = crearMarrakech(reglasMundo.koutoubia, seCaenEn(INDICE_MARRAKECH));
const monos = crearMonos(peligros.monos);
const azahar = crearAzahar();
// Machu Picchu (decisión 145): el Huayna Picchu y la ciudadela por la mañana, entre nubes, y sus llamas (solo se ven allí).
const machuPicchu = crearMachuPicchu(reglasMundo.huayna, seCaenEn(INDICE_MACHU_PICCHU));
const llamas = crearLlamas(peligros.llamas);
// Rusia (decisión 146): San Basilio y la Plaza Roja una tarde de invierno, sus zorros y la nieve (solo se ven allí).
const rusia = crearRusia(reglasMundo.sanBasilio, seCaenEn(INDICE_RUSIA));
const zorros = crearZorros(peligros.zorros);
const nieveMoscu = crearNieveMoscu();
// Grecia (decisión 150): Plaka y la Acrópolis una mañana azul, y sus búhos (solo se ven allí).
const grecia = crearGrecia(reglasMundo.acropolis, seCaenEn(INDICE_GRECIA));
const buhos = crearBuhos(peligros.buhos);
// China (decisión 151): el pueblo y la Gran Muralla la noche de la Fiesta de los Faroles, y sus pandas (solo se ven allí).
const china = crearChina(reglasMundo.muralla, seCaenEn(INDICE_CHINA));
const pandas = crearPandas(peligros.pandas);
// La India (decisión 152): el bazar y el Hawa Mahal la mañana de Holi, sus pavos reales, los polvos de colores y el viento (solo se ven allí).
const india = crearIndia(reglasMundo.hawa, seCaenEn(INDICE_INDIA));
const pavos = crearPavos(peligros.pavos);
const polvosHoli = crearPolvosHoli();
const rayasViento = crearRayasDeViento();
// México (decisión 153): Chichén Itzá la tarde del Hanal Pixán, sus jaguares y los pétalos de cempasúchil (solo se ven allí; el viento, con las mismas rayas).
const mexico = crearMexico(reglasMundo.kukulcan, seCaenEn(INDICE_MEXICO));
const jaguares = crearJaguares(peligros.jaguares);
const petalosMexico = crearPetalosCempasuchil();
// La gente de las ciudades (decisiones 148 y 149): en todos los modos; no quitan vida ni estorban. Buscar por dónde
// anda cada uno cuesta de una a seis décimas: se hace al llegar (mientras se cruza el Portal), no al cargar el juego.
const genteDe = new Map<string, ReturnType<typeof crearGente>>();
/** La que se ve ahora (en la montaña, nadie). */
let gente: ReturnType<typeof crearGente> | null = null;
function verGente(lugar: LugarVisible) {
  const donde = lugar === 'palau' ? 'valencia' : lugar;
  const sitio = genteDe.has(donde) ? null : sitioGente(donde, reglasMundo);
  if (sitio) {
    const nueva = crearGente(semilla, sitio, centroGente(donde)!, ROPA[donde] ?? ROPA_INVIERNO);
    nueva.cantidad(PERFILES[nivelGrafico].gente);
    mundo.escena.add(nueva.grupo);
    genteDe.set(donde, nueva);
  }
  gente = genteDe.get(donde) ?? null;
  for (const g of genteDe.values()) g.grupo.visible = g === gente;
}
// Los bloques que se caen y el animal grande de esas pantallas (decisión 141).
const bloquesVista = crearBloquesQueCaen(reglasMundo.dificil.bloques);
const grandeVista = crearAnimalGrande();
mundo.escena.add(bloquesVista.malla, grandeVista.grupo);
// Las partículas (decisión 063): polvo, destellos, chispas, confeti y brillos de los Portales.
const particulas = crearParticulas();
mundo.escena.add(particulas.objeto);

/** El color del polvo donde se está: la roca de la cueva, la de la grieta, la nieve, la piedra de cada ciudad. */
function colorPolvo(x: number, y: number, z: number): readonly number[] {
  const lugar = lugarEn(x, z);
  if (lugar === 'valencia') return [0xd8ccb0, 0xe8dcc4];
  if (lugar === 'madrid') return [0xb4aea4, 0xc8c2b8];
  if (lugar === 'paris') return [0xd2bc94, 0xe0cca6];
  if (lugar === 'londres') return [0x8e9092, 0xa4a8ac];
  if (lugar === 'nuevayork') return [0xa8a294, 0xc8bfa8];
  if (lugar === 'roma') return [0xd8c8a4, 0xe8dcc0]; // el travertino
  if (lugar === 'elcairo') return [0xe0bc80, 0xecd09a]; // la arena del desierto
  if (lugar === 'tokio') return [0xd8ccc4, 0xf0c4d0]; // la piedra del templo y los pétalos
  if (lugar === 'rio') return [0xb8a88c, 0x8aa05a]; // la roca y la hierba
  if (lugar === 'sidney') return [0xe0c8b4, 0xc8b0c8]; // el granito rosado del muelle
  if (lugar === 'marrakech') return [0xe0a884, 0xd08a64]; // la arenisca y el barro
  if (lugar === 'machupicchu') return [0x9a958a, 0x7a9e4a]; // el granito y la hierba
  if (lugar === 'rusia') return [0xf4f7fb, 0xa8402e]; // la nieve y el ladrillo
  if (lugar === 'grecia') return [0xf4ecdc, 0xc8b490]; // el mármol y la caliza
  if (lugar === 'china') return [0xb4b0a8, 0x8a8c94]; // el ladrillo y la roca
  if (lugar === 'india') return [0xf0308a, 0xffc21a]; // los polvos de Holi del suelo
  if (lugar === 'mexico') return [0xd8c49a, 0xff9a1a]; // la tierra clara y los pétalos
  if (y >= BASE_LADERA - 1) return [0xf4f7fa, 0xe6edf4]; // la nieve de la montaña
  return y >= 220 ? [0xa89880, 0xbcae96] : [0x6e6052, 0x84766a];
}

/** Confeti alrededor del escalador (al llegar a una meta o a una cima). */
function confeti(fuerte = false) {
  const e = jugador.escalador;
  particulas.soltar('confeti', e.x, e.y + 2.5, e.z, fuerte ? 140 : 80);
}
// Los osos de la plaza de Madrid (decisión 053): cada jugador los suyos, que solo le persiguen a él.
let manada = crearOsos(semilla);
const ososVista = crearOsosVista(OSOS.cantidad);
madrid.grupo.add(ososVista.grupo);
const avioneta = crearAvioneta();
// El tren (decisión 047): uno solo, que espera en Valencia y se queda en Madrid.
const tren = crearTren();
// Los fragmentos y los murciélagos, siempre (hay en la montaña y en el Palau: los rat penats).
mundo.escena.add(...deLaMontana, valencia.grupo, madrid.grupo, paris.grupo, gallos.grupo, londres.grupo, cuervos.grupo, lluvia.objeto, nuevaYork.grupo, ratas.grupo, roma.grupo, gatos.grupo, elCairo.grupo, camellos.grupo, tokio.grupo, grullas.grupo, petalos.objeto, rio.grupo, tucanes.grupo, confetiRio.objeto, sidney.grupo, canguros.grupo, floresSidney.objeto, marrakech.grupo, monos.grupo, azahar.objeto, machuPicchu.grupo, llamas.grupo, rusia.grupo, zorros.grupo, nieveMoscu.objeto, grecia.grupo, buhos.grupo, china.grupo, pandas.grupo, india.grupo, pavos.grupo, mexico.grupo, jaguares.grupo, petalosMexico.objeto, polvosHoli.objeto, rayasViento.objeto, avioneta.grupo, tren.grupo, fragmentos.grupo, monedas.grupo, cofres.grupo, piezaVista.grupo, murcielagos.grupo, banderines.grupo, estrellasCima.grupo);

// Aplica un nivel de calidad gráfica a todo lo que dibuja (decisión 106): la escena (resolución y sombras),
// las partículas, la nieve, la lluvia, los murciélagos (niveles de detalle) y las vistas lejanas de las ciudades.
const vistasLejanas: THREE.Object3D[] = [];
mundo.escena.traverse((o) => {
  if (o.name.startsWith('vistas-')) vistasLejanas.push(o);
});
function aplicarNivelGrafico(nivel: Nivel) {
  nivelGrafico = nivel;
  const p = PERFILES[nivel];
  mundo.aplicarCalidad(p);
  particulas.cantidad(p.particulas);
  nieve.cantidad(p.particulas);
  lluvia.cantidad(p.particulas);
  petalos.cantidad(p.particulas);
  confetiRio.cantidad(p.particulas);
  polvosHoli.cantidad(p.particulas);
  petalosMexico.cantidad(p.particulas);
  floresSidney.cantidad(p.particulas);
  azahar.cantidad(p.particulas);
  nieveMoscu.cantidad(p.particulas);
  murcielagos.calidad(p);
  for (const g of genteDe.values()) g.cantidad(p.gente);
  // En el ordenador, los monumentos se ven también en Baja (decisión 129): son pocas llamadas, y arriba del todo es lo que se mira.
  for (const v of vistasLejanas) v.visible = p.vistasLejanas || !tactil;
}
aplicarNivelGrafico(nivelGrafico);
// Al cambiarla en Ajustes, al momento (en Auto, se vuelve a empezar desde el nivel del dispositivo).
let calidadAntes = calidadPedida();
alCambiarAjustes(() => {
  const ahora = calidadPedida();
  if (ahora === calidadAntes) return;
  calidadAntes = ahora;
  calidadAuto = empezarAuto(tactil);
  aplicarNivelGrafico(nivelInicial(ahora, tactil));
});
/**
 * Enseña la montaña, Valencia, Madrid o París (nunca dos a la vez: están
 * lejos y gastaría). `palau`: en Valencia, junto al costado de la subida.
 */
/** La pantalla (por su índice) de cada ciudad con bloques que se caen; −1, si no tiene. */
function pantallaConBloques(lugar: string): number {
  return lugar === 'elcairo' ? INDICE_EL_CAIRO : lugar === 'tokio' ? INDICE_TOKIO : lugar === 'rio' ? INDICE_RIO : lugar === 'sidney' ? INDICE_SIDNEY : lugar === 'marrakech' ? INDICE_MARRAKECH : lugar === 'machupicchu' ? INDICE_MACHU_PICCHU : lugar === 'rusia' ? INDICE_RUSIA : lugar === 'grecia' ? INDICE_GRECIA : lugar === 'china' ? INDICE_CHINA : lugar === 'india' ? INDICE_INDIA : lugar === 'mexico' ? INDICE_MEXICO : -1;
}
type LugarVisible = 'montana' | 'valencia' | 'palau' | 'madrid' | 'paris' | 'londres' | 'nuevayork' | 'roma' | 'elcairo' | 'tokio' | 'rio' | 'sidney' | 'marrakech' | 'machupicchu' | 'rusia' | 'grecia' | 'china' | 'india' | 'mexico';
let lugarVisible: LugarVisible | null = null;
function verLugar(lugar: LugarVisible) {
  if (lugar === lugarVisible) return;
  lugarVisible = lugar;
  for (const o of deLaMontana) o.visible = lugar === 'montana';
  valencia.grupo.visible = lugar === 'valencia' || lugar === 'palau';
  madrid.grupo.visible = lugar === 'madrid';
  paris.grupo.visible = lugar === 'paris';
  gallos.grupo.visible = lugar === 'paris';
  londres.grupo.visible = cuervos.grupo.visible = lugar === 'londres';
  nuevaYork.grupo.visible = ratas.grupo.visible = lugar === 'nuevayork';
  roma.grupo.visible = gatos.grupo.visible = lugar === 'roma';
  elCairo.grupo.visible = camellos.grupo.visible = lugar === 'elcairo';
  tokio.grupo.visible = grullas.grupo.visible = lugar === 'tokio';
  rio.grupo.visible = tucanes.grupo.visible = lugar === 'rio';
  sidney.grupo.visible = canguros.grupo.visible = lugar === 'sidney';
  marrakech.grupo.visible = monos.grupo.visible = lugar === 'marrakech';
  machuPicchu.grupo.visible = llamas.grupo.visible = lugar === 'machupicchu';
  rusia.grupo.visible = zorros.grupo.visible = lugar === 'rusia';
  grecia.grupo.visible = buhos.grupo.visible = lugar === 'grecia';
  china.grupo.visible = pandas.grupo.visible = lugar === 'china';
  india.grupo.visible = pavos.grupo.visible = lugar === 'india';
  mexico.grupo.visible = jaguares.grupo.visible = lugar === 'mexico';
  verGente(lugar);
  // Fuera, el sol viene desde detrás de quien mira: a la montaña, al Palau
  // (+x) o, subiéndolo, a su cáscara (+z); si no, la cáscara queda de canto y gris.
  // En Madrid se mira al norte, a las torres (+z).
  // En París, al atardecer: el sol bajo, por detrás y a la izquierda de quien mira a la torre (sombras largas).
  if (lugar === 'paris') mundo.orientarSol(0, 1, 11);
  // En Londres, el sol (tapado) alto y por detrás: luz suave sobre la cara de cristal.
  else if (lugar === 'londres') mundo.orientarSol(0, 1, 34);
  // En Nueva York, al atardecer dorado: el sol bajo, por detrás de quien mira a la torre (la fachada sur, dorada).
  else if (lugar === 'nuevayork') mundo.orientarSol(0, 1, 13);
  // En Roma, a mediodía: el sol alto, algo por detrás de quien mira al Coliseo (sombras cortas, la fachada clara).
  else if (lugar === 'roma') mundo.orientarSol(0, 1, 40);
  // En El Cairo, en la calima: el sol a media altura, algo por detrás de quien mira a la pirámide (la cara sur, dorada).
  else if (lugar === 'elcairo') mundo.orientarSol(0, 1, 24);
  // En Tokio, al amanecer: el sol bajo, por detrás y a un lado de quien mira a la pagoda (la cara sur, rosada).
  else if (lugar === 'tokio') mundo.orientarSol(0, 1, 14);
  // En Río, al atardecer: el sol bajo, por la espalda de quien sube (dora la cara sur y el Cristo).
  else if (lugar === 'rio') mundo.orientarSol(0, 1, 12);
  // En Sídney, el sol se pone al oeste, por detrás y a la izquierda de quien sube: dora un lado de las velas y el otro queda azulado.
  else if (lugar === 'sidney') mundo.orientarSol(-0.9, 0.43, 11);
  // En Marrakech, el último sol, al oeste: por la derecha y algo por detrás de quien sube (los relieves de la torre, con su sombra).
  else if (lugar === 'marrakech') mundo.orientarSol(0.72, 0.69, 10);
  // En Machu Picchu, el sol de la mañana, aún bajo, al este (−x): por la derecha de quien sube, rozando la roca del pico.
  else if (lugar === 'machupicchu') mundo.orientarSol(-0.9, -0.45, 9);
  // En Rusia, el sol bajo de la tarde de invierno, al suroeste: por la izquierda de quien sube (+x) y algo de frente, rozando la torre.
  else if (lugar === 'rusia') mundo.orientarSol(0.85, -0.5, 8);
  // En Grecia, el sol de la mañana, alto y al nordeste: por la izquierda de quien sube (+x) y de frente a la fachada.
  else if (lugar === 'grecia') mundo.orientarSol(-0.91, 0.42, 17);
  // En China, la luz de la luna: alta, de frente a la cara de la Muralla y algo por la izquierda de quien sube (+x).
  else if (lugar === 'china') mundo.orientarSol(-0.2, 0.98, 20);
  // En la India, el sol dorado de la mañana, aún bajo: por la izquierda y por detrás de quien sube, de lleno en la fachada.
  else if (lugar === 'india') mundo.orientarSol(0.72, 0.62, 13);
  // En México, el sol de la tarde, bajo y naranja: por la derecha y por detrás de quien sube.
  else if (lugar === 'mexico') mundo.orientarSol(-0.78, 0.5, 14);
  else if (lugar === 'valencia') mundo.orientarSol(1, 0);
  else if (lugar === 'palau' || lugar === 'madrid') mundo.orientarSol(0, 1);
  else mundo.orientarSol(ejesLadera.nx, ejesLadera.nz);
}

// Dónde empieza: en el suelo antes del primer saliente, o en el saliente pedido con
// ?altura (desde 440 m, en la explanada delante del pasillo o en un saliente de la ladera).
function sitioDeInicio(): { x: number; y: number; z: number } {
  // En la cima (`?altura=660`): junto al borde, delante de la bandera; la avioneta, a unos pasos.
  if (alturaInicial >= CIMA) return { ...aMundo(ladera, dCara(CIMA) + 1.5, 4), y: CIMA };
  if (alturaInicial >= BASE_LADERA) {
    const s = ladera.salientes.find((x) => x.y >= alturaInicial);
    if (!s || alturaInicial === BASE_LADERA) return { ...salidaLadera(ladera), y: BASE_LADERA };
    const c = centroSaliente(s);
    return { ...aMundo(ladera, c.d, c.u), y: alturaEnSaliente(s, c.d) };
  }
  const todos = tramos.flatMap((t) => t.salientes);
  const inicio = todos.find((s) => s.y >= alturaInicial) ?? todos[0]!;
  const enSuelo = puntoDeSalida(tramo, puesto);
  return alturaInicial > 0 ? { ...posicionSaliente(inicio), y: inicio.y } : { x: enSuelo.x, z: enSuelo.z, y: 0 };
}
let salida = sitioDeInicio();

// El modelo del escalador se descarga (~270 kB): el juego arranca cuando llega.
// Se cargan los dos: el tuyo y el de los rivales, que pueden ser de otro aspecto.
const modelos = await cargarModelos();
const aspecto = elegirAspecto();
const personaje = crearPersonaje(modelos[aspecto]);
// Lo comprado en la tienda (decisión 109): se viste al empezar y cada vez que se cambia (también desde la pausa),
// y en la sala se les dice a los demás.
let lookPuesto = '';
alCambiarCartera((c) => {
  // La cartera cambia también con cada moneda: solo se viste (y se avisa a la sala) si cambia lo puesto.
  const ahora = JSON.stringify(c.puesto);
  if (ahora === lookPuesto) return;
  const antes = lookPuesto;
  lookPuesto = ahora;
  personaje.vestir(cambiosDeLook(aspecto, c.puesto), colorMochila(c.puesto), prendasDeLook(c.puesto));
  if (antes) sala?.cambiarLook(c.puesto);
});
// La voz del «¡au!» (decisión 057): la escaladora, más aguda.
audio.ponerVoz(aspecto === 'escaladora');
const sombra = crearSombra();
mundo.escena.add(personaje.raiz, sombra.mancha);
// El paracaídas (decisión 046): la mochila va en la espalda del personaje; la vela, suelta en la escena.
const paracaidas = crearParacaidas();
personaje.raiz.add(paracaidas.mochila);
mundo.escena.add(paracaidas.vela);
// La cuerda, tensa, cuando te aguanta (decisión 143).
const cuerdaVista = crearCuerdaVista();
mundo.escena.add(cuerdaVista.grupo);
// El lobo compañero (decisión 094): va contigo jugando solo (se apaga en Ajustes); en la carrera, no.
let companero = crearCompanero(0, 0, 0);
const loboVista = crearLoboVista();
mundo.escena.add(loboVista.grupo);
// Las ondas del aullido, como en un estanque (decisión 118).
const ondas = crearOndasAullido();
mundo.escena.add(ondas.grupo);
// Los vendedores de La Expedición (decisión 114): solo se pinta el de la ciudad en la que se juega.
const vendedoresVista = crearVendedores(modelos, (c) => t('vendeLetrero', { comida: t(`comida_${c}` as Clave), precio: VENDEDORES.precio }));
mundo.escena.add(vendedoresVista.grupo);
// En La Expedición va siempre (es parte de la historia y te ayuda a buscar las piezas: decisión 111).
const conLobo = () => (ajustes().lobo || expedicion !== null) && !carrera && (!grupo || grupo.loboConmigo());
/** El lobo del grupo cuando va con otro (decisión 135): se pinta donde dice quien lo lleva. */
const loboDeOtro = crearCompanero(0, 0, 0);
// La cámara empieza entre el escalador y el centro del pozo, mirando a la pared (fuera: a la montaña).
const empiezaFuera = fuera(salida.x, salida.z, salida.y);
const camara = crearCamaraTerceraPersona(
  mundo.camara,
  empiezaFuera ? giroFuera : giroHaciaPared(salida.x, salida.z),
  empiezaFuera ? CONFIG.camara.inclinacionFuera : CONFIG.camara.inclinacion,
);

// El viaje en avioneta (solo jugando solo: la carrera acaba a 220 m).
const viaje = crearViaje({
  ladera,
  avioneta,
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#vuelo')!),
  sonar: audio.sonar,
  motor: audio.motor,
});
// El viaje en tren de Valencia a Madrid (decisión 047), con el negro del túnel.
const viajeTren = crearViajeEnTren({
  tren,
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#tren')!, { titulo: t('rumboMadrid'), saltar: t('saltarViaje'), fundido: '#05070a' }),
  sonar: audio.sonar,
});
// El viaje por el Portal de Madrid a París (decisión 055), con el túnel de luz.
const viajePortal = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-viaje')!, {
    titulo: t('rumboParis'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
// El viaje por el Portal de París a Londres (decisión 065): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en París, 'viajando' y 'paris' = ya en Londres (los del viaje de Madrid a París; aquí, el de antes y el de después).
const viajeLondres = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-londres')!, {
    titulo: t('rumboLondres'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
// El viaje por el Portal de Londres a Nueva York (decisión 073): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en Londres, 'viajando' y 'paris' = ya en Nueva York (los del viaje de Madrid a París; aquí, el de antes y el de después).
const viajeNuevaYork = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-nuevayork')!, {
    titulo: t('rumboNuevaYork'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
// El viaje por el Portal de Nueva York a Roma (decisión 077): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en Nueva York, 'viajando' y 'paris' = ya en Roma (los del viaje de Madrid a París; aquí, el de antes y el de después).
const viajeRoma = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-roma')!, {
    titulo: t('rumboRoma'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
// El viaje por el Portal de Roma a El Cairo (decisión 079): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en Roma, 'viajando' y 'paris' = ya en El Cairo (los del viaje de Madrid a París; aquí, el de antes y el de después).
const viajeElCairo = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-elcairo')!, {
    titulo: t('rumboElCairo'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
/** Segundos desde que se llegó a El Cairo por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaElCairo = -1;
// El viaje por el Portal de El Cairo a Tokio (decisión 128): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en El Cairo, 'viajando' y 'paris' = ya en Tokio.
const viajeTokio = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-tokio')!, {
    titulo: t('rumboTokio'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
/** Segundos desde que se llegó a Tokio por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaTokio = -1;
// El viaje por el Portal de Tokio a Río (decisión 130): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en Tokio, 'viajando' y 'paris' = ya en Río.
const viajeRio = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-rio')!, {
    titulo: t('rumboRio'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
/** Segundos desde que se llegó a Río por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaRio = -1;
// El viaje por el Portal de Río a Sídney (decisión 140): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en Río, 'viajando' y 'paris' = ya en Sídney.
const viajeSidney = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-sidney')!, {
    titulo: t('rumboSidney'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
/** Segundos desde que se llegó a Sídney por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaSidney = -1;
// El viaje por el Portal de Sídney a Marrakech (decisión 144): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en Sídney, 'viajando' y 'paris' = ya en Marrakech.
const viajeMarrakech = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-marrakech')!, {
    titulo: t('rumboMarrakech'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
/** Segundos desde que se llegó a Marrakech por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaMarrakech = -1;
// El viaje por el Portal de Marrakech a Machu Picchu (decisión 145): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en Marrakech, 'viajando' y 'paris' = ya en Machu Picchu.
const viajeMachuPicchu = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-machupicchu')!, {
    titulo: t('rumboMachuPicchu'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
/** Segundos desde que se llegó a Machu Picchu por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaMachuPicchu = -1;
// El viaje por el Portal de Machu Picchu a Rusia (decisión 146): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en Machu Picchu, 'viajando' y 'paris' = ya en Rusia.
const viajeRusia = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-rusia')!, {
    titulo: t('rumboRusia'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
/** Segundos desde que se llegó a Rusia por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaRusia = -1;
// El viaje por el Portal de Rusia a Grecia (decisión 150): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en Rusia, 'viajando' y 'paris' = ya en Grecia.
const viajeGrecia = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-grecia')!, {
    titulo: t('rumboGrecia'),
    saltar: t('saltarViaje'),
    fundido: '#0b2a6b',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
/** Segundos desde que se llegó a Grecia por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaGrecia = -1;
// El viaje por el Portal de Grecia a China (decisión 151): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en Grecia, 'viajando' y 'paris' = ya en China.
const viajeChina = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-china')!, {
    titulo: t('rumboChina'),
    saltar: t('saltarViaje'),
    fundido: '#1a1236',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
/** Segundos desde que se llegó a China por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaChina = -1;
// El viaje por el Portal de China a la India (decisión 152): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en China, 'viajando' y 'paris' = ya en la India.
const viajeIndia = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-india')!, {
    titulo: t('rumboIndia'),
    saltar: t('saltarViaje'),
    fundido: '#e08a50',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
/** Segundos desde que se llegó a la India por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaIndia = -1;
// El viaje por el Portal de la India a México (decisión 153): el mismo túnel de luz. Sus estados: 'madrid' = aún
// en la India, 'viajando' y 'paris' = ya en México.
const viajeMexico = crearViajePortal({
  pantalla: crearPantallaVuelo(document.querySelector<HTMLElement>('#portal-mexico')!, {
    titulo: t('rumboMexico'),
    saltar: t('saltarViaje'),
    fundido: '#e07a3a',
    claseFundido: 'tunel',
  }),
  sonar: audio.sonar,
});
/** Segundos desde que se llegó a México por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaMexico = -1;
/** El límite del mundo sabiendo qué Portales de salida están abiertos: cerrado, su ojo no se atraviesa (decisión 089). */
const limiteConPortales: Limite = (p, y) => {
  // El puesto del vendedor (La Expedición, decisión 114) choca: no se atraviesa. Y lo demás también,
  // en el mismo paso: antes, mientras chocaba con el puesto, el resto del mundo no se miraba (decisión 126).
  const puesto = vendedor ? chocaPuesto(vendedor, p, y) : null;
  const cofre = choqueCofres?.limite(p, y) ?? null;
  const mundo = limite(p, y, {
    madrid: faseApertura(tPortal).abierto,
    paris: faseApertura(tPortalLondres).abierto,
    londres: faseApertura(tPortalNuevaYork).abierto,
    nuevaYork: faseApertura(tPortalRoma).abierto,
    roma: faseApertura(tPortalElCairo).abierto,
    elCairo: faseApertura(tPortalTokio).abierto,
    tokio: faseApertura(tPortalRio).abierto,
    rio: faseApertura(tPortalSidney).abierto,
    sidney: faseApertura(tPortalMarrakech).abierto,
    marrakech: faseApertura(tPortalMachuPicchu).abierto,
    machupicchu: faseApertura(tPortalRusia).abierto,
    rusia: faseApertura(tPortalGrecia).abierto,
    grecia: faseApertura(tPortalChina).abierto,
    china: faseApertura(tPortalIndia).abierto,
    india: faseApertura(tPortalMexico).abierto,
    mexico: faseApertura(tPortalCanada).abierto,
  });
  return mundo ?? puesto ?? cofre;
};

/** El Portal hacia Río (decisión 128), en la terraza de la pagoda de Tokio: como el de Madrid. */
let tPortalRio = -1;
let enRampaRio = false;
let enPortalRio = false;
let cimaPagodaAlcanzada = false;
/** Segundos hasta que pueda volver a oírse una grulla que pasa cerca. */
let esperaGrulla = 0;
/** El Portal hacia Sídney (decisión 130), a los pies del Cristo, en Río: como el de Madrid. */
let tPortalSidney = -1;
let enRampaSidney = false;
let enPortalSidney = false;
let cimaCorcovadoAlcanzada = false;
/** Segundos hasta que pueda volver a oírse un tucán que pasa cerca. */
let esperaTucan = 0;
/** El Portal hacia Marrakech (decisión 140), en la terraza de la Ópera, en Sídney: como el de Madrid. */
let tPortalMarrakech = -1;
let enRampaMarrakech = false;
let enPortalMarrakech = false;
let cimaOperaAlcanzada = false;
/** Segundos hasta que pueda volver a oírse un canguro que pasa cerca. */
let esperaCanguro = 0;
/** El Portal hacia Machu Picchu (decisión 144), en la terraza de la Koutoubia, en Marrakech: como el de Madrid. */
let tPortalMachuPicchu = -1;
let enRampaMachuPicchu = false;
let enPortalMachuPicchu = false;
let cimaKoutoubiaAlcanzada = false;
/** Segundos hasta que pueda volver a oírse un mono que anda cerca. */
let esperaMono = 0;
/** El Portal hacia Rusia (decisión 145), en la cumbre del Huayna Picchu, en Machu Picchu: como el de Madrid. */
let tPortalRusia = -1;
let enRampaRusia = false;
let enPortalRusia = false;
let cimaHuaynaAlcanzada = false;
/** Segundos hasta que pueda volver a oírse una llama que anda cerca. */
let esperaLlama = 0;
/** El Portal hacia Grecia (decisión 146), en la cumbre de San Basilio, en Rusia: como el de Madrid. */
let tPortalGrecia = -1;
let enRampaGrecia = false;
let enPortalGrecia = false;
let cimaSanBasilioAlcanzada = false;
/** El Portal hacia China (decisión 150), en la cumbre del Partenón, en Grecia: como el de Madrid. */
let tPortalChina = -1;
let enRampaChina = false;
let enPortalChina = false;
let cimaPartenonAlcanzada = false;
/** El Portal hacia la India (decisión 151), en la cumbre de la Gran Muralla, en China: como el de Madrid. */
let tPortalIndia = -1;
let enRampaIndia = false;
let enPortalIndia = false;
let cimaMurallaAlcanzada = false;
/** El Portal hacia México (decisión 152), en lo alto del Hawa Mahal, en la India: como el de Madrid. */
let tPortalMexico = -1;
let enRampaMexico = false;
let enPortalMexico = false;
let cimaHawaAlcanzada = false;
/** El Portal hacia Canadá (decisión 153), en lo alto de la pirámide de Kukulcán, en México: como el de Madrid. */
let tPortalCanada = -1;
let enRampaCanada = false;
let enPortalCanada = false;
let cimaKukulcanAlcanzada = false;
/** Si ya se avisó del viento en este tramo, para no repetirlo. */
let avisoViento = false;
/** Segundos hasta que pueda volver a oírse un zorro que anda cerca. */
let esperaZorro = 0;
/** Y un panda. */
let esperaPanda = 0;
/** El Portal hacia Tokio (decisión 079), en la cúspide de la Gran Pirámide: como el de Madrid. */
let tPortalTokio = -1;
let enRampaTokio = false;
let enPortalTokio = false;
let cimaPiramideAlcanzada = false;
/** Segundos hasta que pueda volver a oírse un camello que anda cerca. */
let esperaCamello = 0;
/** Segundos desde que se llegó a Roma por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaRoma = -1;
/** El Portal hacia El Cairo (decisión 077), arriba del andamio del Coliseo: como el de Madrid. */
let tPortalElCairo = -1;
let enRampaElCairo = false;
let enPortalElCairo = false;
let cimaColiseoAlcanzada = false;
/** Segundos hasta que pueda volver a oírse un gato que corre cerca. */
let esperaGato = 0;
/** Segundos desde que se llegó a Nueva York por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaNuevaYork = -1;
/** El Portal hacia Roma (decisión 073), en el mirador del Empire State: como el de Madrid. */
let tPortalRoma = -1;
let enRampaRoma = false;
let enPortalRoma = false;
let cimaEmpireAlcanzada = false;
/** Segundos hasta que pueda volver a oírse una rata que corre cerca. */
let esperaRata = 0;
/** Segundos desde que se llegó a Londres por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaLondres = -1;
/** El Portal hacia Nueva York (decisión 065), en el mirador de The Shard: como el de Madrid. */
let tPortalNuevaYork = -1;
let enRampaNuevaYork = false;
let enPortalNuevaYork = false;
let cimaShardAlcanzada = false;
/** Segundos hasta que pueda volver a oírse un cuervo que pasa cerca. */
let esperaCuervo = 0;
/** Segundos desde que se llegó a París por el Portal (−1: aún no): su Portal se cierra al poco. */
let tLlegadaParis = -1;
/** El Portal hacia Londres (decisión 059), en la terraza de la Torre Eiffel: como el de Madrid. */
let tPortalLondres = -1;
let enRampaLondres = false;
let enPortalLondres = false;
let cimaEiffelAlcanzada = false;
/** Segundos hasta que pueda volver a oírse un gallo que pasa cerca. */
let esperaGallo = 0;
entrada.alPulsar('Enter', () => {
  viaje.saltar();
  viajeTren.saltar();
  viajePortal.saltar();
  viajeLondres.saltar();
  viajeNuevaYork.saltar();
  viajeRoma.saltar();
  viajeElCairo.saltar();
  viajeTokio.saltar();
  viajeRio.saltar();
  viajeSidney.saltar();
  viajeMarrakech.saltar();
  viajeMachuPicchu.saltar();
  viajeRusia.saltar();
  viajeGrecia.saltar();
  viajeChina.saltar();
  viajeIndia.saltar();
  viajeMexico.saltar();
});

/** Al bajar de la avioneta: junto a la puerta, mirando al Palau, sin crampones. */
function bajarEnValencia() {
  const s = llegadaValencia();
  const e = jugador.escalador;
  Object.assign(e, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: s.orientacion, alturaMaxima: s.y });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  Object.assign(anterior, { x: s.x, y: s.y, z: s.z });
  camara.colocar(GIRO_VALENCIA, CONFIG.camara.inclinacionFuera);
  verLugar('valencia');
}

/** Al salir del Portal en París: en lo alto de la rampa del Portal de llegada, mirando a la Torre Eiffel. */
function llegarAParis() {
  const l = llegadaPortalParis();
  const w = aMundoParis(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_PARIS);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_PARIS, CONFIG.camara.inclinacionFuera);
  verLugar('paris');
  tLlegadaParis = 0;
}

/** Al salir del Portal en Londres: al pie de la rampa del Portal de llegada, mirando a The Shard. */
function llegarALondres() {
  const l = llegadaPortalLondres();
  const w = aMundoLondres(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_LONDRES);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_LONDRES, CONFIG.camara.inclinacionFuera);
  verLugar('londres');
  tLlegadaLondres = 0;
}

/** Al salir del Portal en Nueva York: al pie de la rampa del Portal de llegada, mirando al Empire State. */
function llegarANuevaYork() {
  const l = llegadaPortalNuevaYork();
  const w = aMundoNuevaYork(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_NUEVA_YORK);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_NUEVA_YORK, CONFIG.camara.inclinacionFuera);
  verLugar('nuevayork');
  tLlegadaNuevaYork = 0;
}

/** Al salir del Portal en Roma: al pie de la rampa del Portal de llegada, en la plaza, mirando al Coliseo. */
function llegarARoma() {
  const l = llegadaPortalRoma();
  const w = aMundoRoma(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_ROMA);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_ROMA, CONFIG.camara.inclinacionFuera);
  verLugar('roma');
  tLlegadaRoma = 0;
}

/** Al salir del Portal en El Cairo: al pie de la rampa del Portal de llegada, en el desierto, mirando a la Gran Pirámide. */
function llegarAElCairo() {
  const l = llegadaPortalElCairo();
  const w = aMundoElCairo(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_EL_CAIRO);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_EL_CAIRO, CONFIG.camara.inclinacionFuera);
  verLugar('elcairo');
  tLlegadaElCairo = 0;
}

/** Al salir del Portal en Tokio: al pie de la rampa del Portal de llegada, delante de la Puerta del Trueno, mirando a la pagoda. */
function llegarATokio() {
  const l = llegadaPortalTokio();
  const w = aMundoTokio(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_TOKIO);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_TOKIO, CONFIG.camara.inclinacionFuera);
  verLugar('tokio');
  tLlegadaTokio = 0;
}

/** Al salir del Portal en Río: al pie de la rampa del Portal de llegada, en el paseo de las palmeras, mirando al Corcovado. */
function llegarARio() {
  const l = llegadaPortalRio();
  const w = aMundoRio(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_RIO);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_RIO, CONFIG.camara.inclinacionFuera);
  verLugar('rio');
  tLlegadaRio = 0;
}

/** Al salir del Portal en Sídney: al pie de la rampa del Portal de llegada, en el muelle, entre jacarandas, mirando a la Ópera. */
function llegarASidney() {
  const l = llegadaPortalSidney();
  const w = aMundoSidney(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_SIDNEY);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_SIDNEY, CONFIG.camara.inclinacionFuera);
  verLugar('sidney');
  tLlegadaSidney = 0;
}

/** Al salir del Portal en Marrakech: al pie de la rampa del Portal de llegada, en el paseo de los naranjos, mirando a la Koutoubia. */
function llegarAMarrakech() {
  const l = llegadaPortalMarrakech();
  const w = aMundoMarrakech(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_MARRAKECH);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_MARRAKECH, CONFIG.camara.inclinacionFuera);
  verLugar('marrakech');
  tLlegadaMarrakech = 0;
}

/** Al salir del Portal en Machu Picchu: al pie de la rampa del Portal de llegada, en el camino inca, mirando al Huayna Picchu. */
function llegarAMachuPicchu() {
  const l = llegadaPortalMachuPicchu();
  const w = aMundoMachuPicchu(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_MACHU_PICCHU);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_MACHU_PICCHU, CONFIG.camara.inclinacionFuera);
  verLugar('machupicchu');
  tLlegadaMachuPicchu = 0;
}

/** Al salir del Portal en Grecia: al pie de la rampa del Portal de llegada, en Plaka, mirando a la Acrópolis. */
function llegarAGrecia() {
  const l = llegadaPortalGrecia();
  const w = aMundoGrecia(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_GRECIA);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_GRECIA, CONFIG.camara.inclinacionFuera);
  verLugar('grecia');
  tLlegadaGrecia = 0;
}

/** Al salir del Portal en China: al pie de la rampa del Portal de llegada, en el pueblo, mirando a la Gran Muralla. */
function llegarAChina() {
  const l = llegadaPortalChina();
  const w = aMundoChina(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_CHINA);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_CHINA, CONFIG.camara.inclinacionFuera);
  verLugar('china');
  tLlegadaChina = 0;
}

/** Al salir del Portal en la India: al pie de la rampa del Portal de llegada, en el bazar, mirando al Hawa Mahal. */
function llegarAIndia() {
  const l = llegadaPortalIndia();
  const w = aMundoIndia(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_INDIA);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_INDIA, CONFIG.camara.inclinacionFuera);
  verLugar('india');
  tLlegadaIndia = 0;
}

/** Al salir del Portal en México: al pie de la rampa del Portal de llegada, en la explanada, mirando a la pirámide. */
function llegarAMexico() {
  const l = llegadaPortalMexico();
  const w = aMundoMexico(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_MEXICO);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_MEXICO, CONFIG.camara.inclinacionFuera);
  verLugar('mexico');
  tLlegadaMexico = 0;
}

/** Al salir del Portal en Rusia: al pie de la rampa del Portal de llegada, en la Plaza Roja, mirando a San Basilio. */
function llegarARusia() {
  const l = llegadaPortalRusia();
  const w = aMundoRusia(l.x, l.z);
  const e = jugador.escalador;
  Object.assign(e, { x: w.x, y: l.y, z: w.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: l.orientacion });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  e.alturaMaxima = l.y;
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, SUELO_RUSIA);
  Object.assign(anterior, { x: w.x, y: l.y, z: w.z });
  camara.colocar(GIRO_RUSIA, CONFIG.camara.inclinacionFuera);
  verLugar('rusia');
  tLlegadaRusia = 0;
}

/** Al bajar del tren: en el andén de Madrid, delante de la escalera, mirando hacia ella. */
function bajarEnMadrid() {
  const s = llegadaMadrid();
  const e = jugador.escalador;
  Object.assign(e, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: s.orientacion, alturaMaxima: s.y });
  Object.assign(e, { agarre: null, trepar: 0, crampones: false, paracaidas: 'sin' as const, postura: 'quieto' as const });
  Object.assign(anterior, { x: s.x, y: s.y, z: s.z });
  camara.colocar(GIRO_MADRID, CONFIG.camara.inclinacionTrinchera);
  verLugar('madrid');
}

/**
 * En el mirador del Palau, junto al borde abierto (el de la subida), mirando
 * hacia la estación (−z). Para probar el paracaídas (`?valencia=1&altura=880`).
 */
function ponerEnElMirador() {
  const p = aMundoValencia(PALAU.x, -Z_MIRADOR + 1.5);
  const e = jugador.escalador;
  Object.assign(e, { x: p.x, y: CIMA_PALAU, z: p.z, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: Math.PI, alturaMaxima: CIMA_PALAU });
  Object.assign(anterior, { x: p.x, y: CIMA_PALAU, z: p.z });
  jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, CIMA_PALAU);
  camara.colocar(0, CONFIG.camara.inclinacionParacaidas);
}

// 2 · Los rivales de la sala: aparecen y desaparecen según la presencia de Supabase.
const rivales = crearRivales(mundo.escena, modelos, (x, y, z, antes) => conCrampones(ladera, x, y, z, antes));
const lista = sala ? crearListaJugadores(document.querySelector<HTMLElement>('#sala')!, sala.codigo) : null;
if (sala) {
  const s = sala;
  rivales.sincronizar(s.miembros(), s.yo.id);
  s.alCambiarMiembros((m) => rivales.sincronizar(m, s.yo.id));
  s.alRecibirEstado((id, e) => rivales.recibir(id, e, performance.now()));
  window.addEventListener('pagehide', () => void s.salir());
  // Para volver como el mismo si se recarga la página (decisión 122): quién soy aquí, y que otra pestaña no lo use.
  defenderId(s.yo.id);
  guardarVuelta({ codigo: s.codigo, id: s.yo.id, nombre: s.yo.nombre, hora: Date.now(), ...(salaDeCarrera ? {} : { capitulo }) });
  if (s.volvio) hud.avisar(t('conexionVuelta'), 'bueno');
  // Si se corta la conexión (decisión 119), se sigue jugando: un aviso al perderla y otro al volver
  // (y, mientras tanto, la línea roja de la lista de la sala).
  s.alCambiarConexion((conectada) => hud.avisar(t(conectada ? 'conexionVuelta' : 'conexionPerdida'), conectada ? 'bueno' : 'malo'));
}
/** Cada cuántos pasos de lógica se envía el estado (60/10 = cada 6). */
const PASOS_POR_ENVIO = Math.round(60 / ENVIOS_POR_SEGUNDO);
let pasosDesdeEnvio = 0;
/** Cada cuántos pasos se apunta en el navegador quién soy en la sala y por dónde voy (decisión 122): cada segundo. */
const PASOS_POR_VUELTA = 60;
let pasosDesdeVuelta = 0;

/**
 * Apunta en el navegador quién soy en la sala y, si estoy jugando la etapa y aún no he llegado, dónde estoy
 * (decisión 122): si se recarga la página, se vuelve con el mismo id y a este sitio.
 */
function apuntarVuelta() {
  if (!sala) return;
  const c = carrera;
  const e = jugador.escalador;
  const jugando = c !== null && c.estado.fase === 'enCurso' && c.sePuedeMover() && jugador.llegada === null;
  // En La Expedición en grupo (decisión 135), el capítulo hace de etapa (no con la vida a cero: se vuelve al principio).
  const enGrupo = grupo !== null && !jugador.partida.terminada;
  guardarVuelta({
    codigo: sala.codigo,
    id: sala.yo.id,
    nombre: sala.yo.nombre,
    hora: Date.now(),
    ...(jugando ? { sitio: { ronda: c.estado.ronda, etapa: c.estado.etapa, x: e.x, y: e.y, z: e.z } } : {}),
    ...(grupo ? { capitulo } : {}),
    ...(enGrupo ? { sitio: { ronda: 0, etapa: capitulo, x: e.x, y: e.y, z: e.z } } : {}),
  });
}

/*
 * El jugador es un «corredor» (reglas/carrera.ts): su escalador, su partida
 * y, en la carrera, su reaparición y su llegada. Al reaparecer se le cambia
 * el escalador, así que siempre se lee como `jugador.escalador`.
 */
let jugador: Corredor;
/** La Expedición en grupo (decisión 135): lo que es de todos; null en solitario y en la carrera. */
const grupo = sala?.yo.expedicion
  ? crearExpedicionEnGrupo({
      sala,
      alPiezas(piezas, nombre) {
        if (!expedicion) return;
        const antes = expedicion.piezas.length;
        const rescatesAntes = poderes()?.rescates ?? 0;
        for (const p of piezas) expedicion = encontrarPieza(expedicion, p);
        guardarProgreso();
        historia.contar(
          t('expPiezaTitulo', { n: expedicion.piezas.length, total: SELLO.piezas }),
          piezas.length === 1 ? t('grupoPieza', { nombre, ciudad: nombreEscenario(piezas[0]!) }) : t('grupoPiezas', { nombre, n: piezas.length }),
        );
        audio.sonar('estrella');
        contarNivelLobo(antes, rescatesAntes);
        if (pieza && tienePieza(expedicion, pieza.pantalla)) quitarPieza();
        finalSiToca();
      },
      alListo: (nombre) => hud.avisar(t('grupoTeEspera', { nombre }), 'info'),
      alLobo(conmigo, nombre) {
        hud.avisar(conmigo ? t('grupoLoboViene') : t('grupoLoboVa', { nombre }), 'info');
        if (conmigo) traerLobo();
        else guiarA(companero, null);
      },
      alComer(nombre) {
        // Lo mío ya está puesto: antes no había comido, así que los rescates de antes son sin el hueso.
        loboSaciado(poderesLobo(nivelLobo(expedicion?.piezas.length ?? 0)).rescates);
        hud.avisar(t('grupoLoboCome', { nombre }), 'bueno');
      },
      alReaccion(id, cual) {
        const quien = id === sala?.yo.id ? personaje.raiz : rivales.raizDe(id);
        if (quien) bocadillos.mostrar(quien, cual);
      },
    })
  : null;
/**
 * Al llegar a un sitio, cada uno al lado de los demás (decisión 135): si no, aparecían todos en el mismo punto, unos
 * dentro de otros. El primero de la sala, en el centro; los demás, a un lado y a otro, si allí se pisa y no choca.
 */
function separarDelGrupo() {
  if (!grupo || !sala) return;
  const e = jugador.escalador;
  const n = sala.miembros().findIndex((m) => m.id === sala!.yo.id);
  if (n <= 0) return;
  const lado = (n % 2 === 1 ? -1 : 1) * Math.ceil(n / 2) * CONFIG.grupo.separacion;
  const fila = n * CONFIG.grupo.separacion;
  // A un lado o al otro; si no se cabe (la rampa del Portal es estrecha), en fila, delante o detrás.
  for (const [x, z] of [[lado, 0], [-lado, 0], [0, fila], [0, -fila]] as const) {
    const p = { x: e.x + Math.cos(e.orientacion) * x + Math.sin(e.orientacion) * z, y: e.y, z: e.z - Math.sin(e.orientacion) * x + Math.cos(e.orientacion) * z };
    // Delante puede ser más abajo (la rampa baja): se mira lo que se pisa allí.
    const desnivel = Math.abs(z) * CONFIG.grupo.cuesta + CONFIG.escalador.escalon;
    p.y = suelo(p.x, p.z, e.y + desnivel);
    if (Math.abs(p.y - e.y) > desnivel || limiteConPortales({ x: p.x, z: p.z }, p.y + 0.1) !== null) continue;
    Object.assign(e, p);
    Object.assign(anterior, p);
    return;
  }
}
/** El lobo llega a tu lado (con su ladrido y su polvo). */
function traerLobo() {
  const s = sitioDetras(jugador.escalador, suelo);
  Object.assign(companero.cuerpo, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, enSuelo: true });
  companero.salto = null;
  companero.rastro = [];
  companero.antes = { x: s.x, y: s.y, z: s.z };
  audio.sonar('ladrido', 0.6);
  particulas.soltar('polvo', s.x, s.y + 0.05, s.z, 10, colorPolvo(s.x, s.y, s.z));
}
/** Segundos hasta poder volver a decir quién falta (tocando la avioneta se diría en cada paso). */
let esperaFaltan = 0;
/**
 * Salir de una ciudad (subir a la avioneta o al tren, cruzar el Portal). En solitario, ya. En grupo (decisión 135),
 * estás preparado y se sale cuando lo están todos (`pasoGrupo`).
 */
function salirDeViaje(desde: number) {
  if (!grupo) return empezarViaje(desde);
  grupo.listo();
  if (grupo.tocaViajar() || esperaFaltan > 0) return;
  esperaFaltan = 4;
  hud.avisar(t('grupoFaltan', { nombres: grupo.faltan().join(', ') }), 'info');
}
/** El viaje del capítulo `desde` al siguiente. */
function empezarViaje(desde: number) {
  const viajes = [viaje, viajeTren, viajePortal, viajeLondres, viajeNuevaYork, viajeRoma, viajeElCairo, viajeTokio, viajeRio, viajeSidney, viajeMarrakech, viajeMachuPicchu, viajeRusia, viajeGrecia, viajeChina, viajeIndia, viajeMexico];
  viajes[desde - 2]?.empezar();
  if (desde >= 4) audio.sonar('portal');
}
/** Cada paso de La Expedición en grupo: los rescates del lobo y si ya se cambia de ciudad. */
function pasoGrupo(paso: number) {
  if (!grupo) return;
  esperaFaltan = Math.max(esperaFaltan - paso, 0);
  // Los rescates son del lobo: solo los tiene quien va con él, y los gasta el grupo.
  jugador.partida.rescatesCaida = grupo.loboConmigo() ? grupo.rescates(poderes()?.rescates ?? 0) : 0;
  // Sin vida no se viaja: antes se vuelve al principio de la ciudad.
  if (jugador.partida.terminada || !grupo.tocaViajar()) return;
  if (grupo.faltan().length === 0 && sala!.miembros().length > 1) hud.avisar(t('grupoVamos'), 'bueno');
  empezarViaje(sitioDeCapitulo(capitulo));
}
/** Lo que recuerda el sonido de un paso al siguiente (los pasos al correr). */
let oido = crearOido();
/** El tramo más alto al que ha llegado (para avisar al entrar en uno nuevo). */
let tramoAlcanzado = 0;
/** Ya ha llegado a la cima (para avisar una vez). */
let cimaAlcanzada = false;
/** Ya ha llegado al mirador del Palau (para avisar una vez). */
let cimaPalauAlcanzada = false;
/** Ya ha llegado a la estación (para avisar una vez). */
let estacionAlcanzada = false;
/** Tocaba el tren en el paso anterior (para avisar una vez si aún no ha subido el Palau). */
let avisoTren = false;
/** Ya ha salido el aviso del primer oso que persigue (una vez por partida). */
let avisoOso = false;
/** Ya ha llegado a la azotea de la Puerta de Europa (para avisar una vez). */
let cimaPuertaAlcanzada = false;
/** Estaba dentro del Portal en el paso anterior (para avisar al entrar, no en cada paso). */
let enPortal = false;
/** Segundos desde que empezó a abrirse el Portal (con los 3 fragmentos de Madrid, al llegar a la rampa); −1: cerrado. */
let tPortal = -1;
/** Estaba en la rampa en el paso anterior (para avisar una vez de que falta la llave). */
let enRampa = false;
/** Para capturas: la apertura del Portal se queda quieta en su segundo (juego.abrirPortal(t, true)). */
let portalQuieto = false;
const anterior = { x: 0, y: 0, z: 0 };

/** El aviso de la caída lenta (decisión 127), la primera vez de cada partida. */
let caidaLentaAvisada = false;

/** Lo que pasa con la cuerda y los piolets (decisión 143): los avisos, las chispas y cuándo se puede trepar. */
function avisosDelEquipo(r: PasoCorredor) {
  const e = jugador.escalador;
  if (r.equipo?.cuerda === 'engancha') {
    hud.avisar(t('cuerdaEngancha'), 'bueno', true);
    hud.avisar(equipo.usos > 0 ? t('cuerdaQuedan', { n: equipo.usos }) : t('cuerdaUltima'), 'info', true);
    const c = equipo.cuerda;
    if (c) particulas.soltar('chispa', c.nudo.x, c.nudo.y + 0.1, c.nudo.z, 14);
  }
  if (r.equipo?.piolets === 'agotado') hud.avisar(t('pioletsSinFuerza'), 'malo');
  if (r.equipo?.piolets === 'repisa' && equipo.agotado) hud.avisar(t('pioletsDescansa'), 'info');
  if (r.equipo?.piolets === 'listos') hud.avisar(t('pioletsListos'), 'bueno');
  // Polvo de roca en cada golpe de piolet.
  if (equipo.piolets && Math.floor(progresoPostura(e) * 2) !== golpePiolet) {
    golpePiolet = Math.floor(progresoPostura(e) * 2);
    const lado = golpePiolet === 0 ? 0.25 : -0.25;
    particulas.soltar('polvo', e.x + Math.sin(e.orientacion) * 0.4 + Math.cos(e.orientacion) * lado, e.y + 1.7, e.z + Math.cos(e.orientacion) * 0.4 - Math.sin(e.orientacion) * lado, 4, colorPolvo(e.x, e.y, e.z));
  }
  // ¿Hay por dónde trepar? Enciende el botón del móvil y, la primera vez, dice cómo.
  if (!equipo.tienePiolets) paredParaTrepar = false;
  else if (++pasosPared >= 12) {
    pasosPared = 0;
    paredParaTrepar = equipo.piolets !== null || (e.enSuelo && puedeTrepar(equipo, e, limiteConPortales));
    if (paredParaTrepar && !pistaPiolets) {
      pistaPiolets = true;
      hud.avisar(t(tactil ? 'pioletsPistaTactil' : 'pioletsPista'), 'info', true);
    }
  }
  controlesTactiles?.conPiolets(equipo.tienePiolets, paredParaTrepar && !equipo.agotado);
}
/** La última brazada con los piolets (para el polvo de cada golpe). */
let golpePiolet = 0;

/** Al principio, al «volver a jugar» (solo) y en cada salida de carrera (con su puesto). */
function reiniciar(puestoCarrera?: number) {
  dureza = crearDureza(reglasMundo);
  equipo = crearEquipo(apoyosDeLaTorre);
  pistaPiolets = false;
  avisoBloque = false;
  caidaLentaAvisada = false;
  // La Expedición no va al ranking (decisión 110): sin token.
  if (!sala && !expedicion) pedirTokenRanking();
  jugador = crearCorredor(pantallas[0]!, puestoCarrera ?? puesto);
  const e = jugador.escalador;
  if (puestoCarrera === undefined) {
    salida = sitioDeInicio();
    Object.assign(e, salida);
    // La cámara, como al empezar: mirando a la pared (fuera, a la montaña). Las ciudades la colocan luego.
    if (fuera(salida.x, salida.z, salida.y)) camara.colocar(giroFuera, CONFIG.camara.inclinacionFuera);
    else camara.colocar(giroHaciaPared(salida.x, salida.z), CONFIG.camara.inclinacion);
  }
  // Empezando ya fuera (?altura desde 440 m), con los crampones puestos (sin su clic).
  e.crampones = conCrampones(ladera, e.x, e.y, e.z, false);
  const angulo = Math.atan2(e.z, e.x);
  // Mirando a la pared (fuera, a la montaña).
  e.orientacion = fuera(e.x, e.z, e.y) ? Math.atan2(ejesLadera.nx, ejesLadera.nz) : Math.atan2(Math.cos(angulo), Math.sin(angulo));
  Object.assign(anterior, { x: e.x, y: e.y, z: e.z });
  jugador.partida.alturaMaxima = e.y;
  tramoAlcanzado = tramoEnAltura(e.y);
  cimaAlcanzada = e.y >= CIMA - 0.01;
  cimaPalauAlcanzada = false;
  estacionAlcanzada = false;
  avisoTren = false;
  cimaPuertaAlcanzada = false;
  enPortal = false;
  manada = crearOsos(semilla);
  avisoOso = false;
  companero = crearCompanero(e.x - Math.sin(e.orientacion) * CONFIG.companero.detras, e.y, e.z - Math.cos(e.orientacion) * CONFIG.companero.detras, e.orientacion);
  tPortal = -1;
  enRampa = false;
  portalQuieto = false;
  oido = crearOido();
  fragmentos.mostrarTodos();
  empezarCapitulo();
  monedasCogidas = new Set();
  cofresCogidos = new Set();
  cofres.pintar(cofresCogidos);
  reiniciarAcecho(acecho);
  reiniciarEscupitajo(escupitajo);
  reiniciarSalto(salto);
  reiniciarPicado(picado);
  reiniciarRodar(rodar);
  espantadas.clear();
  monedas.mostrarTodas();
  // La avioneta vuelve a esperar en la cima (o, con ?valencia=1, se empieza ya allí).
  viaje.reiniciar();
  viajeTren.reiniciar();
  viajePortal.reiniciar();
  viajeLondres.reiniciar();
  viajeNuevaYork.reiniciar();
  viajeRoma.reiniciar();
  viajeElCairo.reiniciar();
  viajeTokio.reiniciar();
  tLlegadaTokio = -1;
  tPortalRio = -1;
  enRampaRio = enPortalRio = cimaPagodaAlcanzada = false;
  viajeRio.reiniciar();
  tLlegadaRio = -1;
  tPortalSidney = -1;
  enRampaSidney = enPortalSidney = cimaCorcovadoAlcanzada = false;
  viajeSidney.reiniciar();
  tLlegadaSidney = -1;
  tPortalMarrakech = -1;
  enRampaMarrakech = enPortalMarrakech = cimaOperaAlcanzada = false;
  viajeMarrakech.reiniciar();
  tLlegadaMarrakech = -1;
  tPortalMachuPicchu = -1;
  enRampaMachuPicchu = enPortalMachuPicchu = cimaKoutoubiaAlcanzada = false;
  viajeMachuPicchu.reiniciar();
  tLlegadaMachuPicchu = -1;
  tPortalRusia = -1;
  enRampaRusia = enPortalRusia = cimaHuaynaAlcanzada = false;
  viajeRusia.reiniciar();
  tLlegadaRusia = -1;
  tPortalGrecia = -1;
  enRampaGrecia = enPortalGrecia = cimaSanBasilioAlcanzada = false;
  viajeGrecia.reiniciar();
  tLlegadaGrecia = -1;
  tPortalChina = -1;
  enRampaChina = enPortalChina = cimaPartenonAlcanzada = false;
  viajeChina.reiniciar();
  tLlegadaChina = -1;
  tPortalIndia = -1;
  enRampaIndia = enPortalIndia = cimaMurallaAlcanzada = false;
  viajeIndia.reiniciar();
  tLlegadaIndia = -1;
  tPortalMexico = -1;
  enRampaMexico = enPortalMexico = cimaHawaAlcanzada = avisoViento = false;
  viajeMexico.reiniciar();
  tLlegadaMexico = -1;
  tPortalCanada = -1;
  enRampaCanada = enPortalCanada = cimaKukulcanAlcanzada = false;
  jaguarQuieto = jaguarAvisado = null;
  otroAvisoJaguar = 0;
  racha = null;
  tLlegadaElCairo = -1;
  tPortalTokio = -1;
  enRampaTokio = enPortalTokio = cimaPiramideAlcanzada = false;
  tLlegadaRoma = -1;
  tPortalElCairo = -1;
  enRampaElCairo = enPortalElCairo = cimaColiseoAlcanzada = false;
  tLlegadaParis = -1;
  tPortalLondres = -1;
  enRampaLondres = enPortalLondres = cimaEiffelAlcanzada = false;
  tLlegadaLondres = -1;
  tPortalNuevaYork = -1;
  enRampaNuevaYork = enPortalNuevaYork = cimaShardAlcanzada = false;
  tLlegadaNuevaYork = -1;
  tPortalRoma = -1;
  enRampaRoma = enPortalRoma = cimaEmpireAlcanzada = false;
  verLugar('montana');
  if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'mexico') {
    // Ya en México, recién salido del Portal (como si se hubiera subido todo: el Hawa Mahal, 3060 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    for (const v of [viajePortal, viajeLondres, viajeNuevaYork, viajeRoma, viajeElCairo, viajeTokio, viajeRio, viajeSidney, viajeMarrakech, viajeMachuPicchu, viajeRusia, viajeGrecia, viajeChina, viajeIndia, viajeMexico]) v.yaEnParis();
    llegarAMexico();
    tLlegadaMexico = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_MEXICO, 'mexico');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = cimaColiseoAlcanzada = cimaPiramideAlcanzada = cimaPagodaAlcanzada = cimaCorcovadoAlcanzada = cimaOperaAlcanzada = cimaKoutoubiaAlcanzada = cimaHuaynaAlcanzada = cimaSanBasilioAlcanzada = cimaPartenonAlcanzada = cimaMurallaAlcanzada = cimaHawaAlcanzada = true;
    // Con ?altura (más de 3060 m): ya subiendo la pirámide, en el primer saliente desde esa altura; con 3210, en su cumbre.
    if (alturaInicial > SUELO_MEXICO) {
      const s = sitioEnLaPiramideMaya(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_MEXICO, CONFIG.camara.inclinacionFuera);
    }
    // ?mexico=1&portal=1: con los 3 fragmentos de México, la llave del Portal hacia Canadá.
    if (parametros.has('portal')) cogerLlaves(INDICE_MEXICO);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'india') {
    // Ya en la India, recién salido del Portal (como si se hubiera subido todo: la Gran Muralla, 2910 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    for (const v of [viajePortal, viajeLondres, viajeNuevaYork, viajeRoma, viajeElCairo, viajeTokio, viajeRio, viajeSidney, viajeMarrakech, viajeMachuPicchu, viajeRusia, viajeGrecia, viajeChina, viajeIndia]) v.yaEnParis();
    llegarAIndia();
    tLlegadaIndia = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_INDIA, 'india');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = cimaColiseoAlcanzada = cimaPiramideAlcanzada = cimaPagodaAlcanzada = cimaCorcovadoAlcanzada = cimaOperaAlcanzada = cimaKoutoubiaAlcanzada = cimaHuaynaAlcanzada = cimaSanBasilioAlcanzada = cimaPartenonAlcanzada = cimaMurallaAlcanzada = true;
    // Con ?altura (más de 2910 m): ya subiendo el Hawa Mahal, en el primer saliente desde esa altura; con 3060, en su cumbre.
    if (alturaInicial > SUELO_INDIA) {
      const s = sitioEnElHawa(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_INDIA, CONFIG.camara.inclinacionFuera);
    }
    // ?india=1&portal=1: con los 3 fragmentos de la India, la llave del Portal hacia México.
    if (parametros.has('portal')) cogerLlaves(INDICE_INDIA);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'china') {
    // Ya en China, recién salido del Portal (como si se hubiera subido todo: el Partenón, 2760 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    for (const v of [viajePortal, viajeLondres, viajeNuevaYork, viajeRoma, viajeElCairo, viajeTokio, viajeRio, viajeSidney, viajeMarrakech, viajeMachuPicchu, viajeRusia, viajeGrecia, viajeChina]) v.yaEnParis();
    llegarAChina();
    tLlegadaChina = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_CHINA, 'china');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = cimaColiseoAlcanzada = cimaPiramideAlcanzada = cimaPagodaAlcanzada = cimaCorcovadoAlcanzada = cimaOperaAlcanzada = cimaKoutoubiaAlcanzada = cimaHuaynaAlcanzada = cimaSanBasilioAlcanzada = cimaPartenonAlcanzada = true;
    // Con ?altura (más de 2760 m): ya subiendo la Gran Muralla, en el primer saliente desde esa altura; con 2910, en su cumbre.
    if (alturaInicial > SUELO_CHINA) {
      const s = sitioEnLaMuralla(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_CHINA, CONFIG.camara.inclinacionFuera);
    }
    // ?china=1&portal=1: con los 3 fragmentos de China, la llave del Portal hacia la India.
    if (parametros.has('portal')) cogerLlaves(INDICE_CHINA);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'grecia') {
    // Ya en Grecia, recién salido del Portal (como si se hubiera subido todo: San Basilio, 2610 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    for (const v of [viajePortal, viajeLondres, viajeNuevaYork, viajeRoma, viajeElCairo, viajeTokio, viajeRio, viajeSidney, viajeMarrakech, viajeMachuPicchu, viajeRusia, viajeGrecia]) v.yaEnParis();
    llegarAGrecia();
    tLlegadaGrecia = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_GRECIA, 'grecia');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = cimaColiseoAlcanzada = cimaPiramideAlcanzada = cimaPagodaAlcanzada = cimaCorcovadoAlcanzada = cimaOperaAlcanzada = cimaKoutoubiaAlcanzada = cimaHuaynaAlcanzada = cimaSanBasilioAlcanzada = true;
    // Con ?altura (más de 2610 m): ya subiendo la Acrópolis, en el primer saliente desde esa altura; con 2760, en su cumbre.
    if (alturaInicial > SUELO_GRECIA) {
      const s = sitioEnLaAcropolis(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_GRECIA, CONFIG.camara.inclinacionFuera);
    }
    // ?grecia=1&portal=1: con los 3 fragmentos de Grecia, la llave del Portal hacia China.
    if (parametros.has('portal')) cogerLlaves(INDICE_GRECIA);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'rusia') {
    // Ya en Rusia, recién salido del Portal (como si se hubiera subido todo: el Huayna Picchu, 2460 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    for (const v of [viajePortal, viajeLondres, viajeNuevaYork, viajeRoma, viajeElCairo, viajeTokio, viajeRio, viajeSidney, viajeMarrakech, viajeMachuPicchu, viajeRusia]) v.yaEnParis();
    llegarARusia();
    tLlegadaRusia = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_RUSIA, 'rusia');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = cimaColiseoAlcanzada = cimaPiramideAlcanzada = cimaPagodaAlcanzada = cimaCorcovadoAlcanzada = cimaOperaAlcanzada = cimaKoutoubiaAlcanzada = cimaHuaynaAlcanzada = true;
    // Con ?altura (más de 2460 m): ya subiendo San Basilio, en el primer saliente desde esa altura; con 2610, en su cumbre.
    if (alturaInicial > SUELO_RUSIA) {
      const s = sitioEnSanBasilio(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_RUSIA, CONFIG.camara.inclinacionFuera);
    }
    // ?rusia=1&portal=1: con los 3 fragmentos de Rusia, la llave del Portal hacia Grecia.
    if (parametros.has('portal')) cogerLlaves(INDICE_RUSIA);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'machupicchu') {
    // Ya en Machu Picchu, recién salido del Portal (como si se hubiera subido todo: la Koutoubia, 2310 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    for (const v of [viajePortal, viajeLondres, viajeNuevaYork, viajeRoma, viajeElCairo, viajeTokio, viajeRio, viajeSidney, viajeMarrakech, viajeMachuPicchu]) v.yaEnParis();
    llegarAMachuPicchu();
    tLlegadaMachuPicchu = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_MACHU_PICCHU, 'machupicchu');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = cimaColiseoAlcanzada = cimaPiramideAlcanzada = cimaPagodaAlcanzada = cimaCorcovadoAlcanzada = cimaOperaAlcanzada = cimaKoutoubiaAlcanzada = true;
    // Con ?altura (más de 2310 m): ya subiendo el Huayna Picchu, en el primer saliente desde esa altura; con 2460, en su cumbre.
    if (alturaInicial > SUELO_MACHU_PICCHU) {
      const s = sitioEnElHuayna(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_MACHU_PICCHU, CONFIG.camara.inclinacionFuera);
    }
    // ?machupicchu=1&portal=1: con los 3 fragmentos de Machu Picchu, la llave del Portal hacia Rusia.
    if (parametros.has('portal')) cogerLlaves(INDICE_MACHU_PICCHU);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'marrakech') {
    // Ya en Marrakech, recién salido del Portal (como si se hubiera subido todo: la Ópera, 2160 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    for (const v of [viajePortal, viajeLondres, viajeNuevaYork, viajeRoma, viajeElCairo, viajeTokio, viajeRio, viajeSidney, viajeMarrakech]) v.yaEnParis();
    llegarAMarrakech();
    tLlegadaMarrakech = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_MARRAKECH, 'marrakech');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = cimaColiseoAlcanzada = cimaPiramideAlcanzada = cimaPagodaAlcanzada = cimaCorcovadoAlcanzada = cimaOperaAlcanzada = true;
    // Con ?altura (más de 2160 m): ya subiendo la Koutoubia, en el primer saliente desde esa altura; con 2310, en su terraza.
    if (alturaInicial > SUELO_MARRAKECH) {
      const s = sitioEnLaKoutoubia(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_MARRAKECH, CONFIG.camara.inclinacionFuera);
    }
    // ?marrakech=1&portal=1: con los 3 fragmentos de Marrakech, la llave del Portal hacia Machu Picchu.
    if (parametros.has('portal')) cogerLlaves(INDICE_MARRAKECH);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'sidney') {
    // Ya en Sídney, recién salido del Portal (como si se hubiera subido todo: el Corcovado, 2010 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    for (const v of [viajePortal, viajeLondres, viajeNuevaYork, viajeRoma, viajeElCairo, viajeTokio, viajeRio, viajeSidney]) v.yaEnParis();
    llegarASidney();
    tLlegadaSidney = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_SIDNEY, 'sidney');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = cimaColiseoAlcanzada = cimaPiramideAlcanzada = cimaPagodaAlcanzada = cimaCorcovadoAlcanzada = true;
    // Con ?altura (más de 2010 m): ya subiendo la Ópera, en el primer saliente desde esa altura; con 2160, en su terraza.
    if (alturaInicial > SUELO_SIDNEY) {
      const s = sitioEnLaOpera(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_SIDNEY, CONFIG.camara.inclinacionFuera);
    }
    // ?sidney=1&portal=1: con los 3 fragmentos de Sídney, la llave del Portal hacia Marrakech.
    if (parametros.has('portal')) cogerLlaves(INDICE_SIDNEY);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'rio') {
    // Ya en Río, recién salido del Portal (como si se hubiera subido todo: la pagoda, 1860 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    for (const v of [viajePortal, viajeLondres, viajeNuevaYork, viajeRoma, viajeElCairo, viajeTokio, viajeRio]) v.yaEnParis();
    llegarARio();
    tLlegadaRio = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_RIO, 'rio');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = cimaColiseoAlcanzada = cimaPiramideAlcanzada = cimaPagodaAlcanzada = true;
    // Con ?altura (más de 1860 m): ya subiendo el Corcovado, en el primer saliente desde esa altura; con 2010, a los pies del Cristo.
    if (alturaInicial > SUELO_RIO) {
      const s = sitioEnElCorcovado(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_RIO, CONFIG.camara.inclinacionFuera);
    }
    // ?rio=1&portal=1: con los 3 fragmentos de Río, la llave del Portal hacia Sídney.
    if (parametros.has('portal')) cogerLlaves(INDICE_RIO);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'tokio') {
    // Ya en Tokio, recién salido del Portal (como si se hubiera subido todo: la Gran Pirámide, 1710 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    for (const v of [viajePortal, viajeLondres, viajeNuevaYork, viajeRoma, viajeElCairo, viajeTokio]) v.yaEnParis();
    llegarATokio();
    tLlegadaTokio = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_TOKIO, 'tokio');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = cimaColiseoAlcanzada = cimaPiramideAlcanzada = true;
    // Con ?altura (más de 1710 m): ya subiendo la pagoda, en el primer saliente desde esa altura; con 1860, en la terraza.
    if (alturaInicial > SUELO_TOKIO) {
      const s = sitioEnLaPagoda(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_TOKIO, CONFIG.camara.inclinacionFuera);
    }
    // ?tokio=1&portal=1: con los 3 fragmentos de Tokio, la llave del Portal hacia Río.
    if (parametros.has('portal')) cogerLlaves(INDICE_TOKIO);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'elcairo') {
    // Ya en El Cairo, recién salido del Portal (como si se hubiera subido todo: el Coliseo, 1980 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    viajePortal.yaEnParis();
    viajeLondres.yaEnParis();
    viajeNuevaYork.yaEnParis();
    viajeRoma.yaEnParis();
    viajeElCairo.yaEnParis();
    llegarAElCairo();
    tLlegadaElCairo = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_EL_CAIRO, 'elcairo');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = cimaColiseoAlcanzada = true;
    // Con ?altura (más de 1980 m): ya subiendo la pirámide, en el primer saliente desde esa altura; con 2200, en la cúspide.
    if (alturaInicial > SUELO_EL_CAIRO) {
      const s = sitioEnLaPiramide(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_EL_CAIRO, CONFIG.camara.inclinacionFuera);
    }
    // ?elcairo=1&portal=1: con los 3 fragmentos de El Cairo, la llave del Portal hacia Tokio.
    if (parametros.has('portal')) cogerLlaves(INDICE_EL_CAIRO);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'roma') {
    // Ya en Roma, recién salido del Portal (como si se hubiera subido todo: el Empire State, 1760 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    viajePortal.yaEnParis();
    viajeLondres.yaEnParis();
    viajeNuevaYork.yaEnParis();
    viajeRoma.yaEnParis();
    llegarARoma();
    tLlegadaRoma = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_ROMA, 'roma');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = cimaEmpireAlcanzada = true;
    // Con ?altura (más de 1760 m): ya subiendo el Coliseo (o su andamio), en el primer saliente desde esa altura; con 1980, arriba.
    if (alturaInicial > SUELO_ROMA) {
      const s = sitioEnElColiseo(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_ROMA, CONFIG.camara.inclinacionFuera);
    }
    // ?roma=1&portal=1: con los 3 fragmentos de Roma, la llave del Portal hacia El Cairo.
    if (parametros.has('portal')) cogerLlaves(INDICE_ROMA);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'nuevayork') {
    // Ya en Nueva York, recién salido del Portal (como si se hubiera subido todo: The Shard, 1540 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    viajePortal.yaEnParis();
    viajeLondres.yaEnParis();
    viajeNuevaYork.yaEnParis();
    llegarANuevaYork();
    tLlegadaNuevaYork = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_NUEVA_YORK, 'nuevayork');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = cimaShardAlcanzada = true;
    // Con ?altura (más de 1540 m): ya subiendo el Empire State, en el primer saliente desde esa altura; con 1760, en el mirador.
    if (alturaInicial > SUELO_NUEVA_YORK) {
      const s = sitioEnElEmpire(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_NUEVA_YORK, CONFIG.camara.inclinacionFuera);
    }
    // ?nuevayork=1&portal=1: con los 3 fragmentos de Nueva York, la llave del Portal hacia Roma.
    if (parametros.has('portal')) cogerLlaves(INDICE_NUEVA_YORK);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'londres') {
    // Ya en Londres, recién salido del Portal (como si se hubiera subido todo: la Torre Eiffel, 1320 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    viajePortal.yaEnParis();
    viajeLondres.yaEnParis();
    llegarALondres();
    tLlegadaLondres = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_LONDRES, 'londres');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = cimaEiffelAlcanzada = true;
    // Con ?altura (más de 1320 m): ya subiendo The Shard, en el primer saliente desde esa altura; con 1540, en el mirador.
    if (alturaInicial > SUELO_LONDRES) {
      const s = sitioEnElShard(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_LONDRES, CONFIG.camara.inclinacionFuera);
    }
    // ?londres=1&portal=1: con los 3 fragmentos de Londres, la llave del Portal hacia Nueva York.
    if (parametros.has('portal')) cogerLlaves(INDICE_LONDRES);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'paris') {
    // Ya en París, recién salido del Portal (como si se hubiera subido todo: la Puerta de Europa, 1100 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    viajePortal.yaEnParis();
    llegarAParis();
    tLlegadaParis = 99; // su Portal, ya cerrado
    tramoAlcanzado = tramoEnAltura(SUELO_PARIS, 'paris');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = cimaPuertaAlcanzada = true;
    // Con ?altura (más de 1100 m): ya subiendo la Torre Eiffel, en el primer saliente desde esa altura; con 1320, en la terraza.
    if (alturaInicial > SUELO_PARIS) {
      const s = sitioEnLaEiffel(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_PARIS, CONFIG.camara.inclinacionFuera);
    }
    // ?paris=1&portal=1: con los 3 fragmentos de París, la llave del Portal hacia Londres.
    if (parametros.has('portal')) cogerLlaves(INDICE_PARIS);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'madrid') {
    // Ya en Madrid, en el andén (como si se hubiera subido todo: el Palau, 880 m).
    viaje.yaEnValencia();
    viajeTren.yaEnMadrid();
    bajarEnMadrid();
    jugador.partida.alturaMaxima = SUELO_MADRID;
    tramoAlcanzado = tramoEnAltura(SUELO_MADRID, 'madrid');
    cimaAlcanzada = cimaPalauAlcanzada = estacionAlcanzada = true;
    // Con ?altura (más de 880 m): ya subiendo la torre, en el primer saliente desde esa altura; con 1100, en la azotea.
    if (alturaInicial > SUELO_MADRID) {
      const s = palauOPuerta(alturaInicial);
      Object.assign(e, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: s.y, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_MADRID, CONFIG.camara.inclinacionFuera);
    }
    // ?portal=1: con los 3 fragmentos de Madrid, la llave (andando hacia la rampa, se abre).
    if (parametros.has('portal')) cogerLlaves(INDICE_PUERTA);
  } else if (puestoCarrera === undefined && !salaDeCarrera && ciudadInicial === 'valencia') {
    viaje.yaEnValencia();
    bajarEnValencia();
    tramoAlcanzado = tramoEnAltura(CIMA, 'valencia');
    cimaAlcanzada = true;
    // Con ?altura (más de 660 m): ya subiendo el Palau, en el primer saliente desde esa altura.
    const s = palau.salientes.find((x) => x.y >= alturaInicial);
    // Con 880 (o más): en el mirador, ya con el paracaídas (lo da el aviso de la cima).
    if (alturaInicial >= CIMA_PALAU) ponerEnElMirador();
    else if (alturaInicial > CIMA && s) {
      const p = aMundoValencia(s.u, zInterior(s) - s.fondo / 2);
      Object.assign(e, { x: p.x, y: s.y, z: p.z, alturaMaxima: s.y });
      Object.assign(anterior, { x: p.x, y: s.y, z: p.z });
      jugador.partida.alturaMaxima = s.y;
      camara.colocar(GIRO_PALAU, CONFIG.camara.inclinacionFuera);
    }
  } else {
    // La cámara, de golpe a su sitio (al volver de Valencia no cruza el mapa volando).
    const afuera = fuera(e.x, e.z, e.y);
    camara.colocar(afuera ? giroFuera : giroHaciaPared(e.x, e.z), afuera ? CONFIG.camara.inclinacionFuera : CONFIG.camara.inclinacion);
  }
}
reiniciar();
// En grupo, al recargar la página, a donde estabas (decisión 122), no al principio de la ciudad. Y el código de la sala, para invitar.
empezarEnElGrupo();
function empezarEnElGrupo() {
  if (!grupo || !sala) return;
  separarDelGrupo();
  const s = sitioParaVolver(vueltaAlEntrar, 0, capitulo);
  if (s) {
    Object.assign(jugador.escalador, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, enSuelo: false });
    Object.assign(anterior, { x: s.x, y: s.y, z: s.z });
    jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, s.y);
  }
  grupo.ponerCapitulo(capitulo);
  grupo.juntarPiezas(expedicion?.piezas ?? []);
}

/**
 * En la carrera, al empezar una etapa: a la salida de su puesto en esa
 * pantalla (la primera etapa, con la partida a cero). Si había un viaje en
 * marcha, se acaba ya; la cámara, de golpe a su sitio.
 */
function colocarEnEtapa(p: Pantalla, puestoEtapa: number, nueva: boolean) {
  const puestoReal = Math.max(puestoEtapa, 0);
  if (nueva) reiniciar(puestoReal);
  viaje.acabarYa();
  viajeTren.acabarYa();
  if (p.lugar !== 'montana') viaje.yaEnValencia();
  if (p.lugar === 'madrid' || p.lugar === 'paris' || p.lugar === 'londres' || p.lugar === 'nuevayork' || p.lugar === 'roma' || p.lugar === 'elcairo' || p.lugar === 'tokio' || p.lugar === 'rio' || p.lugar === 'sidney' || p.lugar === 'marrakech' || p.lugar === 'machupicchu' || p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeTren.yaEnMadrid();
  if (p.lugar === 'paris' || p.lugar === 'londres' || p.lugar === 'nuevayork' || p.lugar === 'roma' || p.lugar === 'elcairo' || p.lugar === 'tokio' || p.lugar === 'rio' || p.lugar === 'sidney' || p.lugar === 'marrakech' || p.lugar === 'machupicchu' || p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajePortal.yaEnParis();
  if (p.lugar === 'londres' || p.lugar === 'nuevayork' || p.lugar === 'roma' || p.lugar === 'elcairo' || p.lugar === 'tokio' || p.lugar === 'rio' || p.lugar === 'sidney' || p.lugar === 'marrakech' || p.lugar === 'machupicchu' || p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeLondres.yaEnParis();
  if (p.lugar === 'nuevayork' || p.lugar === 'roma' || p.lugar === 'elcairo' || p.lugar === 'tokio' || p.lugar === 'rio' || p.lugar === 'sidney' || p.lugar === 'marrakech' || p.lugar === 'machupicchu' || p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeNuevaYork.yaEnParis();
  if (p.lugar === 'roma' || p.lugar === 'elcairo' || p.lugar === 'tokio' || p.lugar === 'rio' || p.lugar === 'sidney' || p.lugar === 'marrakech' || p.lugar === 'machupicchu' || p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeRoma.yaEnParis();
  if (p.lugar === 'elcairo' || p.lugar === 'tokio' || p.lugar === 'rio' || p.lugar === 'sidney' || p.lugar === 'marrakech' || p.lugar === 'machupicchu' || p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeElCairo.yaEnParis();
  if (p.lugar === 'tokio' || p.lugar === 'rio' || p.lugar === 'sidney' || p.lugar === 'marrakech' || p.lugar === 'machupicchu' || p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeTokio.yaEnParis();
  if (p.lugar === 'rio' || p.lugar === 'sidney' || p.lugar === 'marrakech' || p.lugar === 'machupicchu' || p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeRio.yaEnParis();
  if (p.lugar === 'sidney' || p.lugar === 'marrakech' || p.lugar === 'machupicchu' || p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeSidney.yaEnParis();
  if (p.lugar === 'marrakech' || p.lugar === 'machupicchu' || p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeMarrakech.yaEnParis();
  if (p.lugar === 'machupicchu' || p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeMachuPicchu.yaEnParis();
  if (p.lugar === 'rusia' || p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeRusia.yaEnParis();
  if (p.lugar === 'grecia' || p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeGrecia.yaEnParis();
  if (p.lugar === 'china' || p.lugar === 'india' || p.lugar === 'mexico') viajeChina.yaEnParis();
  if (p.lugar === 'india' || p.lugar === 'mexico') viajeIndia.yaEnParis();
  if (p.lugar === 'mexico') viajeMexico.yaEnParis();
  jugador.puesto = puestoReal;
  ponerEnEtapa(jugador, p);
  const e = jugador.escalador;
  e.crampones = conCrampones(ladera, e.x, e.y, e.z, false);
  Object.assign(anterior, { x: e.x, y: e.y, z: e.z });
  if (p.lugar === 'madrid') camara.colocar(GIRO_MADRID, enTrinchera(e.x, e.z, e.y) ? CONFIG.camara.inclinacionTrinchera : CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'paris') camara.colocar(GIRO_PARIS, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'londres') camara.colocar(GIRO_LONDRES, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'nuevayork') camara.colocar(GIRO_NUEVA_YORK, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'roma') camara.colocar(GIRO_ROMA, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'elcairo') camara.colocar(GIRO_EL_CAIRO, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'tokio') camara.colocar(GIRO_TOKIO, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'rio') camara.colocar(GIRO_RIO, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'sidney') camara.colocar(GIRO_SIDNEY, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'marrakech') camara.colocar(GIRO_MARRAKECH, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'machupicchu') camara.colocar(GIRO_MACHU_PICCHU, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'rusia') camara.colocar(GIRO_RUSIA, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'grecia') camara.colocar(GIRO_GRECIA, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'china') camara.colocar(GIRO_CHINA, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'india') camara.colocar(GIRO_INDIA, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'mexico') camara.colocar(GIRO_MEXICO, CONFIG.camara.inclinacionFuera);
  else if (p.lugar === 'valencia') camara.colocar(giroEnValencia(e.x, e.z), CONFIG.camara.inclinacionFuera);
  else if (fuera(e.x, e.z, e.y)) camara.colocar(giroFuera, CONFIG.camara.inclinacionFuera);
  else camara.colocar(giroHaciaPared(e.x, e.z), CONFIG.camara.inclinacion);
  verLugar(p.lugar === 'montana' ? 'montana' : p.lugar);
}

/** En la Torre Eiffel: de pie en el primer saliente desde `altura` o, desde 1320, en la terraza, delante de la rampa del Portal hacia Londres. */
function sitioEnLaEiffel(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.eiffel;
  if (altura >= CIMA_PARIS) return { ...aMundoParis(PORTAL_LONDRES.x, caraEiffel(CIMA_PARIS).z - 1.5), y: CIMA_PARIS };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoParis(s.u, zCaraSaliente(s) - s.fondo / 2), y: s.y };
}

/** En The Shard: de pie en el primer saliente desde `altura` o, desde 1540, en el mirador, delante de la rampa del Portal hacia Nueva York. */
function sitioEnElShard(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.shard;
  if (altura >= CIMA_LONDRES) return { ...aMundoLondres(PORTAL_NUEVA_YORK.x, caraShard(CIMA_LONDRES).z - SOBRE_EL_MIRADOR / 2), y: CIMA_LONDRES };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoLondres(s.u, zCaraSalienteShard(s) - s.fondo / 2), y: s.y };
}

/** En el Empire State: de pie en el primer saliente desde `altura` o, desde 1760, en el mirador, delante de la rampa del Portal hacia Roma. */
function sitioEnElEmpire(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.empire;
  if (altura >= CIMA_NUEVA_YORK) return { ...aMundoNuevaYork(PORTAL_ROMA.x, puntoEnTerraza(CIMA_NUEVA_YORK) - 1), y: CIMA_NUEVA_YORK };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoNuevaYork(s.u, zCaraSalienteEmpire(s) - s.fondo / 2), y: s.y };
}

/** En la pagoda de Asakusa: de pie en el primer saliente desde `altura` o, desde 1860, en la terraza, delante de la rampa del Portal hacia Río. */
function sitioEnLaPagoda(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.pagoda;
  if (altura >= CIMA_TOKIO) return { ...aMundoTokio(PORTAL_RIO.x, puntoEnParadaTokio(CIMA_TOKIO)), y: CIMA_TOKIO };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoTokio(s.u, zCaraSalientePagoda(s) - s.fondo / 2), y: s.y };
}

/** En el Corcovado: de pie en el primer saliente desde `altura` o, desde 2010, en la terraza, delante de la rampa del Portal hacia Sídney. */
function sitioEnElCorcovado(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.corcovado;
  if (altura >= CIMA_RIO) return { ...aMundoRio(PORTAL_SIDNEY.x, puntoEnParadaRio(CIMA_RIO)), y: CIMA_RIO };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoRio(s.u, zCaraSalienteCorcovado(s) - s.fondo / 2), y: s.y };
}

/** En la Ópera: de pie en el primer saliente desde `altura` o, desde 2160, en la terraza, delante de la rampa del Portal hacia Marrakech. */
function sitioEnLaOpera(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.opera;
  if (altura >= CIMA_SIDNEY) return { ...aMundoSidney(PORTAL_MARRAKECH.x, puntoEnParadaSidney(CIMA_SIDNEY)), y: CIMA_SIDNEY };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoSidney(s.u, zCaraSalienteOpera(s) - s.fondo / 2), y: s.y };
}

/** En la Koutoubia: de pie en el primer saliente desde `altura` o, desde 2310, en la terraza, delante de la rampa del Portal hacia Machu Picchu. */
function sitioEnLaKoutoubia(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.koutoubia;
  if (altura >= CIMA_MARRAKECH) return { ...aMundoMarrakech(PORTAL_MACHU_PICCHU.x, puntoEnParadaMarrakech(CIMA_MARRAKECH)), y: CIMA_MARRAKECH };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoMarrakech(s.u, zCaraSalienteKoutoubia(s) - s.fondo / 2), y: s.y };
}

/** En el Huayna Picchu: de pie en el primer saliente desde `altura` o, desde 2460, en la cumbre, delante de la rampa del Portal hacia Rusia. */
function sitioEnElHuayna(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.huayna;
  if (altura >= CIMA_MACHU_PICCHU) return { ...aMundoMachuPicchu(PORTAL_RUSIA.x, puntoEnParadaMachuPicchu(CIMA_MACHU_PICCHU)), y: CIMA_MACHU_PICCHU };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoMachuPicchu(s.u, zCaraSalienteHuayna(s) - s.fondo / 2), y: s.y };
}

/** En la Acrópolis: de pie en el primer saliente desde `altura` o, desde 2760, en la cumbre, delante de la rampa del Portal hacia China. */
function sitioEnLaAcropolis(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.acropolis;
  if (altura >= CIMA_GRECIA) return { ...aMundoGrecia(PORTAL_CHINA.x, puntoEnParadaGrecia(CIMA_GRECIA)), y: CIMA_GRECIA };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoGrecia(s.u, zCaraSalienteAcropolis(s) - s.fondo / 2), y: s.y };
}

/** En la Gran Muralla: de pie en el primer saliente desde `altura` o, desde 2910, en la cumbre, delante de la rampa del Portal hacia la India. */
function sitioEnLaMuralla(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.muralla;
  if (altura >= CIMA_CHINA) return { ...aMundoChina(PORTAL_INDIA.x, puntoEnParadaChina(CIMA_CHINA)), y: CIMA_CHINA };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoChina(s.u, zCaraSalienteMuralla(s) - s.fondo / 2), y: s.y };
}

/** En el Hawa Mahal: de pie en el primer saliente desde `altura` o, desde 3060, en la cumbre, delante de la rampa del Portal hacia México. */
function sitioEnElHawa(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.hawa;
  if (altura >= CIMA_INDIA) return { ...aMundoIndia(PORTAL_MEXICO.x, puntoEnParadaIndia(CIMA_INDIA)), y: CIMA_INDIA };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoIndia(s.u, zCaraSalienteHawa(s) - s.fondo / 2), y: s.y };
}

/** En la pirámide de Kukulcán: de pie en el primer saliente desde `altura` o, desde 3210, en la cumbre, delante de la rampa del Portal hacia Canadá. */
function sitioEnLaPiramideMaya(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.kukulcan;
  if (altura >= CIMA_MEXICO) return { ...aMundoMexico(PORTAL_CANADA.x, puntoEnParadaMexico(CIMA_MEXICO)), y: CIMA_MEXICO };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoMexico(s.u, zCaraSalienteKukulcan(s) - s.fondo / 2), y: s.y };
}

/** En San Basilio: de pie en el primer saliente desde `altura` o, desde 2610, en la cumbre, delante de la rampa del Portal hacia Grecia. */
function sitioEnSanBasilio(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.sanBasilio;
  if (altura >= CIMA_RUSIA) return { ...aMundoRusia(PORTAL_GRECIA.x, puntoEnParadaRusia(CIMA_RUSIA)), y: CIMA_RUSIA };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoRusia(s.u, zCaraSalienteSanBasilio(s) - s.fondo / 2), y: s.y };
}

/** En la Gran Pirámide: de pie en el primer saliente desde `altura` o, desde 2200, en la cúspide, delante de la rampa del Portal hacia Tokio. */
function sitioEnLaPiramide(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.piramide;
  if (altura >= CIMA_EL_CAIRO) return { ...aMundoElCairo(PORTAL_TOKIO.x, puntoEnParadaElCairo(CIMA_EL_CAIRO)), y: CIMA_EL_CAIRO };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoElCairo(s.u, zCaraSalientePiramide(s) - s.fondo / 2), y: s.y };
}

/** En el Coliseo: de pie en el primer saliente desde `altura` o, desde 1980, arriba del andamio, delante de la rampa del Portal hacia El Cairo. */
function sitioEnElColiseo(altura: number): { x: number; y: number; z: number } {
  const t = reglasMundo.coliseo;
  if (altura >= CIMA_ROMA) return { ...aMundoRoma(PORTAL_EL_CAIRO.x, puntoEnParada(PARADAS_ROMA[PARADAS_ROMA.length - 1]!)), y: CIMA_ROMA };
  const s = t.salientes.find((x) => x.y >= altura) ?? t.salientes[t.salientes.length - 1]!;
  return { ...aMundoRoma(s.u, zCaraSalienteRoma(s) - s.fondo / 2), y: s.y };
}

/** Lo que está el mirador de The Shard por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const SHARD_SOBRE_MADRID = CIMA_LONDRES - CIMA_PUERTA;

/**
 * El Portal hacia Nueva York, en el mirador de The Shard (decisión 065): como
 * el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de Londres; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a Nueva York (decisión 073); en la carrera,
 * Nueva York llega con su etapa.
 */
function portalHaciaNuevaYork(paso: number) {
  const yo = jugador.escalador;
  if (!enLondres(yo.x, yo.z)) return;
  const l = aLocalLondres(yo.x, yo.z);
  const m = aMarcoDeNuevaYork(l.x, l.z);
  const enElMirador = yo.enSuelo && yo.y >= CIMA_LONDRES - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_LONDRES).length;
  if (!carrera && !cimaShardAlcanzada && enElMirador) {
    cimaShardAlcanzada = true;
    hud.avisar(t('cimaShard', { metros: CIMA_LONDRES }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('Londres') }) : t('portalCerrado', { destino: ciudad('Nueva York'), ciudad: ciudad('Londres'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - SHARD_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(6) || (carrera !== null && carrera.pantallaActual().lugar === 'londres' && carrera.hayLlegadas());
  if (tPortalNuevaYork >= 0) tPortalNuevaYork += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalNuevaYork = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('Londres') }), 'bueno');
    grupo?.abrirPortal(6);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaNuevaYork) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('Londres') }) : t('faltanN', { n: faltan, ciudad: ciudad('Londres') }), 'malo');
  }
  enRampaNuevaYork = rampa;
  const dentro = faseApertura(tPortalNuevaYork).abierto && tocaPortal(m.x, yo.y - SHARD_SOBRE_MADRID, m.z);
  if (dentro && !enPortalNuevaYork) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(6);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('Nueva York') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalNuevaYork = dentro;
}

/** Lo que está el mirador del Empire State por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const EMPIRE_SOBRE_MADRID = CIMA_NUEVA_YORK - CIMA_PUERTA;

/**
 * El Portal hacia Roma, en el mirador del Empire State (decisión 073): como
 * el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de Nueva York; en la carrera, lo abren los primeros que llegan.
 * Al cruzarlo, jugando solo, se viaja a Roma (decisión 077); en la carrera,
 * Roma llega con su etapa.
 */
function portalHaciaRoma(paso: number) {
  const yo = jugador.escalador;
  if (!enNuevaYork(yo.x, yo.z)) return;
  const l = aLocalNuevaYork(yo.x, yo.z);
  const m = aMarcoDeRoma(l.x, l.z);
  const enElMirador = yo.enSuelo && yo.y >= CIMA_NUEVA_YORK - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_NUEVA_YORK).length;
  if (!carrera && !cimaEmpireAlcanzada && enElMirador) {
    cimaEmpireAlcanzada = true;
    hud.avisar(t('cimaEmpire', { metros: CIMA_NUEVA_YORK }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('Nueva York') }) : t('portalCerrado', { destino: ciudad('Roma'), ciudad: ciudad('Nueva York'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - EMPIRE_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(7) || (carrera !== null && carrera.pantallaActual().lugar === 'nuevayork' && carrera.hayLlegadas());
  if (tPortalRoma >= 0) tPortalRoma += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalRoma = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('Nueva York') }), 'bueno');
    grupo?.abrirPortal(7);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaRoma) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('Nueva York') }) : t('faltanN', { n: faltan, ciudad: ciudad('Nueva York') }), 'malo');
  }
  enRampaRoma = rampa;
  const dentro = faseApertura(tPortalRoma).abierto && tocaPortal(m.x, yo.y - EMPIRE_SOBRE_MADRID, m.z);
  if (dentro && !enPortalRoma) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(7);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('Roma') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalRoma = dentro;
}

/** Lo que está la plataforma de arriba del andamio del Coliseo por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const COLISEO_SOBRE_MADRID = CIMA_ROMA - CIMA_PUERTA;

/**
 * El Portal hacia El Cairo, arriba del andamio del Coliseo (decisión 077):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de Roma; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a El Cairo (decisión 079); en la carrera,
 * El Cairo llega con su etapa.
 */
function portalHaciaElCairo(paso: number) {
  const yo = jugador.escalador;
  if (!enRoma(yo.x, yo.z)) return;
  const l = aLocalRoma(yo.x, yo.z);
  const m = aMarcoDeElCairo(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_ROMA - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_ROMA).length;
  if (!carrera && !cimaColiseoAlcanzada && arriba) {
    cimaColiseoAlcanzada = true;
    hud.avisar(t('cimaColiseo', { metros: CIMA_ROMA }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('Roma') }) : t('portalCerrado', { destino: ciudad('El Cairo'), ciudad: ciudad('Roma'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - COLISEO_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(8) || (carrera !== null && carrera.pantallaActual().lugar === 'roma' && carrera.hayLlegadas());
  if (tPortalElCairo >= 0) tPortalElCairo += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalElCairo = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('Roma') }), 'bueno');
    grupo?.abrirPortal(8);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaElCairo) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('Roma') }) : t('faltanN', { n: faltan, ciudad: ciudad('Roma') }), 'malo');
  }
  enRampaElCairo = rampa;
  const dentro = faseApertura(tPortalElCairo).abierto && tocaPortal(m.x, yo.y - COLISEO_SOBRE_MADRID, m.z);
  if (dentro && !enPortalElCairo) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(8);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('El Cairo') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalElCairo = dentro;
}

/** Lo que está la cúspide de la Gran Pirámide por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const PIRAMIDE_SOBRE_MADRID = CIMA_EL_CAIRO - CIMA_PUERTA;

/**
 * El Portal hacia Tokio, en la cúspide de la Gran Pirámide (decisión 079):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de El Cairo; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a Tokio (decisión 128); en la carrera,
 * Tokio llega con su etapa.
 */
function portalHaciaTokio(paso: number) {
  const yo = jugador.escalador;
  if (!enElCairo(yo.x, yo.z)) return;
  const l = aLocalElCairo(yo.x, yo.z);
  const m = aMarcoDeTokio(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_EL_CAIRO - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_EL_CAIRO).length;
  if (!carrera && !cimaPiramideAlcanzada && arriba) {
    cimaPiramideAlcanzada = true;
    hud.avisar(t('cimaPiramide', { metros: CIMA_EL_CAIRO }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('El Cairo') }) : t('portalCerrado', { destino: ciudad('Tokio'), ciudad: ciudad('El Cairo'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - PIRAMIDE_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(9) || (carrera !== null && carrera.pantallaActual().lugar === 'elcairo' && carrera.hayLlegadas());
  if (tPortalTokio >= 0) tPortalTokio += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalTokio = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('El Cairo') }), 'bueno');
    grupo?.abrirPortal(9);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaTokio) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('El Cairo') }) : t('faltanN', { n: faltan, ciudad: ciudad('El Cairo') }), 'malo');
  }
  enRampaTokio = rampa;
  const dentro = faseApertura(tPortalTokio).abierto && tocaPortal(m.x, yo.y - PIRAMIDE_SOBRE_MADRID, m.z);
  if (dentro && !enPortalTokio) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(9);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('Tokio') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalTokio = dentro;
}

/** Lo que está la terraza de la pagoda por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const PAGODA_SOBRE_MADRID = CIMA_TOKIO - CIMA_PUERTA;

/**
 * El Portal hacia Río, en la terraza de la pagoda de Tokio (decisión 128):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de Tokio; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a Río (decisión 130); en la carrera, Río
 * llega con su etapa.
 */
function portalHaciaRio(paso: number) {
  const yo = jugador.escalador;
  if (!enTokio(yo.x, yo.z)) return;
  const l = aLocalTokio(yo.x, yo.z);
  const m = aMarcoDeRio(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_TOKIO - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_TOKIO).length;
  if (!carrera && !cimaPagodaAlcanzada && arriba) {
    cimaPagodaAlcanzada = true;
    hud.avisar(t('cimaPagoda', { metros: CIMA_TOKIO }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('Tokio') }) : t('portalCerrado', { destino: ciudad('Río'), ciudad: ciudad('Tokio'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - PAGODA_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(10) || (carrera !== null && carrera.pantallaActual().lugar === 'tokio' && carrera.hayLlegadas());
  if (tPortalRio >= 0) tPortalRio += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalRio = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('Tokio') }), 'bueno');
    grupo?.abrirPortal(10);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaRio) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('Tokio') }) : t('faltanN', { n: faltan, ciudad: ciudad('Tokio') }), 'malo');
  }
  enRampaRio = rampa;
  const dentro = faseApertura(tPortalRio).abierto && tocaPortal(m.x, yo.y - PAGODA_SOBRE_MADRID, m.z);
  if (dentro && !enPortalRio) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(10);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('Río') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalRio = dentro;
}

/** Lo que está la terraza del Cristo por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const CORCOVADO_SOBRE_MADRID = CIMA_RIO - CIMA_PUERTA;

/**
 * El Portal hacia Sídney, a los pies del Cristo, en Río (decisión 130):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de Río; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a Sídney (decisión 140); en la carrera,
 * Sídney llega con su etapa.
 */
function portalHaciaSidney(paso: number) {
  const yo = jugador.escalador;
  if (!enRio(yo.x, yo.z)) return;
  const l = aLocalRio(yo.x, yo.z);
  const m = aMarcoDeSidney(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_RIO - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_RIO).length;
  if (!carrera && !cimaCorcovadoAlcanzada && arriba) {
    cimaCorcovadoAlcanzada = true;
    hud.avisar(t('cimaCorcovado', { metros: CIMA_RIO }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('Río') }) : t('portalCerrado', { destino: ciudad('Sídney'), ciudad: ciudad('Río'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - CORCOVADO_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(11) || (carrera !== null && carrera.pantallaActual().lugar === 'rio' && carrera.hayLlegadas());
  if (tPortalSidney >= 0) tPortalSidney += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalSidney = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('Río') }), 'bueno');
    grupo?.abrirPortal(11);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaSidney) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('Río') }) : t('faltanN', { n: faltan, ciudad: ciudad('Río') }), 'malo');
  }
  enRampaSidney = rampa;
  const dentro = faseApertura(tPortalSidney).abierto && tocaPortal(m.x, yo.y - CORCOVADO_SOBRE_MADRID, m.z);
  if (dentro && !enPortalSidney) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(11);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('Sídney') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalSidney = dentro;
}

/** Lo que está la terraza de la Ópera por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const OPERA_SOBRE_MADRID = CIMA_SIDNEY - CIMA_PUERTA;

/**
 * El Portal hacia Marrakech, en la terraza de la Ópera, en Sídney (decisión 140):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de Sídney; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a Marrakech (decisión 144); en la carrera,
 * Marrakech llega con su etapa.
 */
function portalHaciaMarrakech(paso: number) {
  const yo = jugador.escalador;
  if (!enSidney(yo.x, yo.z)) return;
  const l = aLocalSidney(yo.x, yo.z);
  const m = aMarcoDeMarrakech(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_SIDNEY - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_SIDNEY).length;
  if (!carrera && !cimaOperaAlcanzada && arriba) {
    cimaOperaAlcanzada = true;
    hud.avisar(t('cimaOpera', { metros: CIMA_SIDNEY }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('Sídney') }) : t('portalCerrado', { destino: ciudad('Marrakech'), ciudad: ciudad('Sídney'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - OPERA_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(12) || (carrera !== null && carrera.pantallaActual().lugar === 'sidney' && carrera.hayLlegadas());
  if (tPortalMarrakech >= 0) tPortalMarrakech += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalMarrakech = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('Sídney') }), 'bueno');
    grupo?.abrirPortal(12);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaMarrakech) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('Sídney') }) : t('faltanN', { n: faltan, ciudad: ciudad('Sídney') }), 'malo');
  }
  enRampaMarrakech = rampa;
  const dentro = faseApertura(tPortalMarrakech).abierto && tocaPortal(m.x, yo.y - OPERA_SOBRE_MADRID, m.z);
  if (dentro && !enPortalMarrakech) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(12);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('Marrakech') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalMarrakech = dentro;
}

/** Lo que está la terraza de la Koutoubia por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const KOUTOUBIA_SOBRE_MADRID = CIMA_MARRAKECH - CIMA_PUERTA;

/**
 * El Portal hacia Machu Picchu, en la terraza de la Koutoubia, en Marrakech (decisión 144):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de Marrakech; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a Machu Picchu (decisión 145); en la carrera,
 * Machu Picchu llega con su etapa.
 */
function portalHaciaMachuPicchu(paso: number) {
  const yo = jugador.escalador;
  if (!enMarrakech(yo.x, yo.z)) return;
  const l = aLocalMarrakech(yo.x, yo.z);
  const m = aMarcoDeMachuPicchu(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_MARRAKECH - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_MARRAKECH).length;
  if (!carrera && !cimaKoutoubiaAlcanzada && arriba) {
    cimaKoutoubiaAlcanzada = true;
    hud.avisar(t('cimaKoutoubia', { metros: CIMA_MARRAKECH }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('Marrakech') }) : t('portalCerrado', { destino: ciudad('Machu Picchu'), ciudad: ciudad('Marrakech'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - KOUTOUBIA_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(13) || (carrera !== null && carrera.pantallaActual().lugar === 'marrakech' && carrera.hayLlegadas());
  if (tPortalMachuPicchu >= 0) tPortalMachuPicchu += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalMachuPicchu = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('Marrakech') }), 'bueno');
    grupo?.abrirPortal(13);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaMachuPicchu) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('Marrakech') }) : t('faltanN', { n: faltan, ciudad: ciudad('Marrakech') }), 'malo');
  }
  enRampaMachuPicchu = rampa;
  const dentro = faseApertura(tPortalMachuPicchu).abierto && tocaPortal(m.x, yo.y - KOUTOUBIA_SOBRE_MADRID, m.z);
  if (dentro && !enPortalMachuPicchu) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(13);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('Machu Picchu') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalMachuPicchu = dentro;
}

/** Lo que está la cumbre del Huayna Picchu por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const HUAYNA_SOBRE_MADRID = CIMA_MACHU_PICCHU - CIMA_PUERTA;

/**
 * El Portal hacia Rusia, en la cumbre del Huayna Picchu, en Machu Picchu (decisión 145):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de Machu Picchu; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a Rusia (decisión 146); en la carrera, Rusia
 * llega con su etapa.
 */
function portalHaciaRusia(paso: number) {
  const yo = jugador.escalador;
  if (!enMachuPicchu(yo.x, yo.z)) return;
  const l = aLocalMachuPicchu(yo.x, yo.z);
  const m = aMarcoDeRusia(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_MACHU_PICCHU - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_MACHU_PICCHU).length;
  if (!carrera && !cimaHuaynaAlcanzada && arriba) {
    cimaHuaynaAlcanzada = true;
    hud.avisar(t('cimaHuaynaPicchu', { metros: CIMA_MACHU_PICCHU }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('Machu Picchu') }) : t('portalCerrado', { destino: ciudad('Rusia'), ciudad: ciudad('Machu Picchu'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - HUAYNA_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(14) || (carrera !== null && carrera.pantallaActual().lugar === 'machupicchu' && carrera.hayLlegadas());
  if (tPortalRusia >= 0) tPortalRusia += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalRusia = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('Machu Picchu') }), 'bueno');
    grupo?.abrirPortal(14);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaRusia) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('Machu Picchu') }) : t('faltanN', { n: faltan, ciudad: ciudad('Machu Picchu') }), 'malo');
  }
  enRampaRusia = rampa;
  const dentro = faseApertura(tPortalRusia).abierto && tocaPortal(m.x, yo.y - HUAYNA_SOBRE_MADRID, m.z);
  if (dentro && !enPortalRusia) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(14);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('Rusia') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalRusia = dentro;
}

/** Lo que está la cumbre de San Basilio por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const SAN_BASILIO_SOBRE_MADRID = CIMA_RUSIA - CIMA_PUERTA;

/**
 * El Portal hacia Grecia, en la cumbre de San Basilio, en Rusia (decisión 146):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de Rusia; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a Grecia (decisión 150); en la carrera, Grecia
 * llega con su etapa.
 */
function portalHaciaGrecia(paso: number) {
  const yo = jugador.escalador;
  if (!enRusia(yo.x, yo.z)) return;
  const l = aLocalRusia(yo.x, yo.z);
  const m = aMarcoDeGrecia(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_RUSIA - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_RUSIA).length;
  if (!carrera && !cimaSanBasilioAlcanzada && arriba) {
    cimaSanBasilioAlcanzada = true;
    hud.avisar(t('cimaSanBasilio', { metros: CIMA_RUSIA }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('Rusia') }) : t('portalCerrado', { destino: ciudad('Grecia'), ciudad: ciudad('Rusia'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - SAN_BASILIO_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(INDICE_RUSIA) || (carrera !== null && carrera.pantallaActual().lugar === 'rusia' && carrera.hayLlegadas());
  if (tPortalGrecia >= 0) tPortalGrecia += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalGrecia = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('Rusia') }), 'bueno');
    grupo?.abrirPortal(INDICE_RUSIA);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaGrecia) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('Rusia') }) : t('faltanN', { n: faltan, ciudad: ciudad('Rusia') }), 'malo');
  }
  enRampaGrecia = rampa;
  const dentro = faseApertura(tPortalGrecia).abierto && tocaPortal(m.x, yo.y - SAN_BASILIO_SOBRE_MADRID, m.z);
  if (dentro && !enPortalGrecia) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(15);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('Grecia') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalGrecia = dentro;
}

/** Lo que está la cumbre del Partenón por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const PARTENON_SOBRE_MADRID = CIMA_GRECIA - CIMA_PUERTA;

/**
 * El Portal hacia China, en la cumbre del Partenón, en Grecia (decisión 150):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de Grecia; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a China (decisión 151); en la carrera, China
 * llega con su etapa.
 */
function portalHaciaChina(paso: number) {
  const yo = jugador.escalador;
  if (!enGrecia(yo.x, yo.z)) return;
  const l = aLocalGrecia(yo.x, yo.z);
  const m = aMarcoDeChina(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_GRECIA - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_GRECIA).length;
  if (!carrera && !cimaPartenonAlcanzada && arriba) {
    cimaPartenonAlcanzada = true;
    hud.avisar(t('cimaPartenon', { metros: CIMA_GRECIA }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('Grecia') }) : t('portalCerrado', { destino: ciudad('China'), ciudad: ciudad('Grecia'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - PARTENON_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(INDICE_GRECIA) || (carrera !== null && carrera.pantallaActual().lugar === 'grecia' && carrera.hayLlegadas());
  if (tPortalChina >= 0) tPortalChina += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalChina = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('Grecia') }), 'bueno');
    grupo?.abrirPortal(INDICE_GRECIA);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaChina) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('Grecia') }) : t('faltanN', { n: faltan, ciudad: ciudad('Grecia') }), 'malo');
  }
  enRampaChina = rampa;
  const dentro = faseApertura(tPortalChina).abierto && tocaPortal(m.x, yo.y - PARTENON_SOBRE_MADRID, m.z);
  if (dentro && !enPortalChina) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(16);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('China') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalChina = dentro;
}

/** Lo que está la cumbre de la Gran Muralla por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const MURALLA_SOBRE_MADRID = CIMA_CHINA - CIMA_PUERTA;

/**
 * El Portal hacia la India, en la cumbre de la Gran Muralla, en China (decisión 151):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de China; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a la India (decisión 152); en la carrera, la
 * India llega con su etapa.
 */
function portalHaciaIndia(paso: number) {
  const yo = jugador.escalador;
  if (!enChina(yo.x, yo.z)) return;
  const l = aLocalChina(yo.x, yo.z);
  const m = aMarcoDeIndia(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_CHINA - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_CHINA).length;
  if (!carrera && !cimaMurallaAlcanzada && arriba) {
    cimaMurallaAlcanzada = true;
    hud.avisar(t('cimaMuralla', { metros: CIMA_CHINA }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('China') }) : t('portalCerrado', { destino: ciudad('India'), ciudad: ciudad('China'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - MURALLA_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(INDICE_CHINA) || (carrera !== null && carrera.pantallaActual().lugar === 'china' && carrera.hayLlegadas());
  if (tPortalIndia >= 0) tPortalIndia += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalIndia = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('China') }), 'bueno');
    grupo?.abrirPortal(INDICE_CHINA);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaIndia) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('China') }) : t('faltanN', { n: faltan, ciudad: ciudad('China') }), 'malo');
  }
  enRampaIndia = rampa;
  const dentro = faseApertura(tPortalIndia).abierto && tocaPortal(m.x, yo.y - MURALLA_SOBRE_MADRID, m.z);
  if (dentro && !enPortalIndia) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(17);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('India') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalIndia = dentro;
}

/** Lo que está lo alto del Hawa Mahal por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const HAWA_SOBRE_MADRID = CIMA_INDIA - CIMA_PUERTA;

/**
 * El Portal hacia México, en lo alto del Hawa Mahal, en la India (decisión 152):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de la India; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a México (decisión 153); en la carrera,
 * México llega con su etapa.
 */
function portalHaciaMexico(paso: number) {
  const yo = jugador.escalador;
  if (!enIndia(yo.x, yo.z)) return;
  const l = aLocalIndia(yo.x, yo.z);
  const m = aMarcoDeMexico(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_INDIA - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_INDIA).length;
  if (!carrera && !cimaHawaAlcanzada && arriba) {
    cimaHawaAlcanzada = true;
    hud.avisar(t('cimaHawa', { metros: CIMA_INDIA }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('India') }) : t('portalCerrado', { destino: ciudad('México'), ciudad: ciudad('India'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - HAWA_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(INDICE_INDIA) || (carrera !== null && carrera.pantallaActual().lugar === 'india' && carrera.hayLlegadas());
  if (tPortalMexico >= 0) tPortalMexico += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalMexico = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('India') }), 'bueno');
    grupo?.abrirPortal(INDICE_INDIA);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaMexico) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('India') }) : t('faltanN', { n: faltan, ciudad: ciudad('India') }), 'malo');
  }
  enRampaMexico = rampa;
  const dentro = faseApertura(tPortalMexico).abierto && tocaPortal(m.x, yo.y - HAWA_SOBRE_MADRID, m.z);
  if (dentro && !enPortalMexico) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(18);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('México') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalMexico = dentro;
}

/** Lo que está lo alto de la pirámide por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const KUKULCAN_SOBRE_MADRID = CIMA_MEXICO - CIMA_PUERTA;

/**
 * El Portal hacia Canadá, en lo alto de la pirámide de Kukulcán, en México (decisión 153):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de México; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, de momento, Canadá llegará muy pronto. Y es lo más alto del juego
 * (por ahora): jugando solo, al llegar a la cumbre sale «¡Lo más alto!».
 */
function portalHaciaCanada(paso: number) {
  const yo = jugador.escalador;
  if (!enMexico(yo.x, yo.z)) return;
  const l = aLocalMexico(yo.x, yo.z);
  const m = aMarcoDeCanada(l.x, l.z);
  const arriba = yo.enSuelo && yo.y >= CIMA_MEXICO - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_MEXICO).length;
  if (!carrera && !cimaKukulcanAlcanzada && arriba) {
    cimaKukulcanAlcanzada = true;
    hud.avisar(t('cimaKukulcan', { metros: CIMA_MEXICO }), 'bueno');
    // Lo más alto del juego (por ahora): al poco, la pantalla de «¡Lo más alto!» con el ranking (decisión 070).
    setTimeout(() => {
      if (carrera || jugador.partida.terminada || fin.visible) return;
      // En La Expedición, en vez del ranking, el final de la historia (decisión 110).
      if (expedicion) return finalExpedicion();
      pausa.bloquear(true);
      const p = jugador.partida;
      const recordNuevo = guardarRecord(p.alturaMaxima);
      fin.mostrar({ altura: p.alturaMaxima, fragmentos: p.recogidos.length, segundos: p.tiempo, record: leerRecord(), recordNuevo, ranking: rankingDePartida(), victoria: true });
    }, 3500);
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('México') }) : t('portalCerrado', { destino: t('ciudadCanada'), ciudad: ciudad('México'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - KUKULCAN_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(INDICE_MEXICO) || (carrera !== null && carrera.pantallaActual().lugar === 'mexico' && carrera.hayLlegadas());
  if (tPortalCanada >= 0) tPortalCanada += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalCanada = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('México') }), 'bueno');
    grupo?.abrirPortal(INDICE_MEXICO);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaCanada) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('México') }) : t('faltanN', { n: faltan, ciudad: ciudad('México') }), 'malo');
  }
  enRampaCanada = rampa;
  const dentro = faseApertura(tPortalCanada).abierto && tocaPortal(m.x, yo.y - KUKULCAN_SOBRE_MADRID, m.z);
  if (dentro && !enPortalCanada) {
    hud.avisar(t('canadaPronto'), 'info');
    audio.sonar('estrella');
  }
  enPortalCanada = dentro;
}

/**
 * El Portal hacia Londres, en la terraza de la Torre Eiffel (decisión 059):
 * como el de Madrid. Jugando solo, se abre al acercarse a su rampa con los 3
 * fragmentos de París; en la carrera, lo abren los primeros que llegan. Al
 * cruzarlo, jugando solo, se viaja a Londres (decisión 065); en la carrera,
 * Londres llega con su etapa.
 */
function portalHaciaLondres(paso: number) {
  const yo = jugador.escalador;
  if (!enParis(yo.x, yo.z)) return;
  const l = aLocalParis(yo.x, yo.z);
  const m = aMarcoDeLondres(l.x, l.z);
  const enLaTerraza = yo.enSuelo && yo.y >= CIMA_PARIS - 0.01;
  const llaves = jugador.partida.recogidos.filter((id) => Math.floor(id / 10) === INDICE_PARIS).length;
  if (!carrera && !cimaEiffelAlcanzada && enLaTerraza) {
    cimaEiffelAlcanzada = true;
    hud.avisar(t('cimaEiffel', { metros: CIMA_PARIS }), 'bueno');
    hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('París') }) : t('portalCerrado', { destino: ciudad('Londres'), ciudad: ciudad('París'), n: llaves }), 'info');
    audio.sonar('victoria');
    confeti();
  }
  const rampa = llegaALaRampa(m.x, yo.y - EIFFEL_SOBRE_MADRID, m.z);
  const abrenLosDemas = grupo?.portalAbierto(5) || (carrera !== null && carrera.pantallaActual().lugar === 'paris' && carrera.hayLlegadas());
  if (tPortalLondres >= 0) tPortalLondres += paso;
  else if (abrenLosDemas || (!carrera && rampa && llaves >= LLAVES_PORTAL)) {
    tPortalLondres = 0;
    if (!carrera) hud.avisar(abrenLosDemas ? t('grupoPortal') : t('portalAbre', { ciudad: ciudad('París') }), 'bueno');
    grupo?.abrirPortal(5);
    audio.sonar('portal');
  } else if (!carrera && rampa && !enRampaLondres) {
    const faltan = LLAVES_PORTAL - llaves;
    hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('París') }) : t('faltanN', { n: faltan, ciudad: ciudad('París') }), 'malo');
  }
  enRampaLondres = rampa;
  const dentro = faseApertura(tPortalLondres).abierto && tocaPortal(m.x, yo.y - EIFFEL_SOBRE_MADRID, m.z);
  if (dentro && !enPortalLondres) {
    if (!carrera && !jugador.partida.terminada) {
      salirDeViaje(5);
    } else {
      hud.avisar(t('portalProntoCarrera', { destino: ciudad('Londres') }), 'info');
      audio.sonar('estrella');
    }
  }
  enPortalLondres = dentro;
}
/** Lo que está la terraza de la Torre Eiffel por encima de la azotea de Madrid (para usar las reglas de su Portal). */
const EIFFEL_SOBRE_MADRID = CIMA_PARIS - CIMA_PUERTA;

/** Lo que se acumula de brillos por soltar (se sueltan de uno en uno, unos 40 por segundo por Portal). */
let brillosPendientes = 0;
/**
 * Los brillos de los Portales abiertos (decisión 063): chispitas azules que
 * se desprenden del borde del anillo. El de Madrid, el de llegada de París
 * (mientras está abierto) y el de Londres.
 */
function brillosDePortales(dt: number) {
  const abiertos: { x: number; y: number; z: number }[] = [];
  const centro = (x: number, z: number, y: number) => ({ x, z, y: y + CENTRO_ANILLO });
  if (madrid.grupo.visible && faseApertura(tPortal).remolino > 0.5) {
    const w = aMundoMadrid(PORTAL.x, PORTAL.z);
    abiertos.push(centro(w.x, w.z, CIMA_PUERTA));
  }
  if (paris.grupo.visible && faseLlegadaParis(tLlegadaParis).remolino > 0.5) {
    const w = aMundoParis(PORTAL_PARIS.x, PORTAL_PARIS.z);
    abiertos.push(centro(w.x, w.z, SUELO_PARIS));
  }
  if (paris.grupo.visible && faseApertura(tPortalLondres).remolino > 0.5) {
    const w = aMundoParis(PORTAL_LONDRES.x, PORTAL_LONDRES.z);
    abiertos.push(centro(w.x, w.z, CIMA_PARIS));
  }
  if (londres.grupo.visible && faseLlegadaParis(tLlegadaLondres).remolino > 0.5) {
    const w = aMundoLondres(PORTAL_LLEGADA_LONDRES.x, PORTAL_LLEGADA_LONDRES.z);
    abiertos.push(centro(w.x, w.z, SUELO_LONDRES));
  }
  if (londres.grupo.visible && faseApertura(tPortalNuevaYork).remolino > 0.5) {
    const w = aMundoLondres(PORTAL_NUEVA_YORK.x, PORTAL_NUEVA_YORK.z);
    abiertos.push(centro(w.x, w.z, CIMA_LONDRES));
  }
  if (nuevaYork.grupo.visible && faseLlegadaParis(tLlegadaNuevaYork).remolino > 0.5) {
    const w = aMundoNuevaYork(PORTAL_LLEGADA_NUEVA_YORK.x, PORTAL_LLEGADA_NUEVA_YORK.z);
    abiertos.push(centro(w.x, w.z, SUELO_NUEVA_YORK));
  }
  if (nuevaYork.grupo.visible && faseApertura(tPortalRoma).remolino > 0.5) {
    const w = aMundoNuevaYork(PORTAL_ROMA.x, PORTAL_ROMA.z);
    abiertos.push(centro(w.x, w.z, CIMA_NUEVA_YORK));
  }
  if (roma.grupo.visible && faseLlegadaParis(tLlegadaRoma).remolino > 0.5) {
    const w = aMundoRoma(PORTAL_LLEGADA_ROMA.x, PORTAL_LLEGADA_ROMA.z);
    abiertos.push(centro(w.x, w.z, SUELO_ROMA));
  }
  if (roma.grupo.visible && faseApertura(tPortalElCairo).remolino > 0.5) {
    const w = aMundoRoma(PORTAL_EL_CAIRO.x, PORTAL_EL_CAIRO.z);
    abiertos.push(centro(w.x, w.z, CIMA_ROMA));
  }
  if (elCairo.grupo.visible && faseLlegadaParis(tLlegadaElCairo).remolino > 0.5) {
    const w = aMundoElCairo(PORTAL_LLEGADA_EL_CAIRO.x, PORTAL_LLEGADA_EL_CAIRO.z);
    abiertos.push(centro(w.x, w.z, SUELO_EL_CAIRO));
  }
  if (elCairo.grupo.visible && faseApertura(tPortalTokio).remolino > 0.5) {
    const w = aMundoElCairo(PORTAL_TOKIO.x, PORTAL_TOKIO.z);
    abiertos.push(centro(w.x, w.z, CIMA_EL_CAIRO));
  }
  if (tokio.grupo.visible && faseLlegadaParis(tLlegadaTokio).remolino > 0.5) {
    const w = aMundoTokio(PORTAL_LLEGADA_TOKIO.x, PORTAL_LLEGADA_TOKIO.z);
    abiertos.push(centro(w.x, w.z, SUELO_TOKIO));
  }
  if (tokio.grupo.visible && faseApertura(tPortalRio).remolino > 0.5) {
    const w = aMundoTokio(PORTAL_RIO.x, PORTAL_RIO.z);
    abiertos.push(centro(w.x, w.z, CIMA_TOKIO));
  }
  if (rio.grupo.visible && faseLlegadaParis(tLlegadaRio).remolino > 0.5) {
    const w = aMundoRio(PORTAL_LLEGADA_RIO.x, PORTAL_LLEGADA_RIO.z);
    abiertos.push(centro(w.x, w.z, SUELO_RIO));
  }
  if (rio.grupo.visible && faseApertura(tPortalSidney).remolino > 0.5) {
    const w = aMundoRio(PORTAL_SIDNEY.x, PORTAL_SIDNEY.z);
    abiertos.push(centro(w.x, w.z, CIMA_RIO));
  }
  if (sidney.grupo.visible && faseLlegadaParis(tLlegadaSidney).remolino > 0.5) {
    const w = aMundoSidney(PORTAL_LLEGADA_SIDNEY.x, PORTAL_LLEGADA_SIDNEY.z);
    abiertos.push(centro(w.x, w.z, SUELO_SIDNEY));
  }
  if (sidney.grupo.visible && faseApertura(tPortalMarrakech).remolino > 0.5) {
    const w = aMundoSidney(PORTAL_MARRAKECH.x, PORTAL_MARRAKECH.z);
    abiertos.push(centro(w.x, w.z, CIMA_SIDNEY));
  }
  if (marrakech.grupo.visible && faseLlegadaParis(tLlegadaMarrakech).remolino > 0.5) {
    const w = aMundoMarrakech(PORTAL_LLEGADA_MARRAKECH.x, PORTAL_LLEGADA_MARRAKECH.z);
    abiertos.push(centro(w.x, w.z, SUELO_MARRAKECH));
  }
  if (marrakech.grupo.visible && faseApertura(tPortalMachuPicchu).remolino > 0.5) {
    const w = aMundoMarrakech(PORTAL_MACHU_PICCHU.x, PORTAL_MACHU_PICCHU.z);
    abiertos.push(centro(w.x, w.z, CIMA_MARRAKECH));
  }
  if (machuPicchu.grupo.visible && faseLlegadaParis(tLlegadaMachuPicchu).remolino > 0.5) {
    const w = aMundoMachuPicchu(PORTAL_LLEGADA_MACHU_PICCHU.x, PORTAL_LLEGADA_MACHU_PICCHU.z);
    abiertos.push(centro(w.x, w.z, SUELO_MACHU_PICCHU));
  }
  if (machuPicchu.grupo.visible && faseApertura(tPortalRusia).remolino > 0.5) {
    const w = aMundoMachuPicchu(PORTAL_RUSIA.x, PORTAL_RUSIA.z);
    abiertos.push(centro(w.x, w.z, CIMA_MACHU_PICCHU));
  }
  if (rusia.grupo.visible && faseLlegadaParis(tLlegadaRusia).remolino > 0.5) {
    const w = aMundoRusia(PORTAL_LLEGADA_RUSIA.x, PORTAL_LLEGADA_RUSIA.z);
    abiertos.push(centro(w.x, w.z, SUELO_RUSIA));
  }
  if (rusia.grupo.visible && faseApertura(tPortalGrecia).remolino > 0.5) {
    const w = aMundoRusia(PORTAL_GRECIA.x, PORTAL_GRECIA.z);
    abiertos.push(centro(w.x, w.z, CIMA_RUSIA));
  }
  if (grecia.grupo.visible && faseLlegadaParis(tLlegadaGrecia).remolino > 0.5) {
    const w = aMundoGrecia(PORTAL_LLEGADA_GRECIA.x, PORTAL_LLEGADA_GRECIA.z);
    abiertos.push(centro(w.x, w.z, SUELO_GRECIA));
  }
  if (grecia.grupo.visible && faseApertura(tPortalChina).remolino > 0.5) {
    const w = aMundoGrecia(PORTAL_CHINA.x, PORTAL_CHINA.z);
    abiertos.push(centro(w.x, w.z, CIMA_GRECIA));
  }
  if (china.grupo.visible && faseLlegadaParis(tLlegadaChina).remolino > 0.5) {
    const w = aMundoChina(PORTAL_LLEGADA_CHINA.x, PORTAL_LLEGADA_CHINA.z);
    abiertos.push(centro(w.x, w.z, SUELO_CHINA));
  }
  if (china.grupo.visible && faseApertura(tPortalIndia).remolino > 0.5) {
    const w = aMundoChina(PORTAL_INDIA.x, PORTAL_INDIA.z);
    abiertos.push(centro(w.x, w.z, CIMA_CHINA));
  }
  if (india.grupo.visible && faseLlegadaParis(tLlegadaIndia).remolino > 0.5) {
    const w = aMundoIndia(PORTAL_LLEGADA_INDIA.x, PORTAL_LLEGADA_INDIA.z);
    abiertos.push(centro(w.x, w.z, SUELO_INDIA));
  }
  if (india.grupo.visible && faseApertura(tPortalMexico).remolino > 0.5) {
    const w = aMundoIndia(PORTAL_MEXICO.x, PORTAL_MEXICO.z);
    abiertos.push(centro(w.x, w.z, CIMA_INDIA));
  }
  if (mexico.grupo.visible && faseLlegadaParis(tLlegadaMexico).remolino > 0.5) {
    const w = aMundoMexico(PORTAL_LLEGADA_MEXICO.x, PORTAL_LLEGADA_MEXICO.z);
    abiertos.push(centro(w.x, w.z, SUELO_MEXICO));
  }
  if (mexico.grupo.visible && faseApertura(tPortalCanada).remolino > 0.5) {
    const w = aMundoMexico(PORTAL_CANADA.x, PORTAL_CANADA.z);
    abiertos.push(centro(w.x, w.z, CIMA_MEXICO));
  }
  if (abiertos.length === 0) return;
  brillosPendientes += dt * 40;
  while (brillosPendientes >= 1) {
    brillosPendientes--;
    for (const c of abiertos) {
      const a = Math.random() * Math.PI * 2;
      const r = PORTAL.radio + 0.1;
      particulas.soltar('brillo', c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, c.z - 0.5);
    }
  }
}

/**
 * Da los 3 fragmentos de un tramo (la llave de su Portal) sin subir a por
 * ellos: `?portal=1` y `juego.cogerLlaves()`. Sin tramo, los de la ciudad
 * en la que se está (Madrid o París).
 */
function cogerLlaves(tramo = enMexico(jugador.escalador.x, jugador.escalador.z) ? INDICE_MEXICO : enIndia(jugador.escalador.x, jugador.escalador.z) ? INDICE_INDIA : enChina(jugador.escalador.x, jugador.escalador.z) ? INDICE_CHINA : enGrecia(jugador.escalador.x, jugador.escalador.z) ? INDICE_GRECIA : enRusia(jugador.escalador.x, jugador.escalador.z) ? INDICE_RUSIA : enMachuPicchu(jugador.escalador.x, jugador.escalador.z) ? INDICE_MACHU_PICCHU : enMarrakech(jugador.escalador.x, jugador.escalador.z) ? INDICE_MARRAKECH : enSidney(jugador.escalador.x, jugador.escalador.z) ? INDICE_SIDNEY : enRio(jugador.escalador.x, jugador.escalador.z) ? INDICE_RIO : enTokio(jugador.escalador.x, jugador.escalador.z) ? INDICE_TOKIO : enElCairo(jugador.escalador.x, jugador.escalador.z) ? INDICE_EL_CAIRO : enRoma(jugador.escalador.x, jugador.escalador.z) ? INDICE_ROMA : enNuevaYork(jugador.escalador.x, jugador.escalador.z) ? INDICE_NUEVA_YORK : enLondres(jugador.escalador.x, jugador.escalador.z) ? INDICE_LONDRES : enParis(jugador.escalador.x, jugador.escalador.z) ? INDICE_PARIS : INDICE_PUERTA) {
  for (let i = 0; i < LLAVES_PORTAL; i++) {
    const id = tramo * 10 + i;
    if (jugador.partida.recogidos.includes(id)) continue;
    jugador.partida.recogidos.push(id);
    fragmentos.ocultar(id);
  }
}

/** En la torre de la Puerta de Europa: de pie en el primer saliente desde `altura` o, desde 1100, en la azotea delante del Portal. */
function palauOPuerta(altura: number): { x: number; y: number; z: number } {
  const puerta = reglasMundo.puerta;
  if (altura >= CIMA_PUERTA) return { ...aMundoMadrid(PORTAL.x, Z_CARA + 8), y: CIMA_PUERTA };
  const s = puerta.salientes.find((x) => x.y >= altura) ?? puerta.salientes[puerta.salientes.length - 1]!;
  return { ...aMundoMadrid(s.u, Z_CARA - s.fondo / 2), y: s.y };
}

/** Lo que dura cada viaje entre etapas (s). */
function duracionViaje(t: Transicion): number {
  return t === 'avioneta' ? DURACION_VUELO : t === 'tren' ? DURACION_TREN : t === 'portal' || t === 'portalLondres' || t === 'portalNuevaYork' || t === 'portalRoma' || t === 'portalElCairo' || t === 'portalTokio' || t === 'portalRio' || t === 'portalSidney' || t === 'portalMarrakech' || t === 'portalMachuPicchu' || t === 'portalRusia' || t === 'portalGrecia' || t === 'portalChina' || t === 'portalIndia' || t === 'portalMexico' ? VIAJE_PORTAL.duracion : 0;
}

// 3 · La carrera (solo en una sala), por etapas: sala de espera, cuenta atrás, metas, marcador y viajes.
const carrera = sala && salaDeCarrera
  ? crearCarreraEnSala({
      sala,
      semilla,
      mundo: reglasMundo,
      pantallas,
      rivales,
      pantalla: crearPantallaCarrera(document.querySelector<HTMLElement>('#carrera')!, {
        alEmpezar: (conOrdenador, tipo) => carrera?.alEmpezar(conOrdenador, tipo),
        tipos: tiposDePartida(pantallas.length),
      }),
      alColocar: colocarEnEtapa,
      alEntrar: () => {
        menu.hidden = true;
      },
      alViajar: (t) => {
        if (t === 'avioneta') viaje.empezar();
        else if (t === 'tren') viajeTren.empezar();
        else if (t === 'portal') viajePortal.empezar();
        else if (t === 'portalLondres') viajeLondres.empezar();
        else if (t === 'portalNuevaYork') viajeNuevaYork.empezar();
        else if (t === 'portalRoma') viajeRoma.empezar();
        else if (t === 'portalElCairo') viajeElCairo.empezar();
        else if (t === 'portalTokio') viajeTokio.empezar();
        else if (t === 'portalRio') viajeRio.empezar();
        else if (t === 'portalSidney') viajeSidney.empezar();
        else if (t === 'portalMarrakech') viajeMarrakech.empezar();
        else if (t === 'portalMachuPicchu') viajeMachuPicchu.empezar();
        else if (t === 'portalRusia') viajeRusia.empezar();
        else if (t === 'portalGrecia') viajeGrecia.empezar();
        else if (t === 'portalChina') viajeChina.empezar();
        else if (t === 'portalIndia') viajeIndia.empezar();
        else if (t === 'portalMexico') viajeMexico.empezar();
      },
      duracionViaje,
      sonar: (sonido) => {
        audio.sonar(sonido);
        // Las partículas de la carrera van con sus sonidos: estrella, meta y final.
        const e = jugador.escalador;
        if (sonido === 'estrella') particulas.soltar('estrella', e.x, e.y + 1.6, e.z);
        else if (sonido === 'meta') confeti();
        else if (sonido === 'victoria' || sonido === 'finCarrera') confeti(true);
      },
      avisar: (texto) => hud.avisar(texto, 'bueno'),
      alReaccion: (id, cual) => {
        const quien = id === sala?.yo.id ? personaje.raiz : rivales.raizDe(id);
        if (quien) bocadillos.mostrar(quien, cual);
      },
      // Tras recargar la página (decisión 122): a la meta si ya había llegado; si no, a donde estaba.
      alVolver: ({ ronda, etapa, llegada }) => {
        const m = carrera?.pantallaActual().puntoDeMeta;
        const sitio = llegada !== null && m ? { x: m.x, y: m.y + 1, z: m.z } : sitioParaVolver(vueltaAlEntrar, ronda, etapa);
        if (llegada !== null) jugador.llegada = llegada;
        if (!sitio) return;
        Object.assign(jugador.escalador, { x: sitio.x, y: sitio.y, z: sitio.z, vx: 0, vy: 0, vz: 0, enSuelo: false });
        Object.assign(anterior, { x: sitio.x, y: sitio.y, z: sitio.z });
        jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, sitio.y);
      },
    })
  : null;

// En la carrera: C, mirar a los demás (ya en la meta); 1-4, reacciones (👏 😂 😱 🔥).
if (carrera) {
  // En el móvil, también con sus botones (👁 y las reacciones).
  controlesTactiles?.enCarrera(true);
  entrada.alPulsar('KeyC', () => carrera.mirarSiguiente(jugador));
  REACCIONES.forEach((_, i) => entrada.alPulsar(`Digit${i + 1}`, () => carrera.reaccionar(i)));
}

// En La Expedición en grupo, solo las reacciones (los demás se ven jugando a tu lado).
if (grupo) {
  controlesTactiles?.enCarrera(true, false);
  REACCIONES.forEach((_, i) => entrada.alPulsar(`Digit${i + 1}`, () => grupo.reaccionar(i)));
  menu.hidden = true;
}

/** A quién sigue la cámara: el rival que se está mirando (el espectador) o nadie (null: a mí). */
function focoDeCamara(): { x: number; y: number; z: number } | null {
  const m = carrera?.mirandoA(jugador);
  return m ? (rivales.raizDe(m.id)?.position ?? null) : null;
}

// 4 · Menú de pausa (P). Solo: para el juego. Carrera: el juego sigue (los
//     demás siguen subiendo), pero tu escalador se queda quieto.
const pausa = crearMenuPausa(document.querySelector<HTMLElement>('#pausa')!, {
  enCarrera: sala !== null,
  enGrupo: grupo !== null,
  tactil,
  pantallaCompleta,
  alTerminar: sala || expedicion ? undefined : terminarPartida,
  // Jugando solo, el botón «☰ Menú (P)» en la pantalla (decisión 125); en la carrera está «Salir de la sala» y en el móvil, ⏸.
  botonEnPantalla: !salaDeCarrera && !tactil,
  // En solo la pausa baja el volumen; en carrera el juego sigue y suena igual.
  alAbrir: () => sala === null && audio.pausar(true),
  alCerrar: () => audio.pausar(false),
  async alSalir() {
    olvidarVuelta(); // a propósito: al volver, ya no se es el mismo (decisión 122)
    try {
      await sala?.salir();
    } finally {
      location.href = location.pathname; // sin parámetros: vuelve el menú de inicio
    }
  },
});

/** Dónde está el lobo, para los demás del grupo (decisión 135). */
function loboParaLaRed(): LoboRed {
  const l = companero.cuerpo;
  const s = companero.salto;
  return { x: l.x, y: l.y, z: l.z, orientacion: l.orientacion, estado: companero.estado, salto: s ? Math.min(s.t / s.dura, 1) : 0 };
}
/**
 * Pinta el lobo que va con otro: donde dice quien lo lleva. Su dibujo saca la rapidez (y el paso de las patas) de lo
 * que ha andado en un paso de 1/60 s, así que se le pone de dónde viene.
 */
function pintarLoboDeOtro(dt: number): boolean {
  const quien = grupo && !grupo.loboConmigo() ? grupo.duenoDelLobo() : null;
  const l = quien ? rivales.loboDe(quien) : null;
  if (!l) return false;
  const c = loboDeOtro;
  const pasos = Math.max(dt * 60, 0.01);
  const lejos = Math.hypot(l.x - c.cuerpo.x, l.y - c.cuerpo.y, l.z - c.cuerpo.z) > 6;
  c.antes = lejos ? { x: l.x, y: l.y, z: l.z } : { x: l.x - (l.x - c.cuerpo.x) / pasos, y: l.y, z: l.z - (l.z - c.cuerpo.z) / pasos };
  Object.assign(c.cuerpo, { x: l.x, y: l.y, z: l.z, orientacion: l.orientacion });
  c.estado = l.estado;
  c.salto = l.estado === 'salta' ? { desde: c.antes, hasta: c.antes, t: l.salto, dura: 1, alto: 0 } : null;
  if (quien) loboVista.vestir(rivales.prendaLoboDe(quien));
  loboVista.pintar(c, 1, dt);
  return true;
}

/** Corría solo en el paso anterior (para avisar al empezar). */
let corriendoAntes = false;
/** ¿Pisaba el suelo de la pantalla al despegar? (correr solo, solo por el suelo: decisión 068) */
let sueloParaCorrer = true;
/** Fin de la partida (solo) con récord nuevo: suena «record» en vez de «derrota». */
let recordEnEstePaso = false;
/** Segundos hasta que pueda volver a oírse un águila que pasa cerca (que no chille sin parar). */
let esperaGraznido = 0;
/** Lo mismo con el chillido de un murciélago que pasa rozando y el rugido de un oso que te persigue (decisión 057). */
let esperaChillido = 0;
let esperaRugido = 0;

/** Un golpe o una caída: la cámara tiembla, más cuanto más daño (decisión 105), si no se ha quitado en Ajustes. */
function temblarCamara(danio: number) {
  if (ajustes().temblor) camara.temblar(traumaDeDanio(danio));
}

/** Lo que se ve y se oye reacciona a las jugadas de las reglas. */
function atender(j: Jugada) {
  switch (j.tipo) {
    case 'fragmento': {
      fragmentos.ocultar(j.id);
      const f = peligros.fragmentos.find((x) => x.id === j.id);
      if (f) particulas.soltar('destello', f.x, f.y, f.z);
      hud.avisar(t('fragmento', { n: j.enTramo, total: REGLAS.fragmentosPorTramo }), 'bueno');
      break;
    }
    case 'vidaExtra':
      particulas.soltar('vida', jugador.escalador.x, jugador.escalador.y + 1, jugador.escalador.z);
      hud.avisar(j.cantidad > 0 ? t('masVida', { n: j.cantidad }) : t('vidaAlMaximo'), 'bueno');
      break;
    case 'golpe':
      {
        // En Valencia, los murciélagos son rat penats (como en el 2D).
        const enValenciaAhora = enValencia(jugador.escalador.x, jugador.escalador.z);
        const nombre = { murcielago: enValenciaAhora ? t('ratPenat') : t('murcielago'), aguila: t('aguila'), oso: t('oso'), gallo: t('gallo'), cuervo: t('cuervo'), rata: t('rata'), gato: t('gato'), camello: t('camello'), canguro: t('canguro'), mono: t('mono'), llama: t('llama'), zorro: t('zorro'), buho: t('buho'), panda: t('panda'), pavo: t('pavo'), jaguar: t('jaguar'), grulla: t('grulla'), tucan: t('tucan'), halconGigante: t('halconGigante'), grullaGigante: t('grullaGigante'), tucanGigante: t('tucanGigante'), canguroGigante: t('canguroGigante'), monoGigante: t('monoGigante'), condorGigante: t('condorGigante'), tigreGigante: t('tigreGigante'), minotauroGigante: t('minotauroGigante'), dragonGigante: t('dragonGigante'), cobraGigante: t('cobraGigante'), alebrijeGigante: t('alebrijeGigante') }[j.animal];
        hud.avisar(t('golpe', { animal: nombre, danio: j.danio }), 'malo');
        // El que te perseguía se aparta (vuelve a su recta) y tarda en volver a por ti.
        if (j.animal === 'rata' || j.animal === 'gato' || j.animal === 'camello' || j.animal === 'canguro' || j.animal === 'mono' || j.animal === 'llama' || j.animal === 'zorro' || j.animal === 'panda' || j.animal === 'jaguar') golpeoAcecho(acecho, ACECHO[j.animal].espera);
        particulas.soltar('chispa', jugador.escalador.x, jugador.escalador.y + REGLAS.centroCuerpo, jugador.escalador.z);
      }
      hud.destello();
      temblarCamara(j.danio);
      break;
    case 'rescateCaida': {
      grupo?.gastarRescate();
      // El lobo te rescata (decisión 113): llega corriendo a tu lado y no quita vida.
      const e = jugador.escalador;
      hud.avisar(t('loboRescata', { metros: Math.round(j.metros) }), 'bueno');
      particulas.soltar('polvo', e.x, e.y + 0.05, e.z, 24, colorPolvo(e.x, e.y, e.z));
      if (conLobo()) {
        const s = sitioDetras(e, suelo);
        Object.assign(companero.cuerpo, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, enSuelo: true });
        companero.salto = null;
        particulas.soltar('polvo', s.x, s.y + 0.05, s.z, 10, colorPolvo(s.x, s.y, s.z));
      }
      temblarCamara(8);
      break;
    }
    case 'caida':
      hud.avisar(t('caida', { metros: Math.round(j.metros), danio: j.danio }), 'malo');
      particulas.soltar('polvo', jugador.escalador.x, jugador.escalador.y + 0.05, jugador.escalador.z, 40, colorPolvo(jugador.escalador.x, jugador.escalador.y, jugador.escalador.z));
      hud.destello();
      temblarCamara(j.danio);
      break;
    case 'fin': {
      // En la carrera no se acaba: se reaparece (lo lleva pasoCorredor).
      if (carrera) break;
      jugador.reaparecerEn = 0;
      // En La Expedición, sin vida se vuelve al principio de la ciudad (decisión 110), sin ranking ni récord.
      if (expedicion) {
        historia.contar(t('expCapitulo', { n: capitulo + 1, ciudad: nombreEscenario(capitulo) }), t('expSinVida', { ciudad: nombreEscenario(capitulo) }));
        const esta = jugador;
        setTimeout(() => {
          if (jugador !== esta) return;
          empezarEnCapitulo(capitulo);
          reiniciar();
          separarDelGrupo();
        }, CONFIG.expedicion.esperaSinVida * 1000);
        break;
      }
      pausa.bloquear(true);
      const p = jugador.partida;
      const recordNuevo = guardarRecord(p.alturaMaxima);
      recordEnEstePaso = recordNuevo;
      fin.mostrar({ altura: p.alturaMaxima, fragmentos: p.recogidos.length, segundos: p.tiempo, record: leerRecord(), recordNuevo, ranking: rankingDePartida() });
      break;
    }
  }
}

const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };
const CC = CONFIG.camara;
let fotogramasPintados = 0;
const pintado = { x: 0, y: 0, z: 0 };
/**
 * El rodaje del tráiler (decisión 139): una cámara libre y unas manos para el escalador. Los pone
 * `herramientas/trailer.mjs` con `juego.rodar(…)`, solo con `npm run dev`; en el juego publicado, siempre null.
 */
let rodaje: Rodaje | null = null;

/** La caída lenta (decisión 127): solo jugando solo o en La Expedición (en la carrera recogen los puntos de control). */
const conCaidaLenta = () => carrera === null && ajustes().caidaLenta;

const bucle = crearBucle({
  alPerderTiempo(perdido) {
    carrera?.recuperarTiempo(perdido);
  },
  actualizar(paso) {
    const m = entrada.leer(); // se lee siempre: lo pulsado en la pausa no se guarda para luego
    if (!sala && pausa.abierto()) {
      // En pausa no avanza nada; «anterior» = ahora para que no tiemble al pintar.
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      return;
    }
    // En la avioneta: el escalador no se mueve y la partida no avanza (el
    // contador de altura se queda quieto). Espacio o Enter saltan la escena.
    if (viaje.volando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viaje.saltar();
      if (viaje.paso(paso)) bajarEnValencia();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Lo mismo en el tren.
    if (viajeTren.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeTren.saltar();
      if (viajeTren.paso(paso)) bajarEnMadrid();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el Portal: a mitad de la escena (tapado por el túnel), se pasa a París.
    if (viajePortal.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajePortal.saltar();
      if (viajePortal.paso(paso).cambio) llegarAParis();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el de la Torre Eiffel: a mitad de la escena, se pasa a Londres (decisión 065).
    if (viajeLondres.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeLondres.saltar();
      if (viajeLondres.paso(paso).cambio) llegarALondres();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el de The Shard: a mitad de la escena, se pasa a Nueva York (decisión 073).
    if (viajeNuevaYork.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeNuevaYork.saltar();
      if (viajeNuevaYork.paso(paso).cambio) llegarANuevaYork();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el del Empire State: a mitad de la escena, se pasa a Roma (decisión 077).
    if (viajeRoma.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeRoma.saltar();
      if (viajeRoma.paso(paso).cambio) llegarARoma();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el del Coliseo: a mitad de la escena, se pasa a El Cairo (decisión 079).
    if (viajeElCairo.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeElCairo.saltar();
      if (viajeElCairo.paso(paso).cambio) llegarAElCairo();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el de la Gran Pirámide: a mitad de la escena, se pasa a Tokio (decisión 128).
    if (viajeTokio.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeTokio.saltar();
      if (viajeTokio.paso(paso).cambio) llegarATokio();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el de la pagoda: a mitad de la escena, se pasa a Río (decisión 130).
    if (viajeRio.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeRio.saltar();
      if (viajeRio.paso(paso).cambio) llegarARio();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el del Corcovado: a mitad de la escena, se pasa a Sídney (decisión 140).
    if (viajeSidney.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeSidney.saltar();
      if (viajeSidney.paso(paso).cambio) llegarASidney();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el de la Ópera: a mitad de la escena, se pasa a Marrakech (decisión 144).
    if (viajeMarrakech.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeMarrakech.saltar();
      if (viajeMarrakech.paso(paso).cambio) llegarAMarrakech();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el de la Koutoubia: a mitad de la escena, se pasa a Machu Picchu (decisión 145).
    if (viajeMachuPicchu.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeMachuPicchu.saltar();
      if (viajeMachuPicchu.paso(paso).cambio) llegarAMachuPicchu();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el de el Partenón: a mitad de la escena, se pasa a China (decisión 151).
    if (viajeChina.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeChina.saltar();
      if (viajeChina.paso(paso).cambio) llegarAChina();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el de la Gran Muralla: a mitad de la escena, se pasa a la India (decisión 152).
    if (viajeIndia.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeIndia.saltar();
      if (viajeIndia.paso(paso).cambio) llegarAIndia();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el del Palacio de los Vientos: a mitad de la escena, se pasa a México (decisión 153).
    if (viajeMexico.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeMexico.saltar();
      if (viajeMexico.paso(paso).cambio) llegarAMexico();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el de San Basilio: a mitad de la escena, se pasa a Grecia (decisión 150).
    if (viajeGrecia.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeGrecia.saltar();
      if (viajeGrecia.paso(paso).cambio) llegarAGrecia();
      carrera?.antesDelPaso(paso);
      return;
    }
    // Y por el del Huayna Picchu: a mitad de la escena, se pasa a Rusia (decisión 146).
    if (viajeRusia.viajando()) {
      entrada.pararCorrer();
      Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
      if (m.saltar) viajeRusia.saltar();
      if (viajeRusia.paso(paso).cambio) llegarARusia();
      carrera?.antesDelPaso(paso);
      return;
    }
    if (tLlegadaParis >= 0) tLlegadaParis += paso;
    if (tLlegadaRoma >= 0) tLlegadaRoma += paso;
    if (tLlegadaElCairo >= 0) tLlegadaElCairo += paso;
    if (tLlegadaTokio >= 0) tLlegadaTokio += paso;
    if (tLlegadaRio >= 0) tLlegadaRio += paso;
    if (tLlegadaSidney >= 0) tLlegadaSidney += paso;
    if (tLlegadaMarrakech >= 0) tLlegadaMarrakech += paso;
    if (tLlegadaMachuPicchu >= 0) tLlegadaMachuPicchu += paso;
    if (tLlegadaGrecia >= 0) tLlegadaGrecia += paso;
    if (tLlegadaChina >= 0) tLlegadaChina += paso;
    if (tLlegadaIndia >= 0) tLlegadaIndia += paso;
    if (tLlegadaMexico >= 0) tLlegadaMexico += paso;
    if (tLlegadaRusia >= 0) tLlegadaRusia += paso;
    if (tLlegadaLondres >= 0) tLlegadaLondres += paso;
    if (tLlegadaNuevaYork >= 0) tLlegadaNuevaYork += paso;
    // La sensibilidad de los ajustes (ratón y dedo) y, si se pide, el eje vertical al revés (decisión 076).
    const { sensibilidad, invertirY } = ajustes();
    camara.girar(
      -m.ratonX * CC.sensibilidadRaton * sensibilidad - m.girarX * CC.velocidadGiro * paso,
      (invertirY ? -1 : 1) * (m.ratonY * CC.sensibilidadRaton * sensibilidad + m.girarY * CC.velocidadGiro * paso),
    );
    const e0 = jugador.escalador;
    const enCiudad = lugarEn(e0.x, e0.z) !== 'montana';
    // La cámara va con el escalador o, mirando a los demás, con a quien mira.
    const f = focoDeCamara() ?? e0;
    const fEnCiudad = lugarEn(f.x, f.z) !== 'montana';
    const afuera = fuera(f.x, f.z, f.y);
    // Con el paracaídas abierto, la cámara vuelve sola detrás de él (algo desde arriba: se ve adónde va).
    const planeando = f === e0 && e0.paracaidas === 'abierto';
    const giroIdeal = planeando ? e0.orientacion + Math.PI : fEnCiudad ? giroEnCiudad(f.x, f.z) : afuera ? giroFuera : undefined;
    const inclinacionIdeal = planeando ? CC.inclinacionParacaidas : enTrinchera(f.x, f.z, f.y) ? CC.inclinacionTrinchera : fEnCiudad || afuera ? CC.inclinacionFuera : undefined;
    // Trepando, vuelve sola detrás aunque se haya girado a mano (decisión 102).
    const trepando = f === e0 && !sueloParaCorrer && trepandoParaCamara(e0.x, e0.y, e0.z);
    // En la caída lenta, desde más arriba: se ven los salientes de debajo (decisión 127).
    const despacio = f === e0 && conCaidaLenta() && enCaidaGrande(e0);
    camara.recolocar(f.x, f.z, paso, giroIdeal, despacio ? CC.inclinacionCaidaLenta : inclinacionIdeal, planeando || trepando);
    if (despacio && !caidaLentaAvisada) {
      caidaLentaAvisada = true;
      hud.avisar(t('caidaLenta'), 'info');
    }
    anterior.x = e0.x;
    anterior.y = e0.y;
    anterior.z = e0.z;

    carrera?.antesDelPaso(paso);
    // Quieto en la espera y la cuenta atrás de la carrera, y con la partida
    // acabada en solo (pero sigue cayendo si estaba en el aire).
    const quieto = carrera ? !carrera.sePuedeMover() || pausa.abierto() : jugador.partida.terminada || (grupo !== null && pausa.abierto());
    // Quieto, tampoco se corre solo (al poder moverse otra vez no sale corriendo).
    if (quieto) entrada.pararCorrer();
    // Y solo por el suelo de la pantalla, no trepando (decisión 068): al pisar un saliente, se para.
    const yoCorre = jugador.escalador;
    sueloParaCorrer = sePuedeCorrer(yoCorre.enSuelo, yoCorre.y, tramoEnAltura(yoCorre.y, lugarEn(yoCorre.x, yoCorre.z)), sueloParaCorrer);
    entrada.permitirCorrer(sueloParaCorrer);
    // Si iba corriendo y se acaba de parar, este paso ya no tira hacia delante.
    const corre = m.correrSolo && sueloParaCorrer;
    const mover = m.correrSolo && !corre ? { moverX: 0, moverY: 0 } : { moverX: m.moverX, moverY: m.moverY };
    if (corre && !corriendoAntes && !quieto) hud.avisar(t('corriendo'), 'info');
    corriendoAntes = corre && !quieto;
    // La cuerda y los piolets (decisión 143), los que se lleven puestos y solo en La Expedición.
    equipo.tieneCuerda = expedicion !== null && cartera().puesto.cuerda !== undefined;
    equipo.tienePiolets = expedicion !== null && cartera().puesto.piolets !== undefined;
    const ordenes = quieto
      ? // En la pausa del grupo, sigue agarrado a los piolets.
        { ...QUIETO, giroCamara: camara.giro, escalar: equipo.piolets !== null }
      : (rodaje?.manos?.(jugador.escalador, paso) ?? { ...mover, saltar: m.saltar, escalar: m.escalar, giroCamara: camara.giro, correrSolo: corre, caidaLenta: conCaidaLenta() });
    const tiempo = carrera ? carrera.estado.tiempo : jugador.partida.tiempo;
    // En Valencia no hay viento de montaña ni crampones (sin la ladera).
    // En la carrera, con las reglas de la etapa (su meta y sus puntos de control, con rescate).
    const pantallaJugador = carrera ? carrera.pantallaActual() : pantallas[0]!;
    // El acecho (decisión 112): los animales del suelo que te ven salen a por ti; su desvío solo cuenta para ti.
    // Los jaguares (decisión 153): el que te acecha se queda clavado si lo tienes delante (hacia donde miras con la cámara).
    const antesAnimales = animalesAcecho(tiempo - paso);
    const acechaba = cazadorAcecho(acecho, antesAnimales);
    jaguarQuieto = acechaba && esJaguar(acechaba.id) && loMiras(jugador.escalador, camara.giro, acechaba) ? acechaba.id : null;
    const animales = animalesAcecho(tiempo);
    pasoAcecho(acecho, animales, jugador.escalador, paso, puedeIrAnimal);
    {
      // Avisa al empezar, y solo si viene por donde no miras: que dé tiempo a girarse.
      const cazador = cazadorAcecho(acecho, animales);
      const jaguar = cazador && esJaguar(cazador.id) ? cazador : null;
      if (!jaguar) jaguarAvisado = null;
      else if (jaguarAvisado !== jaguar.id && !loMiras(jugador.escalador, camara.giro, jaguar)) {
        jaguarAvisado = jaguar.id;
        audio.sonar('jaguar', 0.7);
        if (tiempo >= otroAvisoJaguar) {
          hud.avisar(t('jaguarAcecha'), 'malo', true);
          otroAvisoJaguar = tiempo + 25;
        }
      }
    }
    // La llama que te persigue amaga y escupe (decisión 145): recto hacia ti; si te apartas a tiempo, no te da.
    {
      const cazadora = cazadorAcecho(acecho, animales);
      const libre = !jugador.partida.terminada && jugador.reaparecerEn === 0;
      const pe = pasoEscupitajo(escupitajo, cazadora && esLlama(cazadora.id) ? cazadora : null, libre ? jugador.escalador : null, paso);
      if (pe.amaga) hud.avisar(t('llamaEscupe'), 'malo', true);
      if (pe.escupe) audio.sonar('escupitajo');
      if (pe.acierta) {
        const golpes = golpeDeAnimal(jugador.partida, LLAMAS.escupe.danio, 'llama');
        for (const j of golpes) atender(j);
        if (carrera && golpes.some((j) => j.tipo === 'fin')) jugador.reaparecerEn = CARRERA.reaparicion;
      }
    }
    // El zorro que te persigue se agacha y salta en arco (decisión 146): hacia donde estabas; si te apartas a tiempo, cae en vacío.
    {
      const cazador = cazadorAcecho(acecho, animales);
      const libre = !jugador.partida.terminada && jugador.reaparecerEn === 0;
      const ps = pasoSalto(salto, cazador && esZorro(cazador.id) ? cazador : null, libre ? jugador.escalador : null, paso, puedeIrAnimal);
      if (ps.agacha) hud.avisar(t('zorroSalta'), 'malo', true);
      if (ps.salta) audio.sonar('brinco');
      if (ps.queda) {
        // Se queda donde ha caído: su desvío, desde donde estaría en su recta.
        const z = peligros.zorros.find((c) => c.id === ps.queda!.id);
        if (z) {
          const p = posicionZorro(z, tiempo);
          acecho.desvios.set(z.id, { dx: ps.queda.x - p.x, dz: ps.queda.z - p.z, rumbo: Math.atan2(salto.x1 - salto.x0, salto.z1 - salto.z0) });
        }
      }
      if (ps.acierta) {
        const golpes = golpeDeAnimal(jugador.partida, ZORROS.danio, 'zorro');
        for (const j of golpes) atender(j);
        if (carrera && golpes.some((j) => j.tipo === 'fin')) jugador.reaparecerEn = CARRERA.reaparicion;
      }
    }
    // El panda que te persigue se hace una bola y rueda (decisión 151): recto hacia donde estabas y más allá; se esquiva de lado o saltándolo.
    {
      const cazador = cazadorAcecho(acecho, animales);
      const libre = !jugador.partida.terminada && jugador.reaparecerEn === 0;
      const pr = pasoRodar(rodar, cazador && esPanda(cazador.id) ? cazador : null, libre ? jugador.escalador : null, paso, puedeIrAnimal);
      if (pr.avisa) hud.avisar(t('pandaRueda'), 'malo', true);
      if (pr.rueda) audio.sonar('rueda');
      if (pr.queda) {
        // Se queda donde se ha parado: su desvío, desde donde estaría en su recta.
        const q = peligros.pandas.find((c) => c.id === pr.queda!.id);
        if (q) {
          const p = posicionPanda(q, tiempo);
          acecho.desvios.set(q.id, { dx: pr.queda.x - p.x, dz: pr.queda.z - p.z, rumbo: Math.atan2(rodar.x1 - rodar.x0, rodar.z1 - rodar.z0) });
        }
      }
      if (pr.acierta) {
        const golpes = golpeDeAnimal(jugador.partida, PANDAS.danio, 'panda');
        for (const j of golpes) atender(j);
        if (carrera && golpes.some((j) => j.tipo === 'fin')) jugador.reaparecerEn = CARRERA.reaparicion;
      }
    }
    // Los búhos de Grecia (decisión 150): ulula, gira la cabeza y se lanza hacia donde estabas; con el Minotauro detrás, ninguno.
    if (enGrecia(jugador.escalador.x, jugador.escalador.z)) {
      const libre = !jugador.partida.terminada && jugador.reaparecerEn === 0 && !dureza.grande.tramo;
      const pb = pasoPicado(picado, peligros.buhos, aireBuhos, libre ? jugador.escalador : null, paso);
      if (pb.avisa) {
        hud.avisar(t('buhoPica'), 'malo', true);
        audio.sonar('buho', 0.9);
      }
      if (pb.pica) audio.sonar('picado');
      if (pb.acierta) {
        const golpes = golpeDeAnimal(jugador.partida, BUHOS.danio, 'buho');
        for (const j of golpes) atender(j);
        if (carrera && golpes.some((j) => j.tipo === 'fin')) jugador.reaparecerEn = CARRERA.reaparicion;
      }
    }
    // Los pavos reales de la India (decisión 152): grita, abre la cola y se lanza en un vuelo corto; con la cobra detrás, ninguno.
    if (enIndia(jugador.escalador.x, jugador.escalador.z)) {
      const libre = !jugador.partida.terminada && jugador.reaparecerEn === 0 && !dureza.grande.tramo;
      const pb = pasoPicado(picado, peligros.pavos, airePavos, libre ? jugador.escalador : null, paso, EN_LA_INDIA);
      if (pb.avisa) {
        hud.avisar(t('pavoAbre'), 'malo', true);
        audio.sonar('pavo', 0.9);
      }
      if (pb.pica) audio.sonar('picado');
      if (pb.acierta) {
        const golpes = golpeDeAnimal(jugador.partida, PAVOS.danio, 'pavo');
        for (const j of golpes) atender(j);
        if (carrera && golpes.some((j) => j.tipo === 'fin')) jugador.reaparecerEn = CARRERA.reaparicion;
      }
    }
    // El viento del Hawa Mahal y de la pirámide de Kukulcán (decisiones 152 y 153): el aviso suena y se ve un segundo antes de que empuje.
    racha = jugador.partida.terminada || jugador.reaparecerEn > 0 ? null : rachaDe(dureza, jugador.escalador, jugador.partida.tiempo, paso);
    if (racha?.empieza) audio.sonar('racha', 0.8);
    if (racha && !avisoViento) {
      avisoViento = true;
      hud.avisar(t('vientoZona'), 'info', true);
    }
    olvidarHuidas(espantadas, jugador.partida.tiempo);
    const zorroEnElAire = salto.fase === 'vuela' ? salto.zorro : null;
    const pandaRodando = rodar.fase === 'rueda' ? rodar.panda : null;
    const peligrosJugador = acecho.desvios.size > 0 || espantadas.size > 0 || zorroEnElAire !== null || pandaRodando !== null || jaguarQuieto !== null ? { ...peligros, desvios: acecho.desvios, espantadas, zorroEnElAire, pandaRodando, jaguarQuieto } : peligros;
    const r = pasoCorredor(jugador, ordenes, pantallaJugador, suelo, peligrosJugador, tiempo, paso, { limite: limiteConPortales, ladera: enCiudad ? undefined : ladera, rescate: carrera !== null, osos: manada, dureza, equipo: expedicion ? equipo : undefined });
    avisosDelEquipo(r);
    // Los bloques que se caen y el animal grande (decisión 141).
    for (const b of r.bloques?.tiemblan ?? []) {
      particulas.soltar('polvo', (b.x0 + b.x1) / 2, b.y - b.grosor, b.z0 + 0.4, 8, colorPolvo(b.x0, b.y, b.z0));
      if (!avisoBloque) hud.avisar(t('bloqueTiembla'), 'malo', true);
      avisoBloque = true;
    }
    for (const b of r.bloques?.caen ?? []) particulas.soltar('polvo', (b.x0 + b.x1) / 2, b.y - 0.3, (b.z0 + b.z1) / 2, 26, colorPolvo(b.x0, b.y, b.z0));
    for (const b of r.bloques?.vuelven ?? []) particulas.soltar('polvo', (b.x0 + b.x1) / 2, b.y + 0.05, (b.z0 + b.z1) / 2, 8, colorPolvo(b.x0, b.y, b.z0));
    const grande = dureza.grande.tramo;
    if (grande && r.grande?.aparece) hud.avisar(t('grandeAparece', { animal: t(grande.especie) }), 'malo', true);
    if (grande && r.grande?.aSalvo) hud.avisar(t('grandeASalvo'), 'bueno');
    if (grande && r.grande?.tePierde) hud.avisar(t('grandePierde', { animal: t(grande.especie) }), 'info');
    if (r.osoCaza && !avisoOso) {
      avisoOso = true;
      hud.avisar(t('osoTePersigue'), 'malo');
    }
    // Le recoge el punto de control (el aviso grande lo pone la pantalla de la carrera).
    if (r.rescatado) audio.sonar('reaparecer');
    if (r.sucesos.aterrizaje > 0.5) personaje.aterrizar(r.sucesos.aterrizaje / 6);
    {
      const e = jugador.escalador;
      if (r.sucesos.aterrizaje > 0.8) particulas.soltar('polvo', e.x, e.y + 0.05, e.z, Math.round(8 + Math.min(r.sucesos.aterrizaje * 2, 18)), colorPolvo(e.x, e.y, e.z));
      if (r.sucesos.agarre) particulas.soltar('agarre', e.x + Math.sin(e.orientacion) * 0.4, e.y + 1.6, e.z + Math.cos(e.orientacion) * 0.4, undefined, colorPolvo(e.x, e.y, e.z));
    }
    if (r.reaparecio) Object.assign(anterior, { x: jugador.escalador.x, y: jugador.escalador.y, z: jugador.escalador.z });
    recordEnEstePaso = false;
    for (const j of r.jugadas) atender(j);
    // Las monedas (decisión 109): se cogen al pasar cerca, en todos los modos, y van a la cartera.
    {
      const e = jugador.escalador;
      const nuevas = cogerMonedas(monedasTorre, monedasCogidas, { x: e.x, y: e.y + REGLAS.centroCuerpo, z: e.z });
      if (nuevas.length > 0) {
        guardarCartera(sumarMonedas(cartera(), nuevas.length));
        for (const m of nuevas) {
          monedas.ocultar(m.id);
          particulas.soltar('estrella', m.x, m.y, m.z, 10);
        }
        audio.sonar('moneda');
      }
      // Y los cofres (decisión 142): todas sus monedas de golpe.
      for (const k of cogerCofres(cofresTorre, cofresCogidos, e)) {
        guardarCartera(sumarMonedas(cartera(), k.monedas));
        cofres.pintar(cofresCogidos);
        particulas.soltar('estrella', k.x, k.y + 0.8, k.z, 40);
        hud.avisar(t('cofre', { n: k.monedas }), 'bueno');
        audio.sonar('cofre');
      }
    }
    pasoExpedicion(paso);
    const toques = sonidosDelPaso(oido, r, jugador.escalador, paso);
    audio.sonarTodos(recordEnEstePaso ? toques.map((t) => (t.sonido === 'derrota' ? { ...t, sonido: 'record' as const } : t)) : toques);
    carrera?.despuesDelPaso(paso, jugador, r);

    // El lobo compañero, detrás de ti; si huele un fragmento que no has cogido, aúlla.
    if (conLobo()) {
      const quedan = peligros.fragmentos.filter((f) => !jugador.partida.recogidos.includes(f.id));
      const lobo = pasoCompanero(companero, jugador.escalador, suelo, limiteConPortales, paso, quedan);
      const l = companero.cuerpo;
      if (lobo.huele !== undefined) {
        audio.sonar('aullido', 0.7);
        hud.avisar(t('loboHuele'), 'info');
      }
      if (lobo.aparece) {
        audio.sonar('ladrido', 0.6);
        particulas.soltar('polvo', l.x, l.y + 0.05, l.z, 10, colorPolvo(l.x, l.y, l.z));
      }
      if (lobo.aterriza) particulas.soltar('polvo', l.x, l.y + 0.05, l.z, 6, colorPolvo(l.x, l.y, l.z));
      // Te ha llevado a la pieza (La Expedición): escarba y lo dice.
      if (lobo.enLaGuia) {
        audio.sonar('aullido', 0.7);
        particulas.soltar('polvo', l.x, l.y + 0.05, l.z, 10, colorPolvo(l.x, l.y, l.z));
        historia.contar(t('expLoboTitulo'), t('expLoboAqui'));
      }
      // Nivel 2 (decisión 113): si un animal se te echa encima y el lobo está cerca, se lanza ladrando y lo espanta.
      const pod = poderes();
      recargaLobo = Math.max(recargaLobo - paso, 0);
      if (pod?.ahuyenta && recargaLobo === 0) {
        const yo = jugador.escalador;
        const cazador = cazadorAcecho(acecho, animalesAcecho(jugador.partida.tiempo));
        const oso = osoCazandoCerca(manada, yo, PODERES_LOBO.amenaza);
        const dRival = (p: { x: number; z: number } | null) => (p ? Math.hypot(p.x - yo.x, p.z - yo.z) : Infinity);
        const amenaza = dRival(oso) < dRival(cazador) ? oso : cazador;
        if (amenaza && tocaAhuyentar(pod, recargaLobo, l, yo, amenaza)) {
          abalanzarse(companero, amenaza, suelo, limiteConPortales);
          audio.sonar('ladrido', 0.8);
          particulas.soltar('polvo', amenaza.x, yo.y + 0.05, amenaza.z, 12, colorPolvo(amenaza.x, yo.y, amenaza.z));
          let nombre = t('oso');
          if (amenaza === oso) ahuyentarOso(oso, PODERES_LOBO.retiradaOso);
          else {
            ahuyentarAcecho(acecho, PODERES_LOBO.esperaEspantado);
            const m = cazador!.manera;
            nombre = esLlama(cazador!.id) ? t('llama') : esZorro(cazador!.id) ? t('zorro') : esPanda(cazador!.id) ? t('panda') : esJaguar(cazador!.id) ? t('jaguar') : m === ACECHO.rata ? t('rata') : m === ACECHO.gato ? t('gato') : m === ACECHO.camello ? t('camello') : m === ACECHO.canguro ? t('canguro') : t('mono');
          }
          hud.avisar(t('loboAhuyenta', { animal: nombre }), 'bueno');
          recargaLobo = pod.recarga;
        }
        // Las aves (decisión 118): si una se te echa encima, el lobo aúlla y huyen todas las de alrededor.
        const centro = { x: yo.x, y: yo.y + REGLAS.centroCuerpo, z: yo.z };
        const ave = recargaLobo === 0 ? (avesCerca(peligros, jugador.partida.tiempo, centro, PODERES_LOBO.amenaza)[0] ?? null) : null;
        if (ave && tocaAhuyentar(pod, recargaLobo, l, yo, ave)) {
          const huyen = avesCerca({ ...peligros, espantadas }, jugador.partida.tiempo, centro, ESPANTO.radio);
          for (const a of huyen) espantar(espantadas, a.clave, jugador.partida.tiempo, a, yo);
          loboVista.aullar();
          ondas.soltar(l.x, l.y + 0.9, l.z);
          audio.sonar('aullido', 0.9);
          const nombre = { murcielago: enValencia(yo.x, yo.z) ? t('ratPenat') : t('murcielago'), aguila: t('aguila'), gallo: t('gallo'), cuervo: t('cuervo'), grulla: t('grulla'), tucan: t('tucan') }[ave.tipo];
          hud.avisar(huyen.length > 1 ? t('loboAhuyentaAves', { animal: nombre, n: huyen.length - 1 }) : t('loboAhuyenta', { animal: nombre }), 'bueno');
          recargaLobo = pod.recarga;
        }
        // Los búhos (decisión 150): si uno se va a lanzar sobre ti, el lobo aúlla y se vuelve a su repisa.
        // (Y los pavos reales de la India, decisión 152: lo mismo.)
        const buho = recargaLobo === 0 && (picado.fase === 'avisa' || picado.fase === 'pica') ? picado : null;
        if (buho && tocaAhuyentar(pod, recargaLobo, l, yo, yo)) {
          espantarBuhos(picado, ESPANTO.dura);
          loboVista.aullar();
          ondas.soltar(l.x, l.y + 0.9, l.z);
          audio.sonar('aullido', 0.9);
          hud.avisar(t('loboAhuyenta', { animal: t(enIndia(yo.x, yo.z) ? 'pavo' : 'buho') }), 'bueno');
          recargaLobo = pod.recarga;
        }
      }
    }

    // Un águila que pasa cerca se oye venir (un chillido más flojo que el del golpe).
    esperaGraznido = Math.max(esperaGraznido - paso, 0);
    const yo = jugador.escalador;
    if (esperaGraznido === 0 && yo.y > BASE_LADERA && aguilaCerca(peligros.aguilas, jugador.partida.tiempo, yo.x, yo.y + 1, yo.z, 7)) {
      audio.sonar('graznido', 0.5);
      esperaGraznido = 4;
    }
    // Un murciélago (o un rat penat) que pasa rozando chilla; un oso que te persigue de cerca ruge, de vez en cuando.
    esperaChillido = Math.max(esperaChillido - paso, 0);
    if (esperaChillido === 0 && murcielagoCerca(peligros.murcielagos, jugador.partida.tiempo, yo.x, yo.y + REGLAS.centroCuerpo, yo.z, 2.6)) {
      audio.sonar('murcielago', 0.6);
      esperaChillido = 3;
    }
    esperaRugido = Math.max(esperaRugido - paso, 0);
    if (esperaRugido === 0 && enMadrid(yo.x, yo.z) && osoPersiguiendoCerca(manada, aLocalMadrid(yo.x, yo.z), 14)) {
      audio.sonar('oso', 0.6);
      esperaRugido = 4.5;
    }

    // Jugando solo, al subir al rellano de los 220 m empieza la grieta (y al bajar de la avioneta, Valencia).
    const enTramo = tramoEnAltura(jugador.partida.alturaMaxima, lugarEn(jugador.escalador.x, jugador.escalador.z));
    if (!carrera && enTramo > tramoAlcanzado) {
      tramoAlcanzado = enTramo;
      // La Expedición: un capítulo nuevo (y, si no se había contado, lo de arriba del anterior).
      if (expedicion && enTramo > capitulo) {
        contarArriba();
        capitulo = enTramo;
        if (grupo) {
          grupo.ponerCapitulo(capitulo);
          if (enCiudad) separarDelGrupo();
        }
        expedicion = llegarACapitulo(expedicion, capitulo);
        guardarProgreso();
        empezarCapitulo();
      }
      hud.avisar(t('tramo', { n: enTramo + 1, nombre: nombreEscenario(enTramo) }), 'bueno');
      if (ESCENARIOS[enTramo] === 'Valencia') hud.avisar(t('valenciaCiudad'), 'info');
      if (ESCENARIOS[enTramo] === 'Madrid') hud.avisar(t('madridLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'París') hud.avisar(t('parisLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'Londres') hud.avisar(t('londresLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'Nueva York') hud.avisar(t('nuevaYorkLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'Roma') hud.avisar(t('romaLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'El Cairo') hud.avisar(t('elCairoLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'Tokio') hud.avisar(t('tokioLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'Río') hud.avisar(t('rioLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'Sídney') hud.avisar(t('sidneyLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'Marrakech') hud.avisar(t('marrakechLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'Machu Picchu') hud.avisar(t('machupicchuLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'Rusia') hud.avisar(t('rusiaLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'Grecia') hud.avisar(t('greciaLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'China') hud.avisar(t('chinaLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'India') hud.avisar(t('indiaLlegada'), 'info');
      if (ESCENARIOS[enTramo] === 'México') {
        hud.avisar(t('mexicoLlegada'), 'info');
        avisoViento = false; // aquí sopla más: se vuelve a avisar
      }
      audio.sonar('tramo');
    }
    // Después de mirar si se ha llegado a otra ciudad: antes, recién llegado, aún parecía estar en la de antes y se repetía el viaje.
    pasoGrupo(paso);
    // Y en lo alto de la montaña, la cima: la avioneta espera.
    if (!carrera && !cimaAlcanzada && jugador.escalador.enSuelo && jugador.escalador.y >= CIMA - 0.01 && !enCiudad) {
      cimaAlcanzada = true;
      hud.avisar(t('cima', { metros: CIMA }), 'bueno');
      hud.avisar(t('avionetaEspera'), 'info');
      audio.sonar('victoria');
    confeti();
    }
    // Y arriba del Palau, el mirador (880 m).
    const enLaCiudadDeValencia = enValencia(jugador.escalador.x, jugador.escalador.z);
    if (!carrera && !cimaPalauAlcanzada && enLaCiudadDeValencia && jugador.escalador.enSuelo && jugador.escalador.y >= CIMA_PALAU - 0.01) {
      cimaPalauAlcanzada = true;
      hud.avisar(t('cimaPalau', { metros: CIMA_PALAU }), 'bueno');
      // Y el paracaídas, para bajar a la estación (decisión 046).
      jugador.escalador.paracaidas = 'puesto';
      hud.avisar(t('paracaidas'), 'info');
      audio.sonar('victoria');
    confeti();
    }
    if (r.sucesos.paracaidas) hud.avisar(t('paracaidasAbierto'), 'info');
    // Y abajo, la estación: de ahí sale el tren a Madrid (idea I10).
    const local = aLocalValencia(jugador.escalador.x, jugador.escalador.z);
    if (!carrera && !estacionAlcanzada && cimaPalauAlcanzada && enLaCiudadDeValencia && jugador.escalador.enSuelo && enEstacion(local.x, local.z)) {
      estacionAlcanzada = true;
      hud.avisar(t('estacion'), 'bueno');
      audio.sonar('tramo');
    }
    // Y en Madrid, la azotea de la Puerta de Europa (1100 m): el Portal espera (idea I11).
    const yoMadrid = jugador.escalador;
    if (!carrera && !cimaPuertaAlcanzada && enMadrid(yoMadrid.x, yoMadrid.z) && yoMadrid.enSuelo && yoMadrid.y >= CIMA_PUERTA - 0.01) {
      cimaPuertaAlcanzada = true;
      hud.avisar(t('cimaPuerta', { metros: CIMA_PUERTA }), 'bueno');
      const llaves = llavesPortal(jugador.partida.recogidos);
      hud.avisar(llaves >= LLAVES_PORTAL ? t('subeRampa', { ciudad: ciudad('Madrid') }) : t('portalCerrado', { destino: ciudad('París'), ciudad: ciudad('Madrid'), n: llaves }), 'info');
      audio.sonar('victoria');
    confeti();
    }
    // El Portal. Jugando solo, se abre al acercarse a la rampa con los 3 fragmentos de Madrid
    // (son la llave). En la carrera lo abren los primeros que llegan a la azotea, para todos:
    // los que llegan tarde (o los trae el cierre) ya lo encuentran abierto.
    const localMadrid = aLocalMadrid(yoMadrid.x, yoMadrid.z);
    const rampa = enMadrid(yoMadrid.x, yoMadrid.z) && llegaALaRampa(localMadrid.x, yoMadrid.y, localMadrid.z);
    const abrenLosDemas = grupo?.portalAbierto(4) || (carrera !== null && carrera.pantallaActual().lugar === 'madrid' && carrera.hayLlegadas());
    if (tPortal >= 0) tPortal += portalQuieto ? 0 : paso;
    else if (abrenLosDemas) {
      tPortal = 0;
      audio.sonar('portal');
    } else if (!carrera && rampa && llavesPortal(jugador.partida.recogidos) >= LLAVES_PORTAL) {
      tPortal = 0;
      hud.avisar(t('portalAbre', { ciudad: ciudad('Madrid') }), 'bueno');
      grupo?.abrirPortal(4);
      audio.sonar('portal');
    } else if (!carrera && rampa && !enRampa) {
      const faltan = LLAVES_PORTAL - llavesPortal(jugador.partida.recogidos);
      hud.avisar(faltan === 1 ? t('falta1', { ciudad: ciudad('Madrid') }) : t('faltanN', { n: faltan, ciudad: ciudad('Madrid') }), 'malo');
    }
    enRampa = rampa;
    // Cruzar el Portal (abierto): jugando solo, a París (decisión 055). En la carrera, París llegará con su etapa.
    const dentroDelPortal = enMadrid(yoMadrid.x, yoMadrid.z) && faseApertura(tPortal).abierto && tocaPortal(localMadrid.x, yoMadrid.y, localMadrid.z);
    if (dentroDelPortal && !enPortal) {
      if (!carrera && !jugador.partida.terminada) {
        salirDeViaje(4);
      } else {
        hud.avisar(t('portalProntoCarrera', { destino: ciudad('París') }), 'info');
        audio.sonar('estrella');
      }
    }
    enPortal = dentroDelPortal;
    // Un gallo que pasa cerca se oye venir (un «quiquiriquí» más flojo que el del golpe).
    esperaGallo = Math.max(esperaGallo - paso, 0);
    if (esperaGallo === 0 && enParis(yoMadrid.x, yoMadrid.z) && galloCerca(peligros.gallos, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y + 1, yoMadrid.z, 6)) {
      audio.sonar('gallo', 0.5);
      esperaGallo = 5;
    }
    portalHaciaLondres(paso);
    portalHaciaNuevaYork(paso);
    portalHaciaRoma(paso);
    portalHaciaElCairo(paso);
    portalHaciaTokio(paso);
    portalHaciaRio(paso);
    // Una grulla que pasa cerca se oye trompetear (más flojo que al golpear).
    esperaGrulla = Math.max(esperaGrulla - paso, 0);
    if (esperaGrulla === 0 && enTokio(yoMadrid.x, yoMadrid.z) && grullaCerca(peligros.grullas, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y + 1, yoMadrid.z, 6)) {
      audio.sonar('grulla', 0.45);
      esperaGrulla = 5;
    }
    portalHaciaSidney(paso);
    // Y en Río, los tucanes que pasan cerca.
    esperaTucan = Math.max(esperaTucan - paso, 0);
    if (esperaTucan === 0 && enRio(yoMadrid.x, yoMadrid.z) && tucanCerca(peligros.tucanes, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y + 1, yoMadrid.z, 6)) {
      audio.sonar('tucan', 0.45);
      esperaTucan = 5;
    }
    portalHaciaMarrakech(paso);
    // Y en Sídney, los canguros que saltan cerca.
    esperaCanguro = Math.max(esperaCanguro - paso, 0);
    if (esperaCanguro === 0 && enSidney(yoMadrid.x, yoMadrid.z) && canguroCerca(peligros.canguros, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y, yoMadrid.z, 7)) {
      audio.sonar('canguro', 0.45);
      esperaCanguro = 4;
    }
    portalHaciaMachuPicchu(paso);
    // Y en Marrakech, los monos que andan cerca.
    esperaMono = Math.max(esperaMono - paso, 0);
    if (esperaMono === 0 && enMarrakech(yoMadrid.x, yoMadrid.z) && monoCerca(peligros.monos, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y, yoMadrid.z, 7)) {
      audio.sonar('mono', 0.45);
      esperaMono = 4;
    }
    portalHaciaRusia(paso);
    // Y en Machu Picchu, las llamas que andan cerca.
    esperaLlama = Math.max(esperaLlama - paso, 0);
    if (esperaLlama === 0 && enMachuPicchu(yoMadrid.x, yoMadrid.z) && llamaCerca(peligros.llamas, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y, yoMadrid.z, 7)) {
      audio.sonar('llama', 0.45);
      esperaLlama = 5;
    }
    portalHaciaGrecia(paso);
    portalHaciaChina(paso);
    portalHaciaIndia(paso);
    portalHaciaMexico(paso);
    portalHaciaCanada(paso);
    // Y en Rusia, los zorros que andan cerca.
    esperaZorro = Math.max(esperaZorro - paso, 0);
    if (esperaZorro === 0 && enRusia(yoMadrid.x, yoMadrid.z) && zorroCerca(peligros.zorros, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y, yoMadrid.z, 7)) {
      audio.sonar('zorro', 0.4);
      esperaZorro = 5;
    }
    // Y en China, los pandas que mordisquean bambú cerca.
    esperaPanda = Math.max(esperaPanda - paso, 0);
    if (esperaPanda === 0 && enChina(yoMadrid.x, yoMadrid.z) && pandaCerca(peligros.pandas, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y, yoMadrid.z, 7)) {
      audio.sonar('panda', 0.4);
      esperaPanda = 5;
    }
    // Un camello que anda cerca se oye bramar (más flojo que al golpear).
    esperaCamello = Math.max(esperaCamello - paso, 0);
    if (esperaCamello === 0 && enElCairo(yoMadrid.x, yoMadrid.z) && camelloCerca(peligros.camellos, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y, yoMadrid.z, 6)) {
      audio.sonar('camello', 0.45);
      esperaCamello = 5;
    }
    // Un gato que corre cerca se oye maullar (más flojo que al arañar).
    esperaGato = Math.max(esperaGato - paso, 0);
    if (esperaGato === 0 && enRoma(yoMadrid.x, yoMadrid.z) && gatoCerca(peligros.gatos, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y, yoMadrid.z, 4)) {
      audio.sonar('gato', 0.4);
      esperaGato = 3.5;
    }
    // Una rata que corre cerca se oye chillar (más flojo que al morder).
    esperaRata = Math.max(esperaRata - paso, 0);
    if (esperaRata === 0 && enNuevaYork(yoMadrid.x, yoMadrid.z) && rataCerca(peligros.ratas, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y, yoMadrid.z, 4)) {
      audio.sonar('rata', 0.4);
      esperaRata = 3;
    }
    // Un cuervo que pasa cerca se oye graznar (más flojo que al golpear).
    esperaCuervo = Math.max(esperaCuervo - paso, 0);
    if (esperaCuervo === 0 && enLondres(yoMadrid.x, yoMadrid.z) && cuervoCerca(peligros.cuervos, jugador.partida.tiempo, yoMadrid.x, yoMadrid.y + 1, yoMadrid.z, 6)) {
      audio.sonar('cuervo', 0.5);
      esperaCuervo = 4;
    }
    // Tocar el tren desde el andén = subirse (después de subir el Palau: si no, el contador saltaría).
    const yoTren = jugador.escalador;
    const tocandoTren = !carrera && viajeTren.estado === 'valencia' && !jugador.partida.terminada && tocaTren(yoTren.x, yoTren.y, yoTren.z);
    if (tocandoTren && jugador.partida.alturaMaxima >= CIMA_PALAU - 0.01) salirDeViaje(3);
    else if (tocandoTren && !avisoTren) hud.avisar(t('antesPalau'), 'info');
    avisoTren = tocandoTren;
    // Tocar la avioneta de la cima = subirse (solo jugando solo y con vida).
    const yoAhora = jugador.escalador;
    if (!carrera && viaje.estado === 'montana' && !jugador.partida.terminada && tocaAvioneta(ladera, yoAhora.x, yoAhora.y, yoAhora.z)) {
      salirDeViaje(2);
    }

    // 10 veces por segundo, contar a la sala dónde estoy.
    const e = jugador.escalador;
    if (sala && ++pasosDesdeEnvio >= PASOS_POR_ENVIO) {
      pasosDesdeEnvio = 0;
      sala.enviarEstado({
        t: performance.now(),
        x: e.x,
        y: e.y,
        z: e.z,
        orientacion: e.orientacion,
        postura: e.postura,
        rapidez: Math.hypot(e.vx, e.vz),
        voltereta: progresoPostura(e),
        ...(grupo?.loboConmigo() ? { lobo: loboParaLaRed() } : {}),
      });
    }
    if (sala && ++pasosDesdeVuelta >= PASOS_POR_VUELTA) {
      pasosDesdeVuelta = 0;
      apuntarVuelta();
    }
  },
  pintar(alfa, dtReal) {
    if (madrid.grupo.visible) ososVista.pintar(manada, alfa, dtReal);
    const e = jugador.escalador;
    const partida = jugador.partida;
    // Posición mezclada entre el paso anterior y el actual (movimiento suave).
    pintado.x = anterior.x + (e.x - anterior.x) * alfa;
    pintado.y = anterior.y + (e.y - anterior.y) * alfa;
    pintado.z = anterior.z + (e.z - anterior.z) * alfa;

    // Volando (o en el tren), la cámara es la de la escena y el escalador va dentro.
    const poseVuelo = viaje.pintar(alfa, dtReal, mundo.camara);
    const poseTren = viajeTren.pintar(alfa, mundo.camara);
    const pose = poseVuelo ?? poseTren;
    const lugar = poseVuelo ? (poseVuelo.lugar === 'valencia' ? 'valencia' : 'montana') : poseTren ? poseTren.lugar : lugarEn(pintado.x, pintado.z);
    const enCiudad = lugar !== 'montana';
    verLugar(lugar === 'valencia' && !pose && giroEnValencia(pintado.x, pintado.z) === GIRO_PALAU ? 'palau' : lugar);
    personaje.colocar(pintado.x, pintado.y, pintado.z, e.orientacion);
    // Colgando del paracaídas, con los brazos arriba (en las cuerdas): como colgado de un borde.
    personaje.animar(e.paracaidas === 'abierto' ? 'colgado' : e.postura, Math.hypot(e.vx, e.vz), progresoPostura(e), conCaidaLenta() && enCaidaGrande(e) ? dtReal * 0.4 : dtReal);
    personaje.ponerCrampones(e.crampones);
    cuerdaVista.actualizar(pose ? null : equipo.cuerda, pintado.x, pintado.y, pintado.z, dtReal);
    paracaidas.actualizar(pose ? 'sin' : e.paracaidas, pintado.x, pintado.y, pintado.z, e.orientacion, dtReal);
    personaje.taparMochila(!pose && e.paracaidas === 'puesto');
    // Parpadea mientras es invulnerable; esperando a reaparecer, no se ve.
    personaje.raiz.visible =
      !pose && jugador.reaparecerEn === 0 && jugador.rescateEn === 0 && (partida.invulnerable === 0 || Math.floor(partida.invulnerable * 12) % 2 === 0);
    sombra.mancha.visible = !pose;
    loboVista.grupo.visible = conLobo() && !pose && jugador.reaparecerEn === 0;
    if (loboVista.grupo.visible) {
      loboVista.vestir(cartera().puesto.lobo);
      loboVista.pintar(companero, alfa, dtReal);
    }
    else if (!pose) loboVista.grupo.visible = pintarLoboDeOtro(dtReal);
    if (!vendedorPintado) {
      vendedorPintado = true;
      vendedoresVista.colocar(vendedor);
    }
    vendedoresVista.actualizar(dtReal, pintado);
    sombra.colocar(pintado.x, suelo(pintado.x, pintado.z, pintado.y + 0.05), pintado.z, pintado.y);
    const acortar = acortarDeLugar(ladera, pintado.x, pintado.z, { suelo, limite });
    const foco = focoDeCamara();
    if (!pose && foco) camara.seguir(foco.x, foco.y, foco.z, dtReal, acortar);
    else if (!pose) camara.seguir(pintado.x, pintado.y, pintado.z, dtReal, acortar, e.paracaidas === 'abierto', !sueloParaCorrer && trepandoParaCamara(pintado.x, pintado.y, pintado.z));
    // Con la cámara pegada a él (girada contra una pared), no se le dibuja: solo se vería el casco (decisión 132).
    if (!pose && camara.distancia < CONFIG.camara.sinEscalador) personaje.raiz.visible = false;
    rodaje?.camara?.(mundo.camara, pintado, dtReal);
    verChoques.actualizar(pintado.x, pintado.y, pintado.z, dtReal);
    bocadillos.actualizar(dtReal);
    if (carrera) carrera.pintarMirando(jugador);

    const segundos = partida.tiempo + alfa * (1 / 60);
    fragmentos.animar(segundos);
    monedas.animar(segundos, mundo.camara.position.x);
    cofres.animar(segundos, mundo.camara.position.x);
    if (pieza) piezaVista.animar(segundos, Math.hypot(pieza.x - jugador.escalador.x, pieza.z - jugador.escalador.z, pieza.y - jugador.escalador.y));
    murcielagos.actualizar(segundos, mundo.camara.position, espantadas);
    // Las águilas, solo por fuera (en la cueva no se ven y no gastan; en Valencia no hay).
    aguilas.grupo.visible = !enCiudad && pintado.y > BASE_LADERA - 30;
    if (aguilas.grupo.visible) aguilas.actualizar(segundos, espantadas);
    if (gallos.grupo.visible) gallos.actualizar(segundos, espantadas);
    if (cuervos.grupo.visible) cuervos.actualizar(segundos, espantadas);
    if (ratas.grupo.visible) ratas.actualizar(segundos, acecho.desvios);
    if (gatos.grupo.visible) gatos.actualizar(segundos, acecho.desvios);
    if (camellos.grupo.visible) camellos.actualizar(segundos, acecho.desvios);
    if (grullas.grupo.visible) grullas.actualizar(segundos, espantadas);
    if (tucanes.grupo.visible) tucanes.actualizar(segundos, espantadas);
    if (canguros.grupo.visible) canguros.actualizar(segundos, acecho.desvios);
    if (monos.grupo.visible) monos.actualizar(segundos, acecho.desvios);
    if (llamas.grupo.visible) llamas.actualizar(segundos, acecho.desvios, escupitajo);
    if (zorros.grupo.visible) zorros.actualizar(segundos, acecho.desvios, salto);
    if (buhos.grupo.visible) buhos.actualizar(segundos, picado, jugador.escalador);
    if (pandas.grupo.visible) pandas.actualizar(segundos, acecho.desvios, rodar);
    if (pavos.grupo.visible) pavos.actualizar(segundos, picado, jugador.escalador);
    if (jaguares.grupo.visible) jaguares.actualizar(segundos, acecho.desvios, acecho.cazador, jaguarQuieto);
    gente?.actualizar(segundos, dtReal, mundo.camara.position.y, deQuienSeApartan(segundos), vendedor !== null);
    bloquesVista.actualizar(dtReal, performance.now() / 1000, pantallaConBloques(lugar), dureza.bloques);
    grandeVista.actualizar(dtReal, performance.now() / 1000, dureza.grande, pintado);
    const ventaja = ventajaGrande(dureza.grande);
    // Sin animal grande, su sitio es del viento: hacia dónde va a empujar (mirando a la fachada, +x queda a la izquierda).
    const sopla = racha && racha.fase !== 'calma' ? t(racha.fase === 'avisa' ? (racha.sentido > 0 ? 'vientoAvisaIzq' : 'vientoAvisaDer') : racha.sentido > 0 ? 'vientoSoplaIzq' : 'vientoSoplaDer') : null;
    hud.perseguidor(ventaja === null ? sopla : t('grandeVentaja', { animal: t(dureza.grande.tramo!.especie), metros: Math.max(Math.round(ventaja), 1) }), (ventaja !== null && ventaja < 2.6) || (ventaja === null && racha?.fase === 'sopla'));
    // Los demás, medio transparentes; al que sigue la cámara, entero (decisión 123).
    rivales.mirar(carrera?.mirandoA(jugador)?.id ?? null);
    rivales.pintar(performance.now(), dtReal);
    const mezcla = mezclaEscenario(pintado.y);
    // Volando por la cima ya se está fuera (el escalador va dentro de la avioneta).
    const exterior = enCiudad || pose ? 1 : mezclaExterior(aLocal(ladera, pintado.x, pintado.z).d, pintado.y, BASE_LADERA);
    mundo.ambientar(mezcla, exterior, enCiudad ? 1 : 0, lugar === 'paris' ? 1 : 0, lugar === 'londres' ? 1 : 0, lugar === 'nuevayork' ? 1 : 0, lugar === 'roma' ? 1 : 0, lugar === 'elcairo' ? 1 : 0, lugar === 'tokio' ? 1 : 0, lugar === 'rio' ? 1 : 0, lugar === 'sidney' ? 1 : 0, lugar === 'marrakech' ? 1 : 0, lugar === 'machupicchu' ? 1 : 0, lugar === 'rusia' ? 1 : 0, lugar === 'grecia' ? 1 : 0, lugar === 'china' ? 1 : 0, lugar === 'india' ? 1 : 0, lugar === 'mexico' ? 1 : 0);
    lluvia.actualizar(dtReal, mundo.camara.position, lugar === 'londres' ? 1 : 0);
    petalos.actualizar(dtReal, mundo.camara.position, lugar === 'tokio' ? 1 : 0);
    confetiRio.actualizar(dtReal, mundo.camara.position, lugar === 'rio' ? 1 : 0);
    floresSidney.actualizar(dtReal, mundo.camara.position, lugar === 'sidney' ? 1 : 0);
    azahar.actualizar(dtReal, mundo.camara.position, lugar === 'marrakech' ? 1 : 0);
    nieveMoscu.actualizar(dtReal, mundo.camara.position, lugar === 'rusia' ? 1 : 0);
    // Los polvos de Holi: la racha se los lleva (y en el aviso, un poco: así se ve hacia dónde).
    const lleva = !racha || racha.fase === 'calma' ? 0 : racha.sentido * (racha.fase === 'avisa' ? 3.5 * racha.q : 12);
    polvosHoli.actualizar(dtReal, mundo.camara.position, lugar === 'india' ? 1 : 0, lleva);
    petalosMexico.actualizar(dtReal, mundo.camara.position, lugar === 'mexico' ? 1 : 0, lleva);
    rayasViento.actualizar(dtReal, lugar === 'india' || lugar === 'mexico' ? racha : null, pintado);
    // Los copos y las rayas del viento: con la ráfaga de ahora, alrededor de la cámara (en Valencia, no).
    const rafaga = rafagaEn(ladera, segundos);
    const soplo = rafaga.intensidad * rafaga.fuerza * rafaga.sentido;
    nieve.actualizar(dtReal, mundo.camara.position, { x: ejesLadera.tx * soplo, z: ejesLadera.tz * soplo }, rafaga.intensidad, enCiudad ? 0 : exterior);
    valencia.actualizar(performance.now() / 1000, mundo.camara.position);
    madrid.actualizar(mundo.camara.position, performance.now() / 1000, faseApertura(tPortal));
    paris.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaParis), faseApertura(tPortalLondres));
    londres.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaLondres), faseApertura(tPortalNuevaYork));
    nuevaYork.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaNuevaYork), faseApertura(tPortalRoma));
    roma.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaRoma), faseApertura(tPortalElCairo));
    elCairo.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaElCairo), faseApertura(tPortalTokio));
    tokio.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaTokio), faseApertura(tPortalRio));
    rio.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaRio), faseApertura(tPortalSidney));
    sidney.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaSidney), faseApertura(tPortalMarrakech));
    marrakech.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaMarrakech), faseApertura(tPortalMachuPicchu));
    machuPicchu.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaMachuPicchu), faseApertura(tPortalRusia));
    rusia.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaRusia), faseApertura(tPortalGrecia));
    grecia.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaGrecia), faseApertura(tPortalChina));
    china.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaChina), faseApertura(tPortalIndia));
    india.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaIndia), faseApertura(tPortalMexico), racha);
    mexico.actualizar(mundo.camara.position, performance.now() / 1000, faseLlegadaParis(tLlegadaMexico), faseApertura(tPortalCanada), racha);
    brillosDePortales(dtReal);
    particulas.actualizar(dtReal, mundo.renderer.domElement.height, mundo.camara);
    ondas.actualizar(dtReal);
    const enEtapa = carrera && carrera.estado.fase !== 'esperando' && carrera.estado.fase !== 'terminada';
    banderines.actualizar(enEtapa ? carrera.pantallaActual().indice : -1, partida.alturaMaxima);
    estrellasCima.actualizar(carrera?.estado.fase === 'enCurso' ? carrera.pantallaActual().indice : -1, carrera?.misEstrellas() ?? new Set(), segundos);
    // La música de la escena (decisión 057): la del tramo en que se está, compuesta con la semilla de la partida.
    // Recién entrado en una sala, aún sin saber dónde se juega (decisión 123), sin la música de la cueva.
    if (!carrera?.entrando()) audio.musicaDe(estiloDelTramo(tramoEnAltura(pintado.y, lugar)), semilla);
    audio.actualizar(dtReal, mezcla, exterior);
    if (sala && lista && carrera) {
      carrera.pintar(alfa, dtReal, jugador, e.y);
      const alturas = new Map([...rivales.alturas(), ...carrera.alturasDelOrdenador(), [sala.yo.id, e.y]]);
      lista.actualizar([...sala.miembros(), ...carrera.delOrdenadorEnLista()], sala.yo.id, sala.anfitrion()?.id, alturas, sala.conectada(), rivales.sinSenal(performance.now()), carrera.miranLaEtapa());
    }

    if (sala && lista && grupo) lista.actualizar(sala.miembros(), sala.yo.id, undefined, new Map([...rivales.alturas(), [sala.yo.id, e.y]]), sala.conectada(), rivales.sinSenal(performance.now()), undefined, grupo.listos());

    // Las luces (y la caja de las sombras) siguen al escalador o, volando, a la avioneta.
    mundo.pintar(pose ?? pintado);
    fps.contar(dtReal);
    // En Auto, la calidad baja (o sube) según los fps de verdad (decisión 106).
    if (calidadPedida() === 'auto') {
      const nuevo = pasoAuto(calidadAuto, dtReal);
      if (nuevo) aplicarNivelGrafico(nuevo);
    }
    panel.actualizar(dtReal, { semilla, altura: e.y, postura: e.postura, calidad: calidadPedida() === 'auto' ? `${nivelGrafico} (auto)` : nivelGrafico, red: sala ? `${sala.enlaces().directos}/${sala.enlaces().otros} directos` : '' });
    // Los fragmentos son por tramo (3 en cada uno): se cuentan los del tramo en el que estás.
    const enTramo = tramoEnAltura(e.y, lugar);
    hud.actualizar({
      vida: partida.vida,
      altura: e.y,
      record: Math.max(leerRecord(), partida.alturaMaxima),
      fragmentos: partida.recogidos.filter((id) => Math.floor(id / 10) === enTramo).length,
      tramo: carrera ? carrera.etiqueta() : t('tramo', { n: enTramo + 1, nombre: nombreEscenario(enTramo) }),
      monedas: cartera().monedas,
      // Con el nivel del lobo (decisión 113).
      sello: expedicion ? `${expedicion.piezas.length}/${SELLO.piezas} · 🐺 ${nivelLobo(expedicion.piezas.length)}${loboComido() ? ' 🍖' : ''}` : undefined,
      cuerda: equipo.tieneCuerda ? { quedan: equipo.usos, de: CUERDA.usos } : undefined,
      piolets: equipo.tienePiolets ? { fuerza: equipo.fuerza / PIOLETS.metros, cansado: equipo.agotado, trepando: equipo.piolets !== null } : undefined,
    });

    // Aviso para herramientas/captura.mjs: la escena ya se ha pintado varias veces.
    if (++fotogramasPintados === 10) document.body.dataset.listo = 'si';
  },
});

bucle.arrancar();
audio.empezarAmbiente();

// Para probar desde la consola del navegador (y desde la captura con --js):
//   juego.danar(50)   quita vida      juego.partida   el estado de las reglas
// Solo con `npm run dev`: en el juego publicado no hay `juego` (serían trampas; decisión 062).
if (import.meta.env.DEV) Object.assign(window, {
  juego: {
    /** El rodaje del tráiler (decisión 139): `camara(camara, escalador, dt)` la coloca después de la del juego y `manos(escalador, paso)` da las órdenes en vez del teclado. `null`: como siempre. */
    rodar(r: Rodaje | null) {
      rodaje = r;
    },
    /** Las pantallas y el mundo (suelo y límites): para que el escalador del ordenador suba en el tráiler. */
    get sitio() {
      return { pantallas, suelo, limite: limiteConPortales };
    },
    /** La tienda (decisión 109): `juego.darMonedas(500)`, `juego.comprar('ropa-rojo')` (la compra y se la pone) y `juego.monedas` (las de la torre y cuántas cogidas). */
    darMonedas(n: number) {
      guardarCartera(sumarMonedas(cartera(), n));
    },
    comprar(id: string) {
      const r = comprar(cartera(), id);
      guardarCartera(r.cartera);
      return r.resultado;
    },
    /** La Expedición (decisión 110): el progreso, dónde está la pieza del capítulo y `juego.irAPieza()` (a 2 m de ella). */
    get expedicion() {
      return expedicion && { ...expedicion, capitulo, pieza };
    },
    /** La Expedición en grupo (decisión 135): lo que sabe el grupo, con quién va el lobo y quién falta por estar preparado. */
    get grupo() {
      return grupo && { ...grupo.resumen(), loboVisto: grupo.loboConmigo() ? null : (rivales.loboDe(grupo.duenoDelLobo() ?? '') ?? null), prendaLobo: rivales.prendaLoboDe(grupo.duenoDelLobo() ?? '') ?? null };
    },
    /** Da las piezas del Sello de los capítulos 0 a `hasta` (sin argumento, todas). */
    darPiezas(hasta = SELLO.piezas - 1) {
      if (!expedicion) return;
      for (let i = 0; i <= hasta; i++) expedicion = encontrarPieza(expedicion, i);
      guardarProgreso();
      grupo?.juntarPiezas(expedicion.piezas);
      jugador.partida.rescatesCaida = poderes()?.rescates ?? 0;
      if (tienePieza(expedicion, capitulo)) {
        pieza = null;
        piezaVista.colocar(null);
      }
    },
    /** Los poderes del lobo ahora (decisión 113): su nivel, lo que le falta para volver a espantar y los rescates que quedan. */
    get poderesLobo() {
      return { ...poderes(), comido: loboComido(), falta: recargaLobo, quedanRescates: jugador.partida.rescatesCaida ?? 0 };
    },
    /** La gente de la ciudad donde se está (decisión 148): quién es cada uno, dónde está y qué hace. */
    get gente() {
      return gente?.multitud ?? [];
    },
    /** El vendedor de esta ciudad (decisión 114): dónde está y qué vende. */
    get vendedor() {
      return vendedor;
    },
    /** Delante del puesto del vendedor, a `lejos` m, mirándole (la cámara detrás de ti): para probar la compra y para capturas. */
    irAlVendedor(lejos = 2.4) {
      if (!vendedor) return;
      const v = vendedor;
      const x = v.x + Math.sin(v.orientacion) * lejos;
      const z = v.z + Math.cos(v.orientacion) * lejos;
      Object.assign(jugador.escalador, { x, y: v.y + 0.05, z, vx: 0, vy: 0, vz: 0, enSuelo: false, orientacion: v.orientacion + Math.PI });
      Object.assign(anterior, { x, y: v.y + 0.05, z });
      camara.colocar(v.orientacion, 0.25);
    },
    /** Comprarle (como pulsar B). */
    comprarAlVendedor,
    /** Darle el hueso al lobo en el puesto (como pulsar H; decisión 137). */
    darDeComerAlLobo,
    /** Pone al lobo detrás de ti (para probar sus poderes sin esperar a que llegue). */
    traerLobo() {
      const s = sitioDetras(jugador.escalador, suelo);
      Object.assign(companero.cuerpo, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, enSuelo: true });
      companero.salto = null;
    },
    /** Arriba del todo del capítulo (de pie en su meta): para probar lo de arriba y el final. */
    irArribaDelCapitulo() {
      const m = pantallas[capitulo]!.puntoDeMeta;
      Object.assign(jugador.escalador, { x: m.x, y: m.y + 0.5, z: m.z, vx: 0, vy: 0, vz: 0, enSuelo: false });
      Object.assign(anterior, { x: m.x, y: m.y + 0.5, z: m.z });
    },
    /** Gira la cámara para mirar desde donde estás hacia la pieza (¿se ve desde la llegada? decisión 111). `detras`: antes se pone ese número de metros más allá de la pieza, mirando hacia atrás. */
    mirarAPieza(detras = 0) {
      if (!pieza) return false;
      const e = jugador.escalador;
      if (detras > 0) {
        const d = Math.hypot(pieza.x - e.x, pieza.z - e.z) || 1;
        const x = pieza.x + ((pieza.x - e.x) / d) * detras;
        const z = pieza.z + ((pieza.z - e.z) / d) * detras;
        const y = suelo(x, z, pieza.y + 1);
        Object.assign(e, { x, y, z, vx: 0, vy: 0, vz: 0 });
        Object.assign(anterior, { x, y, z });
      }
      camara.colocar(Math.atan2(e.x - pieza.x, e.z - pieza.z), 0.15);
      return true;
    },
    /** El lobo compañero: dónde está, qué hace y adónde te lleva (decisión 111). */
    get lobo() {
      const l = companero.cuerpo;
      return { x: l.x, y: l.y, z: l.z, estado: companero.estado, guia: companero.guia, quedan: companero.camino?.length ?? null };
    },
    /** Que el lobo te lleve a la pieza ya, sin esperar los 30 s (como pulsar L pasado ese rato). */
    pedirLobo() {
      buscandoPieza = Math.max(buscandoPieza, CONFIG.expedicion.esperaLobo);
      pedirLobo();
      return companero.guia;
    },
    irAPieza() {
      if (!pieza) return false;
      const y = suelo(pieza.x + 2, pieza.z, pieza.y);
      Object.assign(jugador.escalador, { x: pieza.x + 2, y, z: pieza.z, vx: 0, vy: 0, vz: 0, orientacion: -Math.PI / 2 });
      return true;
    },
    get monedas() {
      return { torre: monedasTorre.length, cogidas: monedasCogidas.size, cartera: cartera().monedas };
    },
    get partida() {
      return jugador.partida;
    },
    get escalador() {
      return jugador.escalador;
    },
    /** Mi tiempo de llegada a la meta de la etapa de la carrera (null: aún no). */
    get llegada() {
      return jugador.llegada;
    },
    /** Enseña u oculta lo que choca alrededor del escalador (decisión 104; también F4). */
    verChoques(si?: boolean) {
      verChoques.alternar(si);
    },
    /** Hace temblar la cámara como un golpe de `danio` puntos (decisión 105): para probarlo y grabarlo. */
    temblar(danio = 20) {
      camara.temblar(traumaDeDanio(danio));
    },
    danar(n: number) {
      jugador.partida.vida = Math.max(jugador.partida.vida - n, 1);
    },
    /** Pone al escalador en (x, y, z) cayendo: para probar la meta sin subir 220 m. */
    teletransportar(x: number, y: number, z: number) {
      Object.assign(jugador.escalador, { x, y, z, vx: 0, vy: 0, vz: 0, enSuelo: false });
      Object.assign(anterior, { x, y, z });
    },
    /** Gira la cámara (rad): para las capturas, p. ej. mirar hacia arriba con `juego.girarCamara(0, -0.5)`. */
    girarCamara(giro: number, inclinacion: number) {
      camara.girar(giro, inclinacion);
    },
    /** Pone la cámara en un giro e inclinación exactos (rad; giro 0 = la cámara en +z del escalador). Para capturas. */
    colocarCamara(giro: number, inclinacion: number) {
      camara.colocar(giro, inclinacion);
    },
    /** Pone al escalador junto a un animal del suelo (la `i`-ésima rata, gato, camello, canguro, mono, llama, zorro, panda o jaguar), a `lejos` m: para ver cómo es (capturas). */
    irJuntoA(animal: 'rata' | 'gato' | 'camello' | 'canguro' | 'mono' | 'llama' | 'zorro' | 'panda' | 'jaguar', i = 0, lejos = 1.6) {
      const t = jugador.partida.tiempo;
      const p = animal === 'rata' ? posicionRata(peligros.ratas![i]!, t) : animal === 'gato' ? posicionGato(peligros.gatos![i]!, t) : animal === 'canguro' ? posicionCanguro(peligros.canguros[i]!, t) : animal === 'mono' ? posicionMono(peligros.monos[i]!, t) : animal === 'llama' ? posicionLlama(peligros.llamas[i]!, t) : animal === 'zorro' ? posicionZorro(peligros.zorros[i]!, t) : animal === 'panda' ? posicionPanda(peligros.pandas[i]!, t) : animal === 'jaguar' ? posicionJaguar(peligros.jaguares[i]!, t) : posicionCamello(peligros.camellos![i]!, t);
      const x = p.x + Math.sin(p.rumbo + Math.PI / 2) * lejos;
      const z = p.z + Math.cos(p.rumbo + Math.PI / 2) * lejos;
      Object.assign(jugador.escalador, { x, y: p.y + 0.05, z, vx: 0, vy: 0, vz: 0, enSuelo: false });
      Object.assign(anterior, { x, y: p.y + 0.05, z });
      return p.rumbo;
    },
    /** Pone al escalador en un saliente por debajo de un ave, a 1-2,5 m de ella (para ver el aullido, decisión 118): su altura, o null si no hay. */
    irBajoUnAve() {
      const t = jugador.partida.tiempo;
      for (const a of avesCerca(peligros, t, { x: 0, y: jugador.escalador.y + 60, z: 0 }, 400)) {
        const y = suelo(a.x, a.z, a.y - 1);
        if (!Number.isFinite(y) || a.y - y < 1 || a.y - y > 2.5) continue;
        Object.assign(jugador.escalador, { x: a.x, y, z: a.z, vx: 0, vy: 0, vz: 0, enSuelo: true });
        Object.assign(anterior, { x: a.x, y, z: a.z });
        return y;
      }
      return null;
    },
    /** Los bloques que se caen y el animal grande (decisión 141), los de este jugador. */
    get dureza() {
      return { bloques: dureza.bloques.bloques, tocados: [...dureza.bloques.tocados], tramos: dureza.grande.tramos, grande: dureza.grande };
    },
    /** De pie en el bloque que se cae número `k` de esta ciudad (0, el más bajo): tiembla y se cae (decisión 141); con `antes`, en el saliente de antes. */
    irABloque(k = 0, antes = false) {
      const yo = jugador.escalador;
      const b = dureza.bloques.bloques.filter((x) => x.indice === pantallaConBloques(lugarEn(yo.x, yo.z))).sort((p, q) => p.y - q.y)[k];
      if (!b) return null;
      let s = { x: (b.x0 + b.x1) / 2, y: b.y, z: (b.z0 + b.z1) / 2 };
      if (antes) s = pantallas[b.indice]!.apoyos.filter((a) => a.y < b.y - 0.3).reduce((m, a) => (a.y > m.y ? a : m));
      Object.assign(yo, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, agarre: null });
      Object.assign(anterior, s);
      return b;
    },
    /** Los búhos de Grecia (decisión 150) y el que se lanza sobre este jugador. */
    get buhos() {
      return { buhos: peligros.buhos, picado };
    },
    /** Los pandas de China (decisión 151) y el que rueda hacia este jugador. */
    get pandas() {
      return { pandas: peligros.pandas, rodar };
    },
    /** Los jaguares de México (decisión 153), el que te acecha y si está quieto porque lo miras. */
    get jaguares() {
      return { jaguares: peligros.jaguares, cazador: acecho.cazador, quieto: jaguarQuieto, desvios: acecho.desvios, racha };
    },
    /** Los pavos reales de la India (decisión 152), el que se lanza y la racha de viento de donde está este jugador. */
    get pavos() {
      return { pavos: peligros.pavos, picado, racha };
    },
    /** El tramo del viento de la India (o de México, estando allí; m del juego) y pone al escalador en su primer saliente. */
    irAlViento() {
      const alli = enMexico(jugador.escalador.x, jugador.escalador.z);
      const v = (alli ? reglasMundo.kukulcan : reglasMundo.hawa).viento;
      if (!v) return null;
      const s = (alli ? sitioEnLaPiramideMaya : sitioEnElHawa)(v.y0 + 2);
      Object.assign(jugador.escalador, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, agarre: null });
      Object.assign(anterior, s);
      return v;
    },
    /** En el primer saliente del tramo del animal grande de esta ciudad: sale enseguida (decisión 141). */
    irAlGrande() {
      const yo = jugador.escalador;
      const g = dureza.grande.tramos.find((x) => x.indice === pantallaConBloques(lugarEn(yo.x, yo.z)));
      if (!g) return null;
      const s = pantallas[g.indice]!.apoyos.filter((a) => a.y > g.y0 + 0.5).reduce((m, a) => (a.y < m.y ? a : m));
      Object.assign(yo, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, enSuelo: true, agarre: null });
      Object.assign(anterior, { x: s.x, y: s.y, z: s.z });
      return g;
    },
    /** Los cofres de la torre (decisión 142) y los cogidos. */
    get cofres() {
      return { torre: cofresTorre, cogidos: [...cofresCogidos] };
    },
    /** A `lejos` m del cofre número `k` de la pantalla `indice` (0 = la cueva), mirándolo; con menos de 1,5 se coge. */
    irAlCofre(indice: number, k = 0, lejos = 3) {
      const cofre = cofresTorre.filter((x) => x.pantalla === indice)[k];
      if (!cofre) return null;
      const s = { x: cofre.x + Math.sin(cofre.giro) * lejos, y: cofre.y, z: cofre.z + Math.cos(cofre.giro) * lejos };
      s.y = suelo(s.x, s.z, cofre.y + 0.5);
      Object.assign(jugador.escalador, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, agarre: null, orientacion: cofre.giro + Math.PI });
      Object.assign(anterior, s);
      return cofre;
    },
    /** Da la cuerda y los piolets (decisión 143), puestos, sin gastar monedas. */
    darEquipo() {
      const c = cartera();
      const ids = ['cuerda-escalada', 'piolets-acero'];
      guardarCartera({ ...c, compradas: [...new Set([...c.compradas, ...ids])], puesto: { ...c.puesto, cuerda: ids[0], piolets: ids[1] } });
    },
    /** Cómo van la cuerda y los piolets: las veces que quedan, la fuerza y si cuelga o trepa. */
    get equipo() {
      return equipo;
    },
    /** De pie en el saliente número `k` de la pantalla, mirando a la pared más cercana (para probar los piolets). */
    irASaliente(indice: number, k: number) {
      const a = pantallas[indice]!.apoyos[k];
      if (!a) return null;
      let mejor = { d: Infinity, orientacion: 0 };
      for (let g = 0; g < 16; g++) {
        const orientacion = (g * Math.PI) / 8;
        for (let d = 0.2; d < mejor.d && d < 5; d += 0.2) if (limiteConPortales({ x: a.x + Math.sin(orientacion) * d, z: a.z + Math.cos(orientacion) * d }, a.y + 0.1)) mejor = { d, orientacion };
      }
      Object.assign(jugador.escalador, { ...a, vx: 0, vy: 0, vz: 0, enSuelo: true, agarre: null, alturaMaxima: a.y, orientacion: mejor.orientacion });
      Object.assign(anterior, { x: a.x, y: a.y, z: a.z });
      return a;
    },
    /** El lobo aúlla ya y espanta a las aves que tengas cerca (decisión 118; sin esperar a que se te echen encima): cuántas huyen. */
    aullar() {
      const yo = jugador.escalador;
      const huyen = avesCerca({ ...peligros, espantadas }, jugador.partida.tiempo, { x: yo.x, y: yo.y + REGLAS.centroCuerpo, z: yo.z }, ESPANTO.radio);
      for (const a of huyen) espantar(espantadas, a.clave, jugador.partida.tiempo, a, yo);
      loboVista.aullar();
      ondas.soltar(companero.cuerpo.x, companero.cuerpo.y + 0.9, companero.cuerpo.z);
      audio.sonar('aullido', 0.9);
      return huyen.length;
    },
    /** Pone al escalador dentro de la grieta, a 440 m, delante de la entrada del pasillo (para probar la salida). */
    irAlPasillo() {
      const p = aMundo(ladera, 9.5, 0);
      Object.assign(jugador.escalador, { x: p.x, y: BASE_LADERA + 0.5, z: p.z, vx: 0, vy: 0, vz: 0, enSuelo: false });
      Object.assign(anterior, { x: p.x, y: BASE_LADERA + 0.5, z: p.z });
    },
    /** Pone al escalador en la cima, junto al borde, delante de la bandera (la avioneta, a unos pasos). */
    irALaCima() {
      const p = aMundo(ladera, dCara(CIMA) + 1.5, 4);
      Object.assign(jugador.escalador, { x: p.x, y: CIMA, z: p.z, vx: 0, vy: 0, vz: 0, enSuelo: true });
      Object.assign(anterior, { x: p.x, y: CIMA, z: p.z });
    },
    /** Pone al escalador en el zócalo del Palau, junto al primer saliente de la subida. */
    irAlPalau() {
      const s = palau.salientes[0]!;
      const p = aMundoValencia(s.u, zInterior(s) - 0.8);
      const y = CIMA + 1.2;
      Object.assign(jugador.escalador, { x: p.x, y, z: p.z, vx: 0, vy: 0, vz: 0, enSuelo: true, crampones: false });
      Object.assign(anterior, { x: p.x, y, z: p.z });
    },
    /** Pone al escalador en el mirador del Palau (880 m), en el borde abierto; el aviso de la cima le da el paracaídas. */
    irAlMirador() {
      ponerEnElMirador();
    },
    /** Sube a la avioneta de la cima sin ir hasta ella (para probar la escena; `desde`: en ese segundo). */
    volar(desde = 0) {
      if (viaje.estado === 'montana') viaje.empezar(desde);
    },
    /** El viaje: dónde está la avioneta (`montana`, `volando` o `valencia`). */
    get viaje() {
      return viaje.estado;
    },
    /** En el andén de Valencia, en el borde junto al tren, ya subido el Palau: al tocarlo empieza el viaje. */
    irAlTren() {
      const p = aMundoValencia(200, -205.4);
      const y = CIMA + 1;
      jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, CIMA_PALAU);
      cimaPalauAlcanzada = true;
      Object.assign(jugador.escalador, { x: p.x, y, z: p.z, vx: 0, vy: 0, vz: 0, enSuelo: true, paracaidas: 'sin' });
      Object.assign(anterior, { x: p.x, y, z: p.z });
    },
    /** En Madrid: en la azotea de la Puerta de Europa, delante del Portal (como si se hubiera subido). */
    irAlPortal() {
      const s = palauOPuerta(CIMA_PUERTA);
      Object.assign(jugador.escalador, { ...s, vx: 0, vy: 0, vz: 0, enSuelo: true, orientacion: 0 });
      Object.assign(anterior, s);
      jugador.partida.alturaMaxima = Math.max(jugador.partida.alturaMaxima, CIMA_PUERTA);
      camara.colocar(GIRO_MADRID, CONFIG.camara.inclinacionFuera);
    },
    /** En Madrid, dentro del anillo del Portal (si está abierto, se cruza). */
    entrarEnElPortal() {
      const p = { ...aMundoMadrid(PORTAL.x, PORTAL.z), y: ALTURA_PASARELA };
      Object.assign(jugador.escalador, { ...p, vx: 0, vy: 0, vz: 0, enSuelo: true });
      Object.assign(anterior, p);
    },
    /** Da los 3 fragmentos de Madrid (la llave del Portal) sin subir a por ellos. Para probar la apertura. */
    cogerLlaves,
    /** Abre el Portal desde el segundo `desde` (para probar y grabar); con `quieto`, se queda en ese segundo. */
    abrirPortal(desde = 0, quieto = false) {
      tPortal = desde;
      portalQuieto = quieto;
      audio.sonar('portal');
    },
    /** Cruza el Portal a París sin subir (la escena desde el segundo `desde`, para capturas). */
    cruzarPortal(desde = 0) {
      viajePortal.empezar(desde);
    },
    /** El viaje por el Portal de The Shard a Nueva York (`desde`: en ese segundo). */
    viajarANuevaYork(desde = 0) {
      viajeNuevaYork.empezar(desde);
    },
    /** El viaje a Nueva York: `madrid` (aún en Londres), `viajando` o `paris` (ya en Nueva York). */
    get viajeNuevaYork() {
      return viajeNuevaYork.estado;
    },
    /** El viaje por el Portal del Coliseo a El Cairo (`desde`: en ese segundo). */
    viajarAElCairo(desde = 0) {
      viajeElCairo.empezar(desde);
    },
    /** El viaje a El Cairo: `madrid` (aún en Roma), `viajando` o `paris` (ya en El Cairo). */
    get viajeElCairo() {
      return viajeElCairo.estado;
    },
    /** El viaje por el Portal de la Gran Pirámide a Tokio (`desde`: en ese segundo). */
    viajarATokio(desde = 0) {
      viajeTokio.empezar(desde);
    },
    /** El viaje a Tokio: `madrid` (aún en El Cairo), `viajando` o `paris` (ya en Tokio). */
    get viajeTokio() {
      return viajeTokio.estado;
    },
    /** El viaje por el Portal de la pagoda a Río (`desde`: en ese segundo). */
    viajarARio(desde = 0) {
      viajeRio.empezar(desde);
    },
    /** El viaje a Río: `madrid` (aún en Tokio), `viajando` o `paris` (ya en Río). */
    get viajeRio() {
      return viajeRio.estado;
    },
    /** El viaje por el Portal del Corcovado a Sídney (`desde`: en ese segundo). */
    viajarASidney(desde = 0) {
      viajeSidney.empezar(desde);
    },
    /** El viaje a Sídney: `madrid` (aún en Río), `viajando` o `paris` (ya en Sídney). */
    get viajeSidney() {
      return viajeSidney.estado;
    },
    /** El viaje por el Portal de la Ópera a Marrakech (`desde`: en ese segundo). */
    viajarAMarrakech(desde = 0) {
      viajeMarrakech.empezar(desde);
    },
    /** El viaje a Marrakech: `madrid` (aún en Sídney), `viajando` o `paris` (ya en Marrakech). */
    get viajeMarrakech() {
      return viajeMarrakech.estado;
    },
    /** El viaje por el Portal de la Koutoubia a Machu Picchu (`desde`: en ese segundo). */
    viajarAMachuPicchu(desde = 0) {
      viajeMachuPicchu.empezar(desde);
    },
    /** El viaje a Machu Picchu: `madrid` (aún en Marrakech), `viajando` o `paris` (ya en Machu Picchu). */
    get viajeMachuPicchu() {
      return viajeMachuPicchu.estado;
    },
    /** El viaje por el Portal de San Basilio a Grecia (`desde`: en ese segundo). */
    viajarAGrecia(desde = 0) {
      viajeGrecia.empezar(desde);
    },
    /** El viaje a Grecia: `madrid` (aún en Rusia), `viajando` o `paris` (ya en Grecia). */
    get viajeGrecia() {
      return viajeGrecia.estado;
    },
    /** El viaje por el Portal del Partenón a China (`desde`: en ese segundo). */
    viajarAChina(desde = 0) {
      viajeChina.empezar(desde);
    },
    /** El viaje a China: `madrid` (aún en Grecia), `viajando` o `paris` (ya en China). */
    get viajeChina() {
      return viajeChina.estado;
    },
    /** El viaje por el Portal de la Gran Muralla a la India (`desde`: en ese segundo). */
    viajarAIndia(desde = 0) {
      viajeIndia.empezar(desde);
    },
    /** El viaje a la India: `madrid` (aún en China), `viajando` o `paris` (ya en la India). */
    get viajeIndia() {
      return viajeIndia.estado;
    },
    /** El viaje por el Portal del Palacio de los Vientos a México (`desde`: en ese segundo). */
    viajarAMexico(desde = 0) {
      viajeMexico.empezar(desde);
    },
    /** El viaje a México: `madrid` (aún en la India), `viajando` o `paris` (ya en México). */
    get viajeMexico() {
      return viajeMexico.estado;
    },
    /** El viaje por el Portal del Huayna Picchu a Rusia (`desde`: en ese segundo). */
    viajarARusia(desde = 0) {
      viajeRusia.empezar(desde);
    },
    /** El viaje a Rusia: `madrid` (aún en Machu Picchu), `viajando` o `paris` (ya en Rusia). */
    get viajeRusia() {
      return viajeRusia.estado;
    },
    /** El viaje por el Portal del Empire State a Roma (`desde`: en ese segundo). */
    viajarARoma(desde = 0) {
      viajeRoma.empezar(desde);
    },
    /** El viaje a Roma: `madrid` (aún en Nueva York), `viajando` o `paris` (ya en Roma). */
    get viajeRoma() {
      return viajeRoma.estado;
    },
    /** El viaje por el Portal de la Torre Eiffel a Londres (`desde`: en ese segundo). */
    viajarALondres(desde = 0) {
      viajeLondres.empezar(desde);
    },
    /** El viaje a Londres: `madrid` (aún en París), `viajando` o `paris` (ya en Londres). */
    get viajeLondres() {
      return viajeLondres.estado;
    },
    /** Suelta partículas junto al escalador (para probar y grabar): 'confeti', 'estrella', 'chispa', 'destello', 'vida', 'polvo'. */
    soltar(efecto: 'confeti' | 'estrella' | 'chispa' | 'destello' | 'vida' | 'polvo' = 'confeti', cuantas?: number) {
      const e = jugador.escalador;
      particulas.soltar(efecto, e.x, e.y + (efecto === 'polvo' ? 0.05 : 1.5), e.z, cuantas, efecto === 'polvo' ? colorPolvo(e.x, e.y, e.z) : undefined);
    },
    /** Lo que ocupa cada parte de la escena en la tarjeta gráfica (MB de geometría; decisión 069, para el móvil). */
    /**
     * Lo que cuesta dibujar cada parte de lo que se ve (decisión 106): apaga una a una las partes de cada
     * grupo visible de la escena, vuelve a pintar y apunta cuántas llamadas y triángulos se ahorran (y,
     * aparte, cuántos solo de su sombra). `grupo/parte` = el nombre de la parte (o su número en el `grupo.add(…)`).
     */
    costePorParte() {
      const medir = () => {
        mundo.renderer.render(mundo.escena, mundo.camara);
        const { calls, triangles } = mundo.renderer.info.render;
        return { calls, triangles };
      };
      const total = medir();
      const partes: { parte: string; llamadas: number; triangulos: number; sombraLlamadas: number; sombraTriangulos: number }[] = [];
      mundo.escena.children.forEach((hijo, i) => {
        if (!hijo.visible) return;
        const nombre = hijo.name || `${hijo.type}${i}`;
        const piezas = hijo.children.length > 1 ? hijo.children : [hijo];
        piezas.forEach((p, j) => {
          if (!p.visible) return;
          p.visible = false;
          const sin = medir();
          p.visible = true;
          // Y solo su sombra: sin que la proyecte (lo que se ahorra en la pasada de las sombras).
          const proyectan: THREE.Object3D[] = [];
          p.traverse((o) => {
            if (o.castShadow) proyectan.push(o);
          });
          for (const o of proyectan) o.castShadow = false;
          const sinSombra = medir();
          for (const o of proyectan) o.castShadow = true;
          const ahorro = { llamadas: total.calls - sin.calls, triangulos: total.triangles - sin.triangles, sombraLlamadas: total.calls - sinSombra.calls, sombraTriangulos: total.triangles - sinSombra.triangles };
          if (ahorro.llamadas > 0 || ahorro.triangulos > 0) partes.push({ parte: piezas.length > 1 ? `${nombre}/${p.name || j}` : nombre, ...ahorro });
        });
      });
      return { total, partes: partes.sort((a, b) => b.triangulos - a.triangulos) };
    },
    memoria() {
      const mb: Record<string, number> = {};
      const vistas = new Set<THREE.BufferGeometry>();
      for (const hijo of mundo.escena.children) {
        let bytes = 0;
        hijo.traverse((o) => {
          const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
          if (!g || vistas.has(g)) return;
          vistas.add(g);
          for (const a of Object.values(g.attributes)) bytes += (a as THREE.BufferAttribute).array.byteLength;
          if (g.index) bytes += g.index.array.byteLength;
        });
        const nombre = hijo.name || hijo.type;
        mb[nombre] = Math.round(((mb[nombre] ?? 0) + bytes / 1e6) * 10) / 10;
      }
      // Y las texturas (cada una, ancho × alto × 4 bytes, y un tercio más con sus mipmaps).
      const texturas = new Set<THREE.Texture>();
      mundo.escena.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        for (const x of Array.isArray(m) ? m : m ? [m] : []) {
          for (const v of Object.values(x)) if (v instanceof THREE.Texture && estaPintada(v)) texturas.add(v); // las de sitios aún sin visitar no ocupan nada
        }
      });
      let tex = 0;
      for (const t of texturas) {
        const img = t.image as { width?: number; height?: number } | undefined;
        tex += (img?.width ?? 0) * (img?.height ?? 0) * 4 * 1.33;
      }
      mb.texturas = Math.round(tex / 1e5) / 10;
      mb.numeroDeTexturas = texturas.size;
      // Cuántas hay de cada tamaño (las grandes son las que pesan).
      for (const t of texturas) {
        const img = t.image as { width?: number; height?: number } | undefined;
        const k = `${img?.width}x${img?.height}`;
        mb[k] = (mb[k] ?? 0) + 1;
      }
      return mb;
    },
    /** Cuántas partículas hay encendidas. */
    get particulas() {
      return particulas.vivas();
    },
    /** La música que suena (`cueva`, `valencia`, `paris`…) o null antes del primer clic o tecla. */
    get musica() {
      return audio.musicaSonando();
    },
        /** El viaje por el Portal: `madrid`, `viajando` o `paris`. */
    get viajePortal() {
      return viajePortal.estado;
    },
    /** El Portal: −1 cerrado; si no, los segundos desde que empezó a abrirse. */
    get portal() {
      return tPortal;
    },
    /** Sube al tren sin ir hasta él (para probar la escena; `desde`: en ese segundo). */
    viajarEnTren(desde = 0) {
      if (viajeTren.estado === 'valencia') viajeTren.empezar(desde);
    },
    /** El tren: `valencia` (esperando), `viajando` o `madrid`. */
    get tren() {
      return viajeTren.estado;
    },
    /** Sonido: si el navegador ya lo deja sonar («running») y si está silenciado. */
    get sonido() {
      return { estado: audio.estado(), silenciado: audio.silenciado() };
    },
    /** En la carrera: encima de la meta de la etapa en curso (cae y se posa); `lado`: m de lado (en z). Para las pruebas de red. */
    irAMeta(lado = 0) {
      const m = (carrera ? carrera.pantallaActual() : pantallas[0]!).puntoDeMeta;
      const p = { x: m.x, y: m.y + 1, z: m.z + lado };
      Object.assign(jugador.escalador, { ...p, vx: 0, vy: 0, vz: 0, enSuelo: false });
      Object.assign(anterior, p);
    },
    /** El anfitrión empieza la carrera (lo mismo que el botón; `tipo`: 'rapida-0', 'maraton'…). */
    empezarCarrera(conOrdenador = true, tipo?: string) {
      carrera?.alEmpezar(conOrdenador, tipo);
    },
    /** En la carrera: el cuerpo justo en la estrella de cima `cual` (0-2) de la etapa en curso. Para las pruebas. */
    irAEstrella(cual = 0) {
      const s = carrera?.pantallaActual().estrellas[cual];
      if (!s) return;
      const p = { x: s.x, y: s.y - 0.9, z: s.z };
      Object.assign(jugador.escalador, { ...p, vx: 0, vy: 0, vz: 0, enSuelo: false });
      Object.assign(anterior, p);
    },
    /** Estado de la carrera: fase, ronda, tiempo, participantes y llegadas. */
    get carrera() {
      return carrera?.resumen() ?? null;
    },
    /** Estado de la red: sala, quién está, quién es el anfitrión y dónde se ve a cada rival. */
    get red() {
      if (!sala) return null;
      return {
        codigo: sala.codigo,
        semilla,
        yo: sala.yo.nombre,
        /** Mi id en la sala y si he entrado con el de antes, tras recargar la página (decisión 122). */
        id: sala.yo.id,
        volvio: sala.volvio,
        anfitrion: sala.anfitrion()?.nombre,
        miembros: sala.miembros().map((m) => m.nombre),
        rivales: rivales.vistos(),
        /** Lo opaco que se ve cada rival (decisión 123: medio transparentes; el que sigue la cámara, 1). */
        opacidades: Object.fromEntries([...rivales.opacidades()].map(([id, o]) => [sala!.miembros().find((m) => m.id === id)?.nombre ?? id, o])),
        /** ¿Recién entrado, con «Conectando…» delante hasta saber si hay una carrera en marcha? (decisión 123) */
        entrando: carrera?.entrando() ?? false,
        /** Con cuántos hay enlace directo (WebRTC) y cuántos otros hay en la sala (decisión 107). */
        enlaces: sala.enlaces(),
        /** ¿Hay conexión con la sala? Y de quién no llega nada (decisión 119). */
        conectada: sala.conectada(),
        sinSenal: [...rivales.sinSenal(performance.now())].map((id) => sala!.miembros().find((m) => m.id === id)?.nombre ?? id),
      };
    },
  },
});
