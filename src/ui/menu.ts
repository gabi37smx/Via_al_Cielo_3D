/*
 * Menú de inicio: quién sube (escalador o escaladora, idea I5) y jugar solo,
 * crear una sala o unirse con un código. Y, como en el juego 2D (decisión
 * 070): CÓMO SE JUEGA, el RANKING, los CRÉDITOS y la PANTALLA COMPLETA (o
 * salir de ella). Y el IDIOMA (ES · VA · EN, como en el 2D; decisión 072): al
 * cambiarlo, el menú se vuelve a pintar en el idioma nuevo, con lo escrito.
 * Devuelve lo que ha elegido el jugador; no sabe nada de la red.
 */
import { ASPECTOS, leerAspecto, limpiarNombre, normalizarCodigo, type Aspecto } from '../red/protocolo.ts';
import { codigoReciente } from '../red/vuelta.ts';
import { IDIOMAS, SIGLAS, idioma, ponerIdioma, t } from '../idiomas/idioma.ts';
import { panelAjustes, panelAyuda, panelCreditos, panelExpedicion, panelGrupo, panelRanking, panelTrailer } from './paneles.ts';
import { textoPantallaCompleta, type PantallaCompleta } from './pantallaCompleta.ts';
import type { Instalacion } from '../nucleo/instalar.ts';

/** Lo que el menú necesita saber de fuera: la pantalla completa, si se juega con los dedos y si se puede instalar. */
export interface ExtrasMenu {
  pantallaCompleta: PantallaCompleta;
  tactil: boolean;
  /** La app instalable (decisión 120): «📲 Instalar» sale solo si el navegador lo deja. */
  instalacion?: Instalacion;
}

export type Eleccion =
  | { modo: 'solo' }
  /** La Expedición (decisión 110), por el capítulo `pantalla`; `nueva`: empieza otra desde cero. */
  | { modo: 'expedicion'; pantalla: number; nueva: boolean }
  /** `grupo`: la sala es de La Expedición (decisión 135), por el capítulo `pantalla` de la torre `semilla` (null: una nueva). */
  | { modo: 'crear'; nombre: string; grupo?: { pantalla: number; semilla: number | null } }
  /** La tienda «La Cordada» (decisión 115): una sala donde se entra andando. */
  | { modo: 'tienda' }
  | { modo: 'unirse'; nombre: string; codigo: string };

const CLAVE_NOMBRE = 'via-al-cielo-3d:nombre';
const CLAVE_ASPECTO = 'via-al-cielo-3d:aspecto';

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
  return new Promise((resolver) => {
    /** Pinta el menú entero (otra vez al cambiar de idioma, con lo que ya estaba escrito). */
    // El código de la última sala, si fue hace poco (decisión 122): para volver a ella como el mismo.
    const montar = (escrito = { nombre: nombreGuardado(), codigo: codigoReciente() }, foco = '.menu-solo') => {
      raiz.innerHTML = `
    <div class="menu-caja">
      <div class="menu-idioma" role="group"></div>
      <h1>${t('juego')} <span>3D</span></h1>
      ${error ? `<p class="menu-error" role="alert"></p>` : ''}
      <div class="menu-aspecto" role="group">
        <h2>${t('quienSube')}</h2>
        ${ASPECTOS.map((a) => `<button type="button" data-aspecto="${a}">${t(a)}</button>`).join('')}
      </div>
      <button type="button" class="menu-solo">${t('jugarSolo')}</button>
      <button type="button" class="menu-expedicion">${t('botonExpedicion')}</button>
      <div class="menu-carrera">
        <h2>${t('carreraJugadores')}</h2>
        <label>${t('tuNombre')} <input class="menu-nombre" maxlength="12" autocomplete="nickname" /></label>
        <div class="menu-crear-sala">
          <button type="button" class="menu-crear">${t('crearSala')}</button>
          <button type="button" class="menu-crear-expedicion">${t('crearExpedicion')}</button>
        </div>
        <div class="menu-unirse">
          <input class="menu-codigo" maxlength="5" autocapitalize="characters" />
          <button type="button" class="menu-entrar">${t('unirse')}</button>
        </div>
        ${hayRed ? '' : `<p class="menu-aviso">${t('sinRed')}</p>`}
      </div>
      <div class="menu-mas">
        <button type="button" class="menu-ayuda">${t('botonAyuda')}</button>
        <button type="button" class="menu-ranking">${t('botonRanking')}</button>
        <button type="button" class="menu-creditos">${t('botonCreditos')}</button>
        <button type="button" class="menu-trailer">${t('botonTrailer')}</button>
        <button type="button" class="menu-pantalla"></button>
        <button type="button" class="menu-ajustes">${t('botonAjustes')}</button>
        <button type="button" class="menu-tienda">${t('botonTienda')}</button>
        <button type="button" class="menu-instalar" hidden>${t('botonInstalar')}</button>
      </div>
      ${extras?.tactil ? '' : `<p class="menu-teclas">${t('teclasMenu')}</p>`}
      <p class="menu-version">v${__VERSION__}</p>
    </div>`;
      raiz.hidden = false;
      const $ = <T extends HTMLElement>(sel: string) => raiz.querySelector<T>(sel)!;
      if (error) $('.menu-error').textContent = error; // textContent: el texto no se interpreta como HTML
      $('.menu-aspecto').setAttribute('aria-label', t('quienSube'));
      const nombre = $<HTMLInputElement>('.menu-nombre');
      const codigo = $<HTMLInputElement>('.menu-codigo');
      codigo.placeholder = t('codigo');
      codigo.setAttribute('aria-label', t('codigoSala'));
      nombre.value = escrito.nombre;
      codigo.value = escrito.codigo;

      // El idioma (como en el 2D): se ve el de ahora («ES ▾») y, al pulsarlo, se despliegan hacia
      // abajo los otros dos (Gabi: con los tres en fila, de pie en el móvil, el EN se salía). Al
      // elegir uno, el menú otra vez, ya en ese idioma.
      const grupoIdioma = $('.menu-idioma');
      grupoIdioma.setAttribute('aria-label', t('idioma'));
      const actual = document.createElement('button');
      actual.type = 'button';
      actual.className = 'menu-idioma-actual';
      actual.textContent = `${SIGLAS[idioma()]} ▾`;
      actual.setAttribute('aria-label', `${t('idioma')}: ${SIGLAS[idioma()]}`);
      actual.setAttribute('aria-haspopup', 'true');
      actual.setAttribute('aria-expanded', 'false');
      const otros = document.createElement('div');
      otros.className = 'menu-idioma-lista';
      otros.hidden = true;
      // Se cierra tocando fuera o con Esc.
      const cerrarSiFuera = (e: PointerEvent) => {
        if (!grupoIdioma.contains(e.target as Node)) desplegar(false);
      };
      const desplegar = (si: boolean) => {
        otros.hidden = !si;
        actual.setAttribute('aria-expanded', String(si));
        if (si) document.addEventListener('pointerdown', cerrarSiFuera);
        else document.removeEventListener('pointerdown', cerrarSiFuera);
      };
      actual.addEventListener('click', () => desplegar(otros.hidden === true));
      grupoIdioma.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !otros.hidden) {
          e.stopPropagation();
          desplegar(false);
          actual.focus();
        }
      });
      for (const i of IDIOMAS.filter((i) => i !== idioma())) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = SIGLAS[i];
        b.dataset.idioma = i;
        b.addEventListener('click', () => {
          desplegar(false);
          ponerIdioma(i);
          montar({ nombre: nombre.value, codigo: codigo.value }, '.menu-idioma-actual');
        });
        otros.append(b);
      }
      grupoIdioma.append(actual, otros);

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
      for (const sel of ['.menu-crear', '.menu-crear-expedicion', '.menu-entrar']) $<HTMLButtonElement>(sel).disabled = !hayRed;
      $<HTMLButtonElement>(foco).focus();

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
      $('.menu-trailer').addEventListener('click', () => abrirPanel(panelTrailer, '.menu-trailer'));
      $('.menu-ajustes').addEventListener('click', () => abrirPanel(panelAjustes, '.menu-ajustes'));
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
      // Instalar (decisión 120): solo cuando Chrome o Edge lo dejan; al instalarlo, desaparece.
      const instalar = $<HTMLButtonElement>('.menu-instalar');
      const ins = extras?.instalacion;
      if (ins) {
        const pintar = () => {
          const antes = !instalar.hidden;
          instalar.hidden = !ins.disponible();
          if (antes && instalar.hidden && document.activeElement === instalar) $<HTMLButtonElement>('.menu-solo').focus();
        };
        pintar();
        ins.alCambiar(pintar);
        instalar.addEventListener('click', () => void ins.instalar());
      }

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
      // La tienda es una pantalla (decisión 115): se entra andando (la lista de siempre está dentro y en la pausa).
      $('.menu-tienda').addEventListener('click', () => terminar({ modo: 'tienda' }));
      $('.menu-expedicion').addEventListener('click', () =>
        abrirPanel((volver) => panelExpedicion((pantalla, nueva) => terminar({ modo: 'expedicion', pantalla, nueva }), volver), '.menu-expedicion'),
      );
      $('.menu-crear').addEventListener('click', () => terminar({ modo: 'crear', nombre: leerNombre() }));
      // La Expedición con amigos (decisión 135): una nueva o una de las guardadas.
      $('.menu-crear-expedicion').addEventListener('click', () => {
        const n = leerNombre();
        abrirPanel((volver) => panelGrupo((pantalla, semilla) => terminar({ modo: 'crear', nombre: n, grupo: { pantalla, semilla } }), volver), '.menu-crear-expedicion');
      });
      const unirse = () => {
        const c = normalizarCodigo(codigo.value);
        if (!c) {
          codigo.setCustomValidity(t('codigoMal'));
          codigo.reportValidity();
          return;
        }
        terminar({ modo: 'unirse', nombre: leerNombre(), codigo: c });
      };
      codigo.addEventListener('input', () => codigo.setCustomValidity(''));
      codigo.addEventListener('keydown', (e) => e.key === 'Enter' && unirse());
      $('.menu-entrar').addEventListener('click', unirse);
    };
    montar();
  });
}
