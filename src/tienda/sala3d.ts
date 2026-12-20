/*
 * LA TIENDA «LA CORDADA», dibujada (decisión 115): la sala (suelo de madera,
 * paredes, techo con lámparas, la puerta, un felpudo, plantas y un espejo),
 * lo que se vende expuesto (las camisetas en sus percheros; los cascos, los
 * gorros y lo demás con forma, en estanterías; las mochilas y los pantalones,
 * colgados de la pared del fondo), el lobo que se prueba lo suyo (decisión 138),
 * cada cosa con su etiqueta (el precio, o ✓ si ya es tuya) y, en medio del
 * fondo, el mostrador con la tendera (el mismo muñeco que los vendedores de
 * las ciudades, decisión 114), que se gira hacia ti.
 *
 * En Navidad, decorada: el abeto con sus luces y regalos, las guirnaldas, la
 * corona de la puerta y la tendera con su gorro.
 *
 * Dónde va cada cosa sale de reglas/salaTienda.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { crearPersonaje, type Personaje } from '../jugador/personaje.ts';
import { materialPrenda, piolet, prenda, rolloDeCuerda, texturaDibujo } from '../jugador/prendas.ts';
import { crearCompanero } from '../bots/companero.ts';
import { cabeza as cabezaDeLobo, crearLoboVista } from '../mundo/loboCompanero.ts';
import { prendaLobo } from '../mundo/prendasLobo.ts';
import { PARTES, cambiosDeLook, type Articulo, type Cartera, type Parte } from '../nucleo/tienda.ts';
import type { Aspecto } from '../red/protocolo.ts';
import { SALA, filaDe, type Expositor } from '../reglas/salaTienda.ts';
import { taburete } from '../mundo/vendedores.ts';
import { VENDEDORES } from '../reglas/vendedores.ts';

const mate = (color: number | string, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });

/** Un texto en una tablilla (canvas): para los carteles y las etiquetas. */
function tablilla(ancho: number, alto: number, fondo: string, color: string): { malla: THREE.Mesh; escribir(texto: string, fondoNuevo?: string): void } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * alto) / ancho);
  const ctx = c.getContext('2d')!;
  const textura = new THREE.CanvasTexture(c);
  textura.colorSpace = THREE.SRGBColorSpace;
  const malla = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: textura, transparent: true }));
  const escribir = (texto: string, fondoNuevo = fondo) => {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = fondoNuevo;
    ctx.beginPath();
    ctx.roundRect(4, 4, c.width - 8, c.height - 8, Math.min(c.height / 3, 40));
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let tam = Math.round(c.height * 0.62);
    do ctx.font = `bold ${tam--}px system-ui, sans-serif`;
    while (ctx.measureText(texto).width > c.width - 40 && tam > 12);
    ctx.fillText(texto, c.width / 2, c.height / 2 + 2);
    textura.needsUpdate = true;
  };
  return { malla, escribir };
}

/** Dónde va cada parte: colgada en un perchero, en la pared, o (lo demás) en una estantería. */
const EN_PERCHERO: readonly Parte[] = ['ropa', 'dibujo'];
const EN_LA_PARED: readonly Parte[] = ['mochila', 'pantalones', 'cuerda', 'piolets'];

/** Lo que se vende, como es (en metros, con el centro en el origen y mirando a +z). */
function cosa({ id, parte, muestra: color }: Articulo): THREE.Group {
  const g = new THREE.Group();
  const tela = mate(color, 0.85);
  const poner = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rz = 0) => {
    const malla = new THREE.Mesh(geo, m);
    malla.position.set(x, y, z);
    malla.rotation.z = rz;
    malla.castShadow = true;
    g.add(malla);
    return malla;
  };
  const percha = mate(0x8a6a48, 0.5);
  switch (parte) {
    case 'ropa':
    case 'dibujo': {
      // Una camiseta en su percha.
      poner(new THREE.BoxGeometry(0.42, 0.5, 0.07), tela, 0, -0.05, 0);
      poner(new THREE.BoxGeometry(0.16, 0.2, 0.065), tela, -0.26, 0.08, 0, 0.6);
      poner(new THREE.BoxGeometry(0.16, 0.2, 0.065), tela, 0.26, 0.08, 0, -0.6);
      poner(new THREE.BoxGeometry(0.46, 0.025, 0.03), percha, 0, 0.2, 0);
      poner(new THREE.TorusGeometry(0.04, 0.008, 4, 10, Math.PI * 1.4), percha, 0, 0.27, 0);
      const dibujo = texturaDibujo(id);
      if (dibujo) poner(new THREE.PlaneGeometry(0.38, 0.32), new THREE.MeshStandardMaterial({ map: dibujo, alphaTest: 0.5, roughness: 0.85 }), 0, -0.04, 0.037).castShadow = false;
      break;
    }
    case 'gorro':
    case 'cara':
    case 'cuello': {
      // En un maniquí de madera: la cabeza, o el busto con su pie.
      const p = prenda(id)!;
      const y = p.hueso === 'head' ? -0.45 : -0.2;
      poner(p.geometria, materialPrenda(p), 0, y, 0);
      if (p.hueso === 'head') poner(new THREE.SphereGeometry(0.2, 18, 12), percha, 0, 0.04, 0).scale.z = 0.8;
      else {
        poner(new THREE.CylinderGeometry(0.1, 0.12, 0.18, 14), percha, 0, 0.07, -0.01);
        poner(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 12), percha, 0, 0.2, -0.01);
        poner(new THREE.CylinderGeometry(0.025, 0.09, 0.14, 10), percha, 0, -0.08, -0.01);
      }
      break;
    }
    case 'lobo': {
      const p = prendaLobo(id)!;
      g.add(p.malla);
      if (p.donde === 'cabeza') {
        p.malla.position.set(0, 0, -0.08);
        poner(cabezaDeLobo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0, 0, -0.08);
      } else {
        // El cuello del lobo, inclinado, en su pie.
        p.malla.position.set(0, -0.7, -0.45);
        poner(new THREE.CylinderGeometry(0.1, 0.13, 0.3, 14), percha, 0, 0.06, -0.04).rotation.x = 0.6;
        poner(new THREE.CylinderGeometry(0.04, 0.1, 0.12, 10), percha, 0, -0.1, -0.1);
      }
      break;
    }
    case 'cuerda':
      // El rollo, colgado de su gancho.
      poner(rolloDeCuerda(0.17, 0.03), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 0, 0, -0.1);
      break;
    case 'piolets':
      // Los dos, cruzados.
      for (const s of [1, -1]) poner(piolet(0.6).scale(1.5, 1, 1.5).translate(0, -0.3, 0).rotateY((-s * Math.PI) / 2), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.35 }), 0, 0, -0.12 - s * 0.03, s * 0.6);
      break;
    case 'pantalones':
      // Unos pantalones colgados de una pinza.
      poner(new THREE.BoxGeometry(0.36, 0.12, 0.08), tela, 0, 0.22, 0);
      poner(new THREE.BoxGeometry(0.16, 0.55, 0.07), tela, -0.09, -0.12, 0, 0.04);
      poner(new THREE.BoxGeometry(0.16, 0.55, 0.07), tela, 0.09, -0.12, 0, -0.04);
      poner(new THREE.BoxGeometry(0.4, 0.02, 0.03), percha, 0, 0.3, 0);
      break;
    case 'cabeza': {
      // Un casco de escalada, con su visera, encima de un soporte.
      const casco = poner(new THREE.SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), tela, 0, -0.03, 0);
      casco.scale.set(1, 0.9, 1.1);
      poner(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 18), tela, 0, -0.03, 0.03);
      poner(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 8), percha, 0, -0.1, 0);
      break;
    }
    case 'mochila':
      // Una mochila colgada de un gancho: el cuerpo, la tapa y un bolsillo.
      poner(new THREE.BoxGeometry(0.32, 0.4, 0.18), tela, 0, -0.05, 0);
      poner(new THREE.BoxGeometry(0.33, 0.1, 0.2), tela, 0, 0.17, 0.005);
      poner(new THREE.BoxGeometry(0.22, 0.14, 0.05), mate(0x2a2a2e), 0, -0.12, 0.11);
      poner(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), percha, 0, 0.27, -0.05);
      break;
  }
  return g;
}

/** Lo de Navidad (decisión 138): el abeto con regalos, las guirnaldas de luces y la corona de la puerta. Devuelve cómo parpadean. */
function navidad(grupo: THREE.Group): (reloj: number) => void {
  const COLORES = [0xe8443a, 0xffd23a, 0x4aa8ff, 0x4ae07a];
  const anadir = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const malla = new THREE.Mesh(geo, m);
    malla.position.set(x, y, z);
    malla.castShadow = true;
    grupo.add(malla);
    return malla;
  };
  // Las bombillas, de cuatro colores: cada color parpadea a su ritmo (una malla por color).
  const puntos: THREE.Vector3[][] = COLORES.map(() => []);
  let cuantas = 0;
  const bombilla = (x: number, y: number, z: number) => puntos[cuantas++ % COLORES.length]!.push(new THREE.Vector3(x, y, z));
  const { x0, x1, z0, z1, alto } = SALA;
  // Las guirnaldas: por las cuatro paredes, colgando en ondas de 3 m.
  for (const [ax, az, bx, bz] of [[x0 + 0.1, z0 + 0.1, x1 - 0.1, z0 + 0.1], [x1 - 0.1, z0 + 0.1, x1 - 0.1, z1 - 0.1], [x1 - 0.1, z1 - 0.1, x0 + 0.1, z1 - 0.1], [x0 + 0.1, z1 - 0.1, x0 + 0.1, z0 + 0.1]] as const) {
    const largo = Math.hypot(bx - ax, bz - az);
    const n = Math.round(largo / 0.36);
    for (let i = 0; i < n; i++) {
      const f = i / n;
      bombilla(ax + (bx - ax) * f, alto - 0.14 - Math.abs(Math.sin((f * largo * Math.PI) / 3)) * 0.26, az + (bz - az) * f);
    }
  }
  // El abeto, entre el mostrador y los pantalones: tres faldas, la estrella, sus luces y los regalos.
  const ax = 2.45;
  const az = z1 - 0.65;
  const verde = mate(0x2a7a44, 0.9);
  anadir(new THREE.CylinderGeometry(0.08, 0.1, 0.4, 8), mate(0x6a4426), ax, 0.2, az);
  for (const [y, r, h] of [[0.75, 0.56, 0.9], [1.3, 0.44, 0.8], [1.8, 0.3, 0.7]] as const) {
    anadir(new THREE.ConeGeometry(r, h, 14), verde, ax, y, az);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + y * 3;
      bombilla(ax + Math.sin(a) * r * 0.82, y - h * 0.32, az + Math.cos(a) * r * 0.82);
    }
  }
  anadir(new THREE.OctahedronGeometry(0.12), new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffb020, emissiveIntensity: 0.9 }), ax, 2.22, az);
  for (const [dx, dz, lado, color, lazo] of [[-0.4, -0.42, 0.26, 0xc8302c, 0xffd23a], [0.1, -0.55, 0.2, 0x2a62c8, 0xf6f4ee], [0.45, -0.38, 0.23, 0xf6f4ee, 0xc8302c]] as const) {
    anadir(new THREE.BoxGeometry(lado, lado * 0.8, lado), mate(color), ax + dx, lado * 0.4, az + dz);
    anadir(new THREE.BoxGeometry(lado * 1.02, lado * 0.82, lado * 0.2), mate(lazo), ax + dx, lado * 0.4, az + dz);
    anadir(new THREE.BoxGeometry(lado * 0.2, lado * 0.82, lado * 1.02), mate(lazo), ax + dx, lado * 0.4, az + dz);
  }
  // La corona de la puerta, con su lazo.
  anadir(new THREE.TorusGeometry(0.2, 0.06, 8, 20), verde, 0, 1.6, z0 + 0.1);
  anadir(new THREE.OctahedronGeometry(0.07), mate(0xc8302c), 0, 1.4, z0 + 0.17);
  const geo = new THREE.SphereGeometry(0.035, 8, 6);
  const luces = COLORES.map((color, i) => {
    const material = new THREE.MeshStandardMaterial({ color, emissive: color });
    const malla = new THREE.InstancedMesh(geo, material, puntos[i]!.length);
    puntos[i]!.forEach((p, k) => malla.setMatrixAt(k, new THREE.Matrix4().setPosition(p)));
    grupo.add(malla);
    return material;
  });
  return (reloj) => luces.forEach((m, i) => (m.emissiveIntensity = 0.75 + 0.55 * Math.sin(reloj * 2.2 + (i * Math.PI) / 2)));
}

/** Una planta en su maceta. */
function planta(): THREE.Group {
  const g = new THREE.Group();
  const maceta = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 12), mate(0xb5643a));
  maceta.position.y = 0.25;
  g.add(maceta);
  const hoja = mate(0x3f8a4a, 0.8);
  for (let i = 0; i < 7; i++) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 5), hoja);
    const a = (i / 7) * Math.PI * 2;
    h.position.set(Math.cos(a) * 0.12, 0.85, Math.sin(a) * 0.12);
    h.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
    g.add(h);
  }
  g.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  return g;
}

export interface Sala3D {
  grupo: THREE.Group;
  /** Las etiquetas: el precio o ✓ (y si lo llevas puesto). */
  pintarEtiquetas(c: Cartera): void;
  /** La cosa que tienes cerca (se ilumina y se mece un poco); null, ninguna. */
  resaltar(id: string | null): void;
  /** El lobo de la tienda, con lo que se prueba (o lo que lleva el tuyo). */
  vestirLobo(id: string | undefined): void;
  /** Cada fotograma: la tendera respira y se gira hacia ti; lo resaltado se mece. */
  actualizar(dt: number, jugador: { x: number; z: number }): void;
}

export function crearSala3D(modelos: Record<Aspecto, GLTF>, textos: { nombreTienda: string; carteles: Record<Parte, string> }, expuesto: readonly Expositor[], op: { navidad: boolean; tactil: boolean }): Sala3D {
  const grupo = new THREE.Group();
  grupo.name = 'tienda';
  const { x0, x1, z0, z1, alto } = SALA;
  const ancho = x1 - x0;
  const fondo = z1 - z0;

  // El suelo de madera (tablas: una textura de rayas) y el techo.
  const tablas = document.createElement('canvas');
  tablas.width = 256;
  tablas.height = 256;
  const ctx = tablas.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = ['#b0814f', '#a5764a', '#b98a58', '#9f7046'][i % 4]!;
    ctx.fillRect(0, i * 32, 256, 32);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(0, i * 32, 256, 2);
    ctx.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32);
  }
  const texSuelo = new THREE.CanvasTexture(tablas);
  texSuelo.colorSpace = THREE.SRGBColorSpace;
  texSuelo.wrapS = texSuelo.wrapT = THREE.RepeatWrapping;
  texSuelo.repeat.set(ancho / 4, fondo / 4);
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(ancho, fondo), new THREE.MeshStandardMaterial({ map: texSuelo, roughness: 0.8 }));
  suelo.rotation.x = -Math.PI / 2;
  suelo.receiveShadow = true;
  const techo = new THREE.Mesh(new THREE.PlaneGeometry(ancho, fondo), mate(0xf3ede2, 0.95));
  techo.rotation.x = Math.PI / 2;
  techo.position.y = alto;
  grupo.add(suelo, techo);

  // Las paredes: de un verde suave, con un zócalo de madera; la del sur, con la puerta.
  const pared = mate(0xcfe0cf, 0.9);
  const zocalo = mate(0x7a5634, 0.7);
  const muro = (largo: number, x: number, z: number, ry: number) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(largo, alto), pared);
    p.position.set(x, alto / 2, z);
    p.rotation.y = ry;
    p.receiveShadow = true;
    const zo = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.25, 0.04), zocalo);
    zo.position.set(x, 0.125, z);
    zo.rotation.y = ry;
    zo.translateZ(0.02);
    grupo.add(p, zo);
  };
  muro(ancho, 0, z1, Math.PI);
  muro(fondo, x0, 0, Math.PI / 2);
  muro(fondo, x1, 0, -Math.PI / 2);
  muro(SALA.puerta.x0 - x0, (x0 + SALA.puerta.x0) / 2, z0, 0);
  muro(x1 - SALA.puerta.x1, (x1 + SALA.puerta.x1) / 2, z0, 0);
  // La puerta: de madera con un cristal, y el dintel encima.
  const puertaAncho = SALA.puerta.x1 - SALA.puerta.x0;
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(puertaAncho, 2.3, 0.08), mate(0x6b4a2a, 0.6));
  hoja.position.set(0, 1.15, z0 - 0.02);
  const cristal = new THREE.Mesh(new THREE.PlaneGeometry(puertaAncho * 0.6, 0.9), new THREE.MeshStandardMaterial({ color: 0xbfe3ff, emissive: 0x8ac2ff, emissiveIntensity: 0.6, roughness: 0.1 }));
  cristal.position.set(0, 1.55, z0 + 0.03);
  const dintel = new THREE.Mesh(new THREE.PlaneGeometry(puertaAncho, alto - 2.3), pared);
  dintel.position.set(0, 2.3 + (alto - 2.3) / 2, z0);
  const felpudo = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 0.9), mate(0x8a3a2a, 0.95));
  felpudo.position.set(0, 0.01, z0 + 0.8);
  felpudo.receiveShadow = true;
  // Una alfombra redonda en medio.
  const alfombra = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.015, 32), mate(0x3a5a8a, 0.95));
  alfombra.position.set(0, 0.008, 0);
  alfombra.receiveShadow = true;
  grupo.add(hoja, cristal, dintel, felpudo, alfombra);

  // Las lámparas del techo (la luz la pone la escena: aquí, solo cómo se ven).
  const pantalla = new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffd98a, emissiveIntensity: 1.2 });
  const L = SALA.lamparas;
  for (const [x, z] of [
    [-L.x, -L.z],
    [L.x, -L.z],
    [-L.x, L.z],
    [L.x, L.z],
  ] as const) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.25, 16, 1, true), pantalla);
    l.position.set(x, alto - 0.5, z);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 4), mate(0x222222));
    cable.position.set(x, alto - 0.2, z);
    grupo.add(l, cable);
  }

  // Plantas en las esquinas y un espejo junto a la puerta (para verse lo que te pruebas).
  for (const [x, z] of [
    [x0 + 0.6, z0 + 0.6],
    [x1 - 0.6, z0 + 0.6],
    [x0 + 0.6, z1 - 0.6],
    [x1 - 0.6, z1 - 0.6],
  ] as const) {
    const p = planta();
    p.position.set(x, 0, z);
    grupo.add(p);
  }
  const marco = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.05), mate(0xc9a24a, 0.4));
  marco.position.set(-2.05, 1.25, z0 + 0.03);
  // Refleja de verdad (vuelve a dibujar la sala, solo cuando se ve); en el móvil, con menos detalle.
  const nitidez = op.tactil ? 256 : 768;
  const luna = new Reflector(new THREE.PlaneGeometry(0.95, 1.75), { textureWidth: nitidez / 2, textureHeight: nitidez, color: 0xb8c0c4 });
  luna.position.set(-2.05, 1.25, z0 + 0.06);
  grupo.add(marco, luna);

  // Los expositores: los percheros, las estanterías y los ganchos de la pared del fondo.
  const madera = mate(0x8a6440, 0.6);
  const metal = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.7, roughness: 0.35 });
  const fila = (parte: Parte) => {
    const f = filaDe(expuesto, parte);
    const largo = Math.hypot(f.x1 - f.x0, f.z1 - f.z0) + 0.9;
    const cx = (f.x0 + f.x1) / 2;
    const cz = (f.z0 + f.z1) / 2;
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    g.rotation.y = f.mira;
    // En el marco de la fila: +z hacia la sala, x a lo largo.
    if (EN_PERCHERO.includes(parte)) {
      const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, largo, 8), metal);
      barra.rotation.z = Math.PI / 2;
      barra.position.y = f.y + 0.28;
      g.add(barra);
      for (const x of [-largo / 2, largo / 2]) {
        const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, f.y + 0.28, 8), metal);
        pie.position.set(x, (f.y + 0.28) / 2, 0);
        g.add(pie);
      }
    } else if (!EN_LA_PARED.includes(parte)) {
      for (const y of [f.y - 0.17, 0.35]) {
        const balda = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.05, 0.5), madera);
        balda.position.set(0, y, -0.1);
        g.add(balda);
      }
      for (const x of [-largo / 2, largo / 2]) {
        const lado = new THREE.Mesh(new THREE.BoxGeometry(0.05, f.y + 0.6, 0.5), madera);
        lado.position.set(x, (f.y + 0.6) / 2, -0.1);
        g.add(lado);
      }
    } else {
      // Un panel de madera en la pared, con un listón de ganchos.
      const panel = new THREE.Mesh(new THREE.BoxGeometry(largo, 1.5, 0.04), madera);
      panel.position.set(0, f.y + 0.05, -0.35);
      const liston = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.06, 0.06), metal);
      liston.position.set(0, f.y + 0.33, -0.3);
      g.add(panel, liston);
    }
    // El cartel de la fila, encima.
    const cartel = tablilla(Math.min(1.8, largo), 0.36, '#3b2a1c', '#fff4d6');
    cartel.escribir(textos.carteles[parte]);
    cartel.malla.position.set(0, EN_PERCHERO.includes(parte) || EN_LA_PARED.includes(parte) ? f.y + 1.0 : f.y + 0.82, -0.3);
    g.add(cartel.malla);
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o !== cartel.malla) o.castShadow = true;
    });
    grupo.add(g);
  };
  PARTES.forEach(fila);

  // Cada cosa expuesta, con su etiqueta debajo.
  const cosas = new Map<string, { e: Expositor; g: THREE.Group; etiqueta: ReturnType<typeof tablilla> }>();
  for (const e of expuesto) {
    const g = cosa(e.articulo);
    g.position.set(e.x, e.y, e.z);
    g.rotation.y = e.mira;
    const etiqueta = tablilla(0.42, 0.16, '#fff7e0', '#3b2a1c');
    // Debajo de la cosa y algo hacia la sala (en su marco).
    etiqueta.malla.position.set(0, EN_PERCHERO.includes(e.articulo.parte) || EN_LA_PARED.includes(e.articulo.parte) ? -0.42 : -0.3, 0.12);
    g.add(etiqueta.malla);
    grupo.add(g);
    cosas.set(e.articulo.id, { e, g, etiqueta });
  }

  // El mostrador (de frente, con la tablilla del nombre de la tienda) y la tendera detrás.
  const M = SALA.mostrador;
  const mostrador = new THREE.Mesh(new THREE.BoxGeometry(M.x1 - M.x0, M.alto - 0.06, M.z1 - M.z0), mate(0x2f6a5a, 0.7));
  mostrador.position.set((M.x0 + M.x1) / 2, (M.alto - 0.06) / 2, (M.z0 + M.z1) / 2);
  const tablero = new THREE.Mesh(new THREE.BoxGeometry(M.x1 - M.x0 + 0.1, 0.06, M.z1 - M.z0 + 0.1), madera);
  tablero.position.set((M.x0 + M.x1) / 2, M.alto - 0.03, (M.z0 + M.z1) / 2);
  const caja = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.3), mate(0x333338, 0.5));
  caja.position.set(0.9, M.alto + 0.12, (M.z0 + M.z1) / 2);
  for (const m of [mostrador, tablero, caja]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }
  const nombre = tablilla(3.2, 0.6, '#2f6a5a', '#fff4d6');
  nombre.escribir(textos.nombreTienda);
  nombre.malla.position.set(0, alto - 0.9, z1 - 0.05);
  nombre.malla.rotation.y = Math.PI;
  grupo.add(mostrador, tablero, caja, nombre.malla);
  const tendera: Personaje = crearPersonaje(modelos.escaladora);
  tendera.vestir(cambiosDeLook('escaladora', { ropa: 'ropa-lila', pantalones: 'pantalones-negro' }), null, op.navidad ? ['gorro-papanoel'] : []);
  const parpadear = op.navidad ? navidad(grupo) : null;
  // El lobo, sentado junto a lo suyo y mirándote.
  const lobo = crearCompanero(SALA.lobo.x, 0, SALA.lobo.z);
  const loboVista = crearLoboVista();
  grupo.add(loboVista.grupo);
  // Subida a un taburete, como los vendedores de las ciudades: se le ve la cara por encima del mostrador.
  const ALTO_TABURETE = VENDEDORES.taburete;
  tendera.colocar(SALA.tendera.x, ALTO_TABURETE, SALA.tendera.z, Math.PI);
  const asiento = taburete(ALTO_TABURETE);
  asiento.position.set(SALA.tendera.x, 0, SALA.tendera.z);
  grupo.add(tendera.raiz, asiento);
  let miraTendera = Math.PI;

  let resaltado: string | null = null;
  let reloj = 0;
  const brillo = new THREE.Color(0x553a10);

  return {
    grupo,
    pintarEtiquetas(c) {
      for (const [id, { etiqueta }] of cosas) {
        const tuyo = c.compradas.includes(id);
        const puesto = Object.values(c.puesto).includes(id);
        const a = cosas.get(id)!.e.articulo;
        etiqueta.escribir(puesto ? '✓ 👕' : tuyo ? '✓' : `${a.precio} 🪙`, puesto ? '#bff0c8' : tuyo ? '#e3f4e6' : c.monedas < a.precio ? '#f1ded8' : '#fff7e0');
      }
    },
    vestirLobo: (id) => loboVista.vestir(id),
    resaltar(id) {
      if (id === resaltado) return;
      const pintar = (i: string | null, encendido: boolean) => {
        const c = i ? cosas.get(i) : undefined;
        if (!c) return;
        c.g.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
          if (m && 'emissive' in m && o !== c.etiqueta.malla) m.emissive.copy(encendido ? brillo : new THREE.Color(0));
        });
        if (!encendido) {
          c.g.position.y = c.e.y;
          c.g.scale.setScalar(1);
        }
      };
      pintar(resaltado, false);
      resaltado = id;
      pintar(resaltado, true);
    },
    actualizar(dt, jugador) {
      reloj += dt;
      parpadear?.(reloj);
      lobo.cuerpo.orientacion = Math.min(Math.max(Math.atan2(jugador.x - SALA.lobo.x, jugador.z - SALA.lobo.z), -1.2), 0.4);
      loboVista.pintar(lobo, 1, dt);
      if (resaltado) {
        const c = cosas.get(resaltado)!;
        c.g.position.y = c.e.y + Math.sin(reloj * 4) * 0.025;
        c.g.scale.setScalar(1.12);
      }
      // La tendera, hacia ti (sin girarse de espaldas al mostrador).
      const quiere = Math.atan2(jugador.x - SALA.tendera.x, jugador.z - SALA.tendera.z);
      let d = Math.atan2(Math.sin(quiere - Math.PI), Math.cos(quiere - Math.PI));
      d = Math.min(Math.max(d, -1.1), 1.1);
      const falta = Math.atan2(Math.sin(Math.PI + d - miraTendera), Math.cos(Math.PI + d - miraTendera));
      miraTendera += falta * Math.min(dt * 4, 1);
      tendera.colocar(SALA.tendera.x, ALTO_TABURETE, SALA.tendera.z, miraTendera);
      tendera.animar('quieto', 0, 0, dt);
    },
  };
}
