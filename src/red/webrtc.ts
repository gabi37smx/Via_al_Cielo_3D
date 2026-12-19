/*
 * Los ENLACES DIRECTOS con WebRTC (decisión 107): cada navegador abre una
 * conexión directa con cada uno de los otros de la sala (con 8 jugadores, 28
 * en total) y por ahí van los estados, 10 veces por segundo, sin pasar por
 * Supabase (que gratis solo deja 100 mensajes por segundo para todo).
 *
 * Cómo se abre un enlace entre A y B (llama el de id más pequeño, enlaces.ts):
 * 1. A crea la conexión y su OFERTA (una descripción: SDP), junta sus caminos
 *    (candidatos ICE: sus direcciones en la red de clase y, con el servidor
 *    STUN, la de fuera) y se la manda a B por Supabase, toda de una vez.
 * 2. B la recibe y contesta con su RESPUESTA (también con sus caminos).
 * 3. Los dos prueban los caminos y, en cuanto uno va, se abre el canal.
 *
 * El canal es «sin orden y sin reenvíos» (como UDP): si se pierde un estado,
 * ya llega el siguiente 100 ms después; esperar al perdido solo retrasaría.
 * Si un enlace no se abre en 10 s o se cae, se vuelve a intentar, cada vez más
 * espaciado (decisión 136); mientras, ese jugador va por la reserva de Supabase (red/sala.ts).
 *
 * Sin pruebas propias: WebRTC solo existe en el navegador. Lo prueban
 * `npm run prueba-red` (dos navegadores) y las reglas de enlaces.test.ts.
 */
import { ESPERA_CAMINOS, ESPERA_ENLACE, esperaReintento, llamoYo, respondeA, type Senal } from './enlaces.ts';

/** El servidor STUN (público y gratis) que le dice a cada navegador su dirección vista desde fuera. */
const SERVIDORES_ICE: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];
/** Si el canal ya tiene esto por enviar (bytes), la red va atascada: este estado se salta. */
const MAX_PENDIENTE = 64 * 1024;

export interface Enlaces {
  /** Los que están en la sala ahora (sus id): abre los que falten y cierra los de quien se ha ido. */
  miembros(ids: readonly string[]): void;
  /** Una señal de Supabase (las que no son para mí se ignoran). */
  recibirSenal(s: Senal): void;
  /** Manda `texto` por todos los enlaces abiertos; devuelve a quién le ha llegado. */
  enviar(texto: string): Set<string>;
  /** Con quién hay enlace directo abierto. */
  abiertos(): string[];
  /**
   * Vuelvo tras perder la conexión (decisión 119): se tiran todos los enlaces
   * (los que siguen abiertos también: el otro puede haberme dado por ido y
   * cerrado su lado) y se vuelve a llamar a quien me toca, como si fueran
   * nuevos. Los que fallaron mientras no había red vuelven a tener sus intentos.
   */
  reiniciar(): void;
  /** `otro` ha vuelto tras perder la conexión: se rehace el enlace con él desde cero (con todos sus intentos). */
  rehacer(otro: string): void;
  cerrar(): void;
}

/** ¿Este navegador tiene WebRTC? (Todos los de ahora; en las pruebas de Node, no.) */
export function hayWebrtc(): boolean {
  return typeof RTCPeerConnection !== 'undefined';
}

interface Enlace {
  pc: RTCPeerConnection;
  canal: RTCDataChannel;
  plazo: ReturnType<typeof setTimeout>;
  /** Qué llamada es: solo vale su respuesta, no la atrasada de otra. */
  llamada: number;
}

export function crearEnlaces(yo: string, enviarSenal: (s: Senal) => void, alRecibir: (de: string, texto: string) => void): Enlaces {
  const enlaces = new Map<string, Enlace>();
  /** Cuántas veces ha fallado ya el enlace con cada uno. */
  const fallos = new Map<string, number>();
  let vivos = new Set<string>();
  let cerrado = false;
  let llamadas = 0;

  function nuevo(otro: string): Enlace {
    const pc = new RTCPeerConnection({ iceServers: SERVIDORES_ICE });
    // «Negociado»: los dos crean el mismo canal (id 0) sin tener que anunciarlo.
    const canal = pc.createDataChannel('estado', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 });
    const enlace: Enlace = { pc, canal, plazo: setTimeout(() => canal.readyState !== 'open' && perder(otro, enlace), ESPERA_ENLACE), llamada: ++llamadas };
    canal.onopen = () => {
      clearTimeout(enlace.plazo);
      fallos.set(otro, 0);
    };
    canal.onclose = () => perder(otro, enlace);
    canal.onmessage = (ev) => {
      if (typeof ev.data === 'string') alRecibir(otro, ev.data);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') perder(otro, enlace);
    };
    enlaces.set(otro, enlace);
    return enlace;
  }

  function quitar(otro: string) {
    const e = enlaces.get(otro);
    if (!e) return;
    enlaces.delete(otro);
    clearTimeout(e.plazo);
    e.canal.onclose = null;
    e.canal.close();
    e.pc.close();
  }

  /** Un enlace que no se abre o se cae: fuera y, si me toca llamar, otro intento dentro de un rato. */
  function perder(otro: string, enlace: Enlace) {
    if (enlaces.get(otro) !== enlace) return; // ya se había cambiado por otro
    quitar(otro);
    const n = (fallos.get(otro) ?? 0) + 1;
    fallos.set(otro, n);
    if (llamoYo(yo, otro)) {
      setTimeout(() => {
        if (!cerrado && vivos.has(otro) && !enlaces.has(otro)) void llamar(otro);
      }, esperaReintento(n));
    }
  }

  /** Espera a tener todos los caminos (o ESPERA_CAMINOS): así va una sola señal en vez de una por camino. */
  function caminos(pc: RTCPeerConnection): Promise<void> {
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise((listo) => {
      const plazo = setTimeout(listo, ESPERA_CAMINOS);
      pc.addEventListener('icegatheringstatechange', () => {
        if (pc.iceGatheringState === 'complete') {
          clearTimeout(plazo);
          listo();
        }
      });
    });
  }

  async function llamar(otro: string) {
    const e = nuevo(otro);
    try {
      await e.pc.setLocalDescription(await e.pc.createOffer());
      await caminos(e.pc);
      if (enlaces.get(otro) === e) enviarSenal({ de: yo, para: otro, tipo: 'oferta', sdp: e.pc.localDescription!.sdp, llamada: e.llamada });
    } catch {
      perder(otro, e);
    }
  }

  async function contestar(s: Senal) {
    quitar(s.de); // si había uno a medias (un reintento del otro), se empieza de cero
    const e = nuevo(s.de);
    try {
      await e.pc.setRemoteDescription({ type: 'offer', sdp: s.sdp });
      await e.pc.setLocalDescription(await e.pc.createAnswer());
      await caminos(e.pc);
      if (enlaces.get(s.de) === e) enviarSenal({ de: yo, para: s.de, tipo: 'respuesta', sdp: e.pc.localDescription!.sdp, llamada: s.llamada });
    } catch {
      perder(s.de, e);
    }
  }

  return {
    miembros(ids) {
      vivos = new Set(ids.filter((id) => id !== yo));
      for (const otro of [...enlaces.keys()]) {
        if (!vivos.has(otro)) {
          quitar(otro);
        }
      }
      for (const otro of [...fallos.keys()]) if (!vivos.has(otro)) fallos.delete(otro); // si vuelve, de cero
      // Llamo a los nuevos a los que me toca llamar (los que ya fallaron esperan su reintento).
      for (const otro of vivos) {
        if (!enlaces.has(otro) && !fallos.get(otro) && llamoYo(yo, otro)) void llamar(otro);
      }
    },
    recibirSenal(s) {
      if (cerrado || s.para !== yo) return;
      if (s.tipo === 'oferta' && !llamoYo(yo, s.de)) {
        void contestar(s);
      } else if (s.tipo === 'respuesta' && llamoYo(yo, s.de)) {
        const e = enlaces.get(s.de);
        if (e && respondeA(s, e.llamada) && e.pc.signalingState === 'have-local-offer') e.pc.setRemoteDescription({ type: 'answer', sdp: s.sdp }).catch(() => perder(s.de, e));
      }
    },
    enviar(texto) {
      const llegan = new Set<string>();
      for (const [otro, e] of enlaces) {
        if (e.canal.readyState !== 'open' || e.canal.bufferedAmount > MAX_PENDIENTE) continue;
        try {
          e.canal.send(texto);
          llegan.add(otro);
        } catch {
          /* se acaba de cerrar: este va por la reserva */
        }
      }
      return llegan;
    },
    abiertos: () => [...enlaces].filter(([, e]) => e.canal.readyState === 'open').map(([id]) => id),
    reiniciar() {
      if (cerrado) return;
      for (const otro of [...enlaces.keys()]) quitar(otro);
      fallos.clear();
      for (const otro of vivos) if (llamoYo(yo, otro)) void llamar(otro);
    },
    rehacer(otro) {
      if (cerrado || otro === yo) return;
      quitar(otro);
      fallos.delete(otro);
      if (vivos.has(otro) && llamoYo(yo, otro)) void llamar(otro);
    },
    cerrar() {
      cerrado = true;
      for (const otro of [...enlaces.keys()]) quitar(otro);
    },
  };
}
