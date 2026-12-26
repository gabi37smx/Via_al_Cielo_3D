/*
 * Las reglas de la CARRERA (modo multijugador; sesión 6 y decisión 048).
 * LÓGICA PURA: sin Three.js, sin DOM y sin red. Las usan igual el jugador y
 * los rivales del ordenador, y cada navegador llega a lo mismo con los
 * mismos datos.
 *
 * - Por ETAPAS: cada pantalla (pantallas.ts) es una etapa que todos empiezan
 *   a la vez. Fases: esperando → cuenta atrás (3-2-1) → en curso → entre
 *   etapas (el marcador y el viaje) → cuenta atrás de la siguiente… →
 *   terminada.
 * - Meta de cada etapa: lo alto de su pantalla. Al llegar el primero, una
 *   cuenta atrás de CIERRE (la mitad de su tiempo, entre 30 y 60 s); al
 *   acabarse, o si han llegado todos, pasan todos juntos a la siguiente.
 * - Vida a 0 → no se acaba: se reaparece a los 3 s en el último punto de
 *   control (cada 55 m) con la vida llena. Cayendo más de 20 m por debajo
 *   de él, se le recoge: vuelve a él a los 2 s, sin daño (el RESCATE).
 * - En cada etapa llega antes quien tiene menos tiempo (contado en pasos de
 *   lógica desde su salida); si dos empatan, decide el orden en que se supo.
 */
import type { PasoGrande } from './animalGrande.ts';
import type { PasoBloques } from './bloquesQueCaen.ts';
import { antesDeMoverse, despuesDeMoverse, vientoDe, type Dureza } from './dureza.ts';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes, type Suelo, type Sucesos } from '../jugador/control.ts';
import { REGLAS, crearPartida, golpeDeAnimal, pasoPartida, type Jugada, type Partida, type Peligros } from './partida.ts';
import { aLocalMadrid, enMadrid } from './madrid.ts';
import { OSOS, golpeOso, pasoOsos, type Manada } from './osos.ts';
import { limitePozo, conCrampones, type Ladera, type Limite } from './ladera.ts';
import { pasoConEquipo, soltarEquipo, type Equipo, type PasoEquipo } from './equipo.ts';
import { alAireLibre, empiezaRafaga, viento } from './aire.ts';
import { ALTO_PANTALLA, debeRescatar, haLlegado, sitioDeReaparicion, type Pantalla } from './pantallas.ts';

export const CARRERA = {
  /** Segundos de cuenta atrás (3, 2, 1, ¡ya!). */
  cuentaAtras: 3,
  /** Segundos que se tarda en reaparecer con la vida a 0. */
  reaparicion: 3,
  /** Segundos que se tarda en volver al punto de control al caer (el castigo del rescate). */
  rescate: 2,
  /** La cuenta atrás de cierre desde que llega el primero: esta parte de su tiempo, entre `cierreMin` y `cierreMax` s. */
  cierreProporcion: 0.5,
  cierreMin: 30,
  cierreMax: 60,
  /** Segundos con el marcador de la etapa antes de pasar a la siguiente (o de empezar el viaje). */
  marcador: 5,
  /** Jugadores como mucho (personas + ordenador). */
  maxCorredores: 4,
  /** Al volver tras un corte (decisión 119): cuántas veces se pregunta «¿cómo va?» como mucho, y cada cuántos segundos. */
  preguntasAlVolver: 5,
  repetirPregunta: 3,
  /**
   * Al entrar en la sala sin ser el anfitrión (decisión 123): segundos, como mucho, con «Conectando…» delante
   * esperando a que el anfitrión diga si hay una carrera en marcha (sin enseñar la sala de espera de la cueva);
   * la primera pregunta, a estos segundos de entrar, y luego cada `preguntarEntrando` mientras tanto.
   */
  esperaAlEntrar: 2.5,
  primeraPregunta: 0.2,
  preguntarEntrando: 0.8,
} as const;

export type FaseCarrera = 'esperando' | 'cuentaAtras' | 'enCurso' | 'entreEtapas' | 'terminada';

export interface EstadoCarrera {
  fase: FaseCarrera;
  /** Número de carrera en la sala (la 1, la 2…): los mensajes de otra ronda se ignoran. */
  ronda: number;
  /** La etapa de la carrera (0 = la primera); los mensajes de otra etapa se ignoran. */
  etapa: number;
  /** Segundos que le quedan a la cuenta atrás. */
  cuentaAtras: number;
  /** Segundos desde la salida de la etapa. */
  tiempo: number;
}

export type SucesoCarrera = { tipo: 'numero'; numero: number } | { tipo: 'salida' };

export function crearCarrera(): EstadoCarrera {
  return { fase: 'esperando', ronda: 0, etapa: 0, cuentaAtras: 0, tiempo: 0 };
}

/** El anfitrión da la salida de una etapa (o llega su mensaje): empieza la cuenta atrás. */
export function empezarCuentaAtras(c: EstadoCarrera, ronda: number, etapa = 0): SucesoCarrera[] {
  c.fase = 'cuentaAtras';
  c.ronda = ronda;
  c.etapa = etapa;
  c.cuentaAtras = CARRERA.cuentaAtras;
  c.tiempo = 0;
  return [{ tipo: 'numero', numero: CARRERA.cuentaAtras }];
}

/** Avanza un paso: cuenta atrás (avisa de cada número y de la salida) o reloj de la etapa. */
export function pasoCarrera(c: EstadoCarrera, paso: number): SucesoCarrera[] {
  if (c.fase === 'enCurso') {
    c.tiempo += paso;
    return [];
  }
  if (c.fase !== 'cuentaAtras') return [];
  const antes = Math.ceil(c.cuentaAtras - 1e-9);
  c.cuentaAtras -= paso;
  if (c.cuentaAtras <= 1e-9) {
    c.cuentaAtras = 0;
    c.fase = 'enCurso';
    return [{ tipo: 'salida' }];
  }
  const ahora = Math.ceil(c.cuentaAtras - 1e-9);
  return ahora < antes ? [{ tipo: 'numero', numero: ahora }] : [];
}

/**
 * El tiempo real que el ordenador no ha podido recuperar (decisión 154): el
 * escalador ha ido más lento, pero el reloj de la carrera es el de verdad. Si
 * no, un ordenador lento apunta menos tiempo y gana a quien llegó antes.
 */
export function recuperarReloj(c: EstadoCarrera, perdido: number): SucesoCarrera[] {
  if (c.fase !== 'enCurso' && c.fase !== 'cuentaAtras') return [];
  const sobra = c.fase === 'cuentaAtras' ? perdido - c.cuentaAtras : 0;
  const sucesos = pasoCarrera(c, perdido);
  if (sobra > 0) c.tiempo += sobra;
  return sucesos;
}

/** ¿Puede moverse el escalador? En la espera, la cuenta atrás y entre etapas, no. */
export function sePuedeMover(c: EstadoCarrera): boolean {
  return c.fase === 'enCurso' || c.fase === 'terminada';
}

/* ---------- Un corredor: el jugador o un rival del ordenador ---------- */

export interface Corredor {
  escalador: Escalador;
  partida: Partida;
  /** Puesto de salida (0-3): de dónde sale y dónde reaparece si no ha pasado ningún control. */
  puesto: number;
  /** Segundos que le quedan para reaparecer; 0 = está jugando. */
  reaparecerEn: number;
  /** Segundos que le quedan para volver al punto de control tras caer; 0 = no le están rescatando. */
  rescateEn: number;
  /** Tiempo de la etapa con el que llegó a su meta, o null. */
  llegada: number | null;
}

export function crearCorredor(pantalla: Pantalla, puesto: number): Corredor {
  const s = pantalla.salida(puesto);
  const escalador = crearEscalador(s.x, s.y, s.z);
  escalador.orientacion = s.orientacion;
  return { escalador, partida: crearPartida(), puesto, reaparecerEn: 0, rescateEn: 0, llegada: null };
}

/** Empieza otra etapa: a la salida de su puesto, con lo que llevaba de la partida (vida, fragmentos). */
export function ponerEnEtapa(c: Corredor, pantalla: Pantalla): void {
  const s = pantalla.salida(c.puesto);
  c.escalador = crearEscalador(s.x, s.y, s.z);
  c.escalador.orientacion = s.orientacion;
  c.reaparecerEn = 0;
  c.rescateEn = 0;
  c.llegada = null;
  c.partida.terminada = false;
  c.partida.alturaMaxima = Math.max(c.partida.alturaMaxima, s.y);
}

export interface PasoCorredor {
  sucesos: Sucesos;
  jugadas: Jugada[];
  /** Acaba de llegar a la meta en este paso. */
  llego: boolean;
  /** Acaba de reaparecer (o de volver al punto de control) en este paso. */
  reaparecio: boolean;
  /** Le acaban de recoger al caer (empieza el rescate). */
  rescatado: boolean;
  /** Se acaba de poner los crampones (al salir a la nieve). */
  crampones: boolean;
  /** Acaba de empezar una ráfaga de viento y está al aire libre (para que suene). */
  rafaga: boolean;
  /** Un oso acaba de empezar a perseguirle (para el gruñido y el aviso). */
  osoCaza: boolean;
  /** Sus bloques que tiemblan, se caen o vuelven, y lo que hace su animal grande (decisión 141); sin `dureza`, nada. */
  bloques?: PasoBloques;
  grande?: PasoGrande;
  /** Lo que ha pasado con la cuerda y los piolets (decisión 143). */
  equipo?: PasoEquipo;
}

const QUIETO: Ordenes = { moverX: 0, moverY: 0, saltar: false, giroCamara: 0 };

/** Lo que pide un paso de corredor además de sus órdenes. */
export interface OpcionesPasoCorredor {
  limite?: Limite;
  /** En la montaña: viento y crampones. */
  ladera?: Ladera;
  /** Con rescate en los puntos de control (solo en la carrera). */
  rescate?: boolean;
  /**
   * Los osos de Madrid que persiguen a ESTE corredor (reglas/osos.ts): solo
   * los del jugador de este ordenador; los rivales del ordenador no llevan
   * (así siguen siendo iguales en todos los ordenadores).
   */
  osos?: Manada;
  /** Lo difícil desde El Cairo, lo de ESTE corredor (reglas/dureza.ts): sus bloques caídos y su animal grande. Su suelo (`dureza.suelo`) se pasa en `suelo`. */
  dureza?: Dureza;
  /** La cuerda y los piolets de este corredor (reglas/equipo.ts, decisión 143): solo en La Expedición. */
  equipo?: Equipo;
}

/** Pone al corredor en `sitio`, de pie, mirando a donde miraba. */
function recolocar(c: Corredor, sitio: { x: number; y: number; z: number }) {
  const orientacion = c.escalador.orientacion;
  const crampones = c.escalador.crampones;
  c.escalador = crearEscalador(sitio.x, sitio.y, sitio.z);
  c.escalador.orientacion = orientacion;
  c.escalador.crampones = crampones;
}

/**
 * Un paso de un corredor: movimiento, reglas (fragmentos, golpes, caídas),
 * reaparición, rescate y meta de la pantalla. `tiempo` es el tiempo de la
 * etapa en ESTE paso.
 */
export function pasoCorredor(
  c: Corredor,
  ordenes: Ordenes,
  pantalla: Pantalla,
  suelo: Suelo,
  peligros: Peligros,
  tiempo: number,
  paso: number,
  op: OpcionesPasoCorredor = {},
): PasoCorredor {
  const { limite, ladera, rescate = false, dureza } = op;
  const r: PasoCorredor = { sucesos: { salto: false, dobleSalto: false, aterrizaje: 0, agarre: false }, jugadas: [], llego: false, reaparecio: false, rescatado: false, crampones: false, rafaga: false, osoCaza: false };
  if (dureza) r.bloques = antesDeMoverse(dureza, c.escalador, paso);
  // Mientras no está (le recogen, sin vida), el animal grande se va.
  const noEsta = () => {
    if (dureza) r.grande = despuesDeMoverse(dureza, c.escalador, false, true, paso);
    if (op.equipo) soltarEquipo(op.equipo);
  };

  if (c.rescateEn > 0) {
    noEsta();
    // Le han recogido: quieto (no se ve) hasta volver al punto de control, sin daño.
    c.rescateEn = Math.max(c.rescateEn - paso, 0);
    if (c.rescateEn === 0) {
      recolocar(c, sitioDeReaparicion(pantalla, c.partida.alturaMaxima, c.puesto));
      r.reaparecio = true;
    }
    return r;
  }

  if (c.reaparecerEn > 0) {
    noEsta();
    // Sin vida: no obedece, pero termina de caer si estaba en el aire.
    r.sucesos = pasoEscalador(c.escalador, { ...QUIETO, giroCamara: ordenes.giroCamara }, suelo, paso, limite);
    c.reaparecerEn = Math.max(c.reaparecerEn - paso, 0);
    if (c.reaparecerEn === 0) {
      recolocar(c, sitioDeReaparicion(pantalla, c.partida.alturaMaxima, c.puesto));
      c.partida.vida = REGLAS.vidaInicial;
      c.partida.terminada = false;
      c.partida.invulnerable = REGLAS.invulnerabilidad; // que no le pille un murciélago al aparecer
      r.reaparecio = true;
    }
    return r;
  }

  // El viento de la montaña (o el de las ciudades, desde la India: decisión 152), con el tiempo de la partida (el de las águilas).
  const antes = c.escalador;
  const aire = ladera ? viento(ladera, antes.x, antes.y, antes.z, c.partida.tiempo) : dureza ? vientoDe(dureza, antes, c.partida.tiempo) : undefined;
  if (op.equipo) {
    const p = pasoConEquipo(op.equipo, c.escalador, ordenes, suelo, paso, limite ?? limitePozo, aire);
    r.sucesos = p.sucesos;
    r.equipo = p.equipo;
  } else r.sucesos = pasoEscalador(c.escalador, ordenes, suelo, paso, limite, aire);
  const e = c.escalador;
  // Cayendo muy por debajo del último punto de control: se le recoge antes de
  // que toque el suelo (así esa caída no quita vida).
  if (rescate && debeRescatar(pantalla, e, c.partida.alturaMaxima)) {
    c.rescateEn = CARRERA.rescate;
    e.vx = e.vy = e.vz = 0;
    r.rescatado = true;
    return r;
  }
  r.rafaga = ladera !== undefined && alAireLibre(ladera, e.x, e.y, e.z) && empiezaRafaga(ladera, c.partida.tiempo, paso);
  if (ladera) {
    const tenia = e.crampones;
    e.crampones = conCrampones(ladera, e.x, e.y, e.z, tenia);
    r.crampones = e.crampones && !tenia;
  } else e.crampones = false; // fuera de la montaña (en las ciudades), sin crampones
  r.jugadas = pasoPartida(c.partida, { x: e.x, y: e.y, z: e.z, aterrizaje: r.sucesos.aterrizaje }, peligros, paso);
  // Los osos de Madrid: persiguen a este corredor por la plaza y, si le alcanzan, le quitan 20.
  if (op.osos) {
    const presa = enMadrid(e.x, e.z) ? { ...aLocalMadrid(e.x, e.z), y: e.y, apoyado: e.enSuelo || e.agarre !== null } : null;
    r.osoCaza = pasoOsos(op.osos, presa, paso).empiezaCaza;
    if (presa && c.partida.invulnerable === 0 && !c.partida.terminada && golpeOso(op.osos, presa)) r.jugadas.push(...golpeDeAnimal(c.partida, OSOS.danio, 'oso'));
  }
  // El animal grande (decisión 141): va a por él hasta la parada y, cada vez que le alcanza, le quita vida.
  if (dureza) {
    r.grande = despuesDeMoverse(dureza, e, !c.partida.terminada, c.partida.invulnerable > 0, paso);
    const suyo = dureza.grande.tramo;
    if (r.grande.golpea && suyo) r.jugadas.push(...golpeDeAnimal(c.partida, r.grande.golpea, suyo.especie));
  }
  if (r.jugadas.some((j) => j.tipo === 'fin')) c.reaparecerEn = CARRERA.reaparicion;
  if (c.llegada === null && haLlegado(pantalla, e)) {
    c.llegada = tiempo;
    r.llego = true;
  }
  return r;
}

/* ---------- Llegadas y clasificación ---------- */

export interface Participante {
  id: string;
  nombre: string;
  /** Persona (true) o rival del ordenador (false). */
  persona: boolean;
}

export interface Llegada {
  id: string;
  tiempo: number;
  /** Orden en que se supo (para desempatar). */
  orden: number;
}

export interface FilaClasificacion extends Participante {
  puesto: number;
  /** Tiempo de llegada, o null si no ha llegado. */
  tiempo: number | null;
  altura: number;
}

/**
 * Clasificación: primero los que han llegado, por tiempo (y, si empatan, por
 * el orden en que se supo); detrás, los que no, por altura.
 */
export function clasificar(participantes: Participante[], llegadas: Llegada[], alturas: Map<string, number>): FilaClasificacion[] {
  const porId = new Map(llegadas.map((l) => [l.id, l]));
  const filas = participantes.map((p) => ({
    ...p,
    puesto: 0,
    tiempo: porId.get(p.id)?.tiempo ?? null,
    altura: alturas.get(p.id) ?? 0,
    orden: porId.get(p.id)?.orden ?? Infinity,
  }));
  filas.sort((a, b) => {
    if (a.tiempo !== null && b.tiempo !== null) return a.tiempo - b.tiempo || a.orden - b.orden;
    if (a.tiempo !== null) return -1;
    if (b.tiempo !== null) return 1;
    return b.altura - a.altura;
  });
  return filas.map(({ orden: _orden, ...f }, i) => ({ ...f, puesto: i + 1 }));
}

/**
 * Los puntos (decisión 048): por puesto de llegada y, sin llegar, por pasar
 * la mitad; cada estrella de cima; y al cerrar un bloque, para quien más
 * puntos haya hecho en él.
 */
export const PUNTOS = { llegada: [6, 4, 3, 2], mitad: 1, estrella: 1, bloque: 2 } as const;

/**
 * Los puntos de una etapa para cada participante: los que llegan, por su
 * puesto (como `clasificar`); los que no, `mitad` si han subido al menos la
 * mitad de la pantalla (`subido`: metros desde la base; `alto`: lo que mide
 * la pantalla, 150 m en las ciudades, decisión 097) y 0 si no.
 */
export function puntosDeEtapa(participantes: Participante[], llegadas: Llegada[], subido: Map<string, number>, alto = ALTO_PANTALLA): Map<string, number> {
  const filas = clasificar(participantes, llegadas, subido);
  return new Map(
    filas.map((f) => {
      if (f.tiempo !== null) return [f.id, PUNTOS.llegada[f.puesto - 1] ?? PUNTOS.llegada[PUNTOS.llegada.length - 1]!];
      return [f.id, f.altura >= alto / 2 ? PUNTOS.mitad : 0];
    }),
  );
}

/** Quién se lleva el bonus del bloque: quien más puntos ha hecho en él (si empatan, todos ellos; con 0, nadie). */
export function lideresDelBloque(puntos: Map<string, number>): string[] {
  const max = Math.max(0, ...puntos.values());
  if (max <= 0) return [];
  return [...puntos].filter(([, n]) => n === max).map(([id]) => id);
}

/** La cuenta atrás de cierre (s) cuando el primero ha llegado en `tiempoPrimero` s. */
export function cierre(tiempoPrimero: number): number {
  return Math.min(Math.max(tiempoPrimero * CARRERA.cierreProporcion, CARRERA.cierreMin), CARRERA.cierreMax);
}

/** Lo que le queda a la cuenta atrás de cierre (s), o null si aún no ha llegado nadie. */
export function quedaDeCierre(llegadas: Llegada[], tiempo: number): number | null {
  if (llegadas.length === 0) return null;
  const primero = Math.min(...llegadas.map((l) => l.tiempo));
  return Math.max(primero + cierre(primero) - tiempo, 0);
}

/**
 * Qué hacer con una `salida` del anfitrión (decisiones 067 y 119):
 * - `empezar`: es de una etapa posterior a la mía (o de otra carrera): empiezo
 *   esa etapa (si lleva `enMarcha`, ya empezada).
 * - `ponerseAlDia`: es la repetición de MI etapa con lo que ha pasado en ella
 *   (`enMarcha`): vuelvo de perder la conexión y me pongo al día de llegadas,
 *   puntos y, si ya se ha acabado, de cómo acabó, sin volver a la salida.
 * - `ignorar`: una salida ya vieja, o la de mi etapa sin nada nuevo.
 */
export function queHacerConSalida(mia: { ronda: number; etapa: number }, salida: { ronda: number; etapa: number; enMarcha?: unknown }): 'empezar' | 'ponerseAlDia' | 'ignorar' {
  if (salida.ronda > mia.ronda || (salida.ronda === mia.ronda && salida.etapa > mia.etapa)) return 'empezar';
  if (salida.ronda === mia.ronda && salida.etapa === mia.etapa && salida.enMarcha !== undefined) return 'ponerseAlDia';
  return 'ignorar';
}

/**
 * ¿Se da la etapa por acabada? Cuando han llegado todas las PERSONAS que
 * siguen en la sala, o cuando se acaba la cuenta atrás de cierre desde el
 * primero en llegar (persona u ordenador). Lo decide el anfitrión.
 */
export function etapaAcabada(participantes: Participante[], presentes: Set<string>, llegadas: Llegada[], tiempo: number): boolean {
  const llegados = new Set(llegadas.map((l) => l.id));
  const personas = participantes.filter((p) => p.persona && presentes.has(p.id));
  if (personas.length > 0 && personas.every((p) => llegados.has(p.id))) return true;
  const queda = quedaDeCierre(llegadas, tiempo);
  return queda !== null && queda <= 0;
}

/** «1:23,4» a partir de segundos. */
export function formatearTiempo(segundos: number): string {
  const min = Math.floor(segundos / 60);
  const s = segundos - min * 60;
  return `${min}:${s.toFixed(1).padStart(4, '0').replace('.', ',')}`;
}
