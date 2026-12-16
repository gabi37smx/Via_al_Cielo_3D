/*
 * Lo que se ve de la carrera (sesión 6; por etapas, decisión 048). Solo
 * DIBUJA: qué fase es, quién va primero y cuándo se acaba lo deciden
 * reglas/carrera.ts y modos/carrera.ts.
 *
 * - Sala de espera: el anfitrión elige el TIPO DE PARTIDA (Rápida, Copa,
 *   Maratón; las que aún no tienen sus pantallas, apagadas) y si rellenar con
 *   rivales del ordenador, y pulsa «Empezar carrera» (o Intro).
 * - Cuenta atrás grande en el centro: 3, 2, 1, ¡YA!
 * - Reloj de la etapa arriba, la cuenta atrás de cierre debajo (cuando ya ha
 *   llegado alguien) y avisos («Reapareces en…», «Vuelves al punto de control…»).
 * - Llegadas de la etapa (al llegar tú) y el MARCADOR entre etapas: puesto
 *   por puntos, lo de la etapa (tiempo o metros), los puntos que suma y el
 *   total, con las estrellas de cima y el bonus de bloque. Al final, el
 *   PODIO, la clasificación y el anfitrión puede empezar otra.
 */
import { formatearTiempo, type FilaClasificacion } from '../reglas/carrera.ts';
import type { TipoPartida } from '../reglas/pantallas.ts';
import { nombreTipoPartida, ordinal, t } from '../idiomas/idioma.ts';
import { olvidarVuelta } from '../red/vuelta.ts';

/** Una fila del marcador: puesto por puntos, lo de la última etapa y los puntos. */
export interface FilaMarcador {
  id: string;
  nombre: string;
  persona: boolean;
  puesto: number;
  /** Lo de la etapa: su tiempo si llegó, los metros que subió si no (null: no la jugó). */
  etapa: { tiempo: number } | { metros: number } | null;
  /** Puntos que suma en la etapa (con estrellas y bonus) y total de la carrera. */
  suma: number;
  total: number;
  /** Estrellas de cima que cogió en la etapa. */
  estrellas: number;
  /** Se llevó el bonus del bloque que cerró la etapa. */
  bonus: boolean;
}

export interface OpcionesPantallaCarrera {
  /** El anfitrión pulsa «Empezar carrera» u «Otra carrera», con el tipo de partida elegido. */
  alEmpezar(conOrdenador: boolean, tipo: string): void;
  /** Los tipos de partida que se ofrecen. */
  tipos: readonly TipoPartida[];
}

function crear<K extends keyof HTMLElementTagNameMap>(etiqueta: K, clase: string, texto = ''): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  el.className = clase;
  el.textContent = texto; // textContent: los nombres se ven como texto, nunca como HTML
  return el;
}

/** El podio de los tres primeros: el 2.º a la izquierda, el 1.º en el medio (más alto) y el 3.º a la derecha. */
function podio(filas: FilaMarcador[], yo: string): HTMLElement {
  const caja = crear('div', 'carrera-podio');
  const medallas = ['🥇', '🥈', '🥉'];
  for (const i of [1, 0, 2]) {
    const f = filas[i];
    if (!f) continue;
    const columna = crear('div', `carrera-podio-${i + 1}${f.id === yo ? ' carrera-yo' : ''}`);
    columna.append(crear('span', 'carrera-podio-medalla', medallas[i]!), crear('span', 'carrera-podio-nombre', f.nombre), crear('span', 'carrera-podio-puntos', t('puntos', { n: f.total })), crear('div', 'carrera-podio-cajon', String(i + 1)));
    caja.append(columna);
  }
  return caja;
}

export function crearPantallaCarrera(raiz: HTMLElement, op: OpcionesPantallaCarrera) {
  raiz.hidden = false;
  raiz.replaceChildren();
  const reloj = crear('div', 'carrera-reloj');
  const cierre = crear('div', 'carrera-cierre');
  const grande = crear('div', 'carrera-grande');
  const caja = crear('div', 'carrera-caja');
  const mirando = crear('div', 'carrera-mirando');
  // Salir de la sala (decisión 067): vuelve al menú (la misma dirección sin la sala).
  const salir = crear('button', 'carrera-salir', t('salirSala'));
  salir.type = 'button';
  salir.addEventListener('click', () => {
    if (!window.confirm(t('confirmarSalirSala'))) return;
    olvidarVuelta(); // a propósito: al volver, ya no se es el mismo (decisión 122)
    location.assign(location.pathname);
  });
  raiz.append(reloj, cierre, grande, caja, mirando, salir);
  mirando.hidden = true;
  reloj.hidden = true;
  cierre.hidden = true;
  caja.hidden = true;

  let conOrdenador = true;
  /** El tipo de partida elegido (de entrada, la primera Rápida). */
  let tipo = op.tipos.find((t) => t.disponible)?.id ?? '';
  /** Lo que hay ahora en la caja (para no rehacerla en cada fotograma). */
  let clave = '';
  let puedeEmpezar = false;

  const empezar = () => {
    if (!puedeEmpezar) return;
    puedeEmpezar = false;
    op.alEmpezar(conOrdenador, tipo);
  };
  window.addEventListener('keydown', (e) => {
    // Intro sobre un botón (p. ej. «Continuar» del menú de pausa) es ese botón, no empezar.
    if (e.key === 'Enter' && puedeEmpezar && !(e.target instanceof HTMLButtonElement)) empezar();
  });

  /** La lista de tipos de partida (las que no tienen aún sus pantallas, apagadas). */
  function elegirTipo(): HTMLElement {
    const lista = crear('div', 'carrera-tipos');
    for (const tipoP of op.tipos) {
      const marca = crear('label', `carrera-tipo${tipoP.disponible ? '' : ' carrera-tipo-no'}`);
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'tipo-partida';
      radio.value = tipoP.id;
      radio.checked = tipoP.id === tipo;
      radio.disabled = !tipoP.disponible;
      radio.addEventListener('change', () => (tipo = tipoP.id));
      const etapas = tipoP.pantallas.length === 1 ? t('unaEtapa') : t('nEtapas', { n: tipoP.pantallas.length });
      marca.append(radio, ` ${nombreTipoPartida(tipoP.id, tipoP.nombre)} `, crear('span', 'carrera-tipo-info', tipoP.disponible ? `(${etapas})` : t('cuandoEsten')));
      lista.append(marca);
    }
    return lista;
  }

  function botonEmpezar(texto: string): HTMLElement {
    const pie = crear('div', 'carrera-pie');
    pie.append(elegirTipo());
    const marca = crear('label', 'carrera-ordenador');
    const casilla = document.createElement('input');
    casilla.type = 'checkbox';
    casilla.checked = conOrdenador;
    casilla.addEventListener('change', () => (conOrdenador = casilla.checked));
    marca.append(casilla, ` ${t('rellenar')}`);
    const boton = crear('button', 'carrera-empezar', texto);
    boton.type = 'button';
    boton.addEventListener('click', empezar);
    pie.append(marca, boton, crear('p', 'carrera-ayuda', t('oPulsaIntro')));
    return pie;
  }

  return {
    /** Sala de espera antes de la primera carrera. */
    esperando(esAnfitrion: boolean, nombreAnfitrion: string, personas: number) {
      const k = `esperando|${esAnfitrion}|${nombreAnfitrion}|${personas}`;
      if (k === clave) return;
      clave = k;
      puedeEmpezar = esAnfitrion;
      caja.hidden = false;
      caja.replaceChildren(crear('h2', '', t('carreraPorEtapas')), crear('p', 'carrera-etapas', t('cadaPantalla')));
      if (esAnfitrion) {
        const texto = personas > 1 ? t('sois', { n: personas }) : t('nadieMas');
        caja.append(crear('p', '', texto), botonEmpezar(t('empezarCarrera')));
      } else {
        caja.append(crear('p', '', t('esperandoA', { nombre: nombreAnfitrion })));
      }
    },
    /** Quita la caja (al empezar la cuenta atrás). */
    cerrarCaja() {
      clave = '';
      puedeEmpezar = false;
      caja.hidden = true;
    },
    /** 3, 2, 1 o «¡YA!» en grande, un momento (se desvanece solo con CSS). */
    numero(texto: string) {
      grande.classList.remove('carrera-fijo', 'carrera-sale');
      grande.textContent = texto;
      void grande.offsetWidth; // reinicia la animación
      grande.classList.add('carrera-sale');
    },
    /** Aviso fijo en el centro (p. ej. «Reapareces en 2»); null lo quita. */
    aviso(texto: string | null) {
      if (texto !== null) {
        grande.classList.remove('carrera-sale');
        grande.classList.add('carrera-fijo');
        if (grande.textContent !== texto) grande.textContent = texto;
      } else if (grande.classList.contains('carrera-fijo')) {
        grande.classList.remove('carrera-fijo');
        grande.textContent = '';
      }
    },
    /** Reloj de la etapa (null lo esconde). */
    reloj(segundos: number | null) {
      reloj.hidden = segundos === null;
      if (segundos !== null) reloj.textContent = formatearTiempo(segundos);
    },
    /** A quién sigue la cámara (el espectador); null lo esconde. `puede`: ya puedes mirar a los demás (se dice cómo). */
    mirando(nombre: string | null, puede: boolean) {
      const texto = nombre !== null ? t('mirandoA', { nombre }) : puede ? t('puedesMirar') : '';
      mirando.hidden = texto === '';
      if (mirando.textContent !== texto) mirando.textContent = texto;
    },
    /** La cuenta atrás de cierre (null la esconde). */
    cierre(segundos: number | null) {
      cierre.hidden = segundos === null;
      if (segundos === null) return;
      const texto = t('cierreEn', { s: Math.ceil(segundos) });
      if (cierre.textContent !== texto) cierre.textContent = texto;
      cierre.classList.toggle('carrera-cierre-poco', segundos <= 10);
    },
    /** Las llegadas de la etapa en curso (al llegar tú, mientras los demás siguen subiendo). */
    resultados(filas: FilaClasificacion[], yo: string) {
      const k = `res|${filas.map((f) => `${f.id}:${f.tiempo ?? Math.floor(f.altura)}`).join(',')}`;
      if (k === clave) return;
      clave = k;
      puedeEmpezar = false;
      caja.hidden = false;
      caja.replaceChildren(crear('h2', '', t('llegadas')));
      const tabla = crear('ol', 'carrera-tabla');
      for (const f of filas) {
        const li = crear('li', f.id === yo ? 'carrera-yo' : '');
        li.append(
          crear('span', 'carrera-puesto', ordinal(f.puesto)),
          crear('span', 'carrera-nombre', `${f.nombre}${f.persona ? '' : ' (CPU)'}${f.id === yo ? t('tu') : ''}`),
          crear('b', '', f.tiempo !== null ? formatearTiempo(f.tiempo) : `${Math.floor(f.altura)} m`),
        );
        tabla.append(li);
      }
      caja.append(tabla);
    },
    /**
     * El marcador: entre etapas (con lo que viene después en `pie`) o la
     * clasificación final (`final`: el anfitrión puede empezar otra).
     */
    marcador(filas: FilaMarcador[], titulo: string, pie: string, final: boolean, esAnfitrion: boolean, yo: string) {
      const k = `marcador|${titulo}|${pie}|${final}|${esAnfitrion}|${filas.map((f) => `${f.id}:${f.suma}:${f.total}`).join(',')}`;
      if (k === clave) return;
      clave = k;
      puedeEmpezar = final && esAnfitrion;
      caja.hidden = false;
      caja.replaceChildren(crear('h2', '', titulo));
      if (final) caja.append(podio(filas, yo));
      const tabla = crear('ol', 'carrera-tabla carrera-marcador');
      for (const f of filas) {
        const li = crear('li', f.id === yo ? 'carrera-yo' : '');
        const etapa = f.etapa === null ? '—' : 'tiempo' in f.etapa ? formatearTiempo(f.etapa.tiempo) : `${f.etapa.metros} m`;
        li.append(
          crear('span', 'carrera-puesto', ordinal(f.puesto)),
          crear('span', 'carrera-nombre', `${f.nombre}${f.persona ? '' : ' (CPU)'}${f.id === yo ? t('tu') : ''}`),
          crear('span', 'carrera-etapa', etapa),
          crear('span', 'carrera-suma', `+${f.suma}${f.estrellas ? ` ${'⭐'.repeat(f.estrellas)}` : ''}${f.bonus ? ' 🏅' : ''}`),
          crear('b', '', t('puntos', { n: f.total })),
        );
        tabla.append(li);
      }
      caja.append(tabla);
      if (pie) caja.append(crear('p', 'carrera-ayuda', pie));
      if (final) caja.append(esAnfitrion ? botonEmpezar(t('otraCarrera')) : crear('p', '', t('esperandoOtra')));
    },
  };
}
