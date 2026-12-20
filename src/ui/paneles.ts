/*
 * Los PANELES del menú y de la pausa (decisión 070; Gabi: «lo mismo que en el
 * juego 2D: el menú, cómo se juega, el score o ranking»): CÓMO SE JUEGA, el
 * RANKING (el mundial del 3D y el de este dispositivo) y los CRÉDITOS. Cada
 * uno es una caja con su título y el botón «← Volver»; quien lo abre decide
 * dónde va y qué pasa al volver.
 */
import { ESCENARIOS } from '../reglas/torre.ts';
import { rankingLocal, rankingMundial, type FilaRanking } from '../red/ranking.ts';
import { descripcionPantalla, nombreEscenario, t } from '../idiomas/idioma.ts';
import { LIMITES, ajustes, cambiarAjustes, restablecerAjustes, type Ajustes } from '../nucleo/ajustes.ts';
import { CALIDADES, type Calidad } from '../nucleo/calidad.ts';
import { PARTES, aLaVista, alCambiarCartera, cartera, comprar, guardarCartera, hoy, ponerse, type Articulo, type Parte } from '../nucleo/tienda.ts';
import type { Clave } from '../idiomas/idioma.ts';
import { expedicionGuardada, gruposGuardados, type Expedicion } from '../nucleo/expedicion.ts';
import { SELLO } from '../reglas/sello.ts';

function crear<K extends keyof HTMLElementTagNameMap>(tipo: K, clase = '', texto = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tipo);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

/** Una caja de panel con su título, el contenido y «← Volver». */
function panel(titulo: string, contenido: HTMLElement[], alVolver: () => void): HTMLElement {
  const caja = crear('div', 'panel-caja');
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-label', titulo);
  const volver = crear('button', 'panel-volver', t('volver'));
  volver.type = 'button';
  volver.addEventListener('click', alVolver);
  const cuerpo = crear('div', 'panel-cuerpo');
  cuerpo.append(...contenido);
  caja.append(crear('h1', '', titulo), cuerpo, volver);
  setTimeout(() => volver.focus(), 0);
  // Esc también vuelve.
  caja.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      alVolver();
    }
  });
  return caja;
}

/** Una tabla de dos columnas (qué → cómo). */
function lista(filas: [string, string][]): HTMLElement {
  const dl = crear('dl', 'panel-lista');
  for (const [a, b] of filas) dl.append(crear('dt', '', a), crear('dd', '', b));
  return dl;
}

function seccion(titulo: string, ...cosas: (HTMLElement | string)[]): HTMLElement {
  const s = crear('section');
  s.append(crear('h2', '', titulo));
  for (const c of cosas) s.append(typeof c === 'string' ? crear('p', '', c) : c);
  return s;
}


/**
 * El TRÁILER (decisión 139): el vídeo de 45 s, que empieza solo al abrirlo. Se para al volver (la caja
 * sale de la página). Sin red y sin haberlo visto antes no se puede bajar: lo dice.
 */
export function panelTrailer(alVolver: () => void): HTMLElement {
  const video = crear('video', 'panel-video');
  video.src = 'trailer/trailer.mp4';
  video.poster = 'trailer/portada.jpg';
  video.controls = true;
  video.autoplay = true;
  video.playsInline = true; // en el iPhone, dentro del panel (no a pantalla completa él solo)
  const aviso = crear('p', '', t('trailerNo'));
  aviso.hidden = true;
  video.addEventListener('error', () => {
    video.hidden = true;
    aviso.hidden = false;
  });
  const caja = panel(t('trailer'), [video, aviso], () => {
    video.pause();
    alVolver();
  });
  caja.classList.add('panel-trailer');
  return caja;
}

/** CÓMO SE JUEGA: el objetivo, los controles (los del móvil primero si se juega con los dedos), las pantallas y la carrera. */
export function panelAyuda(tactil: boolean, alVolver: () => void): HTMLElement {
  const teclado = lista([
    [t('teclaMover'), t('hacerMover')],
    [t('teclaSaltar'), t('hacerSaltar')],
    [t('teclaCorrer'), t('hacerCorrer')],
    [t('teclaCamara'), t('hacerCamara')],
    [t('teclaPiolets'), t('hacerPiolets')],
    ['P', t('hacerPausa')],
    ['F · M', t('hacerPantallaSonido')],
    ['C · 1 2 3 4', t('hacerCarrera')],
  ]);
  const movil = lista([
    [t('dedoJoystick'), t('hacerMoverte')],
    [t('dedoSaltar'), t('hacerSaltar')],
    [t('dedoPiolets'), t('hacerPiolets')],
    [t('dedoArriba'), t('hacerSonidoPantalla')],
    [t('dedoArrastrar'), t('hacerArrastrar')],
    ['⏸ · 👁 · 👏 😂 😱 🔥', t('hacerBotones')],
  ]);
  const mando = lista([
    [t('mandoIzquierdo'), t('hacerMandoIzquierdo')],
    [t('mandoDerecho'), t('hacerMandoDerecho')],
  ]);
  return panel(
    t('comoSeJuega'),
    [
      seccion(t('elObjetivo'), t('objetivo1'), t('objetivo2')),
      seccion(t('controles'), ...(tactil ? [movil, crear('h3', '', t('conTeclado')), teclado] : [teclado, crear('h3', '', t('enElMovil')), movil]), crear('h3', '', t('conMando')), mando),
      seccion(t('lasPantallas'), lista(ESCENARIOS.map((_, i) => [`${i + 1} · ${nombreEscenario(i)}`, descripcionPantalla(i)]))),
      seccion(t('laCarrera'), t('carreraTexto')),
      seccion(t('laCuerdaYLosPiolets'), t('cuerdaYPioletsTexto'), `🪢 ${t('tiendaUsoCuerda')}`, `⛏️ ${t('tiendaUsoPiolets')}`),
      seccion(t('elRanking'), t('rankingTexto')),
    ],
    alVolver,
  );
}

/** Una tabla de ranking (puesto, iniciales, metros, pantalla); `destacar`: el puesto a resaltar. */
function tablaRanking(filas: readonly FilaRanking[], destacar?: number): HTMLElement {
  if (filas.length === 0) return crear('p', 'panel-vacio', t('rankingVacio'));
  const tabla = crear('table', 'panel-ranking');
  const cab = crear('tr');
  for (const c of ['#', t('columnaQuien'), t('columnaAltura'), t('columnaPantalla')]) cab.append(crear('th', '', c));
  tabla.append(cab);
  filas.forEach((f, i) => {
    const tr = crear('tr', i + 1 === destacar ? 'panel-tuyo' : '');
    const pantalla = nombreEscenario(Math.min(f.s, ESCENARIOS.length) - 1);
    for (const c of [`${i + 1}`, f.n, `${f.p} m`, pantalla]) tr.append(crear('td', '', c));
    tabla.append(tr);
  });
  return tabla;
}

/** EL RANKING: el mundial del 3D (se pide al abrirlo: el servidor puede tardar en despertar) y el de este dispositivo. */
export function panelRanking(alVolver: () => void): HTMLElement {
  const mundial = crear('div', 'panel-mundial');
  mundial.append(crear('p', 'panel-cargando', t('rankingCargando')));
  rankingMundial()
    .then((filas) => mundial.replaceChildren(tablaRanking(filas)))
    .catch(() => mundial.replaceChildren(crear('p', 'panel-vacio', t('rankingError'))));
  return panel(
    t('ranking'),
    [seccion(t('rankingMundial'), mundial), seccion(t('enEsteDispositivo'), tablaRanking(rankingLocal()))],
    alVolver,
  );
}

/** LOS CRÉDITOS (los de CREDITOS.md). */
export function panelCreditos(alVolver: () => void): HTMLElement {
  return panel(
    t('creditos'),
    [
      seccion(`${t('juego')} 3D`, t('creditosJuego'), t('version', { v: __VERSION__ })),
      seccion(
        t('deFuera'),
        lista([
          [t('creditoPersonajes'), 'Mini Characters 2.0, Kenney (kenney.nl) · CC0'],
          [t('creditoMusica'), t('creditoMusicaDe')],
          ['Three.js · Vite · TypeScript', 'MIT · MIT · Apache 2.0'],
          [t('creditoRed'), 'Supabase Realtime'],
        ]),
      ),
      seccion(t('hechoParaElJuego'), t('hechoTexto')),
    ],
    alVolver,
  );
}

/**
 * LOS AJUSTES (decisión 076): el volumen de la música y el de los efectos, la
 * sensibilidad de la cámara, invertir su eje vertical y enseñar los fps. Se
 * aplican al momento (y se guardan en el navegador).
 */
export function panelAjustes(alVolver: () => void): HTMLElement {
  const cuerpo = crear('div', 'panel-ajustes');
  const pintar: (() => void)[] = [];
  /** Pone cada control y su valor como están los ajustes (después de guardar cada cambio). */
  const repintar = () => pintar.forEach((f) => f());
  /** Una barra (input range) de `min` a `max`, con su valor al lado. */
  const barra = (texto: string, clave: 'musica' | 'efectos' | 'sensibilidad', min: number, max: number, paso: number, mostrar: (v: number) => string) => {
    const fila = crear('label', 'panel-ajuste');
    const entrada = document.createElement('input');
    entrada.type = 'range';
    entrada.min = String(min);
    entrada.max = String(max);
    entrada.step = String(paso);
    const valor = crear('b', 'panel-ajuste-valor');
    entrada.addEventListener('input', () => {
      cambiarAjustes({ [clave]: Number(entrada.value) } as Partial<Ajustes>);
      repintar();
    });
    pintar.push(() => {
      entrada.value = String(ajustes()[clave]);
      valor.textContent = mostrar(ajustes()[clave]);
    });
    fila.append(crear('span', '', texto), entrada, valor);
    cuerpo.append(fila);
  };
  /** Una casilla (sí o no). */
  const casilla = (texto: string, clave: 'invertirY' | 'mostrarFps' | 'lobo' | 'temblor' | 'caidaLenta') => {
    const fila = crear('label', 'panel-ajuste panel-ajuste-casilla');
    const entrada = document.createElement('input');
    entrada.type = 'checkbox';
    entrada.addEventListener('change', () => {
      cambiarAjustes({ [clave]: entrada.checked } as Partial<Ajustes>);
      repintar();
    });
    pintar.push(() => (entrada.checked = ajustes()[clave]));
    fila.append(entrada, crear('span', '', texto));
    cuerpo.append(fila);
  };
  /** La calidad gráfica (decisión 106): un desplegable con Auto, Baja, Media y Alta, y una nota debajo. */
  const desplegableCalidad = () => {
    const fila = crear('label', 'panel-ajuste');
    const entrada = document.createElement('select');
    const nombres: Record<Calidad, string> = { auto: t('calidadAuto'), baja: t('calidadBaja'), media: t('calidadMedia'), alta: t('calidadAlta') };
    for (const c of CALIDADES) entrada.append(new Option(nombres[c], c));
    entrada.addEventListener('change', () => {
      cambiarAjustes({ calidad: entrada.value as Calidad });
      repintar();
    });
    pintar.push(() => (entrada.value = ajustes().calidad));
    fila.append(crear('span', '', t('ajCalidad')), entrada);
    cuerpo.append(fila, crear('p', 'panel-ajuste-nota', t('ajCalidadNota')));
  };
  const porCiento = (v: number) => `${Math.round(v * 100)} %`;
  barra(t('ajMusica'), 'musica', 0, 1, 0.05, porCiento);
  barra(t('ajEfectos'), 'efectos', 0, 1, 0.05, porCiento);
  barra(t('ajSensibilidad'), 'sensibilidad', LIMITES.sensibilidad[0], LIMITES.sensibilidad[1], 0.1, (v) => `× ${v.toFixed(1)}`);
  casilla(t('ajInvertir'), 'invertirY');
  casilla(t('ajFps'), 'mostrarFps');
  casilla(t('ajLobo'), 'lobo');
  casilla(t('ajTemblor'), 'temblor');
  casilla(t('ajCaidaLenta'), 'caidaLenta');
  desplegableCalidad();
  const restablecer = crear('button', 'panel-ajustes-restablecer', t('ajRestablecer'));
  restablecer.type = 'button';
  restablecer.addEventListener('click', () => {
    restablecerAjustes();
    repintar();
  });
  cuerpo.append(restablecer);
  // Las barras también se mueven con las flechas: que no lleguen al juego (ni muevan al escalador).
  cuerpo.addEventListener('keydown', (e) => e.key !== 'Escape' && e.stopPropagation());
  repintar();
  return panel(t('ajustes'), [cuerpo], alVolver);
}

/** El nombre de cada parte y del botón «nada» (lo de serie) en la tienda. */
export const PARTE_TIENDA: Readonly<Record<Parte, { titulo: Clave; nada: Clave }>> = {
  ropa: { titulo: 'parteRopa', nada: 'deSerie' },
  dibujo: { titulo: 'parteDibujo', nada: 'tiendaNada' },
  pantalones: { titulo: 'partePantalones', nada: 'deSerie' },
  cabeza: { titulo: 'parteCabeza', nada: 'deSerie' },
  gorro: { titulo: 'parteGorro', nada: 'tiendaNada' },
  cara: { titulo: 'parteCara', nada: 'tiendaNada' },
  cuello: { titulo: 'parteCuello', nada: 'tiendaNada' },
  mochila: { titulo: 'parteMochila', nada: 'sinMochila' },
  lobo: { titulo: 'parteLobo', nada: 'deSerie' },
  cuerda: { titulo: 'parteCuerda', nada: 'tiendaNada' },
  piolets: { titulo: 'partePiolets', nada: 'tiendaNada' },
};

/** Cómo se llama: su color o, si tiene forma o dibujo (decisión 138), su nombre (con un 🎄 lo de Navidad). */
export function nombreArticulo(a: Articulo): string {
  if (a.color) return t(`color${a.color[0]!.toUpperCase()}${a.color.slice(1)}` as Clave);
  return `${a.evento === 'navidad' ? '🎄 ' : ''}${t(`estilo_${a.id.replace('-', '_')}` as Clave)}`;
}

/**
 * LA TIENDA (decisión 109): cuántas monedas tienes y, por partes (camiseta,
 * gorro, gafas, lo del lobo…), un botón de cada cosa con su precio.
 * Lo que no tienes se compra (si llegan las monedas) y se pone; lo que ya es
 * tuyo se pone o se quita con un toque. Se guarda al momento y el escalador
 * se viste solo (main.ts escucha la cartera).
 */
export function panelTienda(alVolver: () => void): HTMLElement {
  const cuerpo = crear('div', 'panel-tienda');
  const saldo = crear('p', 'tienda-saldo');
  saldo.setAttribute('aria-live', 'polite');
  const mensaje = crear('p', 'tienda-mensaje');
  mensaje.setAttribute('role', 'status');
  cuerpo.append(saldo, crear('p', 'panel-ajuste-nota', t('tiendaNota')));
  const pintar: (() => void)[] = [];
  for (const parte of PARTES) {
    const fila = crear('div', 'tienda-colores');
    fila.setAttribute('role', 'group');
    fila.setAttribute('aria-label', t(PARTE_TIENDA[parte].titulo));
    const nada = crear('button', 'tienda-nada', t(PARTE_TIENDA[parte].nada));
    nada.type = 'button';
    nada.addEventListener('click', () => {
      guardarCartera(ponerse(cartera(), parte, null));
      mensaje.textContent = '';
    });
    pintar.push(() => nada.setAttribute('aria-pressed', String(!cartera().puesto[parte])));
    fila.append(nada);
    for (const a of aLaVista(cartera().compradas, hoy()).filter((x) => x.parte === parte)) {
      // Los colores son un cuadrado; lo que tiene forma o dibujo, con su nombre.
      const b = crear('button', a.color ? 'tienda-color' : 'tienda-color tienda-estilo', a.color ? '' : nombreArticulo(a));
      b.type = 'button';
      b.style.setProperty('--muestra', a.muestra);
      const precio = crear('span', 'tienda-precio');
      b.append(precio);
      b.addEventListener('click', () => {
        const c = cartera();
        if (c.compradas.includes(a.id)) {
          // Ya es tuyo: se pone o, si ya lo llevas, se quita.
          guardarCartera(ponerse(c, parte, c.puesto[parte] === a.id ? null : a.id));
          mensaje.textContent = '';
          return;
        }
        const { cartera: nueva, resultado } = comprar(c, a.id);
        if (resultado === 'comprado') {
          guardarCartera(nueva);
          mensaje.textContent = t('tiendaComprado');
        } else if (resultado === 'faltan') mensaje.textContent = t('tiendaFaltan', { n: a.precio - c.monedas });
      });
      pintar.push(() => {
        const c = cartera();
        const tuyo = c.compradas.includes(a.id);
        precio.textContent = tuyo ? '✓' : String(a.precio);
        b.classList.toggle('tienda-tuyo', tuyo);
        b.classList.toggle('tienda-caro', !tuyo && c.monedas < a.precio);
        b.setAttribute('aria-pressed', String(c.puesto[parte] === a.id));
        b.setAttribute('aria-label', tuyo ? t('tiendaTuyo', { color: nombreArticulo(a) }) : t('tiendaPrecio', { color: nombreArticulo(a), n: a.precio }));
      });
      fila.append(b);
    }
    const uso = parte === 'cuerda' ? t('tiendaUsoCuerda') : parte === 'piolets' ? t('tiendaUsoPiolets') : null;
    cuerpo.append(seccion(t(PARTE_TIENDA[parte].titulo), fila, ...(uso ? [crear('p', 'panel-ajuste-nota', uso)] : [])));
  }
  cuerpo.append(mensaje);
  pintar.push(() => (saldo.textContent = `🪙 ${t('tiendaTienes', { n: cartera().monedas })}`));
  const dejar = alCambiarCartera(() => pintar.forEach((f) => f()));
  return panel(t('tienda'), [cuerpo], () => {
    dejar();
    alVolver();
  });
}

/**
 * LA EXPEDICIÓN (decisión 110), en el menú: de qué va, que no va al ranking,
 * las piezas del Sello que llevas y los 10 capítulos (se juega cualquiera de
 * los ya abiertos, para buscar las piezas que falten), «Seguir» por el último
 * y «Empezar de nuevo» (con otra torre; pregunta antes).
 */
export function panelExpedicion(alElegir: (pantalla: number, nueva: boolean) => void, alVolver: () => void): HTMLElement {
  const e = expedicionGuardada();
  const cuerpo = crear('div', 'panel-expedicion');
  cuerpo.append(crear('p', '', t('expIntro')), crear('p', 'panel-ajuste-nota', t('expNoRanking')));
  const seguir = crear('button', 'expedicion-seguir', e ? t('expSeguir', { ciudad: nombreEscenario(e.alcanzada) }) : t('expEmpezar'));
  seguir.type = 'button';
  seguir.addEventListener('click', () => alElegir(e ? e.alcanzada : 0, !e));
  cuerpo.append(seguir);
  if (e) {
    cuerpo.append(crear('p', 'tienda-saldo', `✦ ${t('expPiezas', { n: e.piezas.length, total: SELLO.piezas })}${e.completada ? ` · ${t('expCompletada')}` : ''}`));
    const lista = listaCapitulos(e, (i) => alElegir(i, false));
    const nueva = crear('button', 'expedicion-nueva', t('expNueva'));
    nueva.type = 'button';
    nueva.addEventListener('click', () => {
      if (nueva.dataset.seguro === 'si') return alElegir(0, true);
      nueva.dataset.seguro = 'si';
      nueva.textContent = t('expNuevaSeguro');
    });
    cuerpo.append(seccion(t('expCapitulos'), lista), nueva);
  }
  return panel(t('expTitulo'), [cuerpo], alVolver);
}

/** Los 12 capítulos: los alcanzados se pueden elegir; con ✦, los que ya tienen su pieza. */
function listaCapitulos(e: Expedicion, alElegir: (pantalla: number) => void): HTMLElement {
  const lista = crear('div', 'expedicion-capitulos');
  for (let i = 0; i < SELLO.piezas; i++) {
    const tiene = e.piezas.includes(i);
    const b = crear('button', tiene ? 'con-pieza' : '', `${i + 1} · ${nombreEscenario(i)} ${i <= e.alcanzada ? (tiene ? '✦' : '·') : '🔒'}`);
    b.type = 'button';
    b.disabled = i > e.alcanzada;
    b.setAttribute('aria-label', `${t('expCapitulo', { n: i + 1, ciudad: nombreEscenario(i) })}: ${tiene ? t('expConPieza') : i <= e.alcanzada ? t('expSinPiezaCorto') : t('expCerrado')}`);
    b.addEventListener('click', () => alElegir(i));
    lista.append(b);
  }
  return lista;
}

/**
 * Crear una sala de La Expedición (decisión 135): empezar una nueva o seguir
 * una de las de antes (con quién se jugó y cuántas piezas lleva). `alElegir`:
 * por qué capítulo y la torre de la que sigue (null: una nueva).
 */
export function panelGrupo(alElegir: (pantalla: number, semilla: number | null) => void, alVolver: () => void): HTMLElement {
  const cuerpo = crear('div', 'panel-expedicion');
  cuerpo.append(crear('p', '', t('grupoIntro')), crear('p', 'panel-ajuste-nota', t('grupoAparte')));
  const nueva = crear('button', 'expedicion-seguir', t('grupoNueva'));
  nueva.type = 'button';
  nueva.addEventListener('click', () => alElegir(0, null));
  cuerpo.append(nueva);
  for (const g of gruposGuardados()) {
    const dentro = crear('div', 'expedicion-grupo');
    const seguir = crear('button', 'expedicion-nueva', t('expSeguir', { ciudad: nombreEscenario(g.alcanzada) }));
    seguir.type = 'button';
    seguir.addEventListener('click', () => alElegir(g.alcanzada, g.semilla));
    // Las demás ciudades (a por las piezas que falten), plegadas: con varios grupos, si no, la lista sería muy larga.
    const otra = crear('details', '');
    otra.append(crear('summary', '', t('grupoOtraCiudad')), listaCapitulos(g, (i) => alElegir(i, g.semilla)));
    dentro.append(crear('p', 'tienda-saldo', `✦ ${t('expPiezas', { n: g.piezas.length, total: SELLO.piezas })}${g.completada ? ` · ${t('expCompletada')}` : ''}`), seguir, otra);
    cuerpo.append(seccion(g.con.length > 0 ? t('grupoCon', { nombres: g.con.join(', ') }) : t('grupoSinNadie'), dentro));
  }
  return panel(t('grupoTitulo'), [cuerpo], alVolver);
}
