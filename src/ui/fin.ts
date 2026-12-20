/*
 * Pantalla de fin de partida: resumen, récord, el RANKING y volver a jugar.
 * El récord se guarda en el navegador (localStorage).
 *
 * Como en el juego 2D (decisión 070): con tus iniciales (de 3 a 6 letras o
 * números) guardas la altura en el RANKING MUNDIAL del juego 3D (la API de Vía
 * al Cielo, aparte del 2D) y en el de este dispositivo. Y, además de volver a
 * jugar, volver al MENÚ. La misma pantalla sale al llegar a lo más alto (la
 * cúspide de la Gran Pirámide, en El Cairo, decisión 079): «¡Lo más alto!», con «Seguir jugando».
 */
import {
  enviarAlMundial,
  entraEnRanking,
  explicarError,
  guardarEnLocal,
  guardarIniciales,
  inicialesGuardadas,
  limpiarIniciales,
  puestoEnRanking,
  rankingMundial,
  type FilaRanking,
} from '../red/ranking.ts';
import { ordinal, t } from '../idiomas/idioma.ts';

const CLAVE_RECORD = 'via-al-cielo-3d:record';

export function leerRecord(): number {
  try {
    return Number(localStorage.getItem(CLAVE_RECORD)) || 0;
  } catch {
    return 0; // navegación privada o almacenamiento bloqueado
  }
}

/** Guarda la altura si mejora el récord. Devuelve true si es récord nuevo. */
export function guardarRecord(altura: number): boolean {
  if (altura <= leerRecord()) return false;
  try {
    localStorage.setItem(CLAVE_RECORD, String(Math.floor(altura)));
  } catch {
    /* sin almacenamiento: el récord dura lo que la pestaña */
  }
  return true;
}

export interface Resumen {
  altura: number;
  fragmentos: number;
  segundos: number;
  record: number;
  recordNuevo: boolean;
  /** Para el ranking: los metros y la pantalla (como los quiere la API) y el token de la partida (o null). */
  ranking?: { p: number; s: number; token: string | null };
  /** Llegando a lo más alto (no es el final de verdad): «¡Lo más alto!» y «Seguir jugando». */
  victoria?: boolean;
}

export interface OpcionesFin {
  /** Volver a jugar (o, en la victoria, seguir jugando). */
  alVolver(victoria: boolean): void;
  /** Volver al menú de inicio. */
  alMenu(): void;
}

export function crearPantallaFin(raiz: HTMLElement, op: OpcionesFin) {
  raiz.hidden = true;
  let victoria = false;
  const volver = () => {
    if (raiz.hidden) return;
    raiz.hidden = true;
    op.alVolver(victoria);
  };
  window.addEventListener('keydown', (e) => {
    if (raiz.hidden || e.target instanceof HTMLInputElement) return;
    if (e.code === 'Enter' || e.code === 'KeyR') volver();
  });

  /** El apartado del ranking: las iniciales y «Guardar»; envía al mundial y apunta en este dispositivo. */
  function apartadoRanking(r: NonNullable<Resumen['ranking']>): HTMLElement {
    const div = document.createElement('div');
    div.className = 'fin-ranking';
    div.innerHTML = `
      <h2>${t('botonRanking')}</h2>
      <p class="fin-ranking-estado">${t('mirandoRanking')}</p>
      <div class="fin-ranking-pide">
        <input class="fin-iniciales" maxlength="6" placeholder="${t('iniciales')}" aria-label="${t('tusIniciales')}" autocapitalize="characters" autocomplete="off" />
        <button type="button" class="fin-guardar">${t('guardar')}</button>
      </div>`;
    const estado = div.querySelector<HTMLElement>('.fin-ranking-estado')!;
    const iniciales = div.querySelector<HTMLInputElement>('.fin-iniciales')!;
    const guardar = div.querySelector<HTMLButtonElement>('.fin-guardar')!;
    iniciales.value = inicialesGuardadas();
    let mundial: FilaRanking[] | null = null;
    rankingMundial()
      .then((lista) => {
        mundial = lista;
        if (estado.dataset.hecho) return;
        estado.textContent = entraEnRanking(lista, r.p)
          ? t('entrasTop10', { puesto: ordinal(puestoEnRanking(lista, r.p)) })
          : t('noEntrasTop10', { metros: Math.min(...lista.map((f) => f.p)) });
      })
      .catch(() => {
        if (!estado.dataset.hecho) estado.textContent = t('sinConexionRanking');
      });
    const enviar = async () => {
      const n = limpiarIniciales(iniciales.value);
      if (!n) {
        iniciales.setCustomValidity(t('inicialesMal'));
        iniciales.reportValidity();
        return;
      }
      guardarIniciales(n);
      iniciales.value = n;
      guardar.disabled = iniciales.disabled = true;
      estado.dataset.hecho = 'si';
      const local = guardarEnLocal({ n, p: r.p, s: r.s, t: Date.now() });
      const enLocal = local ? t('enLocal', { puesto: ordinal(local) }) : t('enLocalNo');
      if (!r.token || (mundial && !entraEnRanking(mundial, r.p))) {
        estado.textContent = t('guardado', { local: enLocal });
        return;
      }
      estado.textContent = t('enviando', { local: enLocal });
      try {
        const lista = await enviarAlMundial(n, r.p, r.s, r.token);
        const puesto = lista.findIndex((f) => f.n === n && f.p === r.p) + 1;
        estado.textContent = puesto > 0 ? t('guardadoMundial', { puesto: ordinal(puesto), local: enLocal }) : t('guardado', { local: enLocal });
      } catch (e) {
        estado.textContent = t('mundialNo', { error: explicarError(e), local: enLocal });
      }
    };
    guardar.addEventListener('click', () => void enviar());
    iniciales.addEventListener('input', () => iniciales.setCustomValidity(''));
    iniciales.addEventListener('keydown', (e) => {
      e.stopPropagation(); // escribiendo, las teclas no mueven al escalador ni abren nada
      if (e.key === 'Enter') void enviar();
    });
    return div;
  }

  return {
    get visible() {
      return !raiz.hidden;
    },
    mostrar(r: Resumen) {
      document.exitPointerLock?.();
      victoria = r.victoria ?? false;
      const min = Math.floor(r.segundos / 60);
      const seg = String(Math.floor(r.segundos % 60)).padStart(2, '0');
      raiz.innerHTML = `
        <div class="fin-caja">
          <h1>${victoria ? t('loMasAlto') : t('finDeLaPartida')}</h1>
          ${victoria ? `<p class="fin-record">${t('cimaDeMachuPicchu')}</p>` : ''}
          ${r.recordNuevo ? `<p class="fin-record">${t('recordNuevo')}</p>` : ''}
          <dl>
            <dt>${t('alturaMaxima')}</dt><dd>${Math.floor(r.altura)} m</dd>
            <dt>${t('fragmentos')}</dt><dd>${r.fragmentos}</dd>
            <dt>${t('tiempo')}</dt><dd>${min}:${seg}</dd>
            <dt>${t('record')}</dt><dd>${Math.floor(r.record)} m</dd>
          </dl>
          <div class="fin-botones">
            <button type="button" class="fin-volver">${victoria ? t('seguirJugando') : t('volverAJugar')}</button>
            <button type="button" class="fin-menu">${t('alMenu')}</button>
          </div>
          <p class="fin-ayuda">${t('oPulsaEnter')}</p>
        </div>`;
      const caja = raiz.querySelector<HTMLElement>('.fin-caja')!;
      if (r.ranking) caja.insertBefore(apartadoRanking(r.ranking), caja.querySelector('.fin-botones'));
      raiz.querySelector('.fin-volver')!.addEventListener('click', volver);
      raiz.querySelector('.fin-menu')!.addEventListener('click', () => op.alMenu());
      raiz.hidden = false;
      raiz.querySelector<HTMLButtonElement>(r.ranking ? '.fin-iniciales' : '.fin-volver')?.focus();
    },
  };
}
