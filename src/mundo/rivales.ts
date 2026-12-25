/*
 * Los otros escaladores: un personaje por rival, con su nombre encima. Solo
 * dibuja.
 * - Los de la sala (personas): donde dice su interpolador (llegan por la red).
 * - Los del ordenador (sesión 6): donde los pone su simulación, que corre en
 *   este mismo navegador (bots/rivalesOrdenador.ts).
 * Todos medio transparentes (decisión 123), para que no tapen los salientes;
 * el que sigues con la cámara, entero.
 */
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { Postura } from '../jugador/control.ts';
import { crearPersonaje, type Personaje } from '../jugador/personaje.ts';
import { Interpolador } from '../red/interpolacion.ts';
import type { Aspecto, EstadoRed, LoboRed, Miembro } from '../red/protocolo.ts';
import { sinSenal } from '../red/protocolo.ts';
import { cambiosDeLook, colorMochila, prendasDeLook } from '../nucleo/tienda.ts';
import { CONFIG } from '../config.ts';

/** Colores de los nombres por orden de llegada a la sala. */
/** Uno por puesto (8, decisión 108): bien distintos entre sí y del fondo. */
export const COLORES_JUGADOR = ['#f5c518', '#4fc3f7', '#ff7a8a', '#9ccc65', '#b388ff', '#ffab40', '#4db6ac', '#eeeeee'] as const;

function etiqueta(texto: string, color: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ancho = Math.min(ctx.measureText(texto).width + 28, 250);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect((256 - ancho) / 2, 6, ancho, 52, 26);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(texto, 128, 33);
  const textura = new THREE.CanvasTexture(c);
  textura.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false }));
  s.scale.set(1.6, 0.4, 1);
  s.position.y = 2.2;
  return s;
}

interface Rival {
  miembro: Miembro;
  personaje: Personaje;
  interpolador: Interpolador;
  ultimo: EstadoRed | null;
}

/** Lo que hace falta para pintar a un rival del ordenador en este fotograma. */
export interface PoseRival {
  id: string;
  x: number;
  y: number;
  z: number;
  orientacion: number;
  postura: Postura;
  rapidez: number;
  progreso: number;
  /** Parpadea (invulnerable) o está esperando a reaparecer. */
  visible: boolean;
}

/** ¿Lleva crampones quien está en (x, y, z)? `antes`: si los llevaba (ver reglas/ladera.ts). */
export type ReglaCrampones = (x: number, y: number, z: number, antes: boolean) => boolean;

export function crearRivales(escena: THREE.Scene, modelos: Record<Aspecto, GLTF>, crampones: ReglaCrampones = () => false) {
  const rivales = new Map<string, Rival>();
  /** Cuándo llegó el último estado de cada rival (ms, reloj local; decisión 119). */
  const ultimaVez = new Map<string, number>();
  const delOrdenador = new Map<string, Personaje>();
  /** A quién sigue la cámara (decisión 123): ese se ve entero. */
  let mirado: string | null = null;
  const opacidadDe = (id: string) => (id === mirado ? 1 : CONFIG.rivales.opacidad);
  /** Si cada personaje lleva los crampones (se decide por dónde está). */
  const conCrampones = new WeakMap<Personaje, boolean>();
  /** Lo comprado en la tienda (decisión 109). */
  function vestir(p: Personaje, m: Miembro) {
    const look = m.look ?? {};
    p.vestir(cambiosDeLook(m.aspecto, look), colorMochila(look), prendasDeLook(look));
  }

  function ponerCrampones(p: Personaje, x: number, y: number, z: number) {
    const ahora = crampones(x, y, z, conCrampones.get(p) ?? false);
    conCrampones.set(p, ahora);
    p.ponerCrampones(ahora);
  }

  return {
    /** Dónde se ve ahora a cada uno (personas y ordenador), para que la gente de las ciudades se aparte (decisión 148). */
    *cuerpos(): Iterable<{ id: string; donde: THREE.Vector3 }> {
      for (const [id, r] of rivales) if (r.personaje.raiz.visible) yield { id, donde: r.personaje.raiz.position };
      for (const [id, p] of delOrdenador) if (p.raiz.visible) yield { id, donde: p.raiz.position };
    },
    /** Ajusta los rivales a la lista de la sala (entra alguien, se va alguien). */
    sincronizar(miembros: Miembro[], yo: string) {
      const presentes = new Set(miembros.map((m) => m.id));
      for (const [id, r] of rivales) {
        if (!presentes.has(id)) {
          escena.remove(r.personaje.raiz);
          rivales.delete(id);
        }
      }
      miembros.forEach((m, i) => {
        const ya = rivales.get(m.id);
        if (ya && JSON.stringify(ya.miembro.look ?? {}) !== JSON.stringify(m.look ?? {})) {
          // Se ha cambiado de ropa en la tienda (decisión 109).
          ya.miembro = m;
          vestir(ya.personaje, m);
        }
        if (m.id === yo || ya) return;
        // Cada rival con el aspecto que eligió y lo que lleva de la tienda (va en su presencia).
        const personaje = crearPersonaje(modelos[m.aspecto]);
        vestir(personaje, m);
        personaje.raiz.add(etiqueta(m.nombre, COLORES_JUGADOR[i % COLORES_JUGADOR.length]!));
        personaje.raiz.visible = false; // hasta que llegue su primer estado
        escena.add(personaje.raiz);
        rivales.set(m.id, { miembro: m, personaje, interpolador: new Interpolador(), ultimo: null });
      });
    },
    /**
     * Pone los rivales del ordenador de esta carrera (quita los de la
     * anterior). `primerColor`: van detrás de las personas en la lista.
     */
    ponerDelOrdenador(lista: { id: string; nombre: string; aspecto: Aspecto }[], primerColor: number) {
      for (const p of delOrdenador.values()) escena.remove(p.raiz);
      delOrdenador.clear();
      lista.forEach((r, i) => {
        const personaje = crearPersonaje(modelos[r.aspecto]);
        const color = COLORES_JUGADOR[(primerColor + i) % COLORES_JUGADOR.length]!;
        personaje.raiz.add(etiqueta(`${r.nombre} (CPU)`, color));
        escena.add(personaje.raiz);
        delOrdenador.set(r.id, personaje);
      });
    },
    pintarDelOrdenador(poses: PoseRival[], dt: number) {
      for (const p of poses) {
        const personaje = delOrdenador.get(p.id);
        if (!personaje) continue;
        personaje.raiz.visible = p.visible;
        personaje.transparentar(opacidadDe(p.id));
        personaje.colocar(p.x, p.y, p.z, p.orientacion);
        personaje.animar(p.postura, p.rapidez, p.progreso, dt);
        ponerCrampones(personaje, p.x, p.y, p.z);
      }
    },
    recibir(id: string, e: EstadoRed, ahora: number) {
      const r = rivales.get(id);
      if (!r) return;
      r.interpolador.anadir(e, ahora);
      ultimaVez.set(id, ahora);
    },
    /** De quién no llega nada desde hace un rato: se le ha cortado la conexión (decisión 119). */
    sinSenal(ahora: number): Set<string> {
      for (const id of ultimaVez.keys()) if (!rivales.has(id)) ultimaVez.delete(id);
      return sinSenal(ultimaVez, ahora);
    },
    /** Coloca y anima a todos para el instante local `ahora` (ms). */
    pintar(ahora: number, dt: number) {
      for (const r of rivales.values()) {
        const e = r.interpolador.muestrear(ahora);
        if (!e) continue;
        r.ultimo = e;
        r.personaje.raiz.visible = true;
        r.personaje.transparentar(opacidadDe(r.miembro.id));
        r.personaje.colocar(e.x, e.y, e.z, e.orientacion);
        r.personaje.animar(e.postura, e.rapidez, e.voltereta, dt);
        ponerCrampones(r.personaje, e.x, e.y, e.z);
      }
    },
    /** A quién sigue la cámara (o null: a mí): ese se ve entero (decisión 123). */
    mirar(id: string | null) {
      mirado = id;
    },
    /** Lo transparente que se ve cada rival ahora mismo (para la consola y las pruebas). */
    opacidades(): Map<string, number> {
      return new Map([...[...rivales.keys()], ...[...delOrdenador.keys()]].map((id) => [id, opacidadDe(id)]));
    },
    /** El personaje de un rival (persona o del ordenador), para seguirlo con la cámara o ponerle una reacción; null si no se ve. */
    raizDe(id: string): THREE.Object3D | null {
      const p = rivales.get(id)?.personaje ?? delOrdenador.get(id);
      return p && p.raiz.visible ? p.raiz : null;
    },
    /** El lobo del grupo que va con `id` (decisión 135), donde se ve ahora; null si no lo lleva. */
    loboDe(id: string): LoboRed | null {
      return rivales.get(id)?.ultimo?.lobo ?? null;
    },
    /** Lo que `id` le ha comprado al lobo (decisión 138). */
    prendaLoboDe: (id: string): string | undefined => rivales.get(id)?.miembro.look?.lobo,
    /** Altura de cada rival (para la lista de la sala). */
    alturas(): Map<string, number> {
      return new Map([...rivales].map(([id, r]) => [id, r.ultimo?.y ?? 0]));
    },
    /** Dónde se ve a cada rival ahora mismo (para la consola y las pruebas de red). */
    vistos() {
      return [...rivales.values()].map((r) => ({
        nombre: r.miembro.nombre,
        aspecto: r.miembro.aspecto,
        look: r.miembro.look ?? {},
        visible: r.personaje.raiz.visible,
        x: r.ultimo?.x ?? NaN,
        y: r.ultimo?.y ?? NaN,
        z: r.ultimo?.z ?? NaN,
        postura: r.ultimo?.postura ?? null,
      }));
    },
  };
}

export type RivalesEnEscena = ReturnType<typeof crearRivales>;
