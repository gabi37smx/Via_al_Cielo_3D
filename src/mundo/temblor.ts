/*
 * EL TEMBLOR DE LA CÁMARA al recibir un golpe (decisión 105; en el curso de
 * Edu, la sesión 7: «cámara que tiembla al recibir golpes»). Como en muchos
 * juegos, con un «trauma» de 0 a 1:
 *   - cada golpe lo sube (más cuanto más daño), y baja solo, en menos de un
 *     segundo;
 *   - la cámara tiembla con trauma², así un golpe flojo apenas se nota y uno
 *     fuerte sí;
 *   - el temblor son ondas suaves (sumas de senos), no saltos al azar, que
 *     marean menos; y solo GIRA la cámara un poco, no la mueve de sitio, así
 *     que no la mete en ninguna pared.
 * Se quita en Ajustes («Temblor de la cámara»). Lógica pura: sin three.
 */
export const TEMBLOR = {
  /** Lo más que gira (rad) a los lados, arriba y abajo, y ladeada. */
  giro: 0.09,
  inclinacion: 0.07,
  ladeo: 0.07,
  /** Lo que baja el trauma por segundo. */
  baja: 1.4,
  /** Lo rápido que tiembla (oscilaciones por segundo, más o menos). */
  rapidez: 6,
};

/** Cuánto trauma da un golpe o una caída que quita `danio` puntos de vida. */
export function traumaDeDanio(danio: number): number {
  return danio <= 0 ? 0 : Math.min(0.35 + danio / 60, 0.8);
}

/** Ruido suave entre −1 y 1 (tres senos que no se repiten a la vez); `canal` separa giro, inclinación y ladeo. */
function ruido(t: number, canal: number): number {
  const w = 2 * Math.PI * TEMBLOR.rapidez;
  return (Math.sin(w * t + canal * 12.9) + 0.6 * Math.sin(w * 1.7 * t + canal * 4.1) + 0.3 * Math.sin(w * 2.3 * t + canal * 7.7)) / 1.9;
}

export interface Temblor {
  /** Un golpe: sube el trauma (sin pasar de 1). */
  golpear(trauma: number): void;
  /** Cada fotograma: pasa el tiempo y baja el trauma. */
  avanzar(dt: number): void;
  /** El giro de más que lleva la cámara ahora (rad). */
  desvio(): { giro: number; inclinacion: number; ladeo: number };
  readonly trauma: number;
}

export function crearTemblor(): Temblor {
  let trauma = 0;
  let t = 0;
  return {
    get trauma() {
      return trauma;
    },
    golpear(cuanto) {
      trauma = Math.min(trauma + Math.max(cuanto, 0), 1);
    },
    avanzar(dt) {
      t += dt;
      trauma = Math.max(trauma - TEMBLOR.baja * dt, 0);
    },
    desvio() {
      const s = trauma * trauma;
      return { giro: TEMBLOR.giro * s * ruido(t, 1), inclinacion: TEMBLOR.inclinacion * s * ruido(t, 2), ladeo: TEMBLOR.ladeo * s * ruido(t, 3) };
    },
  };
}
