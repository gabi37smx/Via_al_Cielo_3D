/*
 * LA HISTORIA de La Expedición (decisión 110): tarjetas arriba, en el centro,
 * con el capítulo y lo que pasa (al llegar a la ciudad, a media subida, arriba,
 * al encontrar una pieza del Sello…). No paran el juego: se van solas a los
 * `CONFIG.expedicion.duracionHistoria` segundos o al tocarlas, y si llegan
 * varias, salen una detrás de otra. Una tarjeta puede llevar algo que hacer
 * al tocarla (la del lobo: «toca esta tarjeta y te llevará a la pieza»).
 */
import { CONFIG } from '../config.ts';

export function crearHistoria() {
  const caja = document.createElement('div');
  caja.id = 'historia';
  caja.hidden = true;
  caja.setAttribute('role', 'status');
  caja.setAttribute('aria-live', 'polite');
  const titulo = document.createElement('h2');
  const mas = document.createElement('span');
  mas.className = 'historia-mas';
  const texto = document.createElement('p');
  caja.append(titulo, mas, texto);
  document.body.append(caja);

  const cola: { titulo: string; texto: string; alTocar?: () => void; vale?: () => boolean }[] = [];
  let actual: (() => void) | undefined;
  let reloj: ReturnType<typeof setTimeout> | undefined;

  function siguiente() {
    clearTimeout(reloj);
    let t = cola.shift();
    while (t?.vale && !t.vale()) t = cola.shift(); // ya no viene a cuento
    if (!t) {
      caja.hidden = true;
      return;
    }
    titulo.textContent = t.titulo;
    texto.textContent = t.texto;
    actual = t.alTocar;
    caja.classList.toggle('historia-accion', actual !== undefined);
    // Cuántas quedan detrás (para saber que hay más).
    mas.textContent = cola.length > 0 ? `+${cola.length}` : '';
    caja.hidden = false;
    reloj = setTimeout(siguiente, CONFIG.expedicion.duracionHistoria * 1000);
  }
  caja.addEventListener('click', () => {
    const accion = actual;
    actual = undefined;
    accion?.();
    siguiente();
  });

  return {
    /** Una tarjeta: sale ya o, si hay otra, detrás. Con `vale`, al llegarle el turno solo sale si aún vale. */
    contar(tituloTarjeta: string, textoTarjeta: string, alTocar?: () => void, vale?: () => boolean) {
      cola.push({ titulo: tituloTarjeta, texto: textoTarjeta, alTocar, vale });
      if (caja.hidden) siguiente();
      else mas.textContent = `+${cola.length}`;
    },
    /** Lo que se ve ahora (para las pruebas y la consola). */
    get visible() {
      return caja.hidden ? null : { titulo: titulo.textContent, texto: texto.textContent };
    },
  };
}
