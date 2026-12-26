/*
 * Formas sencillas para las VISTAS de lejos de las ciudades (París, Madrid y
 * Valencia): juntar piezas en una sola geometría (una llamada de dibujo por
 * material) y cajas puestas por sus bordes.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { esTactil } from '../nucleo/dispositivo.ts';

/** Junta piezas en una geometría (sin índices y sin coordenadas de textura: en las vistas nada lleva textura). */
export function juntar(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry {
  return mergeGeometries(
    piezas.map((g) => {
      const n = g.index ? g.toNonIndexed() : g;
      n.deleteAttribute('uv');
      return n;
    }),
  );
}

/** Una caja de x0 a x1, de y0 a y1 y de z0 a z1 (m). */
export function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/** Un suelo plano (cara arriba) de x0 a x1 y de z0 a z1, a la altura `y`. */
export function plano(x0: number, x1: number, z0: number, z1: number, y: number): THREE.BufferGeometry {
  return new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
}

/** Un marco de suelo: lo que hay entre el cuadrado de dentro (±`dentro`) y el de fuera (±`fuera`), sin pisarse (para alargar el suelo hasta el horizonte). */
export function marcoDeSuelo(dentro: number, fuera: number, y: number): THREE.BufferGeometry[] {
  return [
    plano(-fuera, fuera, dentro, fuera, y),
    plano(-fuera, fuera, -fuera, -dentro, y),
    plano(-fuera, -dentro, -dentro, dentro, y),
    plano(dentro, fuera, -dentro, dentro, y),
  ];
}

/** Materiales mates de un color (las vistas, sin texturas). */
export function mate(color: number, opciones: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...opciones });
}

/** Una barra (cilindro fino de 4 lados) de `a` a `b`, de radio `r`: cables, tirantes, patas de grúa. */
export function barra(a: readonly [number, number, number], b: readonly [number, number, number], r: number): THREE.BufferGeometry {
  const desde = new THREE.Vector3(...a);
  const dir = new THREE.Vector3(...b).sub(desde);
  const largo = dir.length();
  const g = new THREE.CylinderGeometry(r, r, largo, 4).translate(0, largo / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  return g.translate(desde.x, desde.y, desde.z);
}

/** Media esfera (una cúpula) de radio `r` y alto `alto`, apoyada en `y`. */
export function cupula(x: number, y: number, z: number, r: number, alto = r, lados = 16): THREE.BufferGeometry {
  return new THREE.SphereGeometry(1, lados, Math.max(4, lados / 2), 0, Math.PI * 2, 0, Math.PI / 2).scale(r, alto, r).translate(x, y, z);
}

/** Árboles con su copa y su tronco, en InstancedMesh (dos llamadas de dibujo para todos). */
export function arboles(sitios: readonly (readonly [number, number])[], color = 0x55803a, tam = 4): THREE.InstancedMesh[] {
  const copas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(tam, 0).scale(1, 0.9, 1).translate(0, tam * 1.7, 0), mate(color, { roughness: 0.9, flatShading: true }), sitios.length);
  const troncos = new THREE.InstancedMesh(new THREE.CylinderGeometry(tam * 0.1, tam * 0.12, tam, 5).translate(0, tam / 2, 0), mate(0x5a3f2a), sitios.length);
  const m = new THREE.Matrix4();
  sitios.forEach(([x, z], i) => {
    m.makeTranslation(x, 0, z);
    copas.setMatrixAt(i, m);
    troncos.setMatrixAt(i, m);
  });
  return [copas, troncos];
}

/** Un material que se pinta encima de otro suelo sin parpadear (`capa`: cuánto encima). */
export function encimaDe<T extends THREE.Material>(m: T, capa = 1): T {
  m.polygonOffset = true;
  m.polygonOffsetFactor = -capa;
  m.polygonOffsetUnits = -capa * 2;
  return m;
}

/** Junta mallas de color liso en una sola, con el color de cada una en los vértices: una llamada de dibujo para todas. */
export function fundir(mallas: THREE.Mesh[]): THREE.Mesh {
  const piezas = mallas.map((m) => {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    g.deleteAttribute('uv');
    const c = (m.material as THREE.MeshStandardMaterial).color;
    const n = g.attributes.position!.count;
    const color = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(color, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    return g;
  });
  return new THREE.Mesh(mergeGeometries(piezas), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }));
}

/** Las texturas que aún no se han pintado (nadie ha ido a su ciudad): no gastan memoria. Para medir (`juego.memoria()`). */
const sinPintar = new WeakSet<object>();
export const estaPintada = (t: THREE.Texture): boolean => !sinPintar.has(t.source);

/**
 * Una textura pintada en un lienzo de `ancho` × `alto` píxeles (`repetir`: se
 * repite como una baldosa). En el móvil, la mitad de lado (decisión 069): se
 * pinta con las mismas medidas, a escala.
 *
 * Se pinta LA PRIMERA VEZ QUE SE VE (decisión 151), cuando three.js pide su
 * imagen para subirla a la tarjeta: las de las ciudades a las que aún no se ha
 * ido no ocupan memoria (en el iPhone, la que más falta hace).
 */
export function lienzo(ancho: number, alto: number, pintar: (ctx: CanvasRenderingContext2D) => void, repetir = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  const t = new THREE.CanvasTexture(c);
  sinPintar.add(t.source);
  Object.defineProperty(t.source, 'data', {
    configurable: true,
    get() {
      const escala = esTactil() ? 0.5 : 1;
      c.width = ancho * escala;
      c.height = alto * escala;
      const ctx = c.getContext('2d')!;
      ctx.scale(escala, escala);
      pintar(ctx);
      sinPintar.delete(t.source);
      Object.defineProperty(t.source, 'data', { value: c, writable: true, configurable: true });
      return c;
    },
  });
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16; // (three.js lo baja a lo que dé la tarjeta): de lado y de lejos, que no «baile»
  return t;
}
