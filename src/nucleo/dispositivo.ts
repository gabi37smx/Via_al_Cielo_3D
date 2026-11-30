/*
 * El DISPOSITIVO (decisión 069): ¿se juega con los dedos (un móvil, una
 * tablet)? Entonces salen los controles táctiles y todo va más ligero
 * (menos resolución, sin sombras del sol, texturas más pequeñas): el iPhone
 * tiene poca memoria para los lienzos (unos 224 MB) y el juego pasaba de 150 MB
 * solo en texturas. Con `?tactil=1` se prueba en el ordenador.
 */
export function esTactil(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(location.search).has('tactil') || window.matchMedia?.('(pointer: coarse)').matches === true;
}
