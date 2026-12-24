/*
 * El movimiento del escalador. LÓGICA PURA (sin Three.js ni DOM): recibe las
 * órdenes del paso y una función que dice dónde está el suelo, y avanza un
 * paso fijo. Así se prueba sola y en la carrera servirá igual para todos.
 *
 * - Movimiento relativo a la cámara: «adelante» es siempre hacia donde mira.
 * - Aceleración y frenado: no arranca ni para en seco.
 * - Salto, doble salto, tiempo coyote y salto guardado (buffer).
 * - No puede meterse en la roca (la pared del pozo, o en la ladera el
 *   pasillo, la colina y la montaña: `Limite`): se desliza por ella.
 * - Se agarra al borde de un saliente si se queda corto y trepa (idea I3).
 * - En una cuesta de hielo (los salientes de la montaña, decisión 041) se
 *   desliza cuesta abajo, hacia la pared; con crampones, menos.
 * - En el aire, el viento (las ráfagas de la montaña, decisión 042) lo lleva
 *   de lado; de pie no se nota.
 * - Andando sube solo los peldaños de una escalera (decisión 047): lo que
 *   esté hasta `escalon` m por encima de los pies. Más alto, se salta.
 * - Y lo que es más alto que un escalón (hasta lo alto del cuerpo) no se
 *   atraviesa: un andén, un bordillo alto, un bloque, el lado de un saliente
 *   (decisión 082). Se desliza a lo largo.
 */
import { CONFIG } from '../config.ts';
import { limitePozo, type Limite } from '../reglas/ladera.ts';
import { GROSOR_MAX } from '../reglas/torre.ts';

const C = CONFIG.escalador;
export const VELOCIDAD_SALTO = Math.sqrt(2 * C.gravedad * C.alturaSalto);
export const VELOCIDAD_DOBLE_SALTO = Math.sqrt(2 * C.gravedad * C.alturaDobleSalto);

/** Lo que decide la animación (la animación sigue al estado, no a las teclas). */
export type Postura = 'quieto' | 'corriendo' | 'subiendo' | 'cayendo' | 'dobleSalto' | 'colgado' | 'trepando' | 'cuerda' | 'piolets';

/**
 * Dónde está el suelo bajo (x, z) sin pasar de `techo` (ver reglas/torre.ts).
 * Si trae `resbala`, solo resbalan las cuestas donde diga (el hielo de la
 * montaña); sin él, todas. Así la rampa del Portal no es de hielo (decisión 050).
 */
export type Suelo = ((x: number, z: number, techo: number) => number) & {
  resbala?: (x: number, z: number) => boolean;
  /**
   * Dónde el suelo es una pista de hielo llana (la de la Plaza Roja, decisión
   * 146): se acelera y se frena mucho más despacio, como patinando.
   */
  patina?: (x: number, z: number) => boolean;
  /**
   * Lo grueso (m) de lo que tiene la cara de arriba en `arriba` bajo (x, z):
   * el de su saliente, o 0 si no se sabe (decisión 084, reglas/grosores.ts).
   * Sin él, todo se trata solo por su cara de arriba (como antes).
   */
  grosor?: (x: number, z: number, arriba: number) => number;
  /**
   * A qué altura hay un techo macizo sobre (x, z) (Infinity: ninguno). No es
   * algo que se pise: solo para la cabeza. El del pasillo de la montaña
   * (decisión 132): con el doble salto se atravesaba.
   */
  techo?: (x: number, z: number) => number;
  /** ¿Es de los bloques que se caen (decisión 141) el que tiene la cara de arriba en `y` bajo (x, z)? ¿Se ha caído ya? */
  tiembla?: (x: number, z: number, y: number) => boolean;
  falta?: (x: number, z: number, y: number) => boolean;
};

/** El paracaídas (decisión 046): sin él, puesto (plegado a la espalda) o abierto. */
export type Paracaidas = 'sin' | 'puesto' | 'abierto';

export interface Ordenes {
  /** −1 (izquierda) a 1 (derecha). */
  moverX: number;
  /** −1 (atrás) a 1 (adelante). */
  moverY: number;
  /** Solo es true en el paso en que se pulsa. */
  saltar: boolean;
  /** Hacia dónde mira la cámara (rad): ver mundo/camara.ts. */
  giroCamara: number;
  /** Corriendo solo (manteniendo una tecla de moverse por el suelo): por el suelo, más rápido. */
  correrSolo?: boolean;
  /** Con la ayuda de la caída lenta (jugando solo, decisión 127): las caídas grandes se frenan. */
  caidaLenta?: boolean;
  /** Manteniendo la tecla de los piolets (reglas/equipo.ts, decisión 143). */
  escalar?: boolean;
}

/** Dónde está agarrado: el borde de un saliente. */
export interface Agarre {
  /** Altura de la cara de arriba del saliente (m). */
  y: number;
  /** Dirección horizontal hacia el saliente (unitaria). */
  dx: number;
  dz: number;
  /** Dónde cuelga (los pies) y dónde acaba de pie al trepar. */
  colgadoX: number;
  colgadoY: number;
  colgadoZ: number;
  arribaX: number;
  arribaZ: number;
}

export interface Escalador {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Hacia dónde mira el escalador (rad, 0 = +z). */
  orientacion: number;
  enSuelo: boolean;
  /** Saltos que le quedan en el aire (el doble salto). */
  saltosAereos: number;
  coyote: number;
  bufferSalto: number;
  /** Tiempo que le queda a la voltereta del doble salto. */
  voltereta: number;
  /** Punto más alto desde que dejó el suelo (para el daño por caída, sesión 4). */
  alturaMaxima: number;
  /** Agarrado a un borde (colgado o trepando), o null. */
  agarre: Agarre | null;
  /** Tiempo que le queda para acabar de trepar; 0 = colgado o sin agarrar. */
  trepar: number;
  /** Tiempo que le queda sin poder agarrarse (justo después de soltarse). */
  sinAgarre: number;
  /** Lleva los crampones puestos (los pone reglas/ladera.ts al salir a la nieve). */
  crampones: boolean;
  /** El paracaídas: se lo pone main.ts al llegar al mirador del Palau. */
  paracaidas: Paracaidas;
  postura: Postura;
}

/** Lo que ha pasado en el paso (para sonidos, daño y animaciones). */
export interface Sucesos {
  salto: boolean;
  dobleSalto: boolean;
  /** Metros que ha caído si acaba de aterrizar; 0 si no. */
  aterrizaje: number;
  /** Se acaba de agarrar a un borde. */
  agarre: boolean;
  /** Se acaba de abrir el paracaídas. */
  paracaidas?: boolean;
}

export function crearEscalador(x: number, y: number, z: number): Escalador {
  return {
    x, y, z, vx: 0, vy: 0, vz: 0,
    orientacion: 0,
    enSuelo: true,
    saltosAereos: 1,
    coyote: 0,
    bufferSalto: 0,
    voltereta: 0,
    alturaMaxima: y,
    agarre: null,
    trepar: 0,
    sinAgarre: 0,
    crampones: false,
    paracaidas: 'sin',
    postura: 'quieto',
  };
}

/** Acerca `actual` a `objetivo` como mucho `max`. */
function acercar(actual: number, objetivo: number, max: number): number {
  const d = objetivo - actual;
  return Math.abs(d) <= max ? objetivo : actual + Math.sign(d) * max;
}

/** ¿Lleva ya caído lo bastante para que la caída lenta (si está puesta) le frene? (decisión 127) */
export function enCaidaGrande(e: Escalador): boolean {
  return !e.enSuelo && !e.agarre && e.paracaidas !== 'abierto' && e.vy < 0 && e.alturaMaxima - e.y > C.caidaLentaDesde;
}

/** Sin viento (dentro de la cueva). */
const SIN_VIENTO = { x: 0, z: 0 };

/** `viento`: velocidad del aire donde está (m/s); solo cuenta en el aire. */
export function pasoEscalador(
  e: Escalador,
  o: Ordenes,
  suelo: Suelo,
  paso: number,
  limite: Limite = limitePozo,
  viento: { x: number; z: number } = SIN_VIENTO,
): Sucesos {
  const sucesos: Sucesos = { salto: false, dobleSalto: false, aterrizaje: 0, agarre: false };

  // 1 · Dirección deseada, relativa a la cámara. La cámara está en
  //     (sin giro, cos giro) respecto al escalador: adelante es lo contrario.
  const sin = Math.sin(o.giroCamara);
  const cos = Math.cos(o.giroCamara);
  let dx = -sin * o.moverY + cos * o.moverX;
  let dz = -cos * o.moverY - sin * o.moverX;
  const largo = Math.hypot(dx, dz);
  if (largo > 1) {
    // En diagonal no se corre más rápido.
    dx /= largo;
    dz /= largo;
  }

  // Agarrado a un borde, el movimiento normal no cuenta.
  if (e.agarre) {
    pasoAgarrado(e, e.agarre, o.saltar, dx, dz, paso, suelo, limite);
    return sucesos;
  }
  e.sinAgarre = Math.max(e.sinAgarre - paso, 0);

  // 1b · Nunca dentro de algo macizo (decisión 126). Hasta aquí, quien ya estaba dentro de algo
  //      (por lo que fuera: aparecer encima, un fallo de un paso) no se frenaba, y lo atravesaba.
  //      Ahora, como en los motores de física, se le saca al sitio libre más cerca: encima si casi
  //      lo tenía a los pies, o a un lado. Como mucho dura un paso: no se ve.
  sacarDeLoMacizo(e, suelo, limite);

  // 2 · Velocidad horizontal: acelera hacia la deseada, frena al soltar. En
  //     una cuesta de hielo, la deseada lleva además el deslizamiento; en el
  //     aire, el viento (como una corriente: sin pulsar, se va con ella).
  //     Con el paracaídas abierto, sin pulsar planea hacia donde mira.
  const conParacaidas = e.paracaidas === 'abierto';
  const quiere = largo > 0.01;
  const control = e.enSuelo ? 1 : conParacaidas ? C.paracaidasControl : C.controlAire;
  const patinando = e.enSuelo && suelo.patina?.(e.x, e.z) === true;
  const cambio = (quiere || conParacaidas ? C.aceleracion : C.frenado) * control * paso * (patinando ? C.patinar : 1);
  const deriva = e.enSuelo ? deslizamiento(e, suelo) : viento;
  const deslizando = e.enSuelo && !quiere && Math.hypot(deriva.x, deriva.z) > 0.01;
  // Corriendo solo, más rápido, pero solo por el suelo (en el aire, como siempre: no se pasa los saltos).
  const maxima = conParacaidas ? C.paracaidasVelocidad : o.correrSolo && e.enSuelo ? C.velocidadCorrerSolo : C.velocidad;
  if (conParacaidas && !quiere) {
    dx = Math.sin(e.orientacion) * (C.paracaidasPlaneo / maxima);
    dz = Math.cos(e.orientacion) * (C.paracaidasPlaneo / maxima);
  }
  const objetivoX = dx * maxima + deriva.x;
  const objetivoZ = dz * maxima + deriva.z;
  // Se acerca como vector (no eje a eje) para que la diagonal frene igual.
  const ddx = objetivoX - e.vx;
  const ddz = objetivoZ - e.vz;
  const dif = Math.hypot(ddx, ddz);
  if (dif <= cambio) {
    e.vx = objetivoX;
    e.vz = objetivoZ;
  } else {
    e.vx += (ddx / dif) * cambio;
    e.vz += (ddz / dif) * cambio;
  }

  // 3 · Girarse hacia donde va.
  //     Deslizándose sin pulsar nada no se gira: resbala tal como está.
  const rapidez = deslizando ? 0 : Math.hypot(e.vx, e.vz);
  if (rapidez > 0.5) {
    const deseada = Math.atan2(e.vx, e.vz);
    let giro = deseada - e.orientacion;
    giro = Math.atan2(Math.sin(giro), Math.cos(giro)); // el camino corto
    e.orientacion += acercar(0, giro, C.giro * paso);
  }

  // 4 · Saltos.
  e.coyote = Math.max(e.coyote - paso, 0);
  e.bufferSalto = Math.max(e.bufferSalto - paso, 0);
  e.voltereta = Math.max(e.voltereta - paso, 0);
  // Con el paracaídas abierto no se salta.
  if (o.saltar && !conParacaidas) e.bufferSalto = C.bufferSalto;

  if (e.bufferSalto > 0) {
    if (e.enSuelo || e.coyote > 0) {
      e.vy = VELOCIDAD_SALTO;
      e.enSuelo = false;
      e.coyote = 0;
      e.bufferSalto = 0;
      e.saltosAereos = 1;
      e.alturaMaxima = e.y;
      sucesos.salto = true;
    } else if (e.saltosAereos > 0) {
      e.vy = VELOCIDAD_DOBLE_SALTO;
      e.saltosAereos = 0;
      e.bufferSalto = 0;
      e.voltereta = C.voltereta;
      sucesos.dobleSalto = true;
    }
  }

  // 5 · Gravedad. Con el paracaídas, la caída se frena hasta su velocidad.
  e.vy = Math.max(e.vy - C.gravedad * paso, -C.velocidadMaxCaida);
  if (conParacaidas && e.vy < -C.paracaidasCaida) e.vy = Math.min(e.vy + (C.paracaidasFreno + C.gravedad) * paso, -C.paracaidasCaida);
  // 5b · La caída lenta (decisión 127): en una caída grande, también se frena. Los metros
  //      caídos (y el daño, si llega abajo) se cuentan igual.
  if (o.caidaLenta && enCaidaGrande(e) && e.vy < -C.caidaLentaVelocidad) e.vy = Math.min(e.vy + (C.caidaLentaFreno + C.gravedad) * paso, -C.caidaLentaVelocidad);

  // 6 · Moverse en horizontal sin meterse en la roca.
  //     (La velocidad de antes de chocar, para saber hacia qué borde se iba al agarrarse.)
  //     ¿Empieza el paso fuera de todo? Entonces lo acaba fuera (10, decisión 125).
  const xInicio = e.x;
  const yInicio = e.y;
  const zInicio = e.z;
  const fueraAlEmpezar = !hayPared(suelo, e.x, e.z, e.y);
  const vxAntes = e.vx;
  const vzAntes = e.vz;
  const xAntes = e.x;
  const zAntes = e.z;
  e.x += e.vx * paso;
  e.z += e.vz * paso;
  const choque = limite(e, e.y);
  if (choque) {
    // Quitar la parte de la velocidad que empuja contra la roca (se desliza).
    const contra = e.vx * choque.nx + e.vz * choque.nz;
    if (contra > 0) {
      e.vx -= contra * choque.nx;
      e.vz -= contra * choque.nz;
    }
  }
  // 6b · Ni meterse en lo que es más alto que un escalón (decisión 082).
  noMeterseEnLoAlto(e, xAntes, zAntes, suelo);

  // 7 · Moverse en vertical. Al bajar, el suelo que cuenta es el que estaba
  //     por debajo de los pies ANTES de moverse: así no se cuela ni cayendo rápido.
  //     Bajando una cuesta se queda pegado al suelo (si no, iría a saltitos).
  //     Andando, se sube solo a un peldaño (hasta `escalon` m: decisión 047).
  const yAntes = e.y;
  const yNueva = e.y + e.vy * paso;
  if (e.vy <= 0) {
    const s = suelo(e.x, e.z, e.y + (e.enSuelo ? C.escalon : 0.05));
    const pegado = e.enSuelo && e.y - s <= C.pegarseAlSuelo;
    if (yNueva <= s || pegado) {
      if (!e.enSuelo) sucesos.aterrizaje = Math.max(e.alturaMaxima - s, 0);
      e.y = s;
      e.vy = 0;
      e.enSuelo = true;
      e.saltosAereos = 1;
      e.alturaMaxima = s;
      // Al tocar el suelo se recoge el paracaídas (queda puesto, para la próxima).
      if (e.paracaidas === 'abierto') e.paracaidas = 'puesto';
    } else {
      if (e.enSuelo) e.coyote = C.coyote; // acaba de salir por un borde
      e.y = yNueva;
      e.enSuelo = false;
    }
  } else {
    // Subiendo: con la cabeza contra la cara de abajo de un saliente, se para ahí (decisión 084)…
    // salvo que esté en su borde: entonces se le aparta un poco a un lado y sigue subiendo pegado
    // a su canto (decisión 121). Lo mismo si solo se le mete en el saliente el borde del cuerpo:
    // antes se colaba dentro y, ya dentro, lo atravesaba (6b no frena a quien ya está dentro).
    const techo = techoAlSubir(suelo, e.x, e.z, e.y, yNueva);
    const yAntesDeSubir = e.y;
    const yaMetido = metidoEnUnCanto(suelo, e.x, e.z, yAntesDeSubir);
    e.y = yNueva;
    if (techo !== null) {
      if (!apartar(e, suelo, limite, false)) {
        e.y = techo - C.alto;
        e.vy = 0;
      }
    } else if (!yaMetido && metidoEnUnCanto(suelo, e.x, e.z, e.y) && !apartar(e, suelo, limite, false)) {
      e.y = yAntesDeSubir;
      e.vy = 0;
    }
    // El techo del pasillo (decisión 132): ahí la cabeza se para siempre, no hay canto por el que apartarse.
    const fijo = (suelo.techo?.(e.x, e.z) ?? Infinity) - C.alto;
    if (e.y > fijo && yAntesDeSubir <= fijo + 1e-6) {
      e.y = fijo;
      e.vy = 0;
    }
    e.enSuelo = false;
  }
  if (!e.enSuelo) e.alturaMaxima = Math.max(e.alturaMaxima, e.y);
  // 7b · Al cambiar de altura, una pared inclinada (la cara de la pirámide, por fuera; las
  //      patas de la Eiffel o el pie del Palau, por dentro) se le echa encima: otra vez fuera de
  //      lo que choca, a la altura nueva (el lobo probador vio que, cayendo o saltando pegado a
  //      ella, se metía 10-17 cm varios pasos seguidos; decisiones 092 y 093).
  if (e.y !== yAntes) {
    const { x, z } = e;
    limite(e, e.y);
    // Resbalando por una pared muy tumbada (lo alto de la cáscara del Palau), no más rápido de lo que se corre (decisión 134).
    const aparta = Math.hypot(e.x - x, e.z - z);
    const baja = yAntes - e.y;
    const maximo = C.velocidadCorrerSolo * paso;
    if (!e.enSuelo && baja > 0 && aparta > maximo && aparta > baja * 1.2) {
      e.x = x;
      e.z = z;
      e.y = yAntes - (baja * maximo) / aparta;
      e.vy *= maximo / aparta;
      limite(e, e.y);
    }
  }
  // 7c · Ni meterse en algo al bajar (decisión 121): cayendo junto a un saliente, el contorno del
  //      cuerpo se metía en él (el suelo se mira solo en el centro) y, ya dentro, lo atravesaba.
  //      Se le aparta a un lado (o, si no hay hueco, se queda a la altura de antes).
  if (e.y < yAntes && hayPared(suelo, e.x, e.z, e.y) && !hayPared(suelo, e.x, e.z, yAntes) && !apartar(e, suelo, limite, e.enSuelo)) {
    e.y = yAntes;
    e.vy = 0;
  }
  // 7d · Y lo de antes no basta cuando una pared inclinada (la montaña, el Palau por dentro) le empuja
  //      contra el lado de un saliente pegado a ella: la pared le metía en el bloque a la vez a la altura
  //      de antes y a la nueva, 7c no lo veía y, ya dentro, lo atravesaba (Gabi: «como si fuera mago que
  //      atraviesa la materia»). Quien empezó el paso fuera de todo lo acaba fuera (decisión 125): se le
  //      aparta y, si no hay hueco, vuelve a donde empezó el paso. Subiendo, solo cuenta lo que tiene
  //      grosor: lo que no (un saliente sin él) se atraviesa desde abajo, como siempre.
  const metido = e.y > yAntes ? hayParedSolida(suelo, e.x, e.z, e.y) : hayPared(suelo, e.x, e.z, e.y);
  if (fueraAlEmpezar && metido && !apartar(e, suelo, limite, e.enSuelo)) {
    if (!hayPared(suelo, xInicio, zInicio, e.y) && libreDeLimite(limite, xInicio, zInicio, e.y)) {
      e.x = xInicio;
      e.z = zInicio;
    } else {
      e.x = xInicio;
      e.y = yInicio;
      e.z = zInicio;
      if (e.vy > 0) e.vy = 0;
    }
    e.vx = 0;
    e.vz = 0;
  }

  // 8 · El paracaídas: cayendo y con el suelo muy abajo, se abre solo. Abierto
  //     no hay daño por caída (se cuenta desde donde va) ni se agarra a nada.
  if (e.paracaidas === 'puesto' && !e.enSuelo && e.vy < 0 && e.y - suelo(e.x, e.z, e.y) > C.paracaidasAbrir) {
    e.paracaidas = 'abierto';
    e.voltereta = 0;
    sucesos.paracaidas = true;
  }
  if (e.paracaidas === 'abierto') e.alturaMaxima = e.y;

  // 9 · ¿Se queda corto? Agarrarse al borde que tenga delante.
  if (!e.enSuelo && e.paracaidas !== 'abierto' && intentarAgarre(e, yAntes, suelo, limite, vxAntes, vzAntes)) {
    sucesos.agarre = true;
    return sucesos;
  }

  // 10 · Postura (la usa la animación).
  e.postura = e.enSuelo
    ? rapidez > 0.5 ? 'corriendo' : 'quieto'
    : e.voltereta > 0 ? 'dobleSalto' : e.vy > 0 ? 'subiendo' : 'cayendo';

  return sucesos;
}

/** El contorno del cuerpo: el centro y 8 puntos alrededor, casi a su radio (decisión 082). */
const CONTORNO: readonly (readonly [number, number])[] = [[0, 0], ...Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4) * C.radio * 0.95, Math.sin((k * Math.PI) / 4) * C.radio * 0.95] as const)];

/**
 * ¿Hay algo que ocupe el cuerpo (centrado en x, z) con los pies en `y`, en
 * algún punto de su contorno (no solo el centro: si no, medio cuerpo se metía
 * en el bordillo)? Lo que tenga la cara de arriba entre un escalón y lo alto
 * del cuerpo (decisión 082) o, si es un saliente, su canto: la cara de arriba
 * por encima de la cabeza pero la de abajo por debajo de ella (decisión 084).
 */
export function hayPared(suelo: Suelo, x: number, z: number, y: number): boolean {
  for (const [dx, dz] of CONTORNO) {
    if (suelo(x + dx, z + dz, y + C.alto) > y + C.escalon + 1e-6) return true;
    if (suelo.grosor && cantoEncima(suelo, x + dx, z + dz, y + C.alto, y + C.alto + GROSOR_MAX) !== null) return true;
  }
  return false;
}

/** Cuántos puntos del contorno del cuerpo están dentro de algo (lo mismo que mira `hayPared`). */
function puntosDentro(suelo: Suelo, x: number, z: number, y: number): number {
  let n = 0;
  for (const [dx, dz] of CONTORNO) {
    if (suelo(x + dx, z + dz, y + C.alto) > y + C.escalon + 1e-6) n++;
    else if (suelo.grosor && cantoEncima(suelo, x + dx, z + dz, y + C.alto, y + C.alto + GROSOR_MAX) !== null) n++;
  }
  return n;
}

/** Como `hayPared`, pero solo con lo que tiene grosor (lo que no, se atraviesa desde abajo). */
function hayParedSolida(suelo: Suelo, x: number, z: number, y: number): boolean {
  if (!suelo.grosor) return false;
  for (const [dx, dz] of CONTORNO) {
    const arriba = suelo(x + dx, z + dz, y + C.alto);
    if (arriba > y + C.escalon + 1e-6 && suelo.grosor(x + dx, z + dz, arriba) > 0) return true;
    if (cantoEncima(suelo, x + dx, z + dz, y + C.alto, y + C.alto + GROSOR_MAX) !== null) return true;
  }
  return false;
}

/**
 * La cara de abajo más baja de un saliente que tenga la cara de arriba entre
 * `desde` y `hasta` en (x, z) y la de abajo por debajo de `hasta`… pero que
 * se meta por debajo de `desde` (null si no hay). Se buscan varios, por si hay
 * uno encima de otro.
 */
function cantoEncima(suelo: Suelo, x: number, z: number, desde: number, hasta: number): number | null {
  let techo = hasta;
  let canto: number | null = null;
  for (let k = 0; k < 4; k++) {
    const arriba = suelo(x, z, techo);
    if (arriba <= desde) break;
    const abajo = arriba - (suelo.grosor?.(x, z, arriba) ?? 0);
    if (abajo < desde - 1e-6 && arriba > desde) canto = canto === null ? abajo : Math.min(canto, abajo);
    techo = arriba - 1e-3;
  }
  return canto;
}

/**
 * La cara de abajo del saliente más bajo con el que se da la cabeza al subir
 * de `y0` a `y1` (pies) en (x, z), o null (decisión 084). Solo lo que estaba
 * entero por encima de la cabeza al empezar el paso: si ya estaba dentro, no.
 */
function techoAlSubir(suelo: Suelo, x: number, z: number, y0: number, y1: number): number | null {
  if (!suelo.grosor || !C.chocarCabeza) return null;
  const cabeza0 = y0 + C.alto;
  const cabeza1 = y1 + C.alto;
  let techo = cabeza1 + GROSOR_MAX;
  let mejor: number | null = null;
  for (let k = 0; k < 4; k++) {
    const arriba = suelo(x, z, techo);
    if (arriba <= cabeza0) break;
    const g = suelo.grosor(x, z, arriba);
    const abajo = arriba - g;
    if (g > 0 && abajo >= cabeza0 - 1e-6 && abajo < cabeza1) mejor = mejor === null ? abajo : Math.min(mejor, abajo);
    techo = arriba - 1e-3;
  }
  return mejor;
}

/**
 * Lo que es más alto que un escalón no se atraviesa (decisión 082). Si al
 * moverse se ha metido en algo así, se desliza a lo largo (prueba a moverse
 * solo en x o solo en z) y, si tampoco, vuelve a donde estaba. Si YA estaba
 * dentro (subiendo a través de un saliente, o al aparecer encima de algo),
 * no se le frena: así nunca se queda atrapado.
 */
function noMeterseEnLoAlto(e: Escalador, xAntes: number, zAntes: number, suelo: Suelo): void {
  if (!hayPared(suelo, e.x, e.z, e.y)) return;
  // Si ya rozaba algo, antes no se le frenaba y, corriendo pegado al zócalo del Palau, se metía entero
  // (la foto de Gabi, decisión 126). Ahora un paso nunca le mete MÁS de lo que ya estaba: se cuentan los
  // puntos del contorno que quedan dentro.
  const antes = puntosDentro(suelo, xAntes, zAntes, e.y);
  if (puntosDentro(suelo, e.x, e.z, e.y) <= antes) return;
  if (puntosDentro(suelo, e.x, zAntes, e.y) <= antes) {
    e.z = zAntes;
    e.vz = 0;
  } else if (puntosDentro(suelo, xAntes, e.z, e.y) <= antes) {
    e.x = xAntes;
    e.vx = 0;
  } else {
    e.x = xAntes;
    e.z = zAntes;
    e.vx = 0;
    e.vz = 0;
  }
}

/**
 * Hacia dónde se prueba a apartar el cuerpo (16 direcciones), de 4 en 4 cm hasta lo justo para sacar
 * el borde del cuerpo (su contorno, a 0,95 del radio). Más lejos se notaría como un tirón (el lobo
 * probador lo apunta como empujón): si hace falta más, es que está debajo y se da con la cabeza.
 */
const DIRECCIONES_APARTAR: readonly (readonly [number, number])[] = Array.from({ length: 16 }, (_, k) => [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)] as const);
const PASO_APARTAR = 0.04;
const MAX_APARTAR = C.radio;
/** Lo que se aparta, como mucho, el sitio donde se cuelga (decisión 125): de 2 en 2 cm hasta medio metro. */
const PASO_COLGAR = 0.02;
const MAX_COLGAR = 0.5;

/** ¿El cuerpo está metido en el canto de un saliente en algún punto de su contorno? */
function metidoEnUnCanto(suelo: Suelo, x: number, z: number, y: number): boolean {
  if (!suelo.grosor) return false;
  for (const [dx, dz] of CONTORNO) if (cantoEncima(suelo, x + dx, z + dz, y + C.alto, y + C.alto + GROSOR_MAX) !== null) return true;
  return false;
}

/**
 * Si el cuerpo está metido en algo que no se atraviesa (`hayPared`), lo aparta
 * lo justo hacia un lado y le quita la velocidad que empuja hacia eso
 * (decisión 121). Con `pisando`, primero busca un sitio donde siga de pie en
 * lo mismo (al acabar de trepar o al aterrizar: que no le tire del saliente).
 * Devuelve false si no hay hueco a menos de su radio (y no le mueve).
 */
function apartar(e: Escalador, suelo: Suelo, limite: Limite, pisando: boolean): boolean {
  if (!hayPared(suelo, e.x, e.z, e.y)) return true;
  for (const exigirSuelo of pisando ? [true, false] : [false]) {
    for (let d = PASO_APARTAR; d <= MAX_APARTAR + 1e-9; d += PASO_APARTAR) {
      for (const [cx, cz] of DIRECCIONES_APARTAR) {
        // El sitio, ya colocado por la pared (la del pozo, la montaña…): si la pared lo devolvía
        // dentro del saliente, antes se daba por bueno igual (decisión 125).
        // Pero sin que la pared lo lleve lejos (la de la avioneta lo sacaba de debajo del ala).
        const sitio = { x: e.x + cx * d, z: e.z + cz * d };
        limite(sitio, e.y);
        if (Math.hypot(sitio.x - e.x, sitio.z - e.z) > MAX_APARTAR + 1e-6) continue;
        if (hayPared(suelo, sitio.x, sitio.z, e.y)) continue;
        if (exigirSuelo && Math.abs(suelo(sitio.x, sitio.z, e.y + C.escalon) - e.y) > 0.05) continue;
        e.x = sitio.x;
        e.z = sitio.z;
        const contra = -(e.vx * cx + e.vz * cz);
        if (contra > 0) {
          e.vx += contra * cx;
          e.vz += contra * cz;
        }
        return true;
      }
    }
  }
  return false;
}

/**
 * Lo macizo (con grosor) que ocupa el centro del cuerpo con los pies en `y`: la cara de arriba de
 * lo que, más alto que un escalón, tiene la de abajo por debajo de la cabeza (decisión 126); null
 * si nada. Lo que no tiene grosor no cuenta: eso se atraviesa desde abajo, como siempre.
 */
export function macizoEnElCentro(suelo: Suelo, x: number, z: number, y: number, deLado = false): number | null {
  // Sin estar subiendo (`deLado`), también lo que llega hasta el suelo (el zócalo del Palau, un bordillo
  // alto): con la cara de arriba por encima de los pies, el centro está dentro (aunque quede a menos de un
  // escalón: cayendo junto al zócalo se quedaba flotando dentro). Subiendo no: lo que no tiene grosor se
  // atraviesa desde abajo. Solo si el mundo sabe los grosores (el del juego): sin ellos, todo se trata
  // por su cara de arriba, como antes.
  if (deLado && suelo.grosor) {
    const arriba = suelo(x, z, y + C.alto);
    if (arriba > y + ENCIMA_DE_LOS_PIES) return arriba;
  }
  if (!suelo.grosor) return null;
  let techo = y + C.alto + GROSOR_MAX;
  for (let k = 0; k < 4; k++) {
    const arriba = suelo(x, z, techo);
    // También si su cara de arriba queda a un escalón o menos de los pies (la losa de Gabi en el Palau):
    // saltando junto a ella se entraba como en un peldaño, sin estar de pie no se subía y, al caer, 7c le
    // devolvía arriba: flotaba dentro. Así se le sube encima, como al peldaño.
    if (arriba <= y + ENCIMA_DE_LOS_PIES) break;
    const g = suelo.grosor(x, z, arriba);
    if (g > 0 && arriba - g < y + C.alto - 1e-6) return arriba;
    techo = arriba - 1e-3;
  }
  return null;
}

/** Lo que tiene que quedar por encima de los pies algo macizo para estar dentro (m): menos es estar encima. */
const ENCIMA_DE_LOS_PIES = 0.02;
/** Hasta dónde se busca a un lado un sitio libre para sacar el cuerpo de algo macizo (m), y de cuánto en cuánto. */
const MAX_SACAR = 1.5;
const PASO_SACAR = 0.05;

/**
 * Si el centro del cuerpo está dentro de algo macizo, lo saca al sitio libre más cerca (decisión 126):
 * encima, si le queda a menos de medio cuerpo de los pies, o a un lado, a la misma altura, hasta
 * `MAX_SACAR`; y si tampoco, encima aunque quede más alto (o encima y un poco a un lado). Le quita la velocidad que le llevaba
 * hacia dentro. Si no hay ningún sitio, lo deja.
 */
function sacarDeLoMacizo(e: Escalador, suelo: Suelo, limite: Limite): void {
  const arriba = macizoEnElCentro(suelo, e.x, e.z, e.y, e.vy <= 0);
  if (arriba === null) return;
  const libre = (x: number, z: number, y: number) => !hayPared(suelo, x, z, y) && macizoEnElCentro(suelo, x, z, y) === null && libreDeLimite(limite, x, z, y);
  let mejor: { x: number; y: number; z: number; d: number } | null = null;
  const subir = arriba - e.y;
  if (subir <= C.alto / 2 && libre(e.x, e.z, arriba)) mejor = { x: e.x, y: arriba, z: e.z, d: subir };
  // A un escalón o menos, siempre encima, como un peldaño: si se le sacara de lado, como eso no es pared,
  // al paso siguiente volvía a entrar andando y se quedaba flotando en el borde (Madrid, decisión 126).
  const peldano = mejor !== null && subir <= C.escalon + 1e-6;
  for (let d = PASO_SACAR; !peldano && d <= MAX_SACAR + 1e-9 && (!mejor || d < mejor.d); d += PASO_SACAR) {
    const sitio = DIRECCIONES_APARTAR.find(([cx, cz]) => libre(e.x + cx * d, e.z + cz * d, e.y));
    if (sitio) {
      mejor = { x: e.x + sitio[0] * d, y: e.y, z: e.z + sitio[1] * d, d };
      break;
    }
  }
  // Muy metido (lejos de los lados y de la cara de arriba, como en una parada ancha): encima igual,
  // y si justo encima hay algo (otro saliente a la altura de la cabeza), encima pero un poco a un lado.
  for (let d = 0; !mejor && d <= MAX_SACAR + 1e-9; d += PASO_SACAR) {
    const sitio = (d === 0 ? [[0, 0] as const] : DIRECCIONES_APARTAR).find(([cx, cz]) => libre(e.x + cx * d, e.z + cz * d, arriba));
    if (sitio) mejor = { x: e.x + sitio[0] * d, y: arriba, z: e.z + sitio[1] * d, d: subir + d };
  }
  if (!mejor) return;
  if (mejor.y > e.y) {
    // Encima, de pie.
    e.x = mejor.x;
    e.z = mejor.z;
    e.y = mejor.y;
    e.vy = 0;
    e.enSuelo = true;
    e.alturaMaxima = Math.max(e.alturaMaxima, e.y);
    return;
  }
  const nx = (mejor.x - e.x) / mejor.d;
  const nz = (mejor.z - e.z) / mejor.d;
  e.x = mejor.x;
  e.z = mejor.z;
  const contra = -(e.vx * nx + e.vz * nz);
  if (contra > 0) {
    e.vx += contra * nx;
    e.vz += contra * nz;
  }
}

/** ¿La pared deja estar el cuerpo en (x, z) a la altura `y` sin moverlo? */
function libreDeLimite(limite: Limite, x: number, z: number, y: number): boolean {
  const p = { x, z };
  limite(p, y);
  return Math.abs(p.x - x) < 1e-6 && Math.abs(p.z - z) < 1e-6;
}

/**
 * Colgado, el cuerpo queda delante del borde, fuera de la roca y de los salientes (decisión 125).
 * Antes se ponía a un radio del borde EN LA DIRECCIÓN EN QUE SE IBA: llegando en diagonal, medio
 * cuerpo quedaba dentro del bloque (hasta 46 cm; Gabi: «se queda medio atravesado en el bloque»).
 * Se busca el sitio libre más cerca, hacia fuera del saliente (no hacia él). null si no hay.
 */
function sitioParaColgarse(suelo: Suelo, limite: Limite, x: number, z: number, y: number, dx: number, dz: number): { x: number; z: number } | null {
  const libre = (p: { x: number; z: number }) => {
    limite(p, y);
    return Math.hypot(p.x - x, p.z - z) > MAX_COLGAR + 1e-6 || hayPared(suelo, p.x, p.z, y) ? null : p;
  };
  const aqui = libre({ x, z });
  if (aqui) return aqui;
  for (let d = PASO_COLGAR; d <= MAX_COLGAR + 1e-9; d += PASO_COLGAR) {
    for (const [cx, cz] of DIRECCIONES_APARTAR) {
      if (cx * dx + cz * dz > 0.2) continue; // hacia el saliente, no
      const p = libre({ x: x + cx * d, z: z + cz * d });
      if (p) return p;
    }
  }
  return null;
}

/**
 * Cuesta del suelo bajo los pies (m de subida por m, en x y en z): se mira el
 * suelo a 10 cm a cada lado. Un escalón (más de 45°) no es cuesta: si un lado
 * cae fuera del saliente, se usa solo el otro.
 */
export function cuesta(suelo: Suelo, x: number, z: number, y: number): { x: number; z: number } {
  const E = 0.1;
  const techo = y + 0.05 + E;
  const h = suelo(x, z, techo);
  if (!Number.isFinite(h)) return { x: 0, z: 0 };
  const vale = (v: number) => Number.isFinite(v) && Math.abs(v - h) < E;
  const eje = (mas: number, menos: number) => {
    if (vale(mas) && vale(menos)) return (mas - menos) / (2 * E);
    if (vale(mas)) return (mas - h) / E;
    if (vale(menos)) return (h - menos) / E;
    return 0;
  };
  return {
    x: eje(suelo(x + E, z, techo), suelo(x - E, z, techo)),
    z: eje(suelo(x, z + E, techo), suelo(x, z - E, techo)),
  };
}

/** Velocidad a la que le lleva el hielo cuesta abajo (m/s, en x y en z). Las cuestas que no son de hielo (`resbala`), no. */
function deslizamiento(e: Escalador, suelo: Suelo): { x: number; z: number } {
  if (suelo.resbala && !suelo.resbala(e.x, e.z)) return { x: 0, z: 0 };
  const c = cuesta(suelo, e.x, e.z, e.y);
  const f = C.deslizarHielo * (e.crampones ? C.deslizarConCrampones : 1);
  return { x: -c.x * f, z: -c.z * f };
}

/** Curva suave de 0 a 1 (arranca y llega despacio). */
function suave(t: number): number {
  const u = Math.min(Math.max(t, 0), 1);
  return u * u * (3 - 2 * u);
}

/**
 * Busca un borde delante de las manos. Se mira en la dirección en que se
 * mueve (o hacia donde mira, si está casi quieto), a trocitos de 10 cm desde
 * un poco por detrás del cuerpo hasta donde llegan las manos. El borde es el
 * primer trocito con un saliente a la altura de las manos. Si ya hay saliente
 * por detrás del cuerpo es que está DEBAJO de él, no en su borde: nada.
 */
function intentarAgarre(e: Escalador, yAntes: number, suelo: Suelo, limite: Limite, vx = e.vx, vz = e.vz): boolean {
  if (e.sinAgarre > 0 || e.vy > C.agarreSubiendo || e.vy < -C.agarreCayendo) return false;

  // Hacia donde iba antes de chocar con el lado del saliente (si no, al pararse contra él no sabría cuál coger).
  const rapidez = Math.hypot(vx, vz);
  const dx = rapidez > 0.5 ? vx / rapidez : Math.sin(e.orientacion);
  const dz = rapidez > 0.5 ? vz / rapidez : Math.cos(e.orientacion);
  // Las alturas por las que han pasado los pies en este paso (de yAntes a
  // e.y): así no se salta un borde aunque baje rápido.
  const bajo = Math.min(yAntes, e.y);
  const techo = Math.max(yAntes, e.y) + C.agarreMax;
  const valeAltura = (h: number) => h >= bajo + C.agarreMin && h <= techo;

  for (let i = 0; i <= 3 + C.alcance * 10 + 1e-9; i++) {
    const t = -0.3 + i * 0.1;
    const h = suelo(e.x + dx * t, e.z + dz * t, techo);
    if (!valeAltura(h)) continue;
    if (i === 0) return false; // ya había saliente detrás: está debajo de él

    // El borde está entre este trocito y el anterior: se afina (a 1 cm), para colgar las manos de él.
    let fuera = t - 0.1;
    let dentro = t;
    for (let k = 0; k < 4; k++) {
      const medio = (fuera + dentro) / 2;
      if (valeAltura(suelo(e.x + dx * medio, e.z + dz * medio, techo))) dentro = medio;
      else fuera = medio;
    }
    const bordeX = e.x + dx * dentro;
    const bordeZ = e.z + dz * dentro;
    // Si en el canto, a la altura de lo que se pisa, hay una pared (una barandilla, un pretil),
    // no se trepa a través de ella (decisión 089).
    if (limite({ x: bordeX - dx * 0.1, z: bordeZ - dz * 0.1 }, h + 0.01) !== null) return false;
    // Donde acaba de pie: lo más adentro del saliente que siga siendo saliente.
    let arribaX = bordeX;
    let arribaZ = bordeZ;
    for (const dentro of [0.6, 0.4, 0.25]) {
      const x = bordeX + dx * dentro;
      const z = bordeZ + dz * dentro;
      if (suelo(x, z, h + 0.01) === h) {
        arribaX = x;
        arribaZ = z;
        break;
      }
    }
    // Colgado, con el cuerpo justo delante del borde y fuera de la roca.
    const colgadoY = h - C.alturaManos;
    const colgado = sitioParaColgarse(suelo, limite, bordeX - dx * C.radio, bordeZ - dz * C.radio, colgadoY, dx, dz);
    if (!colgado) return false; // no cabe colgado sin meterse en algo: no se agarra
    const colgadoX = colgado.x;
    const colgadoZ = colgado.z;
    e.agarre = { y: h, dx, dz, colgadoX, colgadoY, colgadoZ, arribaX, arribaZ };
    e.x = colgadoX;
    e.y = colgadoY;
    e.z = colgadoZ;
    e.vx = e.vy = e.vz = 0;
    e.orientacion = Math.atan2(dx, dz); // de cara al saliente
    e.voltereta = 0;
    e.bufferSalto = 0;
    e.trepar = 0;
    e.alturaMaxima = e.y; // agarrarse corta la caída
    e.postura = 'colgado';
    return true;
  }
  return false;
}

/**
 * Colgado: salto o empujar hacia el saliente = trepar; empujar hacia atrás =
 * soltarse. Trepando: primero sube (60 % del tiempo) y luego pasa encima.
 */
function pasoAgarrado(e: Escalador, a: Agarre, saltar: boolean, dx: number, dz: number, paso: number, suelo: Suelo, limite: Limite) {
  e.vx = e.vy = e.vz = 0;

  if (e.trepar === 0) {
    const hacia = dx * a.dx + dz * a.dz; // > 0: empuja hacia el saliente
    if (saltar || hacia > 0.5) {
      e.trepar = C.trepar;
    } else if (hacia < -0.5) {
      e.agarre = null;
      e.sinAgarre = C.esperaReagarre;
      e.enSuelo = false;
      e.saltosAereos = 0;
      e.coyote = 0;
      e.alturaMaxima = e.y;
      e.postura = 'cayendo';
      // Colgado, el cuerpo va pegado a la roca: al soltarse, fuera de ella (decisión 121).
      apartar(e, suelo, limite, false);
      return;
    } else {
      e.postura = 'colgado';
      return;
    }
  }

  e.trepar = Math.max(e.trepar - paso, 0);
  const t = 1 - e.trepar / C.trepar;
  const subir = suave(t / 0.6);
  const pasar = suave((t - 0.6) / 0.4);
  e.x = a.colgadoX + (a.arribaX - a.colgadoX) * pasar;
  e.z = a.colgadoZ + (a.arribaZ - a.colgadoZ) * pasar;
  e.y = a.colgadoY + (a.y - a.colgadoY) * subir;
  e.postura = 'trepando';

  if (e.trepar === 0) {
    // Arriba y de pie.
    e.x = a.arribaX;
    e.z = a.arribaZ;
    e.y = a.y;
    e.agarre = null;
    e.enSuelo = true;
    e.saltosAereos = 1;
    e.bufferSalto = 0;
    e.alturaMaxima = e.y;
    e.postura = 'quieto';
    // De pie arriba, sin quedar medio metido en el saliente de al lado (decisión 121).
    apartar(e, suelo, limite, true);
  }
}

/** Lo que lleva hecho de la voltereta, de trepar o de una brazada (0-1): lo usa la animación. */
export function progresoPostura(e: Escalador): number {
  if (e.postura === 'dobleSalto') return 1 - e.voltereta / C.voltereta;
  if (e.postura === 'trepando') return 1 - e.trepar / C.trepar;
  // Por la cuerda o con los piolets: un brazo y luego el otro, según lo que se avanza.
  if (e.postura === 'cuerda' || e.postura === 'piolets') {
    const p = (e.y + (e.x + e.z) * 0.7) / 1.1;
    return p - Math.floor(p);
  }
  return 0;
}
