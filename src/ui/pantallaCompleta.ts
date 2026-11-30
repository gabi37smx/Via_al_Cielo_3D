/*
 * Pantalla completa: botón abajo a la derecha, tecla F y, desde la decisión
 * 070, también en el menú y en la pausa («⛶ Pantalla completa» o «Salir de
 * pantalla completa»). Esc (del navegador) sale. El juego es muy oscuro y la
 * luz de las barras del navegador molesta.
 *
 * Como en el juego 2D: con las variantes de Safari (`webkit…`, para el iPad
 * y los Safari antiguos) y, al entrar, se bloquea el móvil en horizontal (en
 * Android). El iPhone no deja poner una página a pantalla completa (solo los
 * vídeos): ahí no sale; la forma es «Añadir a pantalla de inicio».
 */
import { alCambiarIdioma, t } from '../idiomas/idioma.ts';

type ConVariantes = Document & { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type ElementoConVariantes = HTMLElement & { webkitRequestFullscreen?: () => void };

export interface PantallaCompleta {
  /** ¿La deja usar este navegador? */
  soportada: boolean;
  /** ¿Está ahora a pantalla completa? */
  dentro(): boolean;
  alternar(): void;
  /** Avisa cada vez que entra o sale (para cambiar el texto de los botones). */
  alCambiar(aviso: () => void): void;
}

export function crearPantallaCompleta(boton: HTMLButtonElement): PantallaCompleta {
  const doc = document as ConVariantes;
  const raiz = document.documentElement as ElementoConVariantes;
  const soportada = !!((doc.fullscreenEnabled && raiz.requestFullscreen) || (doc.webkitFullscreenEnabled && raiz.webkitRequestFullscreen));
  const avisos: (() => void)[] = [];
  const dentro = () => !!(document.fullscreenElement ?? doc.webkitFullscreenElement);
  if (!soportada) {
    boton.hidden = true;
    return { soportada, dentro, alternar() {}, alCambiar() {} };
  }

  const alternar = () => {
    if (dentro()) {
      if (document.exitFullscreen) void document.exitFullscreen().catch(() => {});
      else doc.webkitExitFullscreen?.();
      return;
    }
    const entrar = raiz.requestFullscreen ? raiz.requestFullscreen({ navigationUI: 'hide' }) : Promise.resolve(raiz.webkitRequestFullscreen?.());
    void entrar
      .then(() => {
        // En el móvil, en horizontal (donde se ve mejor); si no se deja, da igual.
        const orientacion = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
        void orientacion?.lock?.('landscape').catch(() => {});
      })
      .catch(() => {});
  };

  const pintar = () => {
    const d = dentro();
    boton.textContent = d ? '🗗' : '⛶';
    boton.title = d ? t('salirPantallaCompletaTecla') : t('pantallaCompletaTecla');
    boton.setAttribute('aria-label', boton.title);
    boton.setAttribute('aria-pressed', String(d));
    for (const a of avisos) a();
  };

  boton.hidden = false;
  boton.addEventListener('click', () => {
    alternar();
    boton.blur(); // que la barra espaciadora no lo vuelva a pulsar al saltar
  });
  document.addEventListener('fullscreenchange', pintar);
  document.addEventListener('webkitfullscreenchange', pintar);
  alCambiarIdioma(pintar);
  // La F funciona siempre, salvo escribiendo (el nombre, el código de sala o las iniciales).
  window.addEventListener('keydown', (e) => {
    const escribiendo = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
    if (e.code === 'KeyF' && !e.repeat && !escribiendo) alternar();
  });
  pintar();
  return { soportada, dentro, alternar, alCambiar: (a) => avisos.push(a) };
}

/** El texto del botón de pantalla completa de los menús. */
export function textoPantallaCompleta(p: PantallaCompleta): string {
  return p.dentro() ? t('salirPantallaCompleta') : t('pantallaCompleta');
}
