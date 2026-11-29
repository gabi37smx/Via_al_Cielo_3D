/*
 * Lo que se ve encima del juego durante una escena de viaje: el vuelo a
 * Valencia (idea I9) o el tren a Madrid (idea I10). Dos bandas negras de
 * cine, adónde se va, cómo saltarlo y el fundido del cambio de sitio (blanco
 * de las nubes en el vuelo, negro del túnel en el tren). Solo toca el DOM
 * cuando cambia algo.
 */
export interface OpcionesPantallaViaje {
  /** Lo de la banda de arriba (p. ej. «✈ Rumbo a Valencia»). */
  titulo: string;
  /** Lo de la banda de abajo: cómo saltar la escena. */
  saltar: string;
  /** El color del fundido (CSS). */
  fundido: string;
  /** Una clase más para el fundido (p. ej. `tunel`: el túnel de luz del Portal, en estilo.css). */
  claseFundido?: string;
}

const VUELO: OpcionesPantallaViaje = { titulo: '✈ Rumbo a Valencia', saltar: 'Espacio o Enter: saltar el vuelo', fundido: '#f4f8fb' };

export function crearPantallaVuelo(raiz: HTMLElement, o: OpcionesPantallaViaje = VUELO) {
  raiz.innerHTML = `
    <div class="vuelo-banda vuelo-arriba"><span></span></div>
    <div class="vuelo-banda vuelo-abajo"><span></span></div>
    <div class="vuelo-blanco"></div>`;
  raiz.querySelector('.vuelo-arriba span')!.textContent = o.titulo;
  raiz.querySelector('.vuelo-abajo span')!.textContent = o.saltar;
  const blanco = raiz.querySelector<HTMLElement>('.vuelo-blanco')!;
  blanco.style.background = o.fundido;
  if (o.claseFundido) blanco.classList.add(o.claseFundido);
  let ultimo = -1;
  return {
    mostrar(si: boolean) {
      if (raiz.hidden === !si) return;
      raiz.hidden = !si;
      // Las bandas entran deslizándose (clase con transición).
      requestAnimationFrame(() => raiz.classList.toggle('abierto', si));
    },
    /** El fundido (0-1): el blanco de las nubes o el negro del túnel. */
    blanco(cuanto: number) {
      const v = Math.round(cuanto * 100) / 100;
      if (v === ultimo) return;
      ultimo = v;
      blanco.style.opacity = String(v);
    },
  };
}
