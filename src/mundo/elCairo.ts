/*
 * EL CAIRO que se ve (decisión 079): la meseta de Guiza en la calima del
 * desierto. LA GRAN PIRÁMIDE (sus hiladas de bloques de piedra caliza, sin el
 * revestimiento liso, que perdió), las terrazas, la CÚSPIDE con su pretil y
 * el trípode de hierro que marca la altura que tenía la punta, los salientes
 * de piedra con el canto dorado (como los del 2D), la ESFINGE, las pirámides
 * de KEFRÉN (con lo que le queda del revestimiento arriba) y MICERINO y las
 * tres pequeñas de las reinas; el desierto con dunas, palmeras y los puestos
 * de los vendedores junto al Portal de llegada; el PORTAL DE LLEGADA (el de
 * Madrid, girado de cara a la pirámide) y el PORTAL HACIA TOKIO, arriba; y la
 * ciudad, más allá. Las vistas lejanas (el Nilo, la Torre de El Cairo, la
 * Ciudadela, los minaretes), en elCairoLejos.ts.
 *
 * Todo por código y de diseño propio, inspirado en el sitio de verdad. Lo
 * que se pisa y lo que choca sale de reglas/elCairo.ts; esto solo dibuja.
 * Marco de El Cairo: y = 0 el suelo (1980 m), el centro de la pirámide en el
 * origen, +z al norte (el oeste, +x).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BORDES_EL_CAIRO, CENTRO_EL_CAIRO, CUSPIDE, GROSOR_CUSPIDE, GROSOR_TERRAZA, ESFINGE, ESTELA_ESFINGE, PALMERAS_EL_CAIRO, PATAS_ESFINGE, PIRAMIDE, PUESTOS_EL_CAIRO, PORTAL_LLEGADA_EL_CAIRO, PORTAL_TOKIO, SUELO_EL_CAIRO, TERRAZAS, medioLadoPiramide, zCaraSalientePiramide, type Piramide } from '../reglas/elCairo.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import { TORRES } from '../reglas/madrid.ts';
import { crearPortal } from './puerta.ts';
import { crearCielo, crearCiudad } from './valencia.ts';
import { crearVistasElCairo, ocupadoPorVistasElCairo } from './elCairoLejos.ts';
import { barra, caja, juntar, mate, plano } from './formas.ts';

/** El dorado de los salientes (como las presas del 2D en El Cairo). */
const DORADO = 0xe8b060;
const HORIZONTE = 1400;
/** Lo que mide una hilada de bloques (m de alto, a lo largo de la cara) y un bloque (m de ancho): la textura cubre 8 × 8. */
const HILADA = 1.4;
const BLOQUE = 2;

/** La piedra de la pirámide: hiladas de bloques de caliza, cada uno de su tono, con las juntas oscuras y el desgaste. */
function texturaPiedra(base: [number, number, number], semilla = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  let s = semilla * 9301 + 49297;
  const azar = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const fila = 32;
  for (let f = 0; f < 8; f++) {
    // Cada hilada, un poco más clara o más oscura; los bloques, desplazados media pieza de una a otra.
    const desfase = (f % 2) * 16 + Math.floor(azar() * 8);
    for (let k = -1; k < 8; k++) {
      const x = k * 32 + desfase;
      const t = 0.86 + azar() * 0.2;
      ctx.fillStyle = `rgb(${Math.round(base[0] * t)},${Math.round(base[1] * t)},${Math.round(base[2] * t)})`;
      ctx.fillRect(x, f * fila, 32, fila);
      // El desgaste: alguna esquina rota, más oscura.
      if (azar() < 0.35) {
        ctx.fillStyle = 'rgba(70,50,30,0.18)';
        ctx.fillRect(x + azar() * 20, f * fila + azar() * 18, 8 + azar() * 10, 6 + azar() * 8);
      }
      ctx.fillStyle = 'rgba(60,40,20,0.55)';
      ctx.fillRect(x, f * fila, 2, fila);
    }
    // La junta de abajo de la hilada (y su sombra: cada hilada sobresale un poco de la de encima).
    ctx.fillStyle = 'rgba(50,34,18,0.6)';
    ctx.fillRect(0, f * fila + fila - 3, 256, 3);
    ctx.fillStyle = 'rgba(255,240,210,0.18)';
    ctx.fillRect(0, f * fila, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Las cuatro caras de una pirámide (truncada) de medio lado `abajo` y
 * `arriba`, de alto `alto`, en (x, z): cada cara un trapecio con la textura en
 * metros (u a lo largo de la cara, v a lo largo de la pendiente), sin estirar.
 */
function carasPiramide(x: number, z: number, abajo: number, arriba: number, alto: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const pendiente = Math.hypot(alto, abajo - arriba);
  const ancho = BLOQUE * 8;
  const altoTex = HILADA * 8;
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    // En el marco de la cara sur (z = −lado), girado a cada cara: (u, z) → (x, z).
    const p = (u: number, y: number, lado: number): [number, number, number] => [x + u * c - -lado * s, y, z + u * s + -lado * c];
    const bi = p(-abajo, 0, abajo);
    const bd = p(abajo, 0, abajo);
    const ad = p(arriba, alto, arriba);
    const ai = p(-arriba, alto, arriba);
    const uvs = { bi: [-abajo / ancho, 0], bd: [abajo / ancho, 0], ad: [arriba / ancho, pendiente / altoTex], ai: [-arriba / ancho, pendiente / altoTex] };
    // Hacia fuera (la cara sur mira a −z): bi, ad, bd y bi, ai, ad.
    for (const [v, w] of [[bi, uvs.bi], [ad, uvs.ad], [bd, uvs.bd], [bi, uvs.bi], [ai, uvs.ai], [ad, uvs.ad]] as const) {
      pos.push(...v);
      uv.push(...w);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** La Gran Pirámide: las caras de piedra, la cúspide (la losa, el pretil y el trípode) y las terrazas. */
function crearGranPiramide(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'gran-piramide';
  const piedra = new THREE.MeshStandardMaterial({ map: texturaPiedra([206, 168, 112], 3), roughness: 0.92 });
  // (Sin `juntar`, que quita las coordenadas de textura.)
  const caras = new THREE.Mesh(carasPiramide(0, 0, medioLadoPiramide(0), PIRAMIDE.arriba, PIRAMIDE.alto), piedra);
  caras.castShadow = caras.receiveShadow = true;
  const losas: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  // La cúspide: la losa (que vuela un poco por delante y por los lados) y el pretil bajo de piedra (menos por el sur).
  const C = CUSPIDE;
  const H = PIRAMIDE.alto;
  losas.push(caja(C.x0, C.x1, H - GROSOR_CUSPIDE, H, C.z0, C.z1));
  cantos.push(caja(C.x0, C.x0 + 0.5, H, H + 1, C.z0, C.z1), caja(C.x1 - 0.5, C.x1, H, H + 1, C.z0, C.z1), caja(C.x0, C.x1, H, H + 1, C.z1 - 0.5, C.z1));
  // Las terrazas: una losa delante de la cara, con su canto.
  for (const t of TERRAZAS) {
    const h = t.y - SUELO_EL_CAIRO;
    const r = t.rect;
    losas.push(caja(r.x0, r.x1, h - GROSOR_TERRAZA, h, r.z0, r.z1 + 0.6));
    cantos.push(caja(r.x0, r.x1, h - 0.9, h - 0.7, r.z0 - 0.1, r.z0 + 0.1));
  }
  // El trípode de hierro de la cúspide (marca la altura que tenía la punta).
  const tripode: THREE.BufferGeometry[] = [];
  const tx = -7;
  const tz = 7;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    tripode.push(barra([tx + Math.cos(a) * 2.5, H, tz + Math.sin(a) * 2.5], [tx, H + 9.5, tz], 0.08));
  }
  tripode.push(barra([tx, H, tz], [tx, H + 10, tz], 0.05));
  grupo.add(caras, new THREE.Mesh(juntar(losas), mate(0xd8bc88)), new THREE.Mesh(juntar(cantos), mate(0xb8945e)), new THREE.Mesh(juntar(tripode), mate(0x4a4644, { metalness: 0.6, roughness: 0.5 })));
  for (const m of grupo.children) m.castShadow = true;
  return grupo;
}

/** Las otras pirámides de Guiza (de adorno, fuera de donde se anda): Kefrén con su revestimiento arriba, Micerino y las tres de las reinas. */
function crearOtrasPiramides(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'otras-piramides';
  const piedra = new THREE.MeshStandardMaterial({ map: texturaPiedra([196, 156, 104], 7), roughness: 0.92 });
  const revestimiento: THREE.BufferGeometry[] = [];
  const cuerpos: THREE.BufferGeometry[] = [];
  /** Una pirámide entera (con punta) de medio lado `l` y alto `h`; `liso`: lo de arriba que conserva el revestimiento liso. */
  const piramide = (x: number, z: number, l: number, h: number, liso = 0) => {
    const corte = h * (1 - liso);
    const lCorte = l * liso;
    cuerpos.push(carasPiramide(x, z, l, lCorte, corte));
    if (liso > 0) revestimiento.push(new THREE.ConeGeometry(lCorte * Math.SQRT2, h - corte, 4, 1).rotateY(Math.PI / 4).translate(x, corte + (h - corte) / 2, z));
  };
  // Kefrén, al suroeste (+x, −z), casi tan alta (parece más: está en un sitio más alto) y Micerino, más lejos y pequeña.
  piramide(480, -420, 180, 210, 0.2);
  piramide(820, -820, 90, 110);
  // Las de las reinas, pequeñas, al este (−x).
  for (const z of [-110, -40, 30]) piramide(-300, z, 22, 28);
  grupo.add(new THREE.Mesh(mergeGeometries(cuerpos), piedra), new THREE.Mesh(juntar(revestimiento), mate(0xe8dcc0)));
  for (const m of grupo.children) m.castShadow = true;
  return grupo;
}

/**
 * La Esfinge (de diseño propio, con las proporciones de la de verdad): el
 * cuerpo de león tumbado con la grupa redonda, las patas delanteras
 * estiradas (al este, −x), el pecho en cuña, la cabeza pequeña con su cara
 * (le falta la nariz, como a la de verdad) y el tocado (nemes) que se ensancha
 * a los lados y cae en dos bandas sobre el pecho; y la estela entre las patas.
 */
function crearEsfinge(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'esfinge';
  const E = ESFINGE;
  const cz = (E.z0 + E.z1) / 2;
  const largo = E.x1 - E.x0;
  const roca: THREE.BufferGeometry[] = [];
  const tocado: THREE.BufferGeometry[] = [];
  const oscuro: THREE.BufferGeometry[] = [];
  // El lomo (una cápsula de 3 × 2: queda de unos 50 × 12 × 18 m), la grupa redonda detrás y el zócalo de roca.
  roca.push(new THREE.CapsuleGeometry(1, 1, 6, 12).rotateZ(Math.PI / 2).scale(largo * 0.24, E.alto * 0.5, (E.z1 - E.z0) * 0.5).translate(E.x0 + largo * 0.58, E.alto * 0.5 - 0.5, cz));
  roca.push(new THREE.SphereGeometry(1, 14, 10).scale(10, 9, 9).translate(E.x1 - 8, 5, cz));
  roca.push(caja(E.x0 + largo * 0.15, E.x1, 0, 3.5, E.z0, E.z1));
  // Las patas delanteras, estiradas hacia el este (las de reglas/elCairo.ts: PATAS_ESFINGE), con la punta más baja.
  for (const p of PATAS_ESFINGE) {
    roca.push(caja(p.x0 + 3, p.x1, 0, p.alto, p.z0, p.z1));
    roca.push(caja(p.x0, p.x0 + 3, 0, p.alto - 1, p.z0, p.z1));
  }
  // El pecho, en cuña (más ancho abajo), que sube del arranque de las patas al cuello.
  const hx = E.x0 + 3;
  roca.push(new THREE.CylinderGeometry(3.2, 5.4, 9, 4).rotateY(Math.PI / 4).scale(1, 1, 1.3).translate(hx + 2.5, 7.5, cz));
  // La cabeza: la cara (más estrecha), el cuello por detrás y la barbilla.
  const y0 = 12;
  roca.push(caja(hx - 2.6, hx + 2.6, y0, y0 + 6.5, cz - 2.6, cz + 2.6));
  roca.push(caja(hx - 3.1, hx - 2.6, y0 + 0.4, y0 + 1.6, cz - 1.4, cz + 1.4));
  // La cara: los ojos y las cejas, la boca; y donde estaba la nariz, una marca.
  for (const s of [-1, 1]) {
    oscuro.push(caja(hx - 2.75, hx - 2.55, y0 + 3.9, y0 + 4.5, cz + s * 1.3 - 0.6, cz + s * 1.3 + 0.6));
    oscuro.push(caja(hx - 2.75, hx - 2.55, y0 + 4.9, y0 + 5.2, cz + s * 1.3 - 0.8, cz + s * 1.3 + 0.8));
  }
  oscuro.push(caja(hx - 2.75, hx - 2.55, y0 + 1.6, y0 + 1.9, cz - 0.9, cz + 0.9), caja(hx - 2.8, hx - 2.55, y0 + 2.6, y0 + 3.6, cz - 0.4, cz + 0.4));
  // El nemes: la tela que cubre la cabeza y se ensancha a los lados (un tronco de pirámide), las dos bandas que caen sobre el pecho y la coleta de atrás.
  tocado.push(new THREE.CylinderGeometry(3.4, 5.2, 7.5, 4).rotateY(Math.PI / 4).scale(1, 1, 1.25).translate(hx + 1.2, y0 + 3.5, cz));
  tocado.push(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(3.1, 1.8, 3.5).translate(hx + 0.6, y0 + 7.2, cz));
  for (const s of [-1, 1]) tocado.push(caja(hx - 2.2, hx - 1, y0 - 4.5, y0 + 1, cz + s * 3.2 - 0.9, cz + s * 3.2 + 0.9));
  tocado.push(caja(hx + 3.5, hx + 5.5, y0 - 3, y0 + 3, cz - 1.2, cz + 1.2));
  // La estela de piedra entre las patas.
  roca.push(caja(ESTELA_ESFINGE.x0, ESTELA_ESFINGE.x1, 0, ESTELA_ESFINGE.alto, ESTELA_ESFINGE.z0, ESTELA_ESFINGE.z1));
  const piedra = new THREE.Mesh(juntar(roca), mate(0xcfa66e, { flatShading: true }));
  // El nemes, con sus franjas desgastadas (algo más claro) y lo oscuro de la cara.
  const tela = new THREE.Mesh(juntar(tocado), mate(0xd9b885, { flatShading: true }));
  const cara = new THREE.Mesh(juntar(oscuro), mate(0x6a4e30));
  // El foso donde está (excavado en la roca), más oscuro.
  const foso = new THREE.Mesh(plano(E.x0 - 26, E.x1 + 8, E.z0 - 10, E.z1 + 10, 0.04), mate(0xb48a58));
  grupo.add(piedra, tela, cara, foso);
  piedra.castShadow = tela.castShadow = true;
  return grupo;
}

/** Los salientes de la subida: bloques de caliza con el canto dorado. */
function crearSalientes(t: Piramide, seCaen: ReadonlySet<number>): THREE.Group {
  const grupo = new THREE.Group();
  const cuerpos: THREE.BufferGeometry[] = [];
  const chapas: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const [i, v] of t.salientes.entries()) {
    if (seCaen.has(i)) continue; // los que se caen los dibuja bloques.ts (decisión 141)
    const h = v.y - SUELO_EL_CAIRO;
    const zc = zCaraSalientePiramide(v);
    const x0 = v.u - v.ancho / 2;
    const x1 = v.u + v.ancho / 2;
    const z0 = zc - v.fondo;
    // Hasta dentro de la cara (que por debajo está más afuera): que no quede hueco por detrás.
    cuerpos.push(caja(x0, x1, h - v.grosor, h - 0.05, z0, zc + 0.6));
    chapas.push(caja(x0, x1, h - 0.05, h, z0 + 0.12, zc + 0.6));
    cantos.push(caja(x0, x1, h - 0.16, h, z0, z0 + 0.12));
  }
  const pintar = (piezas: THREE.BufferGeometry[], m: THREE.Material) => {
    const malla = new THREE.Mesh(juntar(piezas), m);
    malla.castShadow = malla.receiveShadow = true;
    return malla;
  };
  // Que se distingan de la cara (del mismo color arena): la cara de arriba, clara; el cuerpo, oscuro; el canto, dorado y vivo.
  grupo.add(pintar(cuerpos, mate(0x7e5c38)), pintar(chapas, mate(0xf4e6c4)), pintar(cantos, mate(DORADO, { emissive: 0x7a4a10 })));
  return grupo;
}

/** El suelo: la meseta de roca y arena alrededor de las pirámides, y el desierto hasta el horizonte con sus dunas. */
function crearSuelo(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'suelo-el-cairo';
  const H = HORIZONTE;
  const B = BORDES_EL_CAIRO;
  const meseta = new THREE.Mesh(plano(B.x0 - 40, B.x1 + 40, B.z0 - 40, B.z1 + 40, 0), mate(0xcfa86e, { roughness: 1 }));
  meseta.receiveShadow = true;
  const desierto = new THREE.Mesh(plano(-H, H, -H, H, -0.05), mate(0xdcb77c, { roughness: 1 }));
  // Las dunas: al oeste (+x) y al sur, lomas bajas de arena.
  const dunas: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 26; k++) {
    const a = -1.2 + (k / 25) * 2.6;
    const r = 900 + ((k * 137) % 300);
    const x = Math.cos(a) * r;
    const z = -Math.sin(a) * r * 0.9 - 200;
    if (x < 300) continue;
    dunas.push(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(70 + (k % 4) * 25, 14 + (k % 3) * 8, 40 + (k % 5) * 12).rotateY(a).translate(x, -1, z));
  }
  grupo.add(meseta, desierto, new THREE.Mesh(juntar(dunas), mate(0xe2bd80, { flatShading: true })));
  return grupo;
}

/** Junto al Portal de llegada: palmeras y los puestos de los vendedores (toldos de colores, alfombras y vasijas). Chocan: dónde están viene de las reglas (decisión 083). */
function crearPuestos(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'puestos-el-cairo';
  const troncos: THREE.BufferGeometry[] = [];
  const hojas: THREE.BufferGeometry[] = [];
  PALMERAS_EL_CAIRO.forEach(([x, z], i) => {
    const inclina = ((i % 3) - 1) * 0.8;
    const alto = 11 + (i % 3) * 2;
    troncos.push(barra([x, 0, z], [x + inclina, alto, z], 0.32));
    // Las hojas: palas largas que salen de la copa y caen.
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + i;
      hojas.push(new THREE.ConeGeometry(0.9, 6, 3).rotateX(Math.PI / 2).scale(1, 0.25, 1).translate(0, 0, 3).rotateX(0.45).rotateY(a).translate(x + inclina, alto, z));
    }
  });
  // Los puestos: postes, toldo de rayas y una mesa con vasijas y alfombras colgadas.
  const postes: THREE.BufferGeometry[] = [];
  const toldos: THREE.BufferGeometry[][] = [[], [], []];
  const barro: THREE.BufferGeometry[] = [];
  const alfombras: THREE.BufferGeometry[][] = [[], []];
  PUESTOS_EL_CAIRO.forEach(([x, z], i) => {
    for (const [dx, dz] of [[-2.5, -2], [2.5, -2], [-2.5, 2], [2.5, 2]] as const) postes.push(barra([x! + dx, 0, z! + dz], [x! + dx, 3, z! + dz], 0.06));
    toldos[i % 3]!.push(new THREE.CylinderGeometry(3.8, 3.8, 0.2, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.75).translate(x!, 3.1, z!));
    postes.push(caja(x! - 2, x! + 2, 0.8, 0.95, z! - 1.4, z! + 1.4));
    for (let k = 0; k < 4; k++) barro.push(new THREE.SphereGeometry(0.28, 8, 6).scale(1, 1.4, 1).translate(x! - 1.4 + k * 0.9, 1.3, z!));
    alfombras[i % 2]!.push(caja(x! - 2, x! + 2, 0.6, 2.8, z! + 2.05, z! + 2.1));
  });
  grupo.add(
    new THREE.Mesh(juntar(troncos), mate(0x8a6a44)),
    new THREE.Mesh(juntar(hojas), mate(0x4f7a36, { flatShading: true, side: THREE.DoubleSide })),
    new THREE.Mesh(juntar(postes), mate(0x6a4c2e)),
    new THREE.Mesh(juntar(toldos[0]!), mate(0xc8342c)),
    new THREE.Mesh(juntar(toldos[1]!), mate(0xe8c84a)),
    new THREE.Mesh(juntar(toldos[2]!), mate(0x2a78b8)),
    new THREE.Mesh(juntar(barro), mate(0xb0623a)),
    new THREE.Mesh(juntar(alfombras[0]!), mate(0x8a1c2c)),
    new THREE.Mesh(juntar(alfombras[1]!), mate(0x1c4a8a)),
  );
  for (const m of grupo.children) m.castShadow = true;
  return grupo;
}

/** ¿Se puede poner una casa con el centro en (x, z)? Lejos de la meseta (al este, −x, y al norte, Guiza y El Cairo), fuera de las vistas y a menos de 1,3 km. */
function libreParaCasas(x: number, z: number): boolean {
  if (x > -380 && z < 380) return false;
  return Math.hypot(x, z) < 1300 && !ocupadoPorVistasElCairo(x, z);
}

export interface EscenarioElCairo {
  grupo: THREE.Group;
  /** `llegada`: el Portal del desierto; `tokio`: el de la cúspide. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, tokio: FaseApertura): void;
}

/** `seCaen`: los puestos de los salientes que se caen (no se dibujan aquí, decisión 141). */
export function crearElCairo(t: Piramide, seCaen: ReadonlySet<number>): EscenarioElCairo {
  const grupo = new THREE.Group();
  grupo.name = 'el-cairo';
  // En su sitio del mundo: lejos de todo y con el suelo a 1560 m (decisión 097).
  grupo.position.set(CENTRO_EL_CAIRO.x, SUELO_EL_CAIRO, CENTRO_EL_CAIRO.z);
  // El cielo de la calima: azul pálido y polvoriento arriba, dorado en el horizonte.
  const cielo = crearCielo(0x9fb2bc, 0xf2d6a4);
  // Guiza y El Cairo: casas de ladrillo y adobe de tonos arena, con la azotea plana.
  const ciudad = crearCiudad({
    semilla: 7909,
    cuantos: 900,
    colores: [0xd9c4a0, 0xc9a77c, 0xe6d8bc, 0xb8946a, 0xa98a6a, 0xd2b48c],
    plantas: [3, 9],
    extension: 1300,
    libre: libreParaCasas,
  });
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo, con su anillo en PORTAL_LLEGADA_EL_CAIRO.
  // Las marcas: de València a El Cairo, encendidas.
  const llegada = crearPortal(7);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_EL_CAIRO.x, 0, PORTAL_LLEGADA_EL_CAIRO.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia Tokio, en la cúspide: sin girar, con su azotea de Madrid a esa altura.
  const tokio = crearPortal(7);
  tokio.grupo.position.set(PORTAL_TOKIO.x - PORTAL.x, PIRAMIDE.alto - TORRES.alto, PORTAL_TOKIO.z - PORTAL.z);
  grupo.add(cielo, crearSuelo(), crearGranPiramide(), crearOtrasPiramides(), crearEsfinge(), crearPuestos(), crearSalientes(t, seCaen), crearVistasElCairo(), ciudad, giro, tokio.grupo);
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseTokio) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      llegada.animar(tiempo, faseLlegada);
      tokio.animar(tiempo, faseTokio);
    },
  };
}
