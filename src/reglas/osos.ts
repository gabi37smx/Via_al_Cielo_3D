/*
 * Los OSOS de Madrid (decisión 053; en el 2D, osos que andan de pie y quitan
 * 20). Gabi: «varios osos por el suelo de la plaza, caminando y persiguiendo
 * a los jugadores; cuando el jugador ya sube por el edificio, los osos se van
 * por ahí, hacia la fuente del obelisco». LÓGICA PURA: sin Three.js, sin DOM
 * y sin red.
 *
 * A diferencia de las águilas (que salen solo de la semilla y del tiempo),
 * los osos PERSIGUEN, así que tienen estado y reaccionan a quien persiguen.
 * Por eso cada jugador tiene sus propios osos, que solo le persiguen a él
 * (en la carrera, cada uno los suyos), y no tocan a los rivales del
 * ordenador: así esos siguen siendo iguales en todos los ordenadores.
 *
 * Qué hace cada oso:
 * - «paseo»: va y viene sin prisa por la plaza, de un sitio a otro.
 * - «caza»: si ve al jugador en el suelo de la plaza (a menos de `vista` m),
 *   va a por él (más despacio de lo que corre el jugador: se le puede dejar
 *   atrás). Si le toca, le quita 20 y se aparta un momento («retirada»).
 * - «fuente»: si el jugador deja el suelo (sube a la torre), se va hacia la
 *   fuente del obelisco y da vueltas por allí.
 *
 * Todo en el MARCO DE MADRID (x de lado, z al norte; ver madrid.ts).
 */
import { CONFIG } from '../config.ts';
import { crearAzar, entre, type Azar } from './azar.ts';
import { ESTACION_MADRID, HUECO_ESCALERA, OBELISCO, SUELO_MADRID, aLocalMadrid, aMundoMadrid, limiteMadrid } from './madrid.ts';
import { fueraDeRectangulo, type Rectangulo } from './valencia.ts';

export const OSOS = {
  /** Cuántos hay en la plaza. */
  cantidad: 4,
  /** Vida que quita (como en el 2D). */
  danio: 20,
  /** Distancia (m, en el suelo) a la que golpea, y hasta qué altura sobre la plaza llega (un salto alto lo esquiva). */
  radioGolpe: 1.1,
  alto: 1.6,
  /** A cuánto ve al jugador (m) para ir a por él, y a cuánto lo pierde. */
  vista: 24,
  pierde: 36,
  /** Velocidades (m/s): paseando, persiguiendo (el jugador anda a 6 y corre a 10) y yéndose a la fuente. */
  paseo: 1.3,
  caza: 4.6,
  fuente: 2.2,
  /** Lo que se aparta (s) después de golpear. */
  retirada: 2.5,
  /** Por encima de esto sobre la plaza (m), el jugador ya no está en el suelo: los osos se van a la fuente. */
  enElSuelo: 1.5,
  /** A qué distancia de la fuente dan vueltas (m): justo fuera de su pilón. */
  alrededorFuente: OBELISCO.radioFuente + 3,
} as const;

/** Por dónde andan: la plaza delante de las torres (y alrededor de la fuente), sin salirse a la ciudad. */
export const ZONA_OSOS: Rectangulo = { x0: -150, x1: 150, z0: -185, z1: -30 };

export type EstadoOso = 'paseo' | 'caza' | 'retirada' | 'fuente';

export interface Oso {
  id: number;
  x: number;
  z: number;
  /** Dónde estaba en el paso anterior (para dibujarlo suave, interpolando). */
  antesX: number;
  antesZ: number;
  /** Hacia dónde mira (rad, 0 = +z). */
  rumbo: number;
  /** Lo rápido que va ahora (m/s): para la animación de andar. */
  rapidez: number;
  estado: EstadoOso;
  /** Adónde va (paseando o en la fuente). */
  destino: { x: number; z: number };
  /** Segundos que lleva en este estado (o que le quedan de retirada). */
  reloj: number;
}

export interface Manada {
  osos: Oso[];
  azar: Azar;
}

/** Un sitio al azar de la plaza para pasear. */
function sitioDePaseo(azar: Azar): { x: number; z: number } {
  const z = ZONA_OSOS;
  return { x: entre(azar, z.x0 + 10, z.x1 - 10), z: entre(azar, z.z0 + 10, z.z1 - 6) };
}

/** Un sitio junto a la fuente del obelisco, cerca del ángulo `a`. */
function sitioEnLaFuente(a: number): { x: number; z: number } {
  return { x: OBELISCO.x + Math.cos(a) * OSOS.alrededorFuente, z: OBELISCO.z + Math.sin(a) * OSOS.alrededorFuente };
}

/** Los osos de una partida: repartidos por la plaza, paseando. */
export function crearOsos(semilla: number, cantidad: number = OSOS.cantidad): Manada {
  const azar = crearAzar(semilla ^ 0x05050);
  // Sitios de salida repartidos (no todos juntos): cada uno en su cuarto de la plaza, lejos del pie de la torre.
  const salidas = [
    { x: -70, z: -110 },
    { x: 55, z: -95 },
    { x: -35, z: -150 },
    { x: 90, z: -150 },
    { x: -120, z: -140 },
    { x: 20, z: -60 },
  ];
  const osos: Oso[] = [];
  for (let i = 0; i < cantidad; i++) {
    const s = salidas[i % salidas.length]!;
    const x = s.x + entre(azar, -6, 6);
    const z = s.z + entre(azar, -6, 6);
    osos.push({ id: i, x, z, antesX: x, antesZ: z, rumbo: azar() * Math.PI * 2, rapidez: 0, estado: 'paseo', destino: sitioDePaseo(azar), reloj: 0 });
  }
  return { osos, azar };
}

/** Dónde está el jugador para los osos: `apoyado`, de pie o agarrado (no en el aire de un salto). */
export interface Presa {
  x: number;
  y: number;
  z: number;
  apoyado: boolean;
}

/** ¿Sube la torre? Apoyado (de pie o agarrado) por encima del suelo de la plaza: un salto en la plaza no cuenta. */
export function subeLaTorre(j: Presa): boolean {
  return j.apoyado && j.y > SUELO_MADRID + OSOS.enElSuelo;
}

/** ¿Está en la plaza, a su alcance (en el suelo o saltando)? Ni en la trinchera ni subiendo la torre. */
export function enLaPlaza(j: Presa): boolean {
  return j.y >= SUELO_MADRID - 0.5 && j.y <= SUELO_MADRID + 6 && !subeLaTorre(j);
}

/** Lleva al oso hacia (x, z) a `rapidez` m/s durante `paso` s; devuelve si ya ha llegado. */
function andarHacia(o: Oso, x: number, z: number, rapidez: number, paso: number): boolean {
  const dx = x - o.x;
  const dz = z - o.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.05) {
    o.rapidez = 0;
    return true;
  }
  const avance = Math.min(rapidez * paso, d);
  o.x += (dx / d) * avance;
  o.z += (dz / d) * avance;
  // Gira hacia donde va, sin dar latigazos.
  const quiere = Math.atan2(dx, dz);
  const giro = Math.atan2(Math.sin(quiere - o.rumbo), Math.cos(quiere - o.rumbo));
  o.rumbo += Math.max(-6 * paso, Math.min(6 * paso, giro));
  o.rapidez = rapidez;
  return avance >= d - 1e-9;
}

/** Que no se meta en las torres, la fuente, el pedestal, la trinchera, la escalera ni se salga de su zona. */
function sinAtravesar(o: Oso) {
  const w = aMundoMadrid(o.x, o.z);
  limiteMadrid(w, SUELO_MADRID);
  const l = aLocalMadrid(w.x, w.z);
  fueraDeRectangulo(l, ESTACION_MADRID.trinchera);
  fueraDeRectangulo(l, HUECO_ESCALERA);
  const z = ZONA_OSOS;
  o.x = Math.min(Math.max(l.x, z.x0), z.x1);
  o.z = Math.min(Math.max(l.z, z.z0), z.z1);
}

export interface PasoOsos {
  /** Algún oso acaba de empezar a perseguir (para el gruñido y el aviso). */
  empiezaCaza: boolean;
}

/**
 * Un paso de los osos. `jugador`: dónde está (marco de Madrid, y en metros
 * del juego, y si está apoyado) o null si no está en Madrid (entonces pasean).
 */
export function pasoOsos(m: Manada, jugador: Presa | null, paso: number): PasoOsos {
  const r: PasoOsos = { empiezaCaza: false };
  const enSuelo = jugador !== null && enLaPlaza(jugador);
  // Subiendo la torre: los osos se van todos a la fuente.
  const subiendo = jugador !== null && subeLaTorre(jugador);
  for (const o of m.osos) {
    o.antesX = o.x;
    o.antesZ = o.z;
    o.reloj += paso;
    const d = jugador ? Math.hypot(jugador.x - o.x, jugador.z - o.z) : Infinity;
    if (subiendo && o.estado !== 'fuente') {
      o.estado = 'fuente';
      o.reloj = 0;
      o.destino = sitioEnLaFuente(Math.atan2(o.z - OBELISCO.z, o.x - OBELISCO.x));
    }
    switch (o.estado) {
      case 'paseo':
      case 'fuente': {
        if (enSuelo && d < OSOS.vista) {
          o.estado = 'caza';
          o.reloj = 0;
          r.empiezaCaza = true;
          break;
        }
        const enFuente = o.estado === 'fuente';
        const llega = andarHacia(o, o.destino.x, o.destino.z, enFuente ? OSOS.fuente : OSOS.paseo, paso);
        if (llega || o.reloj > 12) {
          o.reloj = 0;
          // En la fuente, al siguiente sitio de su alrededor (dando la vuelta poco a poco).
          o.destino = enFuente ? sitioEnLaFuente(Math.atan2(o.z - OBELISCO.z, o.x - OBELISCO.x) + entre(m.azar, 0.4, 0.9)) : sitioDePaseo(m.azar);
        }
        break;
      }
      case 'caza':
        if (!enSuelo || d > OSOS.pierde) {
          o.estado = 'paseo';
          o.reloj = 0;
          o.destino = sitioDePaseo(m.azar);
          break;
        }
        andarHacia(o, jugador!.x, jugador!.z, OSOS.caza, paso);
        break;
      case 'retirada': {
        // Se aparta del jugador un momento y vuelve a por él.
        if (jugador) andarHacia(o, o.x + (o.x - jugador.x), o.z + (o.z - jugador.z), OSOS.paseo * 1.5, paso);
        if (o.reloj >= OSOS.retirada) {
          o.estado = enSuelo && d < OSOS.pierde ? 'caza' : 'paseo';
          o.reloj = 0;
          o.destino = sitioDePaseo(m.azar);
        }
        break;
      }
    }
    sinAtravesar(o);
  }
  return r;
}

/** ¿Le persigue algún oso a menos de `radio` m? (para que ruja de vez en cuando mientras va a por él) */
export function osoPersiguiendoCerca(m: Manada, jugador: { x: number; z: number }, radio: number): boolean {
  return m.osos.some((o) => o.estado === 'caza' && Math.hypot(o.x - jugador.x, o.z - jugador.z) < radio);
}

/** El oso que te persigue más cerca de ti, a menos de `radio` m; null si ninguno. */
export function osoCazandoCerca(m: Manada, jugador: { x: number; z: number }, radio: number): Oso | null {
  let mejor: Oso | null = null;
  let cerca = radio;
  for (const o of m.osos) {
    const d = Math.hypot(o.x - jugador.x, o.z - jugador.z);
    if (o.estado === 'caza' && d <= cerca) {
      mejor = o;
      cerca = d;
    }
  }
  return mejor;
}

/** El lobo lo espanta (decisión 113): se aparta de ti `segundos` (más que tras un golpe) y luego vuelve a lo suyo. */
export function ahuyentarOso(o: Oso, segundos: number): void {
  o.estado = 'retirada';
  o.reloj = OSOS.retirada - segundos;
}

/**
 * ¿Le golpea algún oso? Solo uno que está persiguiendo, cerca en el suelo y
 * si el jugador no va más alto que el oso (saltando por encima, se esquiva).
 * El que golpea se aparta («retirada»). Devuelve el oso o null.
 */
export function golpeOso(m: Manada, jugador: Presa): Oso | null {
  if (jugador.y > SUELO_MADRID + OSOS.alto || jugador.y < SUELO_MADRID - 0.5) return null;
  for (const o of m.osos) {
    if (o.estado !== 'caza') continue;
    if (Math.hypot(jugador.x - o.x, jugador.z - o.z) <= OSOS.radioGolpe + CONFIG.escalador.radio) {
      o.estado = 'retirada';
      o.reloj = 0;
      return o;
    }
  }
  return null;
}
