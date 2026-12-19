/*
 * Ver a los rivales SUAVES aunque sus estados lleguen 10 veces por segundo
 * y a trompicones. LÓGICA PURA.
 *
 * Idea: no se pinta al rival donde dice el último mensaje, sino donde estaba
 * hace RETARDO ms, mezclando los dos estados que rodean ese instante. Como
 * siempre hay un estado «después», el movimiento sale continuo.
 *
 * Los relojes de dos ordenadores no coinciden, así que se estima la
 * diferencia: (cuándo llegó aquí) − (cuándo dice que salió). El valor MÁS
 * PEQUEÑO visto es el del mensaje más rápido: es la mejor estimación.
 */
import type { EstadoRed, LoboRed } from './protocolo.ts';

/** Retardo con el que se pinta a los rivales (ms). Con 10 envíos/s, ~1,5 mensajes. */
export const RETARDO = 150;
/**
 * Si los estados llegan más espaciados (por la reserva de Supabase, decisión
 * 107: con muchos jugadores, 1-3 por segundo), el retardo crece a 1,5 veces el
 * hueco medio entre estados, hasta este máximo (ms): siempre hay un estado
 * «después» y el rival no se para a trompicones.
 */
export const RETARDO_MAX = 1000;
/** Si deja de llegar nada, como mucho se alarga el último estado este tiempo (ms). */
const MAX_HUECO = 500;
/** Estados que se guardan por rival (2 s a 10/s). */
const MAX_ESTADOS = 20;

/** Más lejos que esto entre dos estados (m), el lobo no ha andado: ha aparecido al lado de quien lo llama. */
const LOBO_APARECE = 6;

/** El lobo entre dos estados (decisión 135): mezclado, o ya en el segundo si ha aparecido de golpe. */
function mezclarLobo(a: LoboRed | undefined, b: LoboRed | undefined, f: number): LoboRed | undefined {
  if (!a || !b || Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > LOBO_APARECE) return b;
  const giro = Math.atan2(Math.sin(b.orientacion - a.orientacion), Math.cos(b.orientacion - a.orientacion));
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    orientacion: a.orientacion + giro * f,
    estado: f < 0.5 ? a.estado : b.estado,
    salto: b.salto >= a.salto ? a.salto + (b.salto - a.salto) * f : b.salto,
  };
}

export class Interpolador {
  private estados: EstadoRed[] = [];
  private desfase = Infinity;
  /** Cuándo llegó el último estado (reloj local, ms). */
  ultimoRecibido = -Infinity;
  /** El hueco medio entre estados seguidos (ms, en el reloj del rival). */
  private hueco = 1000 / 10;

  /** Con cuánto retraso se pinta a este rival (ms): RETARDO, o más si sus estados llegan espaciados. */
  get retardo(): number {
    return Math.min(Math.max(this.hueco * 1.5, RETARDO), RETARDO_MAX);
  }

  /** `recibidoEn`: reloj local cuando llegó el mensaje (ms). */
  anadir(e: EstadoRed, recibidoEn: number) {
    const ultimo = this.estados.at(-1);
    if (ultimo && e.t <= ultimo.t) return; // repetido (llegó directo y por Supabase) o desordenado: fuera
    // Un hueco de más de 2 s es una pausa (la pestaña escondida), no el ritmo de envío.
    if (ultimo && e.t - ultimo.t < 2000) this.hueco += (e.t - ultimo.t - this.hueco) * 0.2;
    this.estados.push(e);
    if (this.estados.length > MAX_ESTADOS) this.estados.shift();
    this.desfase = Math.min(this.desfase, recibidoEn - e.t);
    this.ultimoRecibido = recibidoEn;
  }

  get vacio() {
    return this.estados.length === 0;
  }

  /** Estado a pintar en el instante local `ahora` (ms). */
  muestrear(ahora: number): EstadoRed | null {
    const n = this.estados.length;
    if (n === 0) return null;
    const objetivo = ahora - this.desfase - this.retardo; // en el reloj del rival
    const primero = this.estados[0]!;
    const ultimo = this.estados[n - 1]!;
    if (objetivo <= primero.t) return primero;
    if (objetivo >= ultimo.t) {
      // Sin estado posterior: se queda en el último (sin inventar movimiento).
      return objetivo - ultimo.t > MAX_HUECO ? { ...ultimo, rapidez: 0 } : ultimo;
    }
    let i = n - 1;
    while (this.estados[i - 1]!.t > objetivo) i--;
    const a = this.estados[i - 1]!;
    const b = this.estados[i]!;
    const f = (objetivo - a.t) / (b.t - a.t);
    let giro = b.orientacion - a.orientacion;
    giro = Math.atan2(Math.sin(giro), Math.cos(giro)); // el camino corto
    const lobo = mezclarLobo(a.lobo, b.lobo, f);
    return {
      ...(lobo ? { lobo } : {}),
      t: objetivo,
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      z: a.z + (b.z - a.z) * f,
      orientacion: a.orientacion + giro * f,
      postura: f < 0.5 ? a.postura : b.postura,
      rapidez: a.rapidez + (b.rapidez - a.rapidez) * f,
      voltereta: b.voltereta >= a.voltereta ? a.voltereta + (b.voltereta - a.voltereta) * f : b.voltereta,
    };
  }
}
