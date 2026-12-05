/*
 * Los VENDEDORES de La Expedición, dibujados (decisión 114): el PNJ, con el
 * mismo muñeco que el escalador (o la escaladora) pero con su ropa de
 * trabajo y un gorro de cocinero, detrás de su PUESTO: el mostrador, cuatro
 * palos, un toldo de rayas con los colores de la ciudad, un letrero con lo
 * que vende y lo que cuesta, y la comida encima del mostrador. Mira hacia
 * donde se llega y, si te acercas, se gira hacia ti.
 *
 * Solo se ve el de la ciudad en la que se juega (un personaje animado pesa:
 * no tiene sentido tener siete). Dónde está y qué vende sale de
 * reglas/vendedores.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { crearPersonaje, type Personaje } from '../jugador/personaje.ts';
import { cambiosDeLook, type Look } from '../nucleo/tienda.ts';
import type { Aspecto } from '../red/protocolo.ts';
import { VENDEDORES, type Comida, type Vendedor } from '../reglas/vendedores.ts';

/** Cómo es cada puesto: quién vende, con qué ropa, los colores del toldo y del mostrador. */
const ESTILO: Record<Comida, { aspecto: Aspecto; look: Look; toldo: [string, string]; frente: number }> = {
  horchata: { aspecto: 'escaladora', look: { ropa: 'ropa-blanco', pantalones: 'pantalones-verde', cabeza: 'cabeza-naranja' }, toldo: ['#ffffff', '#ff8a2a'], frente: 0xf2efe6 },
  calamares: { aspecto: 'escalador', look: { ropa: 'ropa-blanco', pantalones: 'pantalones-negro', cabeza: 'cabeza-rojo' }, toldo: ['#ffffff', '#c8302c'], frente: 0x9c2a26 },
  crepe: { aspecto: 'escaladora', look: { ropa: 'ropa-negro', pantalones: 'pantalones-gris', cabeza: 'cabeza-rojo' }, toldo: ['#ffffff', '#2b4fa8'], frente: 0x2b4fa8 },
  fishchips: { aspecto: 'escalador', look: { ropa: 'ropa-esmeralda', pantalones: 'pantalones-negro', cabeza: 'cabeza-blanco' }, toldo: ['#1d2c55', '#c8302c'], frente: 0x1d2c55 },
  perrito: { aspecto: 'escalador', look: { ropa: 'ropa-rojo', pantalones: 'pantalones-gris', cabeza: 'cabeza-blanco' }, toldo: ['#ffd23a', '#2a62c8'], frente: 0xb8bcc4 },
  pizza: { aspecto: 'escaladora', look: { ropa: 'ropa-blanco', pantalones: 'pantalones-rojo', cabeza: 'cabeza-verde' }, toldo: ['#2f9a4a', '#ffffff'], frente: 0xc8302c },
  falafel: { aspecto: 'escalador', look: { ropa: 'ropa-naranja', pantalones: 'pantalones-marron', cabeza: 'cabeza-blanco' }, toldo: ['#f2c14a', '#8a4a22'], frente: 0x8a5a32 },
};

/** Una textura de rayas (para el toldo). */
function rayas(a: string, b: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 8;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? a : b;
    ctx.fillRect(i * 16, 0, 16, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** El letrero: lo que vende y lo que cuesta, en una tablilla que mira a los dos lados. */
function letrero(texto: string): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b2a1c';
  ctx.beginPath();
  ctx.roundRect(4, 4, 504, 88, 18);
  ctx.fill();
  ctx.strokeStyle = '#e8c87a';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#fff4d6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let tam = 46;
  do ctx.font = `bold ${tam--}px system-ui, sans-serif`;
  while (ctx.measureText(texto).width > 470 && tam > 20);
  ctx.fillText(texto, 256, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.4), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: true }));
}

const mate = (color: number, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness });

/** La comida encima del mostrador (en metros, con y = 0 el tablero y +z hacia el cliente). */
function comida(c: Comida): THREE.Group {
  const g = new THREE.Group();
  const poner = (geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, rot?: [number, number, number]) => {
    const m = new THREE.Mesh(geo, mate(color, 0.6));
    m.position.set(x, y, z);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const plato = (x: number) => poner(new THREE.CylinderGeometry(0.17, 0.15, 0.025, 16), 0xf4f4f0, x, 0.012, 0);
  switch (c) {
    case 'horchata':
      for (const x of [-0.45, -0.15]) poner(new THREE.CylinderGeometry(0.06, 0.045, 0.16, 10), 0xf6f0de, x, 0.08, 0.05);
      plato(0.35);
      for (const dz of [-0.06, 0.03, 0.12]) poner(new THREE.CapsuleGeometry(0.022, 0.2, 4, 8), 0xd9a45a, 0.35, 0.05, dz - 0.03, [0, 0, Math.PI / 2]);
      break;
    case 'calamares':
      for (const x of [-0.35, 0.3]) {
        plato(x);
        poner(new THREE.CapsuleGeometry(0.055, 0.22, 4, 10), 0xd69a52, x, 0.07, 0, [0, 0, Math.PI / 2]);
      }
      break;
    case 'crepe':
      for (const x of [-0.35, 0.3]) {
        plato(x);
        poner(new THREE.ConeGeometry(0.09, 0.26, 3, 1, true), 0xe8b868, x, 0.06, 0, [Math.PI / 2, 0, 0]);
      }
      break;
    case 'fishchips':
      for (const x of [-0.35, 0.3]) {
        poner(new THREE.ConeGeometry(0.1, 0.24, 10, 1, true), 0xf4f0e2, x, 0.12, 0, [Math.PI, 0, 0]);
        for (let i = 0; i < 5; i++) poner(new THREE.BoxGeometry(0.018, 0.12, 0.018), 0xf2c94a, x + (i - 2) * 0.025, 0.25, (i % 2) * 0.02, [0, 0, (i - 2) * 0.15]);
      }
      break;
    case 'perrito':
      for (const x of [-0.35, 0.3]) {
        poner(new THREE.CapsuleGeometry(0.045, 0.2, 4, 10), 0xe0a860, x, 0.045, 0, [0, 0, Math.PI / 2]);
        poner(new THREE.CapsuleGeometry(0.025, 0.26, 4, 8), 0xb8402e, x, 0.08, 0, [0, 0, Math.PI / 2]);
      }
      break;
    case 'pizza':
      for (const x of [-0.35, 0.3]) {
        const p = poner(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 3, 1, false, 0, Math.PI / 3), 0xf2c35a, x, 0.012, 0.06);
        p.rotation.y = Math.PI * 0.85;
        for (let i = 0; i < 3; i++) poner(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 8), 0xb8302a, x - 0.02 + i * 0.03, 0.026, -0.02 + (i % 2) * 0.05);
      }
      break;
    case 'falafel':
      poner(new THREE.CylinderGeometry(0.17, 0.12, 0.07, 14), 0x3a6ea8, 0, 0.035, 0);
      for (let i = 0; i < 6; i++) poner(new THREE.SphereGeometry(0.04, 8, 6), 0x8a5a2a, Math.cos(i) * 0.08, 0.09, Math.sin(i) * 0.08);
      break;
  }
  return g;
}

/** El puesto entero, en el marco del vendedor (él en el origen mirando a +z). */
function puesto(c: Comida, textoLetrero: string): THREE.Group {
  const e = ESTILO[c];
  const P = VENDEDORES.puesto;
  const M = VENDEDORES.mostrador;
  const g = new THREE.Group();
  const madera = mate(0x8a6440);
  // El mostrador: el frente de color y el tablero de madera.
  const frente = new THREE.Mesh(new THREE.BoxGeometry(P.ancho, M.alto - 0.06, M.fondo), mate(e.frente));
  frente.position.set(0, (M.alto - 0.06) / 2, M.desde + M.fondo / 2);
  const tablero = new THREE.Mesh(new THREE.BoxGeometry(P.ancho + 0.08, 0.06, M.fondo + 0.1), madera);
  tablero.position.set(0, M.alto - 0.03, M.desde + M.fondo / 2);
  // Los palos del toldo, en las esquinas.
  const palo = new THREE.CylinderGeometry(0.035, 0.035, VENDEDORES.toldo, 6);
  for (const x of [-P.ancho / 2 + 0.05, P.ancho / 2 - 0.05])
    for (const z of [P.atras + 0.05, P.delante - 0.05]) {
      const p = new THREE.Mesh(palo, madera);
      p.position.set(x, VENDEDORES.toldo / 2, z);
      g.add(p);
    }
  // El toldo, de rayas, algo inclinado hacia el cliente, y su faldón por delante.
  const tela = new THREE.MeshStandardMaterial({ map: rayas(e.toldo[0], e.toldo[1]), roughness: 0.8, side: THREE.DoubleSide });
  const fondo = P.delante - P.atras + 0.3;
  const toldo = new THREE.Mesh(new THREE.PlaneGeometry(P.ancho + 0.3, fondo), tela);
  toldo.rotation.x = -Math.PI / 2 + 0.18;
  toldo.position.set(0, VENDEDORES.toldo + 0.05, (P.atras + P.delante) / 2 + 0.1);
  const faldon = new THREE.Mesh(new THREE.PlaneGeometry(P.ancho + 0.3, 0.22), tela);
  faldon.position.set(0, VENDEDORES.toldo - 0.18, P.delante + 0.24);
  // El letrero, colgado por delante del toldo.
  const cartel = letrero(textoLetrero);
  cartel.position.set(0, VENDEDORES.toldo + 0.42, P.delante + 0.1);
  // La comida, encima del tablero.
  const plato = comida(c);
  plato.position.set(0, M.alto, M.desde + M.fondo / 2);
  g.add(frente, tablero, toldo, faldon, cartel, plato);
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && o !== cartel) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

/** El gorro de cocinero (en el marco del personaje: los pies en y = 0; la cabeza de estos muñecos llega a 1,7 m). */
function gorro(): THREE.Group {
  const blanco = mate(0xf8f8f4, 0.9);
  const g = new THREE.Group();
  const banda = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 18), blanco);
  banda.position.y = 1.66;
  const copa = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 10).scale(1, 0.6, 1), blanco);
  copa.position.y = 1.86;
  g.add(banda, copa);
  for (const m of [banda, copa]) m.castShadow = true;
  return g;
}

export function crearVendedores(modelos: Record<Aspecto, GLTF>, textoLetrero: (c: Comida) => string) {
  const grupo = new THREE.Group();
  grupo.name = 'vendedores';
  grupo.visible = false;
  const personas: Record<Aspecto, Personaje> = { escalador: crearPersonaje(modelos.escalador), escaladora: crearPersonaje(modelos.escaladora) };
  for (const p of Object.values(personas)) {
    p.raiz.add(gorro());
    p.raiz.visible = false;
    grupo.add(p.raiz);
  }
  let actual: { v: Vendedor; persona: Personaje; puesto: THREE.Group; mira: number } | null = null;

  function quitarPuesto() {
    if (!actual) return;
    grupo.remove(actual.puesto);
    actual.puesto.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.map?.dispose();
      mat.dispose();
    });
    actual.persona.raiz.visible = false;
    actual = null;
  }

  return {
    grupo,
    /** El vendedor de la ciudad en la que se juega (null: ninguno). */
    colocar(v: Vendedor | null) {
      quitarPuesto();
      grupo.visible = v !== null;
      if (!v) return;
      const e = ESTILO[v.comida];
      const persona = personas[e.aspecto];
      persona.vestir(cambiosDeLook(e.aspecto, e.look), null);
      persona.raiz.visible = true;
      persona.colocar(v.x, v.y, v.z, v.orientacion);
      const p = puesto(v.comida, textoLetrero(v.comida));
      p.position.set(v.x, v.y, v.z);
      p.rotation.y = v.orientacion;
      grupo.add(p);
      actual = { v, persona, puesto: p, mira: v.orientacion };
    },
    /** Cada fotograma: respira (la animación de quieto) y, si estás cerca, se gira hacia ti. */
    actualizar(dt: number, jugador: { x: number; z: number }) {
      if (!actual) return;
      const { v, persona } = actual;
      const cerca = Math.hypot(jugador.x - v.x, jugador.z - v.z) < 8;
      const quiere = cerca ? Math.atan2(jugador.x - v.x, jugador.z - v.z) : v.orientacion;
      // Sin pasar de 70° a cada lado (está detrás del mostrador) y girando poco a poco.
      let d = Math.atan2(Math.sin(quiere - v.orientacion), Math.cos(quiere - v.orientacion));
      d = Math.min(Math.max(d, -1.2), 1.2);
      const objetivo = v.orientacion + d;
      const falta = Math.atan2(Math.sin(objetivo - actual.mira), Math.cos(objetivo - actual.mira));
      actual.mira += falta * Math.min(dt * 4, 1);
      persona.colocar(v.x, v.y, v.z, actual.mira);
      persona.animar('quieto', 0, 0, dt);
    },
  };
}
