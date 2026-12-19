/*
 * Menú de pausa (sesión 7, petición de Gabi): la tecla P (o ⏸ en el móvil) lo
 * abre y lo cierra. Esc sigue sirviendo para soltar el ratón, como en
 * cualquier juego de navegador.
 *
 * - Jugando solo es una PAUSA de verdad: el juego se para hasta Continuar.
 * - En una carrera no se puede parar a los demás: el menú se abre igual (tu
 *   escalador se queda quieto mientras está abierto), pero la carrera sigue.
 *
 * Como en el juego 2D (decisión 070): Continuar, CÓMO SE JUEGA, los AJUSTES (076), PANTALLA
 * COMPLETA (o salir de ella), jugando solo TERMINAR Y GUARDAR EN EL RANKING,
 * y SALIR AL MENÚ, con «¿seguro?». Solo dibuja y avisa: quién se para y cómo
 * se sale lo decide main.ts.
 *
 * Jugando solo (y en La Expedición) hay además un botón «☰ Menú (P)» en la
 * pantalla, donde en la carrera está «Salir de la sala» (decisión 125: Gabi no
 * encontraba cómo salir sin cerrar el juego). En el móvil ya está ⏸.
 */
import { panelAjustes, panelAyuda, panelTienda } from './paneles.ts';
import { textoPantallaCompleta, type PantallaCompleta } from './pantallaCompleta.ts';
import { t } from '../idiomas/idioma.ts';

export interface OpcionesPausa {
  /** true en una sala: no se para el juego y «Salir» saca de la sala. */
  enCarrera: boolean;
  /** La sala es de La Expedición (decisión 135): lo dice el aviso. */
  enGrupo?: boolean;
  /** ¿Se juega con los dedos? (la ayuda enseña primero los controles del móvil) */
  tactil: boolean;
  pantallaCompleta: PantallaCompleta;
  alAbrir(): void;
  alCerrar(): void;
  alSalir(): void;
  /** Jugando solo: acabar la partida ya y guardar la altura en el ranking. */
  alTerminar?(): void;
  /** Enseñar el botón «☰ Menú (P)» en la pantalla mientras se juega (decisión 125). */
  botonEnPantalla?: boolean;
}

function boton(texto: string, clase = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = texto;
  if (clase) b.className = clase;
  return b;
}

export function crearMenuPausa(raiz: HTMLElement, op: OpcionesPausa) {
  raiz.hidden = true;
  const caja = document.createElement('div');
  caja.className = 'pausa-caja';
  const titulo = document.createElement('h1');
  titulo.textContent = op.enCarrera ? t('menu') : t('pausa');
  caja.append(titulo);
  if (op.enCarrera) {
    const aviso = document.createElement('p');
    aviso.className = 'pausa-aviso';
    aviso.textContent = t(op.enGrupo ? 'grupoSigue' : 'carreraSigue');
    caja.append(aviso);
  }
  const continuar = boton(t('continuar'), 'pausa-continuar');
  const ayuda = boton(t('botonAyuda'));
  const botonAjustes = boton(t('botonAjustes'));
  const botonTienda = boton(t('botonTienda'));
  const pantalla = boton('');
  const terminar = boton(t('terminarYGuardar'));
  const salir = boton(op.enCarrera ? t('salirDeLaSala') : t('salirAlMenu'));
  pantalla.hidden = !op.pantallaCompleta.soportada;
  terminar.hidden = op.enCarrera || !op.alTerminar;
  const pintarPantalla = () => (pantalla.textContent = textoPantallaCompleta(op.pantallaCompleta));
  pintarPantalla();
  op.pantallaCompleta.alCambiar(pintarPantalla);
  caja.append(continuar, ayuda, botonAjustes, botonTienda, pantalla, terminar, salir);
  raiz.replaceChildren(caja);

  // «¿Seguro?» antes de salir (como en el 2D).
  const confirmar = document.createElement('div');
  confirmar.className = 'pausa-caja';
  const pregunta = document.createElement('p');
  pregunta.textContent = op.enCarrera ? t('seguroSala') : t('seguroMenu');
  const si = boton(t('siSalir'), 'pausa-continuar');
  const no = boton(t('noSeguir'));
  confirmar.append(pregunta, si, no);

  let bloqueado = false;
  const abierto = () => !raiz.hidden;
  // El botón de la pantalla (decisión 125): abre este menú; no se ve con el menú abierto ni con otra pantalla delante.
  const enPantalla = op.botonEnPantalla ? boton(t('botonPausa'), 'boton-pausa') : null;
  if (enPantalla) {
    enPantalla.addEventListener('click', () => abrir());
    document.body.append(enPantalla);
  }
  const pintarBoton = () => {
    if (enPantalla) enPantalla.hidden = abierto() || bloqueado;
  };
  const volverACaja = (foco: HTMLButtonElement) => {
    raiz.replaceChildren(caja);
    foco.focus();
  };

  function abrir() {
    if (abierto() || bloqueado) return;
    raiz.replaceChildren(caja);
    raiz.hidden = false;
    // Soltar el ratón para poder pulsar los botones.
    if (document.pointerLockElement) document.exitPointerLock();
    continuar.focus();
    pintarBoton();
    op.alAbrir();
  }
  function cerrar() {
    if (!abierto()) return;
    raiz.hidden = true;
    pintarBoton();
    op.alCerrar();
  }

  continuar.addEventListener('click', cerrar);
  ayuda.addEventListener('click', () => raiz.replaceChildren(panelAyuda(op.tactil, () => volverACaja(ayuda))));
  botonAjustes.addEventListener('click', () => raiz.replaceChildren(panelAjustes(() => volverACaja(botonAjustes))));
  botonTienda.addEventListener('click', () => raiz.replaceChildren(panelTienda(() => volverACaja(botonTienda))));
  pantalla.addEventListener('click', () => op.pantallaCompleta.alternar());
  terminar.addEventListener('click', () => {
    cerrar();
    op.alTerminar?.();
  });
  salir.addEventListener('click', () => {
    raiz.replaceChildren(confirmar);
    no.focus();
  });
  no.addEventListener('click', () => volverACaja(salir));
  si.addEventListener('click', () => {
    si.disabled = true;
    op.alSalir();
  });
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyP' || e.repeat) return;
    if (e.target instanceof HTMLInputElement) return;
    if (abierto()) cerrar();
    else abrir();
  });

  return {
    abierto,
    /** Con otra pantalla delante (p. ej. el fin de la partida), P no hace nada. */
    bloquear(si: boolean) {
      bloqueado = si;
      if (si) cerrar();
      pintarBoton();
    },
  };
}
