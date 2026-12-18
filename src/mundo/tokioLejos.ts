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
 *   los cerezos de la orilla.
 *
 * Marco de Tokio: y = 0 el suelo (1710 m), la pagoda en el origen.
 */
import * as THREE from 'three';
import { barra, caja, juntar, mate, plano } from './formas.ts';

/** Dónde está cada cosa (marco de Tokio). Todo a menos de 1000 m de donde se anda: la cámara no ve más lejos. */
export const FUJI = { x: 350, z: 620, radio: 330, alto: 190 } as const;
export const SKYTREE = { x: -270, z: 470, alto: 290 } as const;
export const TORRE_TOKIO = { x: 165, z: 400, alto: 165, medio: 24 } as const;
/** El río: su orilla de este lado (x) y su ancho; y el puente rojo (z). */
export const SUMIDA = { x: -230, ancho: 80, puente: 40 } as const;

export function ocupadoPorVistasTokio(x: number, z: number): boolean {
  if (x < SUMIDA.x + 22 && x > SUMIDA.x - SUMIDA.ancho - 22) return true;
  if (Math.hypot(x - FUJI.x, z - FUJI.z) < FUJI.radio * 0.8) return true;
  if (Math.hypot(x - SKYTREE.x, z - SKYTREE.z) < 34) return true;
  if (Math.hypot(x - TORRE_TOKIO.x, z - TORRE_TOKIO.z) < 46) return true;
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
  const agua = new THREE.Mesh(plano(x0, S.x, -1000, 1000, 0.12), mate(0x9aa6c8, { roughness: 0.25, metalness: 0.2 }));
  const orilla = new THREE.Mesh(juntar([caja(S.x, S.x + 2, 0, 2, -1000, 1000), caja(x0 - 2, x0, 0, 2, -1000, 1000)]), mate(0xb8aeb4));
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
  for (const [bx, bz] of [[S.x - 24, -90], [S.x - 52, 120], [S.x - 30, 230], [S.x - 60, -210]] as const) {
    cascos.push(caja(bx - 2.6, bx + 2.6, 0.2, 1.6, bz - 11, bz + 11), caja(bx - 2, bx + 2, 1.6, 3.2, bz - 8, bz + 7));
    techos.push(caja(bx - 2.5, bx + 2.5, 3.2, 3.7, bz - 8.6, bz + 7.6));
  }
  const copas: THREE.BufferGeometry[] = [];
  for (let k = -16; k < 17; k++) {
    const cz = k * 26 + ((k * 37) % 9);
    if (Math.abs(cz - S.puente) < 14) continue;
    copas.push(new THREE.IcosahedronGeometry(5 + (Math.abs(k) % 3), 1).scale(1, 0.75, 1.2).translate(S.x + 9, 6.5, cz));
  }
  return [agua, orilla, puente, new THREE.Mesh(juntar(cascos), mate(0x8a3a30)), new THREE.Mesh(juntar(techos), mate(0x4a4650)), new THREE.Mesh(juntar(copas), mate(0xf4b0c6, { flatShading: true }))];
}

/** Todas las vistas, en el marco de Tokio. */
export function crearVistasTokio(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-tokio';
  grupo.add(crearFuji(), ...crearSkytree(), ...crearTorreTokio(), ...crearSumida());
  return grupo;
}
