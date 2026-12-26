/*
 * Los ATAJOS (decisión 062): los parámetros de la dirección que llevan a una
 * pantalla o a una altura, o abren un Portal sin subir (`?paris=1`, `?londres=1`, `?nuevayork=1`, `?roma=1`, `?elcairo=1`, `?tokio=1`, `?rio=1`, `?sidney=1`, `?marrakech=1`, `?machupicchu=1`, `?rusia=1`, `?grecia=1`, `?china=1`, `?india=1`, `?mexico=1`,
 * `?altura=1320`, `?portal=1`…) o enseñan lo que choca (`?choques=1`, decisión 104). Sirven para probar y grabar el vídeo, pero
 * en el juego publicado serían trampa: solo valen con `npm run dev`. En la
 * versión publicada (`npm run build`) se quitan antes de leer la dirección.
 *
 * Las opciones de verdad siguen en los dos: `sala` y `nombre` (entrar en una
 * carrera), `aspecto`, `solo`, `semilla` (una torre concreta) y `panel`.
 * La consola (`juego.…`) también es solo de desarrollo (main.ts).
 */
export const PARAMETROS_ATAJO = ['altura', 'valencia', 'madrid', 'paris', 'londres', 'nuevayork', 'roma', 'elcairo', 'tokio', 'rio', 'sidney', 'marrakech', 'machupicchu', 'rusia', 'grecia', 'china', 'india', 'mexico', 'portal', 'choques'] as const;

/** Quita los atajos de la dirección si no se está desarrollando (`desarrollo`: import.meta.env.DEV). */
export function quitarAtajos(parametros: URLSearchParams, desarrollo: boolean): void {
  if (desarrollo) return;
  for (const p of PARAMETROS_ATAJO) parametros.delete(p);
}
