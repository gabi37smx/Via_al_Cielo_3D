/*
 * EL LOBO COMPAÑERO (idea I12, decisiones 094 y 096; Gabi, 4-dic: «¿el lobo ya
 * es un NPC que va conmigo?» y luego «va muy a saltos, es muy brusco»). Va
 * contigo jugando solo, con la MISMA física que tú (pasoEscalador: choca con
 * todo).
 *
 * Cómo te sigue (096):
 * - Cerca y a tu altura, va derecho a ponerse detrás de ti. Se para a 1,3 m y
 *   no vuelve a andar hasta que te alejas 2,4 m (sin trompicones). Quieto un
 *   rato, se sienta.
 * - Si no, sigue tu RASTRO: apunta por dónde pisas (cada 0,8 m) y va por el
 *   mismo camino (atajando andando lo que está a su altura; nunca se tira por
 *   un borde: si delante hay un precipicio, salta o espera). Si la pisada siguiente está más alta que un escalón, o hay
 *   un hueco en medio, da un SALTITO hasta ella (como tú de saliente en
 *   saliente); si está más baja, baja andando y cae.
 * - Sin rastro (acabas de llegar, o te has subido de golpe), salta hasta ti
 *   en cuanto pisas algo; muy lejos (un viaje, un Portal, el paracaídas),
 *   aparece detrás de ti.
 * Y huele los fragmentos: si hay uno cerca que no has cogido, se para a
 * olerlo, mirando hacia él, y aúlla.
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

type Punto3 = { x: number; y: number; z: number };

export interface Salto {
  desde: Punto3;
  hasta: Punto3;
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
  /** Va andando (si no, espera a que te alejes para arrancar). */
  andando: boolean;
  /** Lo que le queda oliendo (s) y hacia dónde. */
  oliendo: number;
  olorX: number;
  olorZ: number;
  /** Los fragmentos que ya ha olido (no vuelve a avisar del mismo). */
  olidos: Set<number>;
  /** Por dónde has pisado (lo más antiguo primero): lo sigue. */
  rastro: Punto3[];
  /** Dónde estaba al empezar el paso (para pintarlo suave). */
  antes: Punto3;
}

/** Lo que ha pasado en su paso: para el sonido, el aviso y el polvo. */
export interface SucesosCompanero {
  /** Ha olido este fragmento (aúlla y avisa). */
  huele?: number;
  /** Ha empezado a saltar. */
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
  return { cuerpo, estado: 'sentado', salto: null, quieto: 0, andando: false, oliendo: 0, olorX: x, olorZ: z, olidos: new Set(), rastro: [], antes: { x, y, z } };
}

/** Adónde va: detrás de ti (según hacia dónde miras), a la altura que se pisa allí; si ahí no hay suelo cerca de tus pies, a tus pies. */
export function sitioDetras(j: Escalador, suelo: Suelo): Punto3 {
  const d = CONFIG.companero.detras;
  const x = j.x - Math.sin(j.orientacion) * d;
  const z = j.z - Math.cos(j.orientacion) * d;
  const y = suelo(x, z, j.y + CONFIG.escalador.escalon);
  if (Math.abs(y - j.y) <= CONFIG.escalador.escalon) return { x, y, z };
  return { x: j.x, y: j.y, z: j.z };
}

function empezarSalto(c: Companero, hasta: Punto3): void {
  const K = CONFIG.companero;
  const e = c.cuerpo;
  const largo = Math.hypot(hasta.x - e.x, hasta.z - e.z);
  c.salto = {
    desde: { x: e.x, y: e.y, z: e.z },
    hasta,
    t: 0,
    dura: Math.min(K.saltoMin + largo * 0.06 + Math.max(hasta.y - e.y, 0) * 0.05, K.saltoMax),
    alto: K.saltoAlto + Math.max(hasta.y - e.y, 0),
  };
  c.estado = 'salta';
  c.oliendo = 0;
  c.andando = false;
}

/** ¿Hay que saltar para ir de donde está a la pisada `t`? (más alta que un escalón, o un hueco en medio) */
function hayQueSaltar(e: Escalador, t: Punto3, suelo: Suelo): boolean {
  const E = CONFIG.escalador;
  if (t.y - e.y > E.escalon) return true;
  const largo = Math.hypot(t.x - e.x, t.z - e.z);
  if (largo < 1 || t.y < e.y - E.escalon) return false;
  // A la misma altura, pero sin suelo en medio (de saliente a saliente).
  for (const f of [0.35, 0.65]) {
    const s = suelo(e.x + (t.x - e.x) * f, e.z + (t.z - e.z) * f, Math.max(e.y, t.y) + 0.1);
    if (s < Math.min(e.y, t.y) - 1) return true;
  }
  return false;
}

/** ¿Hay un precipicio justo delante (en la dirección unitaria dx, dz)? */
function hayPrecipicio(e: Escalador, dx: number, dz: number, suelo: Suelo): boolean {
  const E = CONFIG.escalador;
  const d = E.radio + 0.25;
  return suelo(e.x + dx * d, e.z + dz * d, e.y + E.escalon) < e.y - E.escalon;
}

/** Un paso (1/60 s) del lobo, siguiendo al jugador `j`. `fragmentos`: los que quedan sin coger. */
export function pasoCompanero(c: Companero, j: Escalador, suelo: Suelo, limite: Limite, paso: number, fragmentos: readonly Fragmento[]): SucesosCompanero {
  const K = CONFIG.companero;
  const E = CONFIG.escalador;
  const e = c.cuerpo;
  const s: SucesosCompanero = {};
  c.antes = { x: e.x, y: e.y, z: e.z };

  // Tu rastro: por dónde pisas (de pie, no colgado).
  if (j.enSuelo && !j.agarre) {
    const u = c.rastro[c.rastro.length - 1];
    if (!u || Math.hypot(j.x - u.x, j.z - u.z) > K.miga || Math.abs(j.y - u.y) > 0.3) c.rastro.push({ x: j.x, y: j.y, z: j.z });
    if (c.rastro.length > K.migas) c.rastro.shift();
  }

  // Saltando: un arco del sitio de salida al de llegada.
  if (c.salto) {
    const v = c.salto;
    v.t = Math.min(v.t + paso, v.dura);
    const f = v.t / v.dura;
    e.x = v.desde.x + (v.hasta.x - v.desde.x) * f;
    e.z = v.desde.z + (v.hasta.z - v.desde.z) * f;
    // Sube más deprisa al principio y cae al final (una parábola sobre la recta de un sitio a otro).
    e.y = v.desde.y + (v.hasta.y - v.desde.y) * f + 4 * v.alto * f * (1 - f);
    if (Math.hypot(v.hasta.x - v.desde.x, v.hasta.z - v.desde.z) > 0.05) e.orientacion = Math.atan2(v.hasta.x - v.desde.x, v.hasta.z - v.desde.z);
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
    c.andando = false;
    c.rastro = [];
    s.aparece = true;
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

  // ¿Adónde va? Cerca y a tu altura, derecho detrás de ti; si no, por tu rastro.
  const cerca = Math.abs(desnivel) <= E.escalon && lejos < K.directo;
  if (cerca) c.rastro = [];
  // Las pisadas a las que ya ha llegado, fuera.
  while (c.rastro.length > 0) {
    const t = c.rastro[0]!;
    if (Math.hypot(t.x - e.x, t.z - e.z) < 0.6 && Math.abs(t.y - e.y) < 0.5) c.rastro.shift();
    else break;
  }
  // Atajo: la pisada más nueva que está a su altura y cerca (en el mismo saliente, o
  // tras una caída tuya) se puede alcanzar andando: se salta las de antes.
  for (let i = c.rastro.length - 1; i > 0; i--) {
    const t = c.rastro[i]!;
    if (Math.abs(t.y - e.y) < 0.3 && Math.hypot(t.x - e.x, t.z - e.z) < K.atajo && !hayQueSaltar(e, t, suelo)) {
      c.rastro.splice(0, i);
      break;
    }
  }
  let destino: Punto3;
  let porRastro = false;
  if (!cerca && c.rastro.length > 0) {
    destino = c.rastro[0]!;
    porRastro = true;
    if (e.enSuelo && c.oliendo === 0 && hayQueSaltar(e, destino, suelo)) {
      empezarSalto(c, { ...destino });
      c.rastro.shift();
      s.salta = true;
      return s;
    }
  } else {
    destino = sitioDetras(j, suelo);
    // Sin rastro y a otra altura (acabas de subirte de golpe): salta hasta ti en cuanto pisas algo.
    if (jugadorQuieto && e.enSuelo && c.oliendo === 0 && (lejos > K.saltarDesde || Math.abs(desnivel) > K.desnivel)) {
      empezarSalto(c, destino);
      s.salta = true;
      return s;
    }
  }

  // Andar (o correr) con la física de siempre; oliendo, quieto.
  const ax = destino.x - e.x;
  const az = destino.z - e.z;
  const falta = Math.hypot(ax, az);
  if (porRastro) c.andando = true;
  else if (c.andando ? falta < K.cerca : falta > K.arrancar) c.andando = !c.andando;
  let mover = 0;
  let giro = 0;
  if (c.oliendo > 0) {
    c.oliendo = Math.max(c.oliendo - paso, 0);
    c.estado = 'olfatea';
  } else if (c.andando && falta > 0.05) {
    // No se tira por un borde: si delante hay un precipicio, salta adonde va (si está cerca) o espera.
    if (e.enSuelo && hayPrecipicio(e, ax / falta, az / falta, suelo)) {
      const abajo = destino.y < e.y - E.escalon;
      if (falta < (abajo ? 6 : 4) && destino.y > e.y - 8) {
        empezarSalto(c, { ...destino });
        if (porRastro) c.rastro.shift();
        s.salta = true;
        return s;
      }
    } else {
      // Frena al llegar (no se para en seco).
      mover = porRastro ? 1 : Math.min(0.35 + falta / 3, 1);
      // La cámara está en (sen giro, cos giro): adelante es lo contrario.
      giro = Math.atan2(-ax, -az);
      c.estado = 'sigue';
    }
  }
  const corre = lejos > K.correrDesde || (porRastro && c.rastro.length > 4);
  e.sinAgarre = 1; // un lobo no se cuelga de los bordes
  pasoEscalador(e, { moverX: 0, moverY: mover, saltar: false, giroCamara: giro, correrSolo: corre }, suelo, paso, limite);
  if (e.agarre) e.agarre = null;
  if (c.estado === 'olfatea') e.orientacion = Math.atan2(c.olorX - e.x, c.olorZ - e.z);
  else if (mover === 0 && !porRastro && lejos > 0.5) e.orientacion = Math.atan2(dx, dz); // parado, te mira

  // Quieto un rato junto a ti, se sienta.
  c.quieto = mover === 0 && e.enSuelo ? c.quieto + paso : 0;
  if (c.estado !== 'olfatea' && c.quieto > K.sentarse) c.estado = 'sentado';
  return s;
}
