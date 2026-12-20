/*
 * Los rivales del ordenador de la carrera (sesión 6): rellenan los huecos de
 * la sala hasta 8 (decisión 108). LÓGICA PURA.
 *
 * No viajan por la red: cada navegador los simula por su cuenta con la
 * semilla de la sala, el mismo cerebro y las mismas reglas que el jugador
 * (`pasoCorredor`). Como todo es determinista, todos ven las mismas subidas
 * y los mismos tiempos de llegada, sin gastar mensajes.
 */
import type { Aspecto } from '../red/protocolo.ts';
import { crearAzar, derivarSemilla } from '../reglas/azar.ts';
import { crearCorredor, pasoCorredor, type Corredor, type Participante, type PasoCorredor } from '../reglas/carrera.ts';
import { crearDureza, type Dureza } from '../reglas/dureza.ts';
import type { Mundo } from '../reglas/mundo.ts';
import type { Pantalla } from '../reglas/pantallas.ts';
import { crearCerebro, type Cerebro } from './cerebro.ts';

/** Nombre, aspecto y ritmo de cada rival (pausa máxima tras cada aterrizaje, s). */
export const PERSONALIDADES: readonly { nombre: string; aspecto: Aspecto; pausaMax: number }[] = [
  { nombre: 'Roca', aspecto: 'escalador', pausaMax: 0.5 },
  { nombre: 'Grieta', aspecto: 'escaladora', pausaMax: 0.8 },
  { nombre: 'Pico', aspecto: 'escalador', pausaMax: 1.1 },
  // Con 8 (decisión 108), cuatro más: unos rápidos y otros más tranquilos, para que no lleguen todos juntos.
  { nombre: 'Cumbre', aspecto: 'escaladora', pausaMax: 0.6 },
  { nombre: 'Sílex', aspecto: 'escalador', pausaMax: 0.95 },
  { nombre: 'Brisa', aspecto: 'escaladora', pausaMax: 1.25 },
  { nombre: 'Cuarzo', aspecto: 'escalador', pausaMax: 0.7 },
];

export interface RivalOrdenador extends Participante {
  aspecto: Aspecto;
  corredor: Corredor;
  cerebro: Cerebro;
  /** Sus bloques caídos y su animal grande (decisión 141): se crea en el primer paso. */
  dureza?: Dureza;
}

/** El cerebro de un rival para una etapa: cada ronda y cada etapa, otras pausas (la revancha no es una repetición). */
function cerebroPara(semilla: number, ronda: number, etapa: number, pantalla: Pantalla, i: number): Cerebro {
  const azar = crearAzar(derivarSemilla(semilla, 3000 + ronda * 10 + i + etapa * 100003));
  return crearCerebro((e, apoyo) => pantalla.objetivo(e, apoyo), { pausaMax: PERSONALIDADES[i]!.pausaMax, azar });
}

/**
 * `cantidad` rivales que salen desde los puestos `primerPuesto`,
 * `primerPuesto + 1`… (detrás de las personas de la sala), en la salida de
 * `pantalla` (la primera etapa).
 */
export function crearRivalesOrdenador(semilla: number, ronda: number, pantalla: Pantalla, cantidad: number, primerPuesto: number): RivalOrdenador[] {
  return PERSONALIDADES.slice(0, cantidad).map((p, i) => ({
    id: `ordenador-${i}`,
    nombre: p.nombre,
    persona: false,
    aspecto: p.aspecto,
    corredor: crearCorredor(pantalla, primerPuesto + i),
    cerebro: cerebroPara(semilla, ronda, 0, pantalla, i),
  }));
}

/** Para la etapa `etapa`: un cerebro nuevo (otra pantalla) y a su salida, con lo que llevaba (vida, fragmentos). */
export function cerebroDeEtapa(semilla: number, ronda: number, etapa: number, pantalla: Pantalla, rival: RivalOrdenador): Cerebro {
  return cerebroPara(semilla, ronda, etapa, pantalla, Number(rival.id.split('-')[1]) || 0);
}

/** Un paso de todos los rivales del ordenador, con las mismas reglas que el jugador. Devuelve lo que le ha pasado a cada uno. */
export function pasoRivalesOrdenador(rivales: RivalOrdenador[], pantalla: Pantalla, mundo: Mundo, tiempo: number, paso: number): PasoCorredor[] {
  return rivales.map((r) => {
    const dureza = (r.dureza ??= crearDureza(mundo));
    return pasoCorredor(r.corredor, r.cerebro.pensar(r.corredor.escalador, paso, dureza.suelo, mundo.limite), pantalla, dureza.suelo, mundo.peligros, tiempo, paso, {
      limite: mundo.limite,
      ladera: pantalla.ladera,
      rescate: true,
      dureza,
    });
  });
}
