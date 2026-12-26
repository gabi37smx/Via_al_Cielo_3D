/*
 * Piezas para levantar MUROS, suelos y rocas con textura (las usan Grecia y
 * China, decisiones 150 y 151): la pared y el suelo con sus medidas, el paño
 * de roca con bultos y las texturas de roca y de losas, que son las mismas
 * para las dos (cada ciudad las tiñe de su color): así no ocupan el doble.
 */
import * as THREE from 'three';
import { crearAzar } from '../reglas/azar.ts';
import { juntar, lienzo, mate, plano } from './formas.ts';

/** Hace la textura la primera vez que se pide; después, siempre la misma. */
function unaVez(hacer: () => THREE.CanvasTexture): () => THREE.CanvasTexture {
  let t: THREE.CanvasTexture | null = null;
  return () => (t ??= hacer());
}

export const conSombra = <T extends THREE.Mesh>(m: T): T => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/** Lo que se dibuja de color liso: se va apuntando y al final es una sola malla. */
export interface Lote {
  pon(color: number, ...piezas: THREE.BufferGeometry[]): void;
  mallas: THREE.Mesh[];
}
export function crearLote(): Lote {
  const mallas: THREE.Mesh[] = [];
  return { mallas, pon: (color, ...piezas) => void (piezas.length > 0 && mallas.push(new THREE.Mesh(juntar(piezas), mate(color)))) };
}

/** Una pared vertical con textura, de `a` a `b` en planta y de `y0` a `y1`, mirando a la izquierda de quien va de a a b; `mide`: los metros de la textura (ancho y alto). */
export function pared(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, mide: readonly [number, number]): THREE.BufferGeometry {
  const largo = Math.hypot(bx - ax, bz - az);
  const g = new THREE.PlaneGeometry(largo, y1 - y0);
  const uv = g.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * largo) / mide[0], (y0 + uv.getY(i) * (y1 - y0)) / mide[1]);
  return g.rotateY(Math.atan2(-(bz - az), bx - ax)).translate((ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2);
}

/** Un suelo con textura de `mide` m. */
export function piso(x0: number, x1: number, z0: number, z1: number, y: number, mide: number): THREE.BufferGeometry {
  const g = plano(x0, x1, z0, z1, y);
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / mide, p.getZ(i) / mide);
  return g;
}

/** Junta piezas con textura (conserva las uv). */
export function juntarConUv(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [nombre, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
    const listas = piezas.map((p) => (p.index ? p.toNonIndexed() : p).attributes[nombre]!.array as Float32Array);
    const todo = new Float32Array(listas.reduce((s, l) => s + l.length, 0));
    let i = 0;
    for (const l of listas) {
      todo.set(l, i);
      i += l.length;
    }
    g.setAttribute(nombre, new THREE.BufferAttribute(todo, n));
  }
  return g;
}

/** Mancha un lienzo de motas (el grano de la piedra). */
export function motas(ctx: CanvasRenderingContext2D, azar: () => number, lado: number, cuantas: number, tonos: readonly string[], r: readonly [number, number]): void {
  for (let i = 0; i < cuantas; i++) {
    ctx.fillStyle = tonos[Math.floor(azar() * tonos.length)]!;
    ctx.beginPath();
    ctx.ellipse(azar() * lado, azar() * lado, r[0] + azar() * (r[1] - r[0]), (r[0] + azar() * (r[1] - r[0])) * 0.6, azar() * 3, 0, 7);
    ctx.fill();
  }
}

/** La caliza de la roca (24 × 24 m): gris dorada, en paños grandes, con los chorretones de la lluvia y grietas de arriba abajo. */
export const texturaRoca = unaVez(() =>
  lienzo(1024, 1024, (ctx) => {
    const azar = crearAzar(1701);
    ctx.fillStyle = '#cdbb9a';
    ctx.fillRect(0, 0, 1024, 1024);
    // Paños de otro tono, más altos que anchos.
    for (let i = 0; i < 90; i++) {
      const [x, y, w, h] = [azar() * 1024, azar() * 1024, 40 + azar() * 110, 90 + azar() * 220];
      ctx.fillStyle = ['rgba(238,226,196,0.22)', 'rgba(168,146,112,0.18)', 'rgba(196,160,112,0.16)'][i % 3]!;
      for (const dx of [0, -1024]) {
        ctx.beginPath();
        ctx.moveTo(x + dx, y);
        ctx.lineTo(x + dx + w, y + h * 0.15);
        ctx.lineTo(x + dx + w * 0.85, y + h);
        ctx.lineTo(x + dx - w * 0.1, y + h * 0.8);
        ctx.fill();
      }
    }
    // Los chorretones oscuros.
    for (let i = 0; i < 40; i++) {
      const [x, y, h] = [azar() * 1000, azar() * 700, 120 + azar() * 260];
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(110,92,66,0.3)');
      g.addColorStop(1, 'rgba(110,92,66,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, 6 + azar() * 22, h);
    }
    motas(ctx, azar, 1024, 700, ['rgba(110,94,70,0.22)', 'rgba(250,240,216,0.3)'], [1, 5]);
    // Las grietas.
    for (let i = 0; i < 26; i++) {
      let x = 60 + azar() * 900;
      let y = azar() * 1024;
      ctx.strokeStyle = `rgba(84,68,48,${0.3 + azar() * 0.35})`;
      ctx.lineWidth = 1.5 + azar() * 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 8; k++) ctx.lineTo((x += (azar() - 0.5) * 38), (y += 14 + azar() * 40));
      ctx.stroke();
    }
    // Matas de alcaparra en alguna grieta.
    for (let i = 0; i < 16; i++) {
      const [x, y] = [40 + azar() * 940, 40 + azar() * 940];
      for (let k = 0; k < 9; k++) {
        ctx.fillStyle = k % 2 ? 'rgba(110,130,70,0.85)' : 'rgba(140,156,88,0.85)';
        ctx.beginPath();
        ctx.arc(x + (azar() - 0.5) * 26, y + azar() * 22, 4 + azar() * 6, 0, 7);
        ctx.fill();
      }
    }
  }),
);

/** El suelo de Plaka (8 × 8 m): losas de mármol gastado, de varios tamaños, con sus juntas de tierra. */
export const texturaLosas = unaVez(() =>
  lienzo(1024, 1024, (ctx) => {
    const azar = crearAzar(1703);
    ctx.fillStyle = '#a08e70';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let f = 0; f < 8; f++) {
      let x = 0;
      while (x < 1024) {
        const w = Math.min(90 + azar() * 130, 1024 - x);
        const ancho = 1024 - (x + w) < 70 ? 1024 - x : w;
        ctx.fillStyle = `hsl(${36 + azar() * 8} ${16 + azar() * 16}% ${70 + azar() * 14}%)`;
        ctx.beginPath();
        ctx.roundRect(x + 3, f * 128 + 3, ancho - 6, 122, 8);
        ctx.fill();
        x += ancho;
      }
    }
    motas(ctx, azar, 1024, 380, ['rgba(120,100,70,0.13)', 'rgba(255,252,240,0.2)'], [4, 46]);
    motas(ctx, azar, 1024, 420, ['rgba(84,70,50,0.3)'], [1, 3]);
  }),
);

/** Un paño de roca: una pared con bultos y grietas, siempre por dentro de lo que choca. (u: a lo largo; `poner`: dónde cae cada punto, con lo que se mete.) */
export function panoDeRoca(semilla: number, largo: number, alto: number, poner: (u: number, y: number, dentro: number) => [number, number, number]): THREE.BufferGeometry {
  const azar = crearAzar(semilla);
  const nu = Math.round(largo / 2.6);
  const nv = Math.round(alto / 2.6);
  const hondo: number[][] = Array.from({ length: nv + 1 }, (_, j) =>
    Array.from({ length: nu + 1 }, (_, i) => {
      const borde = i === 0 || i === nu || j === nv;
      if (borde) return 0.04;
      const u = (i / nu) * largo;
      const y = (j / nv) * alto;
      // Vetas en diagonal, repisas y el azar de cada punto.
      const veta = Math.sin(u * 0.34 + y * 0.5 + Math.sin(y * 0.23) * 2) * 0.5 + 0.5;
      const capa = Math.sin(y * 0.9 + Math.sin(u * 0.16) * 2.4) * 0.5 + 0.5;
      return 0.06 + 0.95 * (0.42 * veta + 0.28 * capa + 0.3 * azar());
    }),
  );
  const pos: number[] = [];
  const uv: number[] = [];
  const punto = (i: number, j: number) => {
    const [u, y] = [(i / nu) * largo, (j / nv) * alto];
    pos.push(...poner(u, y, hondo[j]![i]!));
    uv.push(u / 24, y / 24);
  };
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const d = (i + j) % 2 === 0;
      for (const [a, b] of d ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) punto(i + a!, j + b!);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
