/*
 * La sala de la carrera sobre Supabase Realtime. Sin servidor propio y sin
 * tablas: solo un CANAL por sala (`sala:ABCD`) con dos herramientas:
 *
 * - Presencia (presence): quién está, con su nombre, cuándo entró y su
 *   semilla. Supabase avisa cuando alguien entra o se va (también si se le
 *   cierra el navegador). De aquí salen el anfitrión y la semilla.
 * - Difusión (broadcast): los mensajes de la carrera (salida, meta…), las
 *   señales para abrir los enlaces directos y, de RESERVA, el estado de quien
 *   no tiene enlace directo. No se guarda en ningún sitio y no vuelve al que
 *   lo envía.
 *
 * El estado de cada jugador (10 veces por segundo) va por ENLACES DIRECTOS
 * entre navegadores (WebRTC, decisión 107): Supabase gratis solo deja 100
 * mensajes por segundo para todo el proyecto y con 4 jugadores ya se pasaba.
 * A quien no tenga enlace directo (una red que lo bloquea) le llega por
 * Supabase, menos veces por segundo cuantos más haya (`enviosPorReserva`).
 *
 * SI SE CORTA LA CONEXIÓN (decisión 119): Supabase se reengancha solo, pero
 * lo que pasó mientras tanto se pierde. La sala lo nota (el canal falla, el
 * latido no vuelve o el navegador avisa de que no hay red) y lo cuenta a quien
 * escuche (`alCambiarConexion`). Al volver: entra en la presencia detrás de
 * todos (`unidoAlVolver`: no vuelve a mandar), avisa a los demás para rehacer
 * los enlaces directos y la carrera pregunta cómo va (`comoVa` con `vuelvo`).
 *
 * SI SE RECARGA LA PÁGINA (decisión 122): se entra con el id de antes
 * (`volverComo`, guardado en el navegador por red/vuelta.ts) y se hace lo
 * mismo que al volver de un corte: detrás de todos en la presencia, el aviso
 * para rehacer los enlaces directos y `volvio` para que la carrera pregunte.
 *
 * UNA SALA DE LA EXPEDICIÓN (decisión 135) es igual, pero cada uno lleva en su
 * presencia lo que sabe del grupo (`Miembro.expedicion`, reglas/grupo.ts). De
 * qué es la sala lo dice el anfitrión: quien se une se adapta.
 *
 * La clave es la «publishable» (pública): puede ir en el navegador. La
 * secreta no se usa nunca en el juego.
 */
import { t } from '../idiomas/idioma.ts';
import { leerLook, type Look } from '../nucleo/tienda.ts';
import { estadoAlEntrar, leerEstadoGrupo, type EstadoGrupo } from '../reglas/grupo.ts';
import { createClient, type RealtimeChannel } from '@supabase/supabase-js';
import { enviosPorReserva, leerSenal } from './enlaces.ts';
import { crearEnlaces, hayWebrtc, type Enlaces } from './webrtc.ts';
import {
  MAX_JUGADORES,
  cabeEnSala,
  codificar,
  decodificar,
  elegirAnfitrion,
  ordenarMiembros,
  unidoAlVolver,
  type EstadoRed,
  leerAspecto,
  leerMensajeCarrera,
  type Aspecto,
  type MensajeCarrera,
  type Miembro,
} from './protocolo.ts';

export interface ConfigRed {
  url: string;
  clave: string;
}

/** Datos de Supabase del archivo .env (o de variables de entorno VITE_…). */
export function configuracionRed(): ConfigRed | null {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const clave = import.meta.env.VITE_SUPABASE_CLAVE as string | undefined;
  return url && clave ? { url: url.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, ''), clave } : null;
}

export interface Sala {
  codigo: string;
  yo: Miembro;
  /** Semilla de la torre: la del anfitrión. */
  semilla: number;
  /** Se ha entrado con el id de antes, tras recargar la página (decisión 122): la carrera pregunta cómo va. */
  volvio: boolean;
  miembros(): Miembro[];
  anfitrion(): Miembro | undefined;
  enviarEstado(e: EstadoRed): void;
  alRecibirEstado(cb: (id: string, e: EstadoRed) => void): void;
  /** Mensajes de la carrera (salida, meta, fin). No te llegan los tuyos. */
  enviarCarrera(m: MensajeCarrera): void;
  alRecibirCarrera(cb: (id: string, m: MensajeCarrera) => void): void;
  alCambiarMiembros(cb: (miembros: Miembro[]) => void): void;
  /** Con cuántos de los otros hay enlace directo (decisión 107); el resto va por la reserva de Supabase. */
  enlaces(): { directos: number; otros: number };
  salir(): Promise<void>;
  /** ¿Hay conexión con la sala ahora? (decisión 119) */
  conectada(): boolean;
  /** Se ha perdido (false) o ha vuelto (true) la conexión con la sala (decisión 119). */
  alCambiarConexion(cb: (conectada: boolean) => void): void;
  /** Cambia lo que llevas puesto (lo comprado en la tienda) y se lo dice a los demás. */
  cambiarLook(look: Look): void;
  /** La Expedición en grupo (decisión 135): publica lo que sé del grupo. */
  cambiarExpedicion(estado: EstadoGrupo): void;
}

export class ErrorSala extends Error {}

const ESPERA_CONEXION = 12_000;
/**
 * Tras verse a sí mismo en la sala, cuánto se espera a que llegue quién
 * estaba ya (ms). Supabase puede avisar de la propia entrada ANTES de mandar
 * la lista de los que había: sin esta espera, el que entra se creía solo,
 * se quedaba con su semilla y construía otra torre (fallo visto en
 * `npm run prueba-red`, 1 de cada 2-3 veces).
 */
const ESPERA_LISTA = 1_000;
/**
 * Cada cuánto se manda el latido a Supabase (ms; decisión 119). Si no vuelve,
 * se da la conexión por perdida. Con el de fábrica (25 s) se tardaba ~40 s en
 * notar un corte; con 5 s, unos 5-10. Es un mensaje pequeño cada 5 s por
 * jugador: nada al lado de los estados.
 */
const LATIDO = 5_000;

function idAleatorio(): string {
  return crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * Convierte lo que guarda Supabase en la presencia en nuestra lista de miembros.
 * Un mismo id puede estar dos veces un rato: quien recarga la página vuelve con
 * su id antes de que Supabase dé por ida la página vieja (decisión 122). Vale
 * la entrada más nueva: la vieja diría que llegó el primero y volvería a mandar.
 */
function leerPresencia(canal: RealtimeChannel): Miembro[] {
  const estado = canal.presenceState<{ nombre: string; unidoEn: number; semilla: number; aspecto?: string; look?: unknown; expedicion?: unknown }>();
  const miembros: Miembro[] = [];
  for (const [id, metas] of Object.entries(estado)) {
    const m = metas.filter((x) => Number.isFinite(x.unidoEn)).sort((a, b) => b.unidoEn - a.unidoEn)[0];
    if (m && typeof m.nombre === 'string' && Number.isFinite(m.unidoEn) && Number.isFinite(m.semilla)) {
      // Sin aspecto (una versión anterior del juego): escalador.
      const expedicion = leerEstadoGrupo(m.expedicion);
      miembros.push({ id, nombre: m.nombre, unidoEn: m.unidoEn, semilla: m.semilla, aspecto: leerAspecto(m.aspecto), look: leerLook(m.look), ...(expedicion ? { expedicion } : {}) });
    }
  }
  return ordenarMiembros(miembros);
}

export async function unirseASala(
  config: ConfigRed,
  codigo: string,
  nombre: string,
  semillaPropia: number,
  aspecto: Aspecto,
  /** Sin enlaces directos: todo por Supabase, como antes (para probar la reserva: `?red=supabase`). */
  soloSupabase = false,
  /** Lo que llevas puesto de la tienda (decisión 109). */
  look: Look = {},
  /** El id con el que se estaba en esta sala antes de recargar la página (decisión 122); null: uno nuevo. */
  volverComo: string | null = null,
  /** Si la sala está vacía, que sea de La Expedición (decisión 135), empezando así; null: de carreras. */
  expedicion: EstadoGrupo | null = null,
): Promise<Sala> {
  const cliente = createClient(config.url, config.clave, {
    auth: { persistSession: false },
    realtime: { params: { eventsPerSecond: 30 }, heartbeatIntervalMs: LATIDO },
  });
  const yo: Miembro = { id: volverComo ?? idAleatorio(), nombre, unidoEn: Date.now(), semilla: semillaPropia, aspecto, look, ...(expedicion ? { expedicion } : {}) };
  /** Lo que se publica en la presencia. */
  const presencia = () => ({ nombre: yo.nombre, unidoEn: yo.unidoEn, semilla: yo.semilla, aspecto: yo.aspecto, look: yo.look, expedicion: yo.expedicion });
  const canal = cliente.channel(`sala:${codigo}`, {
    config: { broadcast: { self: false, ack: false }, presence: { key: yo.id } },
  });

  let miembros: Miembro[] = [];
  const oyentesMiembros: ((m: Miembro[]) => void)[] = [];
  const oyentesEstado: ((id: string, e: EstadoRed) => void)[] = [];
  const oyentesCarrera: ((id: string, m: MensajeCarrera) => void)[] = [];
  const oyentesConexion: ((conectada: boolean) => void)[] = [];
  /** Ya dentro de la sala (antes, un fallo es no poder entrar, no un corte). */
  let dentro = false;
  /** Se ha perdido la conexión y aún no ha vuelto. */
  let cortada = false;
  /** Saliendo de la sala: cerrar el canal no es un corte. */
  let saliendo = false;

  function perderConexion() {
    if (!dentro || cortada || saliendo) return;
    cortada = true;
    for (const cb of oyentesConexion) cb(false);
  }
  /** Ha vuelto: detrás de todos en la presencia, enlaces de cero y a avisar. */
  function recuperarConexion() {
    if (!cortada || saliendo) return;
    cortada = false;
    yo.unidoEn = unidoAlVolver(miembros, yo.id, Date.now());
    void canal.track(presencia());
    // Primero el aviso (los demás rehacen su enlace conmigo) y luego mis llamadas: así no cortan la mía.
    void canal.send({ type: 'broadcast', event: 'vuelvo', payload: { id: yo.id } });
    enlaces?.reiniciar();
    for (const cb of oyentesConexion) cb(true);
  }

  /** Un estado de `id` que llega (directo o por Supabase): si es de alguien de la sala y tiene buena pinta, a los oyentes. */
  const recibirEstado = (id: string | null, d: unknown) => {
    const e = decodificar(d);
    if (id && e && id !== yo.id && miembros.some((m) => m.id === id)) for (const cb of oyentesEstado) cb(id, e);
  };
  canal.on('broadcast', { event: 'estado' }, ({ payload }) => recibirEstado(typeof payload?.id === 'string' ? payload.id : null, payload?.d));

  // Los enlaces directos: sus señales van por Supabase (una oferta y una respuesta por pareja).
  const enlaces: Enlaces | null =
    soloSupabase || !hayWebrtc()
      ? null
      : crearEnlaces(
          yo.id,
          (senal) => void canal.send({ type: 'broadcast', event: 'senal', payload: senal }),
          (de, texto) => {
            try {
              recibirEstado(de, JSON.parse(texto));
            } catch {
              /* no era un estado */
            }
          },
        );
  canal.on('broadcast', { event: 'senal' }, ({ payload }) => {
    const senal = leerSenal(payload);
    if (senal && enlaces) enlaces.recibirSenal(senal);
  });
  canal.on('broadcast', { event: 'vuelvo' }, ({ payload }) => {
    if (typeof payload?.id === 'string' && payload.id !== yo.id) enlaces?.rehacer(payload.id);
  });
  canal.on('broadcast', { event: 'carrera' }, ({ payload }) => {
    const id = typeof payload?.id === 'string' ? payload.id : null;
    const m = leerMensajeCarrera(payload?.m);
    if (id && m && id !== yo.id && miembros.some((x) => x.id === id)) for (const cb of oyentesCarrera) cb(id, m);
  });

  // Esperar a estar dentro, a ver nuestra propia presencia y un poco más
  // (ESPERA_LISTA) para que llegue la lista de los que ya estaban: entonces
  // se sabe quién es el anfitrión y cuál es la semilla.
  const listo = new Promise<void>((resolver, rechazar) => {
    const plazo = setTimeout(() => rechazar(new ErrorSala(t('salaSinInternet'))), ESPERA_CONEXION);
    let visto = false;
    canal.on('presence', { event: 'sync' }, () => {
      miembros = leerPresencia(canal);
      enlaces?.miembros(miembros.map((m) => m.id));
      for (const cb of oyentesMiembros) cb(miembros);
      if (!visto && miembros.some((m) => m.id === yo.id)) {
        visto = true;
        clearTimeout(plazo);
        setTimeout(resolver, ESPERA_LISTA);
      }
    });
    canal.subscribe((estado) => {
      if (estado === 'SUBSCRIBED') {
        // También al reengancharse Supabase tras un corte: se vuelve a la presencia.
        if (cortada) recuperarConexion();
        else {
          // Tras recargar (decisión 122): primero el aviso, para que los demás tiren el enlace con la página vieja.
          if (volverComo && !dentro) void canal.send({ type: 'broadcast', event: 'vuelvo', payload: { id: yo.id } });
          void canal.track(presencia());
        }
      } else if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT' || estado === 'CLOSED') {
        if (dentro) perderConexion();
        else if (estado !== 'CLOSED') {
          clearTimeout(plazo);
          rechazar(new ErrorSala(t('salaRechazada')));
        }
      }
    });
  });

  try {
    await listo;
  } catch (e) {
    enlaces?.cerrar();
    await cliente.removeChannel(canal);
    throw e;
  }

  if (!cabeEnSala(miembros, yo.id)) {
    enlaces?.cerrar();
    await cliente.removeChannel(canal);
    throw new ErrorSala(t('salaLlena', { codigo, max: MAX_JUGADORES }));
  }

  dentro = true;
  // Tras recargar la página (decisión 122): detrás de todos, como al volver de un corte, para no volver a mandar.
  if (volverComo) {
    const unidoEn = unidoAlVolver(miembros, yo.id, Date.now());
    if (unidoEn !== yo.unidoEn) {
      yo.unidoEn = unidoEn;
      void canal.track(presencia());
    }
  }
  // El latido: si no vuelve, se ha cortado; si vuelve con el canal dentro, ha pasado el corte
  // (un corte corto en el que Supabase no llega a cerrar el canal no avisa de otra forma).
  cliente.realtime.onHeartbeat((estado) => {
    if (estado === 'timeout' || estado === 'error') perderConexion();
    else if (estado === 'ok' && canal.state === 'joined') recuperarConexion();
  });
  // El navegador sabe antes que nadie que se ha ido la red (el wifi, el modo avión).
  const sinRed = () => perderConexion();
  window.addEventListener('offline', sinRed);

  // La torre es la del anfitrión. Se adopta su semilla y se publica, para que
  // si el anfitrión se va, el siguiente ya tenga la misma.
  const anfitrion = elegirAnfitrion(miembros);
  const semilla = anfitrion?.semilla ?? semillaPropia;
  // Y de qué es la sala, también (decisión 135): de carreras o de La Expedición, donde va el grupo y con lo que tiene.
  const otroManda = anfitrion !== undefined && anfitrion.id !== yo.id;
  if (otroManda) {
    const grupo = miembros.flatMap((m) => (m.id !== yo.id && m.expedicion ? [m.expedicion] : []));
    if (anfitrion.expedicion) yo.expedicion = estadoAlEntrar(grupo);
    else delete yo.expedicion;
  }
  if (semilla !== yo.semilla || otroManda) {
    yo.semilla = semilla;
    void canal.track(presencia());
  }

  /** Cuándo se mandó el último estado por la reserva (ms). */
  let ultimaReserva = -Infinity;

  return {
    codigo,
    yo,
    semilla,
    volvio: volverComo !== null,
    miembros: () => miembros,
    anfitrion: () => elegirAnfitrion(miembros),
    enviarEstado(e) {
      const d = codificar(e);
      const llegan = enlaces?.enviar(JSON.stringify(d)) ?? new Set<string>();
      // ¿Queda alguien sin enlace directo? Entonces también por Supabase, con el ritmo de la reserva.
      // (Al que ya le llegó directo, el repetido se descarta: mismo `t`.)
      if (!miembros.some((m) => m.id !== yo.id && !llegan.has(m.id))) return;
      const ahora = performance.now();
      if (ahora - ultimaReserva < 1000 / enviosPorReserva(miembros.length) - 20) return;
      ultimaReserva = ahora;
      void canal.send({ type: 'broadcast', event: 'estado', payload: { id: yo.id, d } });
    },
    alRecibirEstado: (cb) => void oyentesEstado.push(cb),
    enviarCarrera(m) {
      void canal.send({ type: 'broadcast', event: 'carrera', payload: { id: yo.id, m } });
    },
    alRecibirCarrera: (cb) => void oyentesCarrera.push(cb),
    alCambiarMiembros: (cb) => void oyentesMiembros.push(cb),
    enlaces() {
      const abiertos = new Set(enlaces?.abiertos() ?? []);
      const otros = miembros.filter((m) => m.id !== yo.id);
      return { directos: otros.filter((m) => abiertos.has(m.id)).length, otros: otros.length };
    },
    cambiarLook(nuevo) {
      yo.look = nuevo;
      void canal.track(presencia());
    },
    cambiarExpedicion(estado) {
      yo.expedicion = estado;
      void canal.track(presencia());
    },
    conectada: () => !cortada,
    alCambiarConexion: (cb) => void oyentesConexion.push(cb),
    async salir() {
      saliendo = true;
      window.removeEventListener('offline', sinRed);
      enlaces?.cerrar();
      await canal.untrack();
      await cliente.removeChannel(canal);
    },
  };
}
