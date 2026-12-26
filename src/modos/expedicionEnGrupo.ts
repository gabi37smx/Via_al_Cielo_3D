/*
 * LA EXPEDICIÓN EN GRUPO (decisión 135): une las reglas del grupo
 * (reglas/grupo.ts) con la sala. main.ts juega La Expedición como siempre y
 * aquí se pregunta lo que es de todos: las piezas, si el Portal ya lo ha
 * abierto alguien, con quién va el lobo y si ya se puede cambiar de ciudad.
 *
 * Cada uno simula su escalador (y sus animales); el lobo lo simula quien va
 * con él, y los demás lo ven. Lo que sabe el grupo va en la presencia de cada
 * uno: quien entra tarde o vuelve de un corte lo lee de ahí.
 */
import type { Miembro } from '../red/protocolo.ts';
import type { Sala } from '../red/sala.ts';
import {
  duenoDelLobo,
  estadoInicial,
  fundir,
  gastarRescate,
  iguales,
  llamarAlLobo,
  quienFalta,
  rescatesGastados,
  sitioDeCapitulo,
  tocaViajar,
  type DelGrupo,
  type EstadoGrupo,
} from '../reglas/grupo.ts';

export interface OpcionesGrupo {
  sala: Sala;
  /** El grupo tiene piezas que yo no sabía: cuáles y quién las ha encontrado. */
  alPiezas(piezas: number[], nombre: string): void;
  /** Otro ya está listo para salir de donde estoy yo. */
  alListo(nombre: string): void;
  /** El lobo ha cambiado de compañero: ahora va con `nombre` (o conmigo). */
  alLobo(conmigo: boolean, nombre: string): void;
  /** Otro le ha dado de comer al lobo en esta ciudad (decisión 137). */
  alComer(nombre: string): void;
  alReaccion(id: string, cual: number): void;
}

/** Como mucho una reacción por segundo, como en la carrera. */
const ENTRE_REACCIONES = 1000;

export function crearExpedicionEnGrupo(op: OpcionesGrupo) {
  const { sala } = op;
  const yo = sala.yo.id;
  let mio: EstadoGrupo = sala.yo.expedicion ?? estadoInicial(0);
  let ultimaReaccion = -Infinity;

  /** Los de la sala que juegan La Expedición, por orden de llegada (quien acaba de entrar aún no ha dicho dónde está). */
  const delGrupo = (): DelGrupo[] =>
    sala.miembros().flatMap((m: Miembro) => {
      const estado = m.id === yo ? mio : m.expedicion;
      return estado ? [{ id: m.id, nombre: m.nombre, estado }] : [];
    });
  let otros: DelGrupo[] = delGrupo().filter((m) => m.id !== yo);
  const dueno = () => duenoDelLobo(mio.lobo, delGrupo().map((m) => m.id));
  let ultimoDueno = dueno();

  /** Cambia lo mío y, si de verdad cambia, lo publica. */
  function poner(nuevo: EstadoGrupo) {
    if (iguales(nuevo, mio)) return;
    mio = nuevo;
    sala.cambiarExpedicion(mio);
    mirarLobo();
  }
  function mirarLobo() {
    const ahora = dueno();
    if (ahora === ultimoDueno) return;
    ultimoDueno = ahora;
    op.alLobo(ahora === yo, delGrupo().find((m) => m.id === ahora)?.nombre ?? '');
  }

  sala.alCambiarMiembros(() => {
    const antes = new Map(otros.map((o) => [o.id, o.estado]));
    otros = delGrupo().filter((m) => m.id !== yo);
    // Las piezas nuevas, con el nombre de quien las trae.
    for (const o of otros) {
      const nuevas = o.estado.piezas.filter((p) => !mio.piezas.includes(p));
      if (nuevas.length === 0) continue;
      poner(fundir(mio, [o.estado]));
      op.alPiezas(nuevas, o.nombre);
    }
    const comio = mio.comio;
    poner(fundir(mio, otros.map((o) => o.estado)));
    if (mio.comio > comio && mio.comio === mio.capitulo) op.alComer(otros.find((o) => o.estado.comio === mio.comio)?.nombre ?? '');
    const sitio = sitioDeCapitulo(mio.capitulo);
    for (const o of otros) if (o.estado.listo === sitio && (antes.get(o.id)?.listo ?? sitio) < sitio) op.alListo(o.nombre);
    mirarLobo();
  });
  sala.alRecibirCarrera((id, m) => {
    if (m.tipo === 'reaccion') op.alReaccion(id, m.cual);
  });

  return {
    piezas: (): readonly number[] => mio.piezas,
    /** Con quién se juega (sin mí), para guardarlo con el progreso. */
    nombres: () => otros.map((o) => o.nombre),
    ponerCapitulo: (capitulo: number) => poner({ ...mio, capitulo }),
    juntarPiezas: (piezas: readonly number[]) => poner(fundir(mio, [{ ...mio, piezas: [...piezas] }])),
    /** El Portal de este capítulo, ¿lo ha abierto ya alguien? */
    portalAbierto: (capitulo: number) => mio.portal >= capitulo,
    abrirPortal: (capitulo: number) => poner({ ...mio, portal: Math.max(mio.portal, capitulo) }),

    /** Estoy listo para salir de aquí (he subido a la avioneta, al tren o he cruzado el Portal). */
    listo: () => poner({ ...mio, listo: sitioDeCapitulo(mio.capitulo) }),
    estoyListo: () => mio.listo >= sitioDeCapitulo(mio.capitulo),
    tocaViajar: () => tocaViajar(mio, otros),
    /** Los nombres de los que faltan por estar listos. */
    faltan: () => quienFalta(mio, otros).map((o) => o.nombre),
    /** Los que ya están listos (sus id), para la lista de la sala. */
    listos: (): ReadonlySet<string> => new Set(delGrupo().filter((m) => m.estado.listo >= sitioDeCapitulo(m.estado.capitulo)).map((m) => m.id)),

    loboConmigo: () => dueno() === yo,
    nombreDelLobo: () => delGrupo().find((m) => m.id === dueno())?.nombre ?? '',
    /** ¿Ha comido ya el lobo en esta ciudad? (vale para todos; decisión 137) */
    loboComido: () => mio.comio === mio.capitulo,
    darDeComer: () => poner({ ...mio, comio: Math.max(mio.comio, mio.capitulo) }),
    duenoDelLobo: dueno,
    llamarAlLobo: () => poner({ ...mio, lobo: llamarAlLobo(mio.lobo, yo, mio.capitulo, dueno()) }),
    /** Los rescates que le quedan al lobo en esta ciudad, de los `total` que sabe hacer. */
    rescates: (total: number) => Math.max(total - rescatesGastados(mio.lobo, mio.capitulo), 0),
    gastarRescate: () => poner({ ...mio, lobo: gastarRescate(mio.lobo, yo, mio.capitulo) }),

    reaccionar(cual: number) {
      const ahora = performance.now();
      if (ahora - ultimaReaccion < ENTRE_REACCIONES) return;
      ultimaReaccion = ahora;
      sala.enviarCarrera({ tipo: 'reaccion', cual });
      op.alReaccion(yo, cual);
    },
    /** Para la consola y las pruebas. */
    resumen: () => ({ ...mio, lobo: mio.lobo && { ...mio.lobo }, loboCon: delGrupo().find((m) => m.id === dueno())?.nombre ?? null, faltan: quienFalta(mio, otros).map((o) => o.nombre), otros: otros.map((o) => ({ nombre: o.nombre, capitulo: o.estado.capitulo, listo: o.estado.listo })) }),
  };
}
