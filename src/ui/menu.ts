/*
 * Menú de inicio: quién sube (escalador o escaladora, idea I5) y jugar solo,
 * crear una sala o unirse con un código. Y, como en el juego 2D (decisión
 * 070): CÓMO SE JUEGA, el RANKING, los CRÉDITOS y la PANTALLA COMPLETA (o
 * salir de ella). Devuelve lo que ha elegido el jugador; no sabe nada de la red.
 */
import { ASPECTOS, leerAspecto, limpiarNombre, normalizarCodigo, type Aspecto } from '../red/protocolo.ts';
import { panelAyuda, panelCreditos, panelRanking } from './paneles.ts';
import { textoPantallaCompleta, type PantallaCompleta } from './pantallaCompleta.ts';

/** Lo que el menú necesita saber de fuera: la pantalla completa y si se juega con los dedos. */
export interface ExtrasMenu {
  pantallaCompleta: PantallaCompleta;
  tactil: boolean;
}

export type Eleccion =
  | { modo: 'solo' }
  | { modo: 'crear'; nombre: string }
  | { modo: 'unirse'; nombre: string; codigo: string };

const CLAVE_NOMBRE = 'via-al-cielo-3d:nombre';
const CLAVE_ASPECTO = 'via-al-cielo-3d:aspecto';
const TEXTO_ASPECTO: Record<Aspecto, string> = { escalador: 'Escalador', escaladora: 'Escaladora' };

/** El último aspecto elegido (escalador si nunca se eligió). */
export function aspectoGuardado(): Aspecto {
  try {
    return leerAspecto(localStorage.getItem(CLAVE_ASPECTO));
  } catch {
    return 'escalador';
  }
}

function guardarAspecto(a: Aspecto) {
  try {
    localStorage.setItem(CLAVE_ASPECTO, a);
  } catch {
    /* sin almacenamiento: la próxima vez saldrá el de por defecto */
  }
}

function nombreGuardado(): string {
  try {
    return localStorage.getItem(CLAVE_NOMBRE) ?? '';
  } catch {
    return '';
  }
}

function guardarNombre(n: string) {
  try {
    localStorage.setItem(CLAVE_NOMBRE, n);
  } catch {
    /* sin almacenamiento: se pedirá otra vez */
  }
}

/**
 * Muestra el menú y espera a que el jugador elija. `error` se enseña arriba
 * (p. ej. sala llena). Lo que elige en «¿Quién sube?» se guarda al momento:
 * se lee luego con `aspectoGuardado()`.
 */
export function mostrarMenu(raiz: HTMLElement, hayRed: boolean, error = '', extras?: ExtrasMenu): Promise<Eleccion> {
  raiz.innerHTML = `
    <div class="menu-caja">
      <h1>Vía al Cielo <span>3D</span></h1>
      ${error ? `<p class="menu-error" role="alert"></p>` : ''}
      <div class="menu-aspecto" role="group" aria-label="¿Quién sube?">
        <h2>¿Quién sube?</h2>
        ${ASPECTOS.map((a) => `<button type="button" data-aspecto="${a}">${TEXTO_ASPECTO[a]}</button>`).join('')}
      </div>
      <button type="button" class="menu-solo">Jugar solo</button>
      <div class="menu-carrera">
        <h2>Carrera (2-4 jugadores)</h2>
        <label>Tu nombre <input class="menu-nombre" maxlength="12" autocomplete="nickname" /></label>
        <button type="button" class="menu-crear">Crear sala</button>
        <div class="menu-unirse">
          <input class="menu-codigo" maxlength="5" placeholder="CÓDIGO" aria-label="Código de la sala" autocapitalize="characters" />
          <button type="button" class="menu-entrar">Unirse</button>
        </div>
        ${hayRed ? '' : '<p class="menu-aviso">Carrera no disponible: falta configurar Supabase (.env)</p>'}
      </div>
      <div class="menu-mas">
        <button type="button" class="menu-ayuda">? Cómo se juega</button>
        <button type="button" class="menu-ranking">▲ Ranking</button>
        <button type="button" class="menu-creditos">★ Créditos</button>
        <button type="button" class="menu-pantalla"></button>
      </div>
      ${extras?.tactil ? '' : '<p class="menu-teclas">Jugando: <b>P</b> pausa · <b>Esc</b> suelta el ratón · <b>F</b> pantalla completa · <b>M</b> sonido</p>'}
    </div>`;
  raiz.hidden = false;
  const $ = <T extends HTMLElement>(s: string) => raiz.querySelector<T>(s)!;
  if (error) $('.menu-error').textContent = error; // textContent: el texto no se interpreta como HTML
  const nombre = $<HTMLInputElement>('.menu-nombre');
  const codigo = $<HTMLInputElement>('.menu-codigo');
  nombre.value = nombreGuardado();
  // Escalador / Escaladora: dos botones que se comportan como una opción.
  const botonesAspecto = [...raiz.querySelectorAll<HTMLButtonElement>('[data-aspecto]')];
  const marcarAspecto = (a: Aspecto) => {
    for (const b of botonesAspecto) b.setAttribute('aria-pressed', String(b.dataset.aspecto === a));
  };
  marcarAspecto(aspectoGuardado());
  for (const b of botonesAspecto) {
    b.addEventListener('click', () => {
      const a = leerAspecto(b.dataset.aspecto);
      guardarAspecto(a);
      marcarAspecto(a);
    });
  }
  for (const sel of ['.menu-crear', '.menu-entrar']) $<HTMLButtonElement>(sel).disabled = !hayRed;
  $<HTMLButtonElement>('.menu-solo').focus();

  // Cómo se juega, el ranking y los créditos: en el sitio del menú, con «← Volver».
  const caja = $('.menu-caja');
  const abrirPanel = (crearPanel: (volver: () => void) => HTMLElement, boton: string) => {
    raiz.replaceChildren(
      crearPanel(() => {
        raiz.replaceChildren(caja);
        $<HTMLButtonElement>(boton).focus();
      }),
    );
  };
  $('.menu-ayuda').addEventListener('click', () => abrirPanel((v) => panelAyuda(extras?.tactil ?? false, v), '.menu-ayuda'));
  $('.menu-ranking').addEventListener('click', () => abrirPanel(panelRanking, '.menu-ranking'));
  $('.menu-creditos').addEventListener('click', () => abrirPanel(panelCreditos, '.menu-creditos'));
  // Pantalla completa (o salir): solo si el navegador la deja (en el iPhone, no).
  const pantalla = $<HTMLButtonElement>('.menu-pantalla');
  const pc = extras?.pantallaCompleta;
  pantalla.hidden = !pc?.soportada;
  if (pc) {
    const pintar = () => (pantalla.textContent = textoPantallaCompleta(pc));
    pintar();
    pc.alCambiar(pintar);
    pantalla.addEventListener('click', () => pc.alternar());
  }

  return new Promise((resolver) => {
    const terminar = (e: Eleccion) => {
      raiz.hidden = true;
      resolver(e);
    };
    const leerNombre = () => {
      const n = limpiarNombre(nombre.value);
      guardarNombre(n);
      return n;
    };
    $('.menu-solo').addEventListener('click', () => terminar({ modo: 'solo' }));
    $('.menu-crear').addEventListener('click', () => terminar({ modo: 'crear', nombre: leerNombre() }));
    const unirse = () => {
      const c = normalizarCodigo(codigo.value);
      if (!c) {
        codigo.setCustomValidity('El código tiene 4 letras');
        codigo.reportValidity();
        return;
      }
      terminar({ modo: 'unirse', nombre: leerNombre(), codigo: c });
    };
    codigo.addEventListener('input', () => codigo.setCustomValidity(''));
    codigo.addEventListener('keydown', (e) => e.key === 'Enter' && unirse());
    $('.menu-entrar').addEventListener('click', unirse);
  });
}
