/*
 * EL LOBO COMPAÑERO (idea I12, decisión 094; Gabi, 4-dic: «¿el lobo ya es un
 * NPC que va conmigo?»). Va contigo jugando solo: te sigue por el suelo con la
 * MISMA física que tú (pasoEscalador: choca con todo), se sienta si te paras
 * y, cuando subes por los salientes o te vas lejos, SALTA hasta ti (como los
 * compañeros de otros juegos: no trepa). Si te vas muy lejos (un viaje, un
 * Portal, el paracaídas), aparece a tu lado. Y huele los fragmentos: si hay
 * uno cerca que no has cogido, se para a olerlo, mirando hacia él, y aúlla.
 *
 * No te ayuda a subir ni cambia la vida ni el tiempo: la partida vale igual
 * para el ranking. Lo de ahuyentar animales, rescatar y subir de nivel vendrá
 * con «La Expedición» (Fase 3). LÓGICA PURA: sin Three.js, sin DOM y sin red.
 */
import { CONFIG } from '../config.ts';
import { crearEscalador, pasoEscalador, type Escalador, type Suelo } from '../jugador/control.ts';
import type { Limite } from '../reglas/ladera.ts';
import type { Fragmento } from '../reglas/partida.ts';

export type EstadoCompanero = 'sigue' | 'sentado' | 'salta' | 'olfatea';

export interface Salto {
  desde: { x: number; y: number; z: number };
  hasta: { x: number; y: number; z: number };
  /** Segundos que lleva y lo que dura. */
  t: number;
  dura: number;
  alto: number;
}

export interface Companero {
  /** Su cuerpo: el mismo que el del escalador (choca igual). */
  cuerpo: Escalador;
  estado: EstadoCompanero;
  salto: Salto | null;
  /** Lo que lleva quieto (s), para sentarse. */
  quieto: number;
  /** Lo que le queda oliendo (s) y hacia dónde. */
  oliendo: number;
  olorX: number;
  olorZ: number;
  /** Los fragmentos que ya ha olido (no vuelve a avisar del mismo). */
  olidos: Set<number>;
  /** Dónde estaba al empezar el paso (para pintarlo suave). */
  antes: { x: number; y: number; z: number };
}

/** Lo que ha pasado en su paso: para el sonido, el aviso y el polvo. */
export interface SucesosCompanero {
  /** Ha olido este fragmento (aúlla y avisa). */
  huele?: number;
  /** Ha empezado a saltar hacia ti. */
  salta?: boolean;
  /** Ha aparecido a tu lado (muy lejos). */
  aparece?: boolean;
  /** Ha caído del salto. */
  aterriza?: boolean;
}

/** El lobo, junto a (x, y, z), mirando a `orientacion`. */
export function crearCompanero(x: number, y: number, z: number, orientacion = 0): Companero {
  const cuerpo = crearEscalador(x, y, z);
  cuerpo.orientacion = orientacion;
  return { cuerpo, estado: 'sentado', salto: null, quieto: 0, oliendo: 0, olorX: x, olorZ: z, olidos: new Set(), antes: { x, y, z } };
}

/** Adónde va: detrás de ti (según hacia dónde miras), a la altura que se pisa allí; si ahí no hay suelo cerca de tus pies, a tus pies. */
export function sitioDetras(j: Escalador, suelo: Suelo): { x: number; y: number; z: number } {
  const d = CONFIG.companero.detras;
  const x = j.x - Math.sin(j.orientacion) * d;
  const z = j.z - Math.cos(j.orientacion) * d;
  const y = suelo(x, z, j.y + CONFIG.escalador.escalon);
  if (Math.abs(y - j.y) <= CONFIG.escalador.escalon) return { x, y, z };
  return { x: j.x, y: j.y, z: j.z };
}

/** Un paso (1/60 s) del lobo, siguiendo al jugador `j`. `fragmentos`: los que quedan sin coger. */
export function pasoCompanero(c: Companero, j: Escalador, suelo: Suelo, limite: Limite, paso: number, fragmentos: readonly Fragmento[]): SucesosCompanero {
  const K = CONFIG.companero;
  const e = c.cuerpo;
  const s: SucesosCompanero = {};
  c.antes = { x: e.x, y: e.y, z: e.z };

  // Saltando hacia ti: un arco del sitio de salida al de llegada.
  if (c.salto) {
    const v = c.salto;
    v.t = Math.min(v.t + paso, v.dura);
    const f = v.t / v.dura;
    e.x = v.desde.x + (v.hasta.x - v.desde.x) * f;
    e.z = v.desde.z + (v.hasta.z - v.desde.z) * f;
    e.y = v.desde.y + (v.hasta.y - v.desde.y) * f + 4 * v.alto * f * (1 - f);
    e.orientacion = Math.atan2(v.hasta.x - v.desde.x, v.hasta.z - v.desde.z);
    if (f >= 1) {
      c.salto = null;
      Object.assign(e, { vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: e.y });
      c.estado = 'sigue';
      s.aterriza = true;
    }
    return s;
  }

  const dx = j.x - e.x;
  const dz = j.z - e.z;
  const lejos = Math.hypot(dx, dz);
  const desnivel = j.y - e.y;
  const jugadorQuieto = j.enSuelo && !j.agarre;

  // Muy lejos (un viaje, un Portal, el paracaídas): aparece detrás de ti en cuanto pisas el suelo.
  if (Math.hypot(lejos, desnivel) > K.aparecerDesde) {
    if (!jugadorQuieto) return s;
    const a = sitioDetras(j, suelo);
    Object.assign(e, { x: a.x, y: a.y, z: a.z, vx: 0, vy: 0, vz: 0, enSuelo: true, alturaMaxima: a.y, orientacion: j.orientacion });
    c.antes = { ...a };
    c.estado = 'sentado';
    c.quieto = 0;
    s.aparece = true;
    return s;
  }

  // Lejos o a otra altura, y tú de pie en algún sitio: salta hasta ti.
  if (jugadorQuieto && (lejos > K.saltarDesde || Math.abs(desnivel) > K.desnivel)) {
    const hasta = sitioDetras(j, suelo);
    const largo = Math.hypot(hasta.x - e.x, hasta.z - e.z);
    c.salto = {
      desde: { x: e.x, y: e.y, z: e.z },
      hasta,
      t: 0,
      dura: Math.min(K.saltoMin + largo / 30, K.saltoMax),
      alto: K.saltoAlto + Math.max(hasta.y - e.y, 0) * 0.5,
    };
    c.estado = 'salta';
    c.oliendo = 0;
    s.salta = true;
    return s;
  }

  // Huele un fragmento que no has cogido, cerca de ti: se para a olerlo, mirando hacia él.
  if (c.oliendo === 0) {
    for (const f of fragmentos) {
      if (c.olidos.has(f.id)) continue;
      if (Math.hypot(f.x - j.x, f.y - j.y, f.z - j.z) > K.olfato) continue;
      c.olidos.add(f.id);
      c.oliendo = K.olfatear;
      c.olorX = f.x;
      c.olorZ = f.z;
      s.huele = f.id;
      break;
    }
  }

  // Andar (o correr) hacia detrás de ti con la física de siempre; oliendo, quieto.
  const destino = sitioDetras(j, suelo);
  const ax = destino.x - e.x;
  const az = destino.z - e.z;
  const falta = Math.hypot(ax, az);
  let mover = 0;
  let giro = 0;
  if (c.oliendo > 0) {
    c.oliendo = Math.max(c.oliendo - paso, 0);
    c.estado = 'olfatea';
  } else if (falta > K.cerca) {
    mover = Math.min(falta / 2, 1);
    // La cámara está en (sen giro, cos giro): adelante es lo contrario.
    giro = Math.atan2(-ax, -az);
    c.estado = 'sigue';
  }
  const corre = falta > K.correrDesde;
  e.sinAgarre = 1; // un lobo no se cuelga de los bordes
  pasoEscalador(e, { moverX: 0, moverY: mover, saltar: false, giroCamara: giro, correrSolo: corre }, suelo, paso, limite);
  if (e.agarre) e.agarre = null;
  if (c.estado === 'olfatea') e.orientacion = Math.atan2(c.olorX - e.x, c.olorZ - e.z);

  // Quieto un rato junto a ti, se sienta.
  c.quieto = mover === 0 && e.enSuelo ? c.quieto + paso : 0;
  if (c.estado !== 'olfatea' && c.quieto > K.sentarse) c.estado = 'sentado';
  return s;
}
