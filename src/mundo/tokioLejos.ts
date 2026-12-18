/*
 * Las VISTAS DE TOKIO desde la pagoda (decisión 128). Solo se ven: no se pisan
 * ni chocan. Por código, de diseño propio e inspirado en los sitios de
 * verdad, puestos donde se ven bien mirando a la pagoda (el norte, +z; el
 * este, −x, a la derecha), mucho más cerca de lo que están.
 *
 * - Al fondo, el MONTE FUJI, con su nieve, sobre la bruma rosa (en el 2D, «el
 *   Monte Fuji y los cerezos en flor»).
 * - A la derecha, al otro lado del río, la TOKYO SKYTREE, finísima.
 * - A la izquierda, la TORRE DE TOKIO, naranja y blanca.
 * - Al este, el RÍO SUMIDA, con su puente rojo (el Azuma), barcos de paseo y
 *   los cerezos de la orilla; al otro lado, el edificio de la LLAMA DORADA, y
 *   a este lado, en su jardín, el GRAN BUDA de bronce.
 * - A la izquierda, cerca, el CASTILLO del Palacio Imperial, en su foso; y
 *   detrás, los rascacielos de SHINJUKU: las torres gemelas y la del capullo.
 * - A la derecha, la CÚPULA del estadio y la NORIA, que gira.
 * - Detrás del templo pasa el TREN BALA, por su viaducto, cada medio minuto.
 * - Al sur (a la espalda, al subir), la BAHÍA y el PUENTE DEL ARCOÍRIS.
 *
 * Todo lo que no se mueve va en UNA llamada de dibujo, con el color en los
 * vértices (`fundir`).
 *
 * Marco de Tokio: y = 0 el suelo (1710 m), la pagoda en el origen.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { barra, caja, cupula, encimaDe, juntar, mate, plano } from './formas.ts';

/** Dónde está cada cosa (marco de Tokio). Todo a menos de 1000 m de donde se anda: la cámara no ve más lejos. */
export const FUJI = { x: 350, z: 620, radio: 330, alto: 190 } as const;
export const SKYTREE = { x: -270, z: 470, alto: 290 } as const;
export const TORRE_TOKIO = { x: 165, z: 400, alto: 165, medio: 24 } as const;
/** El río: su orilla de este lado (x) y su ancho; y el puente rojo (z). */
export const SUMIDA = { x: -230, ancho: 80, puente: 40 } as const;
/** El castillo (medio lado del foso), Shinjuku, la cúpula, la noria, el de la llama, el Buda, el viaducto (z) y la bahía (hasta qué z y dónde está el puente). */
export const CASTILLO = { x: 245, z: 285, foso: 76 } as const;
export const SHINJUKU = { x: 430, z: 330 } as const;
export const CUPULA = { x: -140, z: 325, radio: 44 } as const;
export const NORIA = { x: -62, z: 290, radio: 30 } as const;
export const LLAMA = { x: -352, z: -20 } as const;
export const BUDA = { x: -188, z: 70 } as const;
export const VIADUCTO = { z: 178, alto: 10, medio: 5 } as const;
export const BAHIA = { z: -430, puente: -530, x0: -170, x1: 250, alto: 30, torres: [-60, 140] } as const;

export function ocupadoPorVistasTokio(x: number, z: number): boolean {
  if (x < SUMIDA.x + 22 && x > SUMIDA.x - SUMIDA.ancho - 22) return true;
  if (Math.hypot(x - FUJI.x, z - FUJI.z) < FUJI.radio * 0.8) return true;
  if (Math.hypot(x - SKYTREE.x, z - SKYTREE.z) < 34) return true;
  if (Math.hypot(x - TORRE_TOKIO.x, z - TORRE_TOKIO.z) < 46) return true;
  const cerca = (s: { x: number; z: number }, r: number) => Math.hypot(x - s.x, z - s.z) < r;
  if (Math.max(Math.abs(x - CASTILLO.x), Math.abs(z - CASTILLO.z)) < CASTILLO.foso + 26) return true;
  if (cerca(SHINJUKU, 75) || cerca(CUPULA, CUPULA.radio + 28) || cerca(NORIA, 48) || cerca(LLAMA, 48) || cerca(BUDA, 45)) return true;
  if (z < BAHIA.z + 24 || Math.abs(z - VIADUCTO.z) < VIADUCTO.medio + 22) return true;
  return Math.abs(z - SUMIDA.puente) < 14 && x < SUMIDA.x + 60 && x > SUMIDA.x - SUMIDA.ancho - 60;
}

/** El Fuji: un cono de laderas curvas (cada vez más empinadas), con la nieve arriba, que baja por los surcos. */
function crearFuji(): THREE.Mesh {
  const F = FUJI;
  const lados = 48;
  const pisos = 14;
  const pos: number[] = [];
  const col: number[] = [];
  const nieve = new THREE.Color(0xfff4f4);
  const roca = new THREE.Color(0x8f86ac);
  const falda = new THREE.Color(0xb49cb8);
  const punto = (i: number, j: number): [number, number, number, THREE.Color] => {
    const a = (i / lados) * Math.PI * 2;
    const q = j / pisos;
    const surco = 1 + 0.025 * Math.sin(a * 11) + 0.02 * Math.sin(a * 23 + 1);
    const r = (18 + (F.radio - 18) * (1 - q) ** 1.45) * surco;
    // El borde de la nieve, en dientes.
    const limite = 0.62 + 0.07 * Math.sin(a * 11 + 0.6) + 0.04 * Math.sin(a * 29);
    const c = q > limite ? nieve : falda.clone().lerp(roca, Math.min(q / 0.6, 1));
    return [F.x + Math.cos(a) * r, F.alto * q, F.z + Math.sin(a) * r, c];
  };
  for (let i = 0; i < lados; i++) {
    for (let j = 0; j < pisos; j++) {
      const [a, b, c, d] = [punto(i, j), punto(i + 1, j), punto(i, j + 1), punto(i + 1, j + 1)];
      for (const p of [a, c, b, b, c, d]) {
        pos.push(p[0], p[1], p[2]);
        col.push(p[3].r, p[3].g, p[3].b);
      }
    }
    // La cumbre, llana.
    const [c, d] = [punto(i, pisos), punto(i + 1, pisos)];
    pos.push(F.x, F.alto - 3, F.z, d[0], d[1], d[2], c[0], c[1], c[2]);
    for (let k = 0; k < 3; k++) col.push(nieve.r, nieve.g, nieve.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
}

/** La Skytree: un tubo de celosía que se afina (triángulo abajo, redondo arriba), con sus dos miradores y la antena. */
function crearSkytree(): THREE.Mesh[] {
  const { x, z, alto } = SKYTREE;
  const blanco: THREE.BufferGeometry[] = [];
  const oscuro: THREE.BufferGeometry[] = [];
  const R = (y: number) => 13 - 9 * Math.min(y / (alto * 0.72), 1) ** 0.7;
  const nivel = 13;
  const hasta = alto * 0.72;
  const pie = (k: number, y: number): [number, number, number] => {
    const a = (k / 9) * Math.PI * 2;
    return [x + Math.cos(a) * R(y), y, z + Math.sin(a) * R(y)];
  };
  for (let y = 0; y < hasta - 1; y += nivel) {
    const y1 = Math.min(y + nivel, hasta);
    for (let k = 0; k < 9; k++) {
      blanco.push(barra(pie(k, y), pie(k, y1), 0.45), barra(pie(k, y), pie(k + 1, y1), 0.3), barra(pie(k + 1, y), pie(k, y1), 0.3));
    }
  }
  blanco.push(new THREE.CylinderGeometry(2.6, 4.5, hasta, 12).translate(x, hasta / 2, z));
  // Los dos miradores (la copa, más ancha arriba) y la antena.
  for (const [y, r, h] of [[alto * 0.55, 9.5, 10], [alto * 0.7, 7, 9]] as const) {
    blanco.push(new THREE.CylinderGeometry(r, r * 0.62, h, 24).translate(x, y, z));
    oscuro.push(new THREE.CylinderGeometry(r + 0.08, r * 0.86, h * 0.36, 24).translate(x, y + h * 0.2, z));
  }
  blanco.push(new THREE.CylinderGeometry(1.5, 2.4, alto * 0.12, 10).translate(x, alto * 0.78, z), new THREE.CylinderGeometry(0.4, 1, alto * 0.18, 8).translate(x, alto * 0.92, z));
  return [new THREE.Mesh(juntar(blanco), mate(0xe4e8f2)), new THREE.Mesh(juntar(oscuro), mate(0x5a6c94, { roughness: 0.4 }))];
}

/** La Torre de Tokio: cuatro patas curvas de celosía, a franjas naranjas y blancas, el mirador grande y el pequeño. */
function crearTorreTokio(): THREE.Mesh[] {
  const { x, z, alto, medio } = TORRE_TOKIO;
  const naranja: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  const M = (y: number) => 1.1 + (medio - 1.1) * (1 - Math.min(y / (alto * 0.8), 1)) ** 2.1;
  const tramos = 12;
  const tope = alto * 0.8;
  for (let i = 0; i < tramos; i++) {
    const y0 = (tope * i) / tramos;
    const y1 = (tope * (i + 1)) / tramos;
    const en = i === 4 || i === 7 || i >= 10 ? blanco : naranja;
    const esquina = (k: number, y: number): [number, number, number] => {
      const s = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k % 4]!;
      return [x + s[0]! * M(y), y, z + s[1]! * M(y)];
    };
    for (let k = 0; k < 4; k++) {
      en.push(barra(esquina(k, y0), esquina(k, y1), 0.9 - i * 0.04));
      en.push(barra(esquina(k, y1), esquina(k + 1, y1), 0.4));
      if (i > 0) en.push(barra(esquina(k, y0), esquina(k + 1, y1), 0.35), barra(esquina(k + 1, y0), esquina(k, y1), 0.35));
    }
  }
  const mirador = alto * 0.43;
  blanco.push(caja(x - 9, x + 9, mirador, mirador + 7, z - 9, z + 9), caja(x - 3.5, x + 3.5, alto * 0.7, alto * 0.7 + 4.5, z - 3.5, z + 3.5));
  naranja.push(new THREE.CylinderGeometry(0.4, 1, alto * 0.2, 6).translate(x, alto * 0.9, z));
  return [new THREE.Mesh(juntar(naranja), mate(0xf0602c)), new THREE.Mesh(juntar(blanco), mate(0xf6f0ee))];
}

/** El río Sumida, su puente rojo, los barcos de paseo (yakatabune) y la fila de cerezos de la orilla. */
function crearSumida(): THREE.Mesh[] {
  const S = SUMIDA;
  const x0 = S.x - S.ancho;
  const orilla = new THREE.Mesh(juntar([caja(S.x, S.x + 2, 0, 2, BAHIA.z, 1000), caja(x0 - 2, x0, 0, 2, BAHIA.z, 1000)]), mate(0xb8aeb4));
  const rojo: THREE.BufferGeometry[] = [];
  const z = S.puente;
  rojo.push(caja(x0 - 14, S.x + 14, 4.4, 5.6, z - 6, z + 6));
  for (const lado of [-1, 1]) {
    rojo.push(caja(x0 - 14, S.x + 14, 5.6, 6.8, z + lado * 5.7 - 0.2, z + lado * 5.7 + 0.2));
    // Tres arcos por debajo.
    for (let k = 0; k < 3; k++) {
      const cx = x0 + (S.ancho * (k + 0.5)) / 3;
      rojo.push(new THREE.TorusGeometry(12.6, 0.6, 5, 14, Math.PI).scale(1, 0.34, 1).translate(cx, 0.3, z + lado * 5));
    }
  }
  const puente = new THREE.Mesh(juntar(rojo), mate(0xc8342c));
  const cascos: THREE.BufferGeometry[] = [];
  const techos: THREE.BufferGeometry[] = [];
  for (const [bx, bz] of [[S.x - 24, -90], [S.x - 52, 120], [S.x - 30, 230], [S.x - 60, -210], [60, -480], [-120, -610], [190, -640]] as const) {
    cascos.push(caja(bx - 2.6, bx + 2.6, 0.2, 1.6, bz - 11, bz + 11), caja(bx - 2, bx + 2, 1.6, 3.2, bz - 8, bz + 7));
    techos.push(caja(bx - 2.5, bx + 2.5, 3.2, 3.7, bz - 8.6, bz + 7.6));
  }
  const copas: THREE.BufferGeometry[] = [];
  for (let k = -16; k < 17; k++) {
    const cz = k * 26 + ((k * 37) % 9);
    if (Math.abs(cz - S.puente) < 14) continue;
    copas.push(new THREE.IcosahedronGeometry(5 + (Math.abs(k) % 3), 1).scale(1, 0.75, 1.2).translate(S.x + 9, 6.5, cz));
  }
  return [orilla, puente, new THREE.Mesh(juntar(cascos), mate(0x8a3a30)), new THREE.Mesh(juntar(techos), mate(0x4a4650)), new THREE.Mesh(juntar(copas), mate(0xf4b0c6, { flatShading: true }))];
}

/** Un tronco de pirámide de base cuadrada: de medio lado `a` (abajo) a `b` (arriba), de y0 a y1. */
function tronco(x: number, z: number, a: number, b: number, y0: number, y1: number, estirar = 1): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(b * Math.SQRT2, a * Math.SQRT2, y1 - y0, 4, 1).rotateY(Math.PI / 4).scale(estirar, 1, 1).translate(x, (y0 + y1) / 2, z).toNonIndexed();
}

/** Lo que se agranda el castillo, y lo alta que es su colina (m): que asome por encima de la barandilla de la terraza. */
const AGRANDA_CASTILLO = 1.45;
const COLINA = { alto: 30, abajo: 71, arriba: 54 } as const;

/** El castillo del Palacio Imperial: el foso con su colina verde, la muralla de piedra, los pinos y la torre blanca de cinco tejados. */
function crearCastillo(): THREE.Mesh[] {
  const { x, z } = CASTILLO;
  const piedra: THREE.BufferGeometry[] = [tronco(x, z, 48, 45, 0, 6), tronco(x, z, 23, 20, 6, 20, 1.15)];
  const hierba = [caja(x - 44.5, x + 44.5, 6, 6.2, z - 44.5, z + 44.5)];
  const blanco: THREE.BufferGeometry[] = [];
  const teja: THREE.BufferGeometry[] = [];
  const oro: THREE.BufferGeometry[] = [];
  const oscuro: THREE.BufferGeometry[] = [];
  let y = 20;
  [17.5, 14.5, 11.5, 8.8, 6.2].forEach((w, i) => {
    const alto = 7 - i * 0.35;
    blanco.push(caja(x - w * 1.15, x + w * 1.15, y, y + alto, z - w, z + w));
    // Las ventanas, en tira, por las cuatro caras.
    oscuro.push(caja(x - w * 0.95, x + w * 0.95, y + alto * 0.42, y + alto * 0.66, z - w - 0.12, z + w + 0.12), caja(x - w * 1.15 - 0.12, x + w * 1.15 + 0.12, y + alto * 0.42, y + alto * 0.66, z - w * 0.8, z + w * 0.8));
    teja.push(tronco(x, z, w + 3.2, w * 0.82, y + alto, y + alto + 3, 1.13));
    // El frontón triangular de cada lado (chidori-hafu).
    if (i < 4) for (const s of [-1, 1]) teja.push(new THREE.CylinderGeometry(w * 0.42, w * 0.42, 1.4, 3).rotateX(Math.PI / 2).translate(x, y + alto + 1.6, z + s * (w + 1.6)));
    y += alto + 2.2;
  });
  teja.push(tronco(x, z, 7.2, 0.9, y + 0.6, y + 5.6, 1.4));
  for (const s of [-1, 1]) oro.push(new THREE.ConeGeometry(0.7, 3.2, 6).rotateZ(s * -0.5).translate(x + s * 2.6, y + 6.2, z));
  // Las torretas de las esquinas, en la muralla.
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1]] as const) {
    const [cx, cz] = [x + sx * 38, z + sz * 38];
    blanco.push(caja(cx - 6, cx + 6, 6, 13, cz - 5, cz + 5), caja(cx - 4, cx + 4, 14.5, 19, cz - 3.2, cz + 3.2));
    teja.push(tronco(cx, cz, 7.4, 4.4, 13, 15.4, 1.1), tronco(cx, cz, 5.4, 0.5, 19, 22.4, 1.2));
  }
  const pinos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 34; i++) {
    const a = i * 2.399;
    const r = 30 + (i % 4) * 4.4;
    const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
    if (Math.abs(px - x) < 24 && Math.abs(pz - z) < 24) continue;
    pinos.push(new THREE.IcosahedronGeometry(3.2, 0).scale(1.3, 0.6, 1.3).translate(px, 12, pz), new THREE.IcosahedronGeometry(2.4, 0).scale(1.2, 0.6, 1.2).translate(px + 1.4, 14.6, pz));
    piedra.push(new THREE.CylinderGeometry(0.4, 0.6, 6, 5).translate(px, 9, pz));
  }
  // Más grande y en lo alto de su colina, con cerezos por las laderas.
  for (const lista of [piedra, hierba, blanco, teja, oro, oscuro, pinos])
    for (const g of lista) {
      const s = lista === hierba ? 1 : AGRANDA_CASTILLO * 0.75;
      g.translate(-x, 0, -z).scale(s, lista === hierba ? 1 : AGRANDA_CASTILLO, s).translate(x, COLINA.alto - (lista === hierba ? 0 : 3), z);
    }
  const ladera = tronco(x, z, COLINA.abajo, COLINA.arriba, 0, COLINA.alto);
  const cerezos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 76; i++) {
    // Repartidos por las cuatro laderas: `u` a lo largo de cada una y `q` hacia arriba.
    const u = ((i * 0.7549) % 1) * 2 - 1;
    const q = ((i * 0.5698) % 1) * 0.85;
    const m = COLINA.abajo + (COLINA.arriba - COLINA.abajo) * q;
    const [dx, dz] = ([[u * m, -m], [m, u * m], [u * m, m], [-m, u * m]] as const)[i % 4]!;
    cerezos.push(new THREE.IcosahedronGeometry(3.4 + (i % 3), 0).scale(1, 0.8, 1).translate(x + dx, COLINA.alto * q + 2.4, z + dz));
  }
  return [new THREE.Mesh(ladera, mate(0x8ea46a)), new THREE.Mesh(juntar(cerezos), mate(0xf6b4c8)), new THREE.Mesh(juntar(piedra), mate(0x9c9490)), new THREE.Mesh(juntar(hierba), mate(0x94a86e)), new THREE.Mesh(juntar(blanco), mate(0xfaf4ee)), new THREE.Mesh(juntar(teja), mate(0x56707a)), new THREE.Mesh(juntar(oro), mate(0xe8b840)), new THREE.Mesh(juntar(oscuro), mate(0x3c3a44)), new THREE.Mesh(juntar(pinos), mate(0x4f7a4c))];
}

/** Shinjuku: el ayuntamiento (dos torres gemelas sobre un mismo cuerpo), la torre del capullo con su red blanca y otras dos más lisas. */
function crearShinjuku(): THREE.Mesh[] {
  const { x, z } = SHINJUKU;
  const gris: THREE.BufferGeometry[] = [caja(x - 34, x + 34, 0, 92, z - 14, z + 14)];
  const cristal: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const cx = x + s * 23;
    gris.push(caja(cx - 11, cx + 11, 92, 150, z - 12, z + 12), new THREE.BoxGeometry(16, 20, 16).rotateY(Math.PI / 4).translate(cx, 160, z), new THREE.CylinderGeometry(0.5, 0.8, 18, 6).translate(cx, 178, z));
  }
  for (let y = 8; y < 146; y += 9) {
    if (y < 88) cristal.push(caja(x - 34.3, x + 34.3, y, y + 4.2, z - 14.3, z + 14.3));
    else for (const s of [-1, 1]) cristal.push(caja(x + s * 23 - 11.3, x + s * 23 + 11.3, y, y + 4.2, z - 12.3, z + 12.3));
  }
  // El capullo: una curva de revolución y, por encima, las cintas blancas cruzadas.
  const [cx, cz] = [x - 62, z + 10];
  const alto = 158;
  const r = (q: number) => 19 * Math.sin(Math.PI * (0.24 + 0.74 * q)) ** 0.75;
  const azul = [new THREE.LatheGeometry(Array.from({ length: 19 }, (_, i) => new THREE.Vector2(Math.max(r(i / 18), 0.2), (alto * i) / 18)), 20).translate(cx, 0, cz)];
  const blanco: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 8; k++)
    for (const s of [-1, 1])
      for (let i = 0; i < 12; i++) {
        const p = (j: number): [number, number, number] => {
          const q = j / 12;
          const a = (k / 8) * Math.PI * 2 + s * q * 2.6;
          return [cx + Math.cos(a) * (r(q) + 0.2), alto * q, cz + Math.sin(a) * (r(q) + 0.2)];
        };
        blanco.push(barra(p(i), p(i + 1), 0.75));
      }
  gris.push(caja(x + 46, x + 68, 0, 122, z + 8, z + 30));
  for (let y = 6; y < 118; y += 8) cristal.push(caja(x + 45.7, x + 68.3, y, y + 3.6, z + 7.7, z + 30.3));
  return [new THREE.Mesh(juntar(gris), mate(0xcfc8ce)), new THREE.Mesh(juntar(cristal), mate(0x8494b4)), new THREE.Mesh(juntar(azul), mate(0x5f7cae)), new THREE.Mesh(juntar(blanco), mate(0xf6f4f8))];
}

/** La cúpula blanca del estadio, con sus nervios. */
function crearCupula(): THREE.Mesh[] {
  const { x, z, radio } = CUPULA;
  const nervios: THREE.BufferGeometry[] = [];
  const punto = (u: number): number => 15 + 24 * Math.sqrt(Math.max(1 - (u / radio) ** 2, 0));
  for (let k = -3; k <= 3; k++) {
    const c = k * 11;
    const tope = Math.sqrt(radio ** 2 - c ** 2);
    for (let i = 0; i < 10; i++) {
      const [a, b] = [-tope + (2 * tope * i) / 10, -tope + (2 * tope * (i + 1)) / 10];
      nervios.push(barra([x + c, punto(Math.hypot(a, c)) + 0.1, z + a], [x + c, punto(Math.hypot(b, c)) + 0.1, z + b], 0.35), barra([x + a, punto(Math.hypot(a, c)) + 0.1, z + c], [x + b, punto(Math.hypot(b, c)) + 0.1, z + c], 0.35));
    }
  }
  return [
    new THREE.Mesh(cupula(x, 15, z, radio, 24, 28), mate(0xfdfaf8)),
    new THREE.Mesh(juntar(nervios), mate(0xc8ccd8)),
    new THREE.Mesh(new THREE.CylinderGeometry(radio, radio + 2, 15, 28).translate(x, 7.5, z), mate(0xb8a8a4)),
    new THREE.Mesh(juntar([4, 9].map((y) => new THREE.CylinderGeometry(radio + 1.8, radio + 1.9, 2.2, 28).translate(x, y, z))), mate(0x5c6c8c)),
  ];
}

/** La rueda de la noria (gira) y sus patas. */
function crearNoria(): { rueda: THREE.Mesh; patas: THREE.Mesh } {
  const { x, z, radio } = NORIA;
  const cy = radio + 8;
  const aros: THREE.Mesh[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    blanco.push(new THREE.TorusGeometry(radio, 0.5, 5, 40).translate(0, 0, s * 2), new THREE.TorusGeometry(radio * 0.55, 0.3, 4, 30).translate(0, 0, s * 2));
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      blanco.push(barra([0, 0, s * 2], [Math.cos(a) * radio, Math.sin(a) * radio, s * 2], 0.2));
    }
  }
  blanco.push(new THREE.CylinderGeometry(1.6, 1.6, 8, 12).rotateX(Math.PI / 2));
  aros.push(new THREE.Mesh(juntar(blanco), mate(0xf8f0f4)));
  [0xe84a5a, 0xf2b840, 0x4aa8c8, 0x7ac080].forEach((c, i) => {
    const cabinas: THREE.BufferGeometry[] = [];
    for (let k = i; k < 16; k += 4) {
      const a = (k / 16) * Math.PI * 2;
      cabinas.push(new THREE.SphereGeometry(1.9, 8, 6).translate(Math.cos(a) * radio, Math.sin(a) * radio, 0));
    }
    aros.push(new THREE.Mesh(juntar(cabinas), mate(c)));
  });
  const rueda = fundir(aros);
  rueda.position.set(x, cy, z);
  const patas = new THREE.Mesh(juntar([-1, 1].flatMap((s) => [-1, 1].map((l) => barra([x + l * 15, 0, z + s * 7], [x, cy, z + s * 3.6], 0.9)))), mate(0xe0d8e0));
  return { rueda, patas };
}

/** Al otro lado del río: la torre dorada con su espuma y el edificio negro de la llama. */
function crearLlama(): THREE.Mesh[] {
  const { x, z } = LLAMA;
  const perfil = [[0.2, 0], [2.6, 3], [4.6, 8], [5.2, 14], [4.4, 21], [2.8, 28], [1.2, 35], [0.1, 41]].map(([r, y]) => new THREE.Vector2(r!, y!));
  const llama = new THREE.LatheGeometry(perfil, 14).rotateX(-Math.PI / 2 - 0.1).translate(x + 2, 35, z + 18);
  const oro = [caja(x - 13, x + 11, 0, 82, z + 30, z + 54)];
  const vetas: THREE.BufferGeometry[] = [];
  for (let y = 6; y < 80; y += 6) vetas.push(caja(x - 13.2, x + 11.2, y, y + 1.2, z + 29.8, z + 54.2));
  const espuma = [caja(x - 14.5, x + 12.5, 82, 88, z + 28.5, z + 55.5), caja(x - 11, x + 5, 88, 93, z + 33, z + 50), caja(x - 8, x - 1, 93, 96, z + 36, z + 44)];
  return [
    new THREE.Mesh(tronco(x, z, 14, 19, 0, 26, 1), mate(0x2c2a34, { roughness: 0.4 })),
    new THREE.Mesh(caja(x - 20, x + 20, 26, 28, z - 20, z + 20), mate(0xd8d4dc)),
    new THREE.Mesh(juntar([llama]), mate(0xf4be34)),
    new THREE.Mesh(juntar([new THREE.CylinderGeometry(1, 1.4, 8, 8).translate(x + 2, 31, z)]), mate(0xd8d4dc)),
    new THREE.Mesh(juntar(oro), mate(0xd8a850)),
    new THREE.Mesh(juntar(vetas), mate(0xa87c34)),
    new THREE.Mesh(juntar(espuma), mate(0xfaf6f0)),
  ];
}

/** El Gran Buda de bronce verdoso, sentado sobre su pedestal de loto, mirando al templo, entre pinos. */
function crearBuda(): THREE.Mesh[] {
  const { x, z } = BUDA;
  const b: THREE.BufferGeometry[] = [];
  const esfera = (px: number, py: number, pz: number, rx: number, ry: number, rz: number, lados = 16) => b.push(new THREE.SphereGeometry(1, lados, 12).scale(rx, ry, rz).translate(px, py, pz));
  // (De frente a +x: se gira al final; aquí mira a +z.)
  esfera(0, 5.2, 1, 9, 2.6, 6); // las piernas cruzadas
  for (const s of [-1, 1]) {
    esfera(s * 6.6, 5.4, 2.4, 3.6, 2.4, 4);
    esfera(s * 5, 11.4, 0.4, 2.2, 4.6, 2.6); // los brazos
    esfera(s * 3, 7.6, 4, 2.6, 1.5, 2); // las manos, en el regazo
    esfera(s * 2.35, 18.6, 0, 0.5, 1.5, 0.8, 8); // las orejas
  }
  esfera(0, 10.8, -0.6, 5, 5.6, 3.6); // el torso
  esfera(0, 15, 0.1, 2, 2, 1.8);
  esfera(0, 18.8, 0.5, 2.5, 3, 2.6); // la cabeza
  esfera(0, 20.6, 0.1, 2.5, 1.7, 2.6);
  esfera(0, 22.2, 0, 1.1, 0.9, 1.1);
  const bronce = juntar(b).rotateY(Math.PI / 2).translate(x, 2, z);
  const petalos = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return new THREE.SphereGeometry(1, 8, 6).scale(1.9, 1.5, 1.4).translate(x + Math.cos(a) * 9.6, 3.2, z + Math.sin(a) * 10.8);
  });
  const pinos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const a = 0.9 + (i / 12) * 4.5;
    pinos.push(new THREE.ConeGeometry(4.4, 13 + (i % 3) * 2, 7).translate(x + Math.cos(a) * 24, 8.5, z + Math.sin(a) * 27));
  }
  return [new THREE.Mesh(bronce, mate(0x6f9a8a)), new THREE.Mesh(juntar([...petalos, new THREE.CylinderGeometry(11.5, 12.5, 3, 24).translate(x, 1.5, z)]), mate(0xb0a6a0)), new THREE.Mesh(juntar(pinos), mate(0x567e52))];
}

/** El viaducto del tren bala. */
function crearViaducto(): THREE.Mesh {
  const V = VIADUCTO;
  const g = [caja(-900, 900, V.alto - 1.6, V.alto, V.z - V.medio, V.z + V.medio)];
  for (const s of [-1, 1]) g.push(caja(-900, 900, V.alto, V.alto + 1.1, V.z + s * V.medio - 0.25, V.z + s * V.medio + 0.25));
  for (let x = -880; x < 890; x += 30) g.push(caja(x - 1.3, x + 1.3, 0, V.alto - 1.6, V.z - 3, V.z + 3));
  return new THREE.Mesh(juntar(g), mate(0xc4bcc2));
}

/** El tren bala: ocho coches blancos con su raya azul y el morro largo en las dos puntas (mira a +x, centrado en el origen). */
function crearTrenBala(): THREE.Mesh {
  const blanco: THREE.BufferGeometry[] = [];
  const azul: THREE.BufferGeometry[] = [];
  const cristal: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const x0 = -84 + i * 21;
    blanco.push(caja(x0 + 0.3, x0 + 20.7, 0.8, 4.2, -1.65, 1.65));
    azul.push(caja(x0 + 0.3, x0 + 20.7, 1.5, 1.95, -1.7, 1.7));
    cristal.push(caja(x0 + 1.5, x0 + 19.5, 2.6, 3.3, -1.7, 1.7));
  }
  for (const s of [-1, 1]) blanco.push(new THREE.SphereGeometry(1, 14, 8).scale(10, 2.1, 1.65).translate(s * 84, 2.1, 0));
  return fundir([new THREE.Mesh(juntar(blanco), mate(0xfbfbff)), new THREE.Mesh(juntar(azul), mate(0x2a4fb0)), new THREE.Mesh(juntar(cristal), mate(0x2c3648))]);
}

/** El puente del arcoíris, colgante y blanco, de lado a lado de la bahía. */
function crearPuenteArcoiris(): THREE.Mesh[] {
  const B = BAHIA;
  const z = B.puente;
  const blanco: THREE.BufferGeometry[] = [caja(B.x0 - 260, B.x1 + 260, B.alto - 2.4, B.alto, z - 7, z + 7)];
  const cuelga = (x: number): number => {
    const [a, b] = B.torres;
    if (x < a) return B.alto + 2 + (52 * (x - B.x0)) / (a - B.x0);
    if (x > b) return B.alto + 2 + (52 * (B.x1 - x)) / (B.x1 - b);
    const q = (x - (a + b) / 2) / ((b - a) / 2);
    return B.alto + 4 + 50 * q * q;
  };
  for (const t of B.torres) {
    for (const s of [-1, 1]) blanco.push(caja(t - 2.4, t + 2.4, 0, B.alto + 56, z + s * 8 - 1.6, z + s * 8 + 1.6));
    for (const y of [B.alto - 6, B.alto + 24, B.alto + 50]) blanco.push(caja(t - 2, t + 2, y, y + 4, z - 8, z + 8));
    blanco.push(caja(t - 9, t + 9, 0, 4, z - 14, z + 14));
  }
  for (const s of [-1, 1])
    for (let x = B.x0; x < B.x1; x += 10) {
      const x1 = Math.min(x + 10, B.x1);
      blanco.push(barra([x, cuelga(x), z + s * 7.4], [x1, cuelga(x1), z + s * 7.4], 0.45), barra([x, B.alto, z + s * 7.4], [x, cuelga(x), z + s * 7.4], 0.16));
    }
  for (const x of [B.x0 - 220, B.x0 - 150, B.x0 - 80, B.x0, B.x1, B.x1 + 80, B.x1 + 150, B.x1 + 220]) blanco.push(caja(x - 2.2, x + 2.2, 0, B.alto - 2, z - 5, z + 5));
  return [new THREE.Mesh(juntar(blanco), mate(0xf4f2f8))];
}

/** Junta mallas de color liso en una sola, con el color de cada una en los vértices: una llamada de dibujo para todas. */
function fundir(mallas: THREE.Mesh[]): THREE.Mesh {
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

/** El tren bala: cada cuánto pasa (s), a qué velocidad (m/s) y desde qué x entra (m). */
const PASO_TREN = { cada: 30, rapidez: 75, desde: 900 } as const;

/** Todas las vistas, en el marco de Tokio. `actualizar(t)`: la noria gira y el tren bala pasa, una vez hacia cada lado. */
export function crearVistasTokio(): { grupo: THREE.Group; actualizar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-tokio';
  const { rueda, patas } = crearNoria();
  const tren = crearTrenBala();
  // El agua: el río, la bahía y el foso (cada una en su sitio, sin pisarse), por encima del suelo sin parpadear.
  const C = CASTILLO;
  const x0 = SUMIDA.x - SUMIDA.ancho;
  const agua = new THREE.Mesh(juntar([plano(x0, SUMIDA.x, BAHIA.z, 1000, 0.12), plano(-1000, 1000, -1000, BAHIA.z, 0.12), plano(C.x - C.foso, C.x + C.foso, C.z - C.foso, C.z + C.foso, 0.12)]), encimaDe(mate(0x9cc0ea, { roughness: 0.35 }), 2));
  grupo.add(crearFuji(), agua, fundir([...crearSkytree(), ...crearTorreTokio(), ...crearSumida(), ...crearCastillo(), ...crearShinjuku(), ...crearCupula(), patas, ...crearLlama(), ...crearBuda(), crearViaducto(), ...crearPuenteArcoiris()]), rueda, tren);
  return {
    grupo,
    actualizar(t) {
      rueda.rotation.z = t * 0.06;
      const vuelta = Math.floor(t / PASO_TREN.cada);
      const sentido = vuelta % 2 === 0 ? 1 : -1;
      const x = -PASO_TREN.desde + PASO_TREN.rapidez * (t - vuelta * PASO_TREN.cada);
      tren.visible = x < PASO_TREN.desde;
      tren.position.set(sentido * x, VIADUCTO.alto, VIADUCTO.z + sentido * 2.3);
    },
  };
}
