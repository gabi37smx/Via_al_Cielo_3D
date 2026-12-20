/*
 * RÍO que se ve (decisión 130): Río de Janeiro al atardecer de carnaval. EL
 * CORCOVADO, un peñón de granito entre selva, con su cascada; las repisas de
 * roca con hierba de la subida, los tres miradores y la terraza, con su suelo
 * de olas (el del paseo de Copacabana) y su balaustrada blanca; arriba, el
 * CRISTO REDENTOR con los brazos abiertos. Abajo, el paseo de las palmeras,
 * la CARROZA de carnaval, los ARCOS DE LAPA con su tranvía amarillo, las
 * casas de colores con banderines y el TRENCITO rojo; el PORTAL DE LLEGADA (el
 * de Madrid, girado) y el PORTAL HACIA SÍDNEY, arriba; y la ciudad. Las vistas
 * lejanas (el Pan de Azúcar, la bahía, la playa…), en rioLejos.ts.
 *
 * Todo por código y de diseño propio, inspirado en los sitios de verdad. Lo
 * que se pisa y lo que choca sale de reglas/rio.ts; esto solo dibuja. La roca
 * solo tiene HUNDIDOS respecto a lo que choca (decisión 126): por la cara que
 * se sube, casi nada.
 * Marco de Río: y = 0 el suelo (1860 m), el centro de la montaña en el origen,
 * +z al norte (el oeste, +x).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearAzar, entre } from '../reglas/azar.ts';
import { TORRES } from '../reglas/madrid.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import {
  ARBOLES_RIO,
  ARCOS_LAPA,
  BORDES_RIO,
  CARROZA,
  CASAS_RIO,
  CENTRO_RIO,
  CORCOVADO,
  CRISTO,
  GROSOR_MIRADOR_RIO,
  GROSOR_TERRAZA_RIO,
  MIRADORES_RIO,
  MIRADOR_RIO,
  PALMERAS_RIO,
  PILARES_LAPA,
  PORTAL_LLEGADA_RIO,
  PORTAL_SIDNEY,
  SUELO_RIO,
  TERRAZA_RIO,
  TRENCITO,
  medioLadoCorcovado,
  zCaraSalienteCorcovado,
  type Corcovado,
} from '../reglas/rio.ts';
import { barra, caja, encimaDe, fundir, juntar, lienzo, mate, plano } from './formas.ts';
import { crearPortal } from './puerta.ts';
import { crearSolPoniente, crearVistasRio, ocupadoPorVistasRio } from './rioLejos.ts';
import { crearCielo, crearCiudad } from './valencia.ts';

const HORIZONTE = 1000;
const BLANCO = 0xf6eee2;
const FIESTA = [0xffc83a, 0x2fae62, 0x2f86d8, 0xf0509a, 0xff7a2a, 0x8a5ad8] as const;

const malla = (color: number, ...piezas: THREE.BufferGeometry[]) => new THREE.Mesh(juntar(piezas), mate(color));
const conSombra = <T extends THREE.Mesh>(m: T): T => {
  m.castShadow = m.receiveShadow = true;
  return m;
};

/* ---------- La montaña ---------- */

/** El contorno de la montaña a `h` m (un cuadrado de medio lado w y esquinas redondas), en `n` puntos por cara; el primero, en medio de la cara norte. */
function contorno(h: number): { x: number; z: number; nx: number; nz: number; s: number }[] {
  const w = medioLadoCorcovado(h);
  const r = w * CORCOVADO.redondo;
  const c = w - r;
  const puntos: { x: number; z: number; nx: number; nz: number; s: number }[] = [];
  let s = 0;
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const [cos, sin] = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
    const poner = (u: number, v: number, nu: number, nv: number) => {
      // (u a lo largo de la cara, v hacia fuera), girado un cuarto de vuelta por cara.
      const p = { x: u * cos + v * sin, z: -u * sin + v * cos, nx: nu * cos + nv * sin, nz: -nu * sin + nv * cos, s: 0 };
      const antes = puntos[puntos.length - 1];
      if (antes) s += Math.hypot(p.x - antes.x, p.z - antes.z);
      p.s = s;
      puntos.push(p);
    };
    for (let i = 0; i < 12; i++) poner(-c + (2 * c * i) / 12, w, 0, 1);
    for (let i = 0; i < 8; i++) {
      const b = (i / 8) * (Math.PI / 2);
      poner(c + r * Math.sin(b), c + r * Math.cos(b), Math.sin(b), Math.cos(b));
    }
  }
  const p0 = puntos[0]!;
  puntos.push({ ...p0, s: s + Math.hypot(p0.x - puntos[puntos.length - 1]!.x, p0.z - puntos[puntos.length - 1]!.z) });
  return puntos;
}

/** Un ruido suave de 0 a 1. */
function ruido(x: number, y: number, z: number): number {
  return 0.5 + 0.22 * Math.sin(x * 0.31 + y * 0.11 + 1.7) + 0.16 * Math.sin(z * 0.37 - y * 0.17) + 0.12 * Math.sin((x + z) * 0.71 + y * 0.33 + 0.6);
}

/** Cuánto se hunde la roca en un punto (m): por la cara que se sube, casi nada (ahí es donde se toca). */
function hundido(p: { x: number; z: number; nz: number }, h: number): number {
  const enLaSubida = p.nz < -0.9 && Math.abs(p.x) < 17 ? 1 : 0;
  const abajo = Math.min(h / 12, 1); // al pie se anda: pegada a lo que choca
  return ruido(p.x, h, p.z) * (enLaSubida ? 0.14 : 0.25 + 1.7 * abajo);
}

function texturaRoca(): THREE.CanvasTexture {
  const azar = crearAzar(1311);
  return lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#a7a3a6';
    ctx.fillRect(0, 0, 256, 256);
    /** Una mancha ovalada que se difumina hacia fuera, repetida por los bordes para que case (`color`: r, g, b). */
    const mancha = (x: number, y: number, rx: number, ry: number, color: string, fuerza: number) => {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(${color},${fuerza})`);
      g.addColorStop(0.5, `rgba(${color},${fuerza * 0.7})`);
      g.addColorStop(1, `rgba(${color},0)`);
      ctx.fillStyle = g;
      for (const dx of [-256, 0, 256])
        for (const dy of [-256, 0, 256]) {
          ctx.save();
          ctx.translate(x + dx, y + dy);
          ctx.scale(rx, ry);
          ctx.fillRect(-1, -1, 2, 2);
          ctx.restore();
        }
    };
    // Granito: manchas grandes y suaves y, por encima, las escurriduras del agua, de arriba abajo.
    for (let i = 0; i < 60; i++) mancha(azar() * 256, azar() * 256, entre(azar, 16, 60), entre(azar, 14, 48), azar() < 0.5 ? '104,98,112' : '224,216,212', 0.2);
    for (let i = 0; i < 16; i++) mancha(azar() * 256, azar() * 256, entre(azar, 3, 9), entre(azar, 40, 110), '78,72,88', 0.2);
    for (let i = 0; i < 70; i++) mancha(azar() * 256, azar() * 256, entre(azar, 1.5, 4.5), entre(azar, 1.5, 4), azar() < 0.5 ? '70,66,80' : '240,234,230', 0.3);
  });
}

function crearMontana(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'corcovado';
  const H = CORCOVADO.alto - GROSOR_TERRAZA_RIO / 2;
  const filas = 64;
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const indices: number[] = [];
  const roca = new THREE.Color(0xffffff);
  const oscura = new THREE.Color(0xa8a0b0);
  const musgo = new THREE.Color(0x78a05c);
  const c = new THREE.Color();
  // (la textura, siempre a plomo: las mismas vueltas arriba y abajo, aunque arriba sea más estrecha)
  const vueltas = 12;
  let n = 0;
  for (let j = 0; j <= filas; j++) {
    const h = (H * j) / filas;
    const puntos = contorno(h);
    n = puntos.length;
    const largo = puntos[n - 1]!.s;
    for (const p of puntos) {
      const d = hundido(p, h);
      pos.push(p.x - p.nx * d, h, p.z - p.nz * d);
      uv.push((p.s / largo) * vueltas, h / 18);
      const q = ruido(p.x * 0.7 + 5, h * 1.3, p.z * 0.7);
      c.copy(roca).lerp(oscura, THREE.MathUtils.smoothstep(q, 0.52, 0.8) * 0.8);
      // Musgo: al pie y, por donde no se sube, a manchas.
      const enLaSubida = p.nz < -0.9 && Math.abs(p.x) < 17;
      const verde = Math.max(1 - h / 7, enLaSubida ? 0 : THREE.MathUtils.smoothstep(1 - q, 0.5, 0.75));
      c.lerp(musgo, verde * 0.75);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < filas; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      indices.push(a, a + 1, a + n + 1, a, a + n + 1, a + n);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  grupo.add(conSombra(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texturaRoca(), vertexColors: true, roughness: 0.95 }))));

  // Las matas que cuelgan de la roca: por las esquinas y las otras tres caras (por la de la subida, no).
  const azar = crearAzar(1312);
  const sitios: THREE.Matrix4[] = [];
  const tonos: THREE.Color[] = [];
  const colores = [0x5f8a3e, 0x4c7838, 0x789c48].map((x) => new THREE.Color(x));
  for (let i = 0; i < 900 && sitios.length < 420; i++) {
    const h = 6 + azar() * (H - 14);
    const puntos = contorno(h);
    const p = puntos[Math.floor(azar() * (puntos.length - 1))]!;
    if (p.nz < -0.6 && Math.abs(p.x) < 17 + 4) continue;
    const t = entre(azar, 0.9, 2.5);
    const d = hundido(p, h);
    sitios.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x - p.nx * d, h, p.z - p.nz * d), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), azar() * 6), new THREE.Vector3(t, t * entre(azar, 0.5, 0.9), t)));
    tonos.push(colores[i % 3]!);
  }
  const matas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mate(0xffffff, { flatShading: true, roughness: 1 }), sitios.length);
  sitios.forEach((m, i) => {
    matas.setMatrixAt(i, m);
    matas.setColorAt(i, tonos[i]!);
  });
  matas.computeBoundingSphere();
  grupo.add(matas);
  return grupo;
}

/** La CASCADA, a un lado de la subida: la cinta de agua pegada a la roca, con su poza. Solo se ve. */
const CASCADA = { x: 18, medio: 1.7, alto: 82 } as const;
function crearCascada(): { grupo: THREE.Group; mapa: THREE.Texture } {
  const grupo = new THREE.Group();
  const azar = crearAzar(1313);
  const mapa = lienzo(64, 256, (ctx) => {
    ctx.fillStyle = 'rgba(214,234,240,0.72)';
    ctx.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.12 + azar() * 0.3})`;
      const [x, y, a, b] = [azar() * 60, azar() * 256, entre(azar, 1, 4), entre(azar, 40, 130)];
      for (const d of [0, -256]) ctx.fillRect(x, y + d, a, b);
    }
  });
  const pos: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const pasos = 24;
  for (let j = 0; j <= pasos; j++) {
    const h = (CASCADA.alto * j) / pasos;
    const z = -medioLadoCorcovado(h) - 0.1;
    const a = CASCADA.medio * (1.15 - 0.4 * (h / CASCADA.alto) + 0.06 * Math.sin(h * 0.6));
    pos.push(CASCADA.x + a, h, z, CASCADA.x - a, h, z);
    uv.push(0, h / 16, 1, h / 16);
    if (j < pasos) indices.push(j * 2, j * 2 + 1, j * 2 + 3, j * 2, j * 2 + 3, j * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const agua = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: mapa, transparent: true, roughness: 0.4, emissive: 0x35505c, side: THREE.DoubleSide, depthWrite: false }));
  const z = -CORCOVADO.abajo - 1.2;
  const disco = (r: number, y: number) => new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2).scale(1.25, 1, 0.8).translate(CASCADA.x, y, z);
  const orilla = new THREE.Mesh(disco(4.1, 0.05), encimaDe(mate(0xb8a894), 3));
  const poza = new THREE.Mesh(disco(3.5, 0.07), encimaDe(mate(0x6fb0c0, { roughness: 0.3 }), 4));
  const espuma = new THREE.Mesh(disco(1.8, 0.09), encimaDe(mate(0xeef8fa), 5));
  grupo.add(agua, orilla, poza, espuma);
  return { grupo, mapa };
}

/** Las repisas de la subida: la roca, la hierba encima y el canto claro de delante (para que se distingan de la pared). */
function crearSalientes(t: Corcovado, seCaen: ReadonlySet<number>): THREE.Group {
  const grupo = new THREE.Group();
  const cuerpos: THREE.BufferGeometry[] = [];
  const hierba: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const [i, v] of t.salientes.entries()) {
    if (seCaen.has(i)) continue; // los que se caen los dibuja bloques.ts (decisión 141)
    const h = v.y - SUELO_RIO;
    const zc = zCaraSalienteCorcovado(v);
    const x0 = v.u - v.ancho / 2;
    const x1 = v.u + v.ancho / 2;
    const z0 = zc - v.fondo;
    // (se mete un poco en la roca: está algo hundida)
    cuerpos.push(caja(x0, x1, h - v.grosor, h - 0.2, z0, zc + 0.35), caja(x0, x1, h - 0.2, h - 0.08, z0 + 0.14, zc + 0.35));
    hierba.push(caja(x0, x1, h - 0.08, h, z0 + 0.14, zc + 0.35));
    cantos.push(caja(x0, x1, h - 0.2, h, z0, z0 + 0.14));
  }
  grupo.add(conSombra(malla(0x80747a, ...cuerpos)), conSombra(malla(0x7cc250, ...hierba)), conSombra(new THREE.Mesh(juntar(cantos), mate(0xffe9b8, { emissive: 0x6a4a1c }))));
  return grupo;
}

/* ---------- Los miradores, la terraza y el Cristo ---------- */

/** El suelo de olas del paseo de Copacabana, en dos piedras de poco contraste (que no «baile» de lejos). */
function texturaOlas(): THREE.CanvasTexture {
  return lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#ece8e0';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#b4b0b4';
    for (let k = 0; k < 2; k++) {
      const y = 32 + k * 128;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, y + Math.sin((x / 256) * Math.PI * 2) * 30);
      for (let x = 256; x >= 0; x -= 8) ctx.lineTo(x, y + 62 + Math.sin((x / 256) * Math.PI * 2) * 30);
      ctx.fill();
    }
  });
}

/** Un suelo plano con las olas, en metros (una ola cada `mide` m). */
function enOlas(x0: number, x1: number, z0: number, z1: number, y: number, mide = 5): THREE.BufferGeometry {
  const g = plano(x0, x1, z0, z1, y);
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / mide, p.getZ(i) / mide);
  return g;
}

function crearArriba(olas: THREE.Texture): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'terraza-rio';
  const T = TERRAZA_RIO;
  const H = CORCOVADO.alto;
  const blanco: THREE.BufferGeometry[] = [];
  const piedra: THREE.BufferGeometry[] = [];
  const suelos = [enOlas(T.x0 + 0.5, T.x1 - 0.5, T.z0 + 0.5, T.z1 - 0.5, H, 6)];
  const columnas: [number, number, number][] = [];
  // La losa de la terraza, con su canto claro.
  piedra.push(caja(T.x0 + 0.1, T.x1 - 0.1, H - GROSOR_TERRAZA_RIO, H - 0.45, T.z0 + 0.1, T.z1 - 0.1));
  blanco.push(caja(T.x0, T.x1, H - 0.45, H - 0.002, T.z0, T.z1));
  /** Un trozo de balaustrada de (x0, z0) a (x1, z1), recto: el zócalo, las columnitas y el pasamanos. */
  const balaustrada = (x0: number, z0: number, x1: number, z1: number, y: number) => {
    const largo = Math.hypot(x1 - x0, z1 - z0);
    const aLoLargoDeX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const g = 0.13;
    const tramo = (ya: number, yb: number) => blanco.push(caja(Math.min(x0, x1) - (aLoLargoDeX ? 0 : g), Math.max(x0, x1) + (aLoLargoDeX ? 0 : g), ya, yb, Math.min(z0, z1) - (aLoLargoDeX ? g : 0), Math.max(z0, z1) + (aLoLargoDeX ? g : 0)));
    tramo(y, y + 0.12);
    tramo(y + 0.92, y + 1.06);
    const n = Math.round(largo / 0.65);
    for (let i = 0; i <= n; i++) columnas.push([x0 + ((x1 - x0) * i) / n, y + 0.12, z0 + ((z1 - z0) * i) / n]);
  };
  const m = 0.14;
  balaustrada(T.x0 + m, T.z0 + m, T.x0 + m, T.z1 - m, H);
  balaustrada(T.x1 - m, T.z0 + m, T.x1 - m, T.z1 - m, H);
  balaustrada(T.x0 + m, T.z1 - m, T.x1 - m, T.z1 - m, H);
  // Los miradores: la losa, su canto claro, las olas y la balaustrada de los lados; y dos farolas pegadas a la roca.
  const luces: THREE.BufferGeometry[] = [];
  for (const q of MIRADORES_RIO) {
    const y = q.y - SUELO_RIO;
    const r = q.rect;
    piedra.push(caja(r.x0 + 0.06, r.x1 - 0.06, y - GROSOR_MIRADOR_RIO, y - 0.25, r.z0 + 0.06, r.z1 + 0.5));
    blanco.push(caja(r.x0, r.x1, y - 0.25, y - 0.002, r.z0, r.z1 + 0.5));
    suelos.push(enOlas(r.x0 + 0.3, r.x1 - 0.3, r.z0 + 0.3, r.z1, y, 4));
    balaustrada(r.x0 + m, r.z0 + m, r.x0 + m, r.z1, y);
    balaustrada(r.x1 - m, r.z0 + m, r.x1 - m, r.z1, y);
    for (const s of [-1, 1]) {
      const x = s * (MIRADOR_RIO.medio - 1.2);
      const z = -medioLadoCorcovado(y + 2.9) - 0.3;
      piedra.push(barra([x, y + 3.2, z + 0.5], [x, y + 3.2, z], 0.04));
      luces.push(new THREE.SphereGeometry(0.2, 10, 8).translate(x, y + 2.95, z));
    }
  }
  const columnita = new THREE.LatheGeometry([[0.085, 0], [0.12, 0.26], [0.055, 0.52], [0.085, 0.8]].map(([r, y]) => new THREE.Vector2(r!, y!)), 6);
  const todas = new THREE.InstancedMesh(columnita, mate(BLANCO, { side: THREE.DoubleSide }), columnas.length);
  const mat = new THREE.Matrix4();
  columnas.forEach(([x, y, z], i) => todas.setMatrixAt(i, mat.makeTranslation(x, y, z)));
  todas.computeBoundingSphere();
  const suelo = new THREE.Mesh(mergeGeometries(suelos), encimaDe(new THREE.MeshStandardMaterial({ map: olas, roughness: 0.9 })));
  suelo.receiveShadow = true;
  grupo.add(conSombra(malla(BLANCO, ...blanco)), conSombra(malla(0x8e868c, ...piedra)), suelo, todas, new THREE.Mesh(juntar(luces), mate(0xffe2a0, { emissive: 0xe09a38 })));
  return grupo;
}

/**
 * EL CRISTO REDENTOR: el pedestal de granito negro, la túnica con sus
 * pliegues, las mangas anchas de los brazos abiertos, las manos y la cabeza,
 * un poco inclinada, con el pelo por los hombros. Mira al sur (−z). El cuerpo
 * cabe en lo que choca (±2 m); los brazos van a más de 20 m sobre la terraza.
 * El cuerpo se modela a su tamaño de verdad (34 m sobre el pedestal) y se
 * encoge entero (`escala`).
 */
function crearCristo(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'cristo';
  grupo.position.set(CRISTO.x, CORCOVADO.alto, CRISTO.z);
  const P = CRISTO.pedestal;
  const escala = CRISTO.cuerpo / 2.9;
  /** Las medidas del cuerpo, antes de encogerlo: los pies, en el suelo. */
  const base = 0;
  const alto = (CRISTO.alto - P.alto) / escala;
  const brazo = CRISTO.brazo / escala;
  const hombros = alto - 6.2;
  // La túnica: un cuerpo ovalado que se abre abajo, con pliegues de arriba abajo, más marcados al bajar.
  const lados = 72;
  const pisos = 34;
  const pos: number[] = [];
  const indices: number[] = [];
  const perfil = (q: number): [number, number] => {
    // [medio ancho, medio fondo] a `q` (0 los pies, 1 los hombros)
    const w = 2.62 - 0.62 * THREE.MathUtils.smoothstep(q, 0, 0.55) + 0.42 * THREE.MathUtils.smoothstep(q, 0.62, 0.9);
    const cierre = 1 - 0.75 * THREE.MathUtils.smoothstep(q, 0.93, 1);
    return [w * cierre, (w * 0.78 - 0.15 * q) * cierre];
  };
  for (let j = 0; j <= pisos; j++) {
    const q = j / pisos;
    const [w, f] = perfil(q);
    const pliegue = 0.085 * (1 - 0.75 * q);
    for (let i = 0; i <= lados; i++) {
      const a = (i / lados) * Math.PI * 2;
      // Los pliegues caen algo en diagonal, como la tela cruzada del pecho.
      const k = 1 - pliegue * (0.5 + 0.5 * Math.cos(a * 13 + q * 2.2 * Math.sin(a)));
      pos.push(Math.cos(a) * w * k, base + (hombros - base) * q, Math.sin(a) * f * k);
    }
  }
  const n = lados + 1;
  for (let j = 0; j < pisos; j++)
    for (let i = 0; i < lados; i++) {
      const a = j * n + i;
      indices.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  const tunica = new THREE.BufferGeometry();
  tunica.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  tunica.setIndex(indices);
  tunica.computeVertexNormals();

  // Las mangas: anchas en el codo, con la tela que cuelga por debajo; y las manos, abiertas.
  const manga = (s: number) => {
    const p: number[] = [];
    const ix: number[] = [];
    const tramos = 18;
    const aro = 18;
    for (let j = 0; j <= tramos; j++) {
      const q = j / tramos;
      const x = 0.6 + (brazo - 2.7) * q;
      const cy = hombros - 1.35 + 0.35 * q;
      const arriba = 1.15 - 0.55 * q;
      const abajo = 1.5 + 0.9 * Math.sin(Math.PI * Math.min(q * 1.15, 1)) - 0.7 * q;
      const f = 1.15 - 0.5 * q;
      for (let i = 0; i <= aro; i++) {
        const a = (i / aro) * Math.PI * 2;
        const sen = Math.sin(a);
        const pliegue = sen < 0 ? 1 - 0.1 * (0.5 + 0.5 * Math.cos(q * 34)) : 1;
        p.push(s * x, cy + sen * (sen > 0 ? arriba : abajo * pliegue), Math.cos(a) * f);
      }
    }
    for (let j = 0; j < tramos; j++)
      for (let i = 0; i < aro; i++) {
        const a = j * (aro + 1) + i;
        ix.push(a, a + 1, a + aro + 1, a + 1, a + aro + 2, a + aro + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  };
  const yMano = hombros - 1;
  const manos = [-1, 1].flatMap((s) => [
    new THREE.SphereGeometry(1, 12, 8).scale(1.1, 0.5, 0.28).translate(s * (brazo - 1.7), yMano, 0),
    ...[-0.24, -0.08, 0.08, 0.24].map((d, i) => new THREE.CapsuleGeometry(0.1, i === 0 || i === 3 ? 0.65 : 0.85, 3, 6).rotateZ(Math.PI / 2).translate(s * (brazo - 0.65), yMano + d * 1.25, 0)),
    new THREE.CapsuleGeometry(0.11, 0.35, 3, 6).rotateZ(-s * 0.6).translate(s * (brazo - 1.6), yMano + 0.6, -0.05),
  ]);
  // La cabeza: el cuello, la cara, la nariz, la barba y el pelo, partido en medio y por los hombros; algo inclinada.
  const cabeza = juntar([
    new THREE.SphereGeometry(1, 20, 16).scale(1.12, 1.62, 1.22),
    new THREE.SphereGeometry(1, 14, 10).scale(0.82, 0.85, 0.72).translate(0, -1.22, -0.5),
    new THREE.ConeGeometry(0.2, 0.85, 4).translate(0, -0.06, -1.24),
    caja(-0.72, 0.72, 0.32, 0.5, -1.18, -0.9),
  ]);
  const pelo = juntar([
    new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1.34, 1.35, 1.42).translate(0, 0.52, 0.14),
    ...[-1, 1].flatMap((s) => [new THREE.SphereGeometry(1, 12, 10).scale(0.52, 1.9, 0.95).translate(s * 1.02, -0.75, 0.24), new THREE.SphereGeometry(1, 10, 8).scale(0.42, 0.9, 0.6).translate(s * 1.12, -2.1, 0.1)]),
    new THREE.SphereGeometry(1, 12, 10).scale(1.15, 2, 0.8).translate(0, -0.7, 0.75),
  ]);
  for (const g of [cabeza, pelo]) g.rotateX(-0.14).translate(0, alto - 2.9, -0.3);
  const cuello = new THREE.CylinderGeometry(0.75, 1.1, 2, 14).translate(0, hombros + 0.4, 0);
  const piedra = mate(0xf0e6d8, { roughness: 0.75, emissive: 0x2c1c14 });
  piedra.side = THREE.DoubleSide;
  // El pedestal: los escalones, el bloque de granito oscuro y su remate, todo dentro de lo que choca.
  const m = P.medio;
  const h = P.alto;
  const pie = [caja(-m, m, 0, 0.4, -m, m), caja(-m + 0.3, m - 0.3, 0.4, 0.8, -m + 0.3, m - 0.3), caja(-m + 0.3, m - 0.3, h - 0.5, h, -m + 0.3, m - 0.3)];
  const bloque = new THREE.CylinderGeometry((m - 0.7) * Math.SQRT2, (m - 0.4) * Math.SQRT2, h - 1.3, 4).rotateY(Math.PI / 4).translate(0, 0.8 + (h - 1.3) / 2, 0);
  const puerta = [caja(-0.8, 0.8, 0.8, 3.2, -m + 0.36, -m + 0.7)];
  grupo.add(
    conSombra(new THREE.Mesh(juntar([tunica, manga(-1), manga(1), ...manos, cabeza, pelo, cuello]).scale(escala, escala, escala).translate(0, h, 0), piedra)),
    conSombra(malla(0xd8cabc, ...pie)),
    conSombra(new THREE.Mesh(bloque.toNonIndexed(), mate(0x564c54, { roughness: 0.5, flatShading: true }))),
    malla(0xb07a3c, ...puerta),
  );
  return grupo;
}

/* ---------- El paseo ---------- */

/** Los Arcos de Lapa, blancos, con sus dos filas de arcos; y el tranvía amarillo, que va y viene por arriba. */
function crearArcos(): { grupo: THREE.Group; tranvia: THREE.Mesh } {
  const grupo = new THREE.Group();
  grupo.name = 'arcos-lapa';
  const A = ARCOS_LAPA;
  const x1 = PILARES_LAPA[PILARES_LAPA.length - 1]! + A.pilar;
  const radio = A.paso / 2 - A.pilar;
  const forma = new THREE.Shape();
  forma.moveTo(-x1, 0);
  const centros: number[] = [];
  for (let c = -x1 + A.pilar * 2 + radio; c < x1; c += A.paso) centros.push(c);
  for (const c of centros) {
    forma.lineTo(c - radio, 0);
    forma.lineTo(c - radio, A.arranque);
    forma.absarc(c, A.arranque, radio, Math.PI, 0, true);
    forma.lineTo(c + radio, 0);
  }
  forma.lineTo(x1, 0);
  forma.lineTo(x1, A.alto - 0.5);
  forma.lineTo(-x1, A.alto - 0.5);
  // Los arcos de arriba: ventanas, más pequeñas.
  for (const c of centros) {
    const v = new THREE.Path();
    v.moveTo(c - 1.7, 11.5);
    v.lineTo(c + 1.7, 11.5);
    v.lineTo(c + 1.7, 13);
    v.absarc(c, 13, 1.7, 0, Math.PI, false);
    forma.holes.push(v);
  }
  const muro = new THREE.ExtrudeGeometry(forma, { depth: A.fondo * 2 - 0.1, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, A.z - A.fondo + 0.05);
  const borde = [caja(-x1, x1, A.alto - 0.5, A.alto, A.z - A.fondo, A.z + A.fondo)];
  const rail = [-0.55, 0.55].map((d) => caja(-x1, x1, A.alto, A.alto + 0.06, A.z + d - 0.05, A.z + d + 0.05));
  const sombra = PILARES_LAPA.map((x) => caja(x - A.pilar, x + A.pilar, 0, 0.8, A.z - A.fondo, A.z + A.fondo));
  grupo.add(conSombra(malla(BLANCO, muro)), conSombra(malla(0xe0d0be, ...borde, ...sombra)), malla(0x5a4c4c, ...rail));
  // El tranvía (el bonde de Santa Teresa): abierto por los lados, con sus bancos y su techo.
  const L = 4.2;
  const tranvia = fundir([
    malla(0xf6bc2c, caja(-L, L, 0.5, 1.25, -1, 1), ...[-L + 0.1, L - 0.1].map((x) => caja(x - 0.1, x + 0.1, 1.25, 2.9, -1, 1))),
    malla(0x2f6a9a, caja(-L - 0.02, L + 0.02, 0.8, 0.95, -1.02, 1.02)),
    malla(0x8a5a34, ...Array.from({ length: 6 }, (_, i) => caja(-3.3 + i * 1.3, -3.15 + i * 1.3, 1.25, 1.85, -0.9, 0.9))),
    malla(0xfaf2e2, caja(-L - 0.3, L + 0.3, 2.9, 3.1, -1.15, 1.15), ...Array.from({ length: 7 }, (_, i) => [-1, 1].map((s) => caja(-3.9 + i * 1.3, -3.82 + i * 1.3, 1.25, 2.9, s * 0.94 - 0.04, s * 0.94 + 0.04))).flat()),
    malla(0x3a3236, caja(-L + 0.6, L - 0.6, 0.06, 0.5, -0.7, 0.7)),
  ]);
  conSombra(tranvia);
  tranvia.position.set(0, A.alto, A.z);
  grupo.add(tranvia);
  return { grupo, tranvia };
}

/** Las casas de colores: la fachada pintada (ventanas con sus contraventanas), una puerta y la cornisa blanca. */
function crearCasas(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'casas-rio';
  const C = CASAS_RIO;
  const fachada = lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#fbf3e6';
    ctx.fillRect(64, 70, 128, 130);
    ctx.fillStyle = '#6f7890';
    ctx.fillRect(84, 82, 88, 106);
    ctx.fillStyle = '#fbf3e6';
    ctx.fillRect(124, 82, 8, 106);
    ctx.fillRect(84, 128, 88, 7);
    ctx.fillStyle = 'rgba(60,40,50,0.16)';
    ctx.fillRect(64, 200, 128, 7);
    ctx.fillRect(0, 246, 256, 10);
  });
  const colores = [0xf6b04a, 0x6ac0c4, 0xf08a7a, 0x9ccc7a, 0xf4d668, 0xe898c0, 0x8ab0e4, 0xf2a070];
  const casas: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  const puertas: THREE.BufferGeometry[] = [];
  const color = new THREE.Color();
  C.hileras.forEach((h, i) => {
    for (const s of [1, -1]) {
      const alto = h.alto[s > 0 ? 0 : 1]!;
      const [x0, x1] = s > 0 ? [C.x0, C.x1] : [-C.x1, -C.x0];
      const g = caja(x0 + 0.03, x1 - 0.03, 0, alto - 0.3, h.z0, h.z1).toNonIndexed();
      const p = g.attributes.position!;
      const nor = g.attributes.normal!;
      const uv = g.attributes.uv!;
      const col = new Float32Array(p.count * 3);
      color.setHex(colores[(i * 2 + (s > 0 ? 0 : 1)) % colores.length]!);
      // Una ventana cada 2,7 m de fachada y una por planta, centradas.
      const plantas = Math.max(Math.round(alto / 3.2), 1);
      for (let k = 0; k < p.count; k++) {
        const lado = Math.abs(nor.getX(k)) > 0.5 ? (p.getZ(k) - h.z0) / ((h.z1 - h.z0) / 3) : (p.getX(k) - x0) / ((x1 - x0) / 3);
        const tejado = nor.getY(k) > 0.5;
        uv.setXY(k, tejado ? 0.05 : lado, tejado ? 0.1 : (p.getY(k) / (alto - 0.3)) * plantas);
        color.toArray(col, k * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      casas.push(g);
      blanco.push(caja(x0, x1, alto - 0.3, alto, h.z0, h.z1));
      const x = s > 0 ? C.x0 : -C.x0;
      const z = (h.z0 + h.z1) / 2;
      puertas.push(caja(x - 0.02, x + 0.02, 0, 2.3, z - 0.6, z + 0.6));
      blanco.push(caja(x - 0.012, x + 0.012, 0, 2.5, z - 0.78, z + 0.78));
    }
  });
  grupo.add(conSombra(new THREE.Mesh(mergeGeometries(casas), new THREE.MeshStandardMaterial({ map: fachada, vertexColors: true, roughness: 0.9 }))), conSombra(malla(BLANCO, ...blanco)), malla(0x2f6a7a, ...puertas));
  return grupo;
}

/** Una pluma (hacia +y, en el plano x-y), de `largo` m. */
function pluma(largo: number, ancho: number): THREE.BufferGeometry {
  return new THREE.CircleGeometry(1, 14).scale(ancho, largo / 2, 1).translate(0, largo / 2, 0);
}

/** La carroza de carnaval: la base con su faldón, un tucán gigante y, detrás, el abanico de plumas de colores. */
function crearCarroza(): THREE.Mesh[] {
  const C = CARROZA;
  const { mx, mz, alto } = C.base;
  const partes: THREE.Mesh[] = [];
  const en = (g: THREE.BufferGeometry) => g.translate(C.x, 0, C.z);
  const pon = (color: number, ...gs: THREE.BufferGeometry[]) => partes.push(malla(color, ...gs.map(en)));
  pon(0xd8328a, caja(-mx + 0.03, mx - 0.03, 0.25, alto - 0.2, -mz + 0.03, mz - 0.03));
  pon(0xffd24a, caja(-mx, mx, alto - 0.2, alto, -mz, mz), caja(-mx, mx, 0.15, 0.32, -mz, mz));
  // Los lunares del faldón, de colores.
  for (const [k, color] of ([0xffd24a, 0x3ac0d0, 0xffffff] as const).entries()) {
    const lunares: THREE.BufferGeometry[] = [];
    for (let i = k; i < 12; i += 3) for (const s of [-1, 1]) lunares.push(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 14).rotateZ(Math.PI / 2).translate(s * (mx - 0.02), 0.8, -mz + 0.5 + i * 0.91));
    pon(color, ...lunares);
  }
  // Los escalones dorados y el tucán gigante (dentro de lo que choca: ±1,7 m, hasta 6 m de alto).
  const B = C.cuerpo;
  pon(0x2fae62, caja(-B.mx, B.mx, alto, alto + 0.5, B.z0, B.z1));
  pon(0xffd24a, caja(-B.mx + 0.2, B.mx - 0.2, alto + 0.5, alto + 0.9, B.z0 + 0.6, B.z1 - 0.2));
  const y = alto + 0.9;
  pon(0x24222c, new THREE.SphereGeometry(1, 18, 14).scale(1.3, 1.55, 1.5).translate(0, y + 1.3, 1.4), new THREE.SphereGeometry(0.92, 16, 12).translate(0, y + 2.65, 0.7), caja(-0.5, 0.5, y + 0.2, y + 0.45, 2.6, 4.2));
  pon(0xfdf6e6, new THREE.SphereGeometry(1, 16, 12).scale(0.95, 1.1, 0.8).translate(0, y + 1.75, 0.5));
  pon(0xff8a1e, new THREE.SphereGeometry(1, 16, 12).scale(0.36, 0.52, 1.75).rotateX(-0.12).translate(0, y + 2.55, -1.2));
  pon(0x18161c, new THREE.SphereGeometry(1, 12, 10).scale(0.24, 0.3, 0.45).translate(0, y + 2.4, -2.62));
  pon(0x3a9cf0, ...[-1, 1].map((s) => new THREE.SphereGeometry(0.26, 10, 8).scale(0.4, 1, 1).translate(s * 0.78, y + 2.9, 0.35)));
  pon(0x0c0c10, ...[-1, 1].map((s) => new THREE.SphereGeometry(0.13, 8, 6).scale(0.5, 1, 1).translate(s * 0.87, y + 2.9, 0.33)));
  // El abanico de plumas, detrás y por encima de la cabeza.
  FIESTA.forEach((color, k) => {
    const plumas: THREE.BufferGeometry[] = [];
    for (let i = k; i < 18; i += FIESTA.length) {
      const a = -1.25 + (2.5 * i) / 17;
      plumas.push(pluma(i % 2 ? 4.4 : 5, 0.42).translate(0, 0.6, (i % 2) * 0.06).rotateZ(a).translate(0, 4.4, 3.9));
    }
    pon(color, ...plumas);
  });
  pon(0xffd24a, new THREE.CylinderGeometry(1.15, 1.15, 0.2, 24).rotateX(Math.PI / 2).translate(0, 4.5, 3.8));
  return partes;
}

/** El trencito rojo del Corcovado: el vagón, sus ventanas, el techo claro y las vías. */
function crearTrencito(): THREE.Mesh[] {
  const T = TRENCITO;
  const [x0, x1] = [T.x - T.largo / 2, T.x + T.largo / 2];
  const [z0, z1] = [T.z - T.ancho / 2, T.z + T.ancho / 2];
  const ventanas: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const x = x0 + 0.75 + i * 1.98;
    ventanas.push(caja(x, x + 1.6, 1.65, 2.6, z0 - 0.01, z1 + 0.01));
  }
  ventanas.push(caja(x0 - 0.01, x1 + 0.01, 1.65, 2.6, z0 + 0.4, z1 - 0.4));
  const traviesas = Array.from({ length: 46 }, (_, i) => caja(-68 + i, -67.7 + i, 0, 0.06, T.z - 1.3, T.z + 1.3));
  return [
    malla(0xd2342c, caja(x0, x1, 0.5, 3.1, z0, z1)),
    malla(0xf8ecd4, caja(x0, x1, 3.1, T.alto, z0, z1), caja(x0 - 0.005, x1 + 0.005, 1.25, 1.42, z0 - 0.005, z1 + 0.005)),
    malla(0x40566e, ...ventanas),
    malla(0x3a3236, caja(x0 + 0.5, x1 - 0.5, 0.1, 0.5, z0 + 0.3, z1 - 0.3), ...[-0.6, 0.6].map((d) => caja(-68, -22, 0.06, 0.14, T.z + d - 0.05, T.z + d + 0.05))),
    malla(0x7a5a44, ...traviesas),
  ];
}

/** Los banderines y las bombillas: cuerdas que cruzan el paseo, siempre por encima de la cabeza. */
function crearGuirnaldas(): THREE.Mesh[] {
  const banderines: THREE.BufferGeometry[][] = FIESTA.map(() => []);
  const cuerda: THREE.BufferGeometry[] = [];
  const bombillas: THREE.BufferGeometry[] = [];
  const tender = (a: readonly [number, number, number], b: readonly [number, number, number], cae: number, conLuces: boolean) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.8);
    const p = (i: number): [number, number, number] => {
      const q = i / n;
      return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - cae * 4 * q * (1 - q), a[2] + (b[2] - a[2]) * q];
    };
    const giro = -Math.atan2(b[2] - a[2], b[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const [d, e] = [p(i), p(i + 1)];
      cuerda.push(barra(d, e, 0.015));
      const m: [number, number, number] = [(d[0] + e[0]) / 2, (d[1] + e[1]) / 2, (d[2] + e[2]) / 2];
      if (conLuces) bombillas.push(new THREE.SphereGeometry(0.1, 6, 5).translate(m[0], m[1] - 0.12, m[2]));
      else {
        const t = new THREE.BufferGeometry();
        t.setAttribute('position', new THREE.Float32BufferAttribute([-0.28, 0, 0, 0, -0.62, 0, 0.28, 0, 0], 3));
        t.computeVertexNormals();
        banderines[i % FIESTA.length]!.push(t.rotateY(giro).translate(...m));
      }
    }
  };
  const x = CASAS_RIO.x0;
  CASAS_RIO.hileras.forEach((h, i) => {
    const z = (h.z0 + h.z1) / 2;
    const alto = Math.min(h.alto[0]!, h.alto[1]!) - 0.2;
    tender([-x, alto, z], [x, alto, z + (i % 2 ? 3 : -3)], 0.9, i % 2 === 1);
  });
  // De palmera a palmera, en el paseo de la llegada.
  for (const [i, z] of [-170, -158, -146, -134].entries()) tender([-9.5, 7.6, z], [9.5, 7.6, z], 1.2, i % 2 === 0);
  for (const z of [-66, -56]) tender([-11, 7.6, z], [11, 7.6, z], 1.3, z === -56);
  const telas = fundir(banderines.map((b, i) => malla(FIESTA[i]!, ...b)));
  (telas.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  return [telas, malla(0xf0e6d8, ...cuerda), new THREE.Mesh(juntar(bombillas), mate(0xffe6a8, { emissive: 0xf0a83c }))];
}

/** Las hojas de una palmera: arcos que caen, doblados a lo largo. En el origen, a la altura de la copa. */
export function hojasDePalmera(): THREE.BufferGeometry {
  const pos: number[] = [];
  const hojas = 11;
  const tramos = 6;
  for (let k = 0; k < hojas; k++) {
    const a = (k / hojas) * Math.PI * 2;
    const sube = k % 2 ? 1 : 0.35;
    const p = (q: number, lado: number): [number, number, number] => {
      const r = 3.4 * q;
      const w = 0.62 * Math.sin(Math.PI * Math.min(0.12 + q * 0.95, 1)) * lado;
      const y = sube * 1.9 * q - 3 * q * q - Math.abs(lado) * 0.28;
      return [Math.cos(a) * r - Math.sin(a) * w, y, Math.sin(a) * r + Math.cos(a) * w];
    };
    for (let i = 0; i < tramos; i++)
      for (const l of [-1, 1]) {
        const [q0, q1] = [i / tramos, (i + 1) / tramos];
        pos.push(...p(q0, 0), ...p(q0, l), ...p(q1, l), ...p(q0, 0), ...p(q1, l), ...p(q1, 0));
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Las palmeras, los árboles de la selva (los de dentro chocan por el tronco; los de fuera, solo se ven) y los helechos. */
function crearSelva(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'selva-rio';
  const m = new THREE.Matrix4();
  const instancias = (g: THREE.BufferGeometry, mat: THREE.Material, n: number, poner: (i: number) => void, colores?: (i: number) => THREE.Color, sombra = true) => {
    const x = new THREE.InstancedMesh(g, mat, n);
    for (let i = 0; i < n; i++) {
      poner(i);
      x.setMatrixAt(i, m);
      if (colores) x.setColorAt(i, colores(i));
    }
    x.castShadow = sombra;
    x.computeBoundingSphere();
    grupo.add(x);
  };
  // Las palmeras.
  const enPalmera = (i: number) => {
    const [x, z] = PALMERAS_RIO[i]!;
    m.makeRotationY(i * 1.7).setPosition(x, 0, z);
  };
  instancias(juntar([new THREE.CylinderGeometry(0.17, 0.28, 9, 8, 1, true).translate(0, 4.5, 0), ...Array.from({ length: 6 }, (_, i) => new THREE.CylinderGeometry(0.285 - i * 0.016, 0.265 - i * 0.016, 0.12, 8, 1, true).translate(0, 1 + i * 1.3, 0))]), mate(0x9a7c62), PALMERAS_RIO.length, enPalmera);
  instancias(hojasDePalmera().translate(0, 9, 0), mate(0x5c9a44, { side: THREE.DoubleSide }), PALMERAS_RIO.length, enPalmera);
  instancias(juntar([0, 1, 2, 3].map((k) => new THREE.IcosahedronGeometry(0.2, 0).translate(Math.cos(k * 1.6) * 0.26, 8.72, Math.sin(k * 1.6) * 0.26))), mate(0x8a5a30), PALMERAS_RIO.length, enPalmera, undefined, false);
  // Los árboles de la selva: la copa, por encima de la cabeza, en nubes anchas.
  const verdes = [0x4f8a3c, 0x62983f, 0x3f7a40, 0x7aa244].map((c) => new THREE.Color(c));
  const nube = (x: number, y: number, z: number, r: number, d: number) => new THREE.IcosahedronGeometry(r, d).scale(1, 0.68, 1).translate(x, y, z);
  const enArbol = (i: number) => {
    const [x, z] = ARBOLES_RIO[i]!;
    m.makeRotationY(i * 2.3).scale(new THREE.Vector3(1, 1 + ((i * 5) % 4) * 0.07, 1)).setPosition(x, 0, z);
  };
  const tronco = [new THREE.CylinderGeometry(0.34, 0.48, 7.4, 8).translate(0, 3.7, 0), barra([0, 5.6, 0], [2, 8, 0.8], 0.2), barra([0, 5.4, 0], [-1.8, 8.2, 1], 0.2), barra([0, 5.8, 0], [0.2, 8.2, -2], 0.18)];
  instancias(juntar(tronco), mate(0x6a5244), ARBOLES_RIO.length, enArbol);
  instancias(juntar([nube(0, 10.4, 0, 3.1, 1), nube(2.7, 9, 1, 2.6, 0), nube(-2.5, 9.2, 1.4, 2.7, 0), nube(0.5, 9, -2.7, 2.6, 0)]), mate(0xffffff, { flatShading: true, roughness: 1 }), ARBOLES_RIO.length, enArbol, (i) => verdes[i % 4]!);
  // La selva de fuera del recinto, más sencilla: solo las copas, por detrás del seto.
  const azar = crearAzar(1314);
  const fuera: [number, number, number][] = [];
  const B = BORDES_RIO;
  for (let i = 0; i < 900 && fuera.length < 230; i++) {
    const x = entre(azar, B.x0 - 36, B.x1 + 36);
    const z = entre(azar, B.z0 - 12, B.z1 + 60);
    if (x > B.x0 - 5 && x < B.x1 + 5 && z > B.z0 - 5 && z < B.z1 + 5) continue;
    if (z < B.z0 + 10 && Math.abs(x) < 60) continue; // al sur, despejado: se ve la playa
    fuera.push([x, z, entre(azar, 0.9, 1.5)]);
  }
  instancias(juntar([nube(0, 4.4, 0, 4.2, 0), nube(2.8, 3, 1.4, 2.9, 0), nube(-2.6, 3.2, -1, 3, 0)]), mate(0xffffff, { flatShading: true, roughness: 1 }), fuera.length, (i) => {
    const [x, z, t] = fuera[i]!;
    m.makeRotationY(i).scale(new THREE.Vector3(t, t, t)).setPosition(x, 0, z);
  }, (i) => verdes[(i * 7) % 4]!, false);
  // Los helechos, al pie de los árboles y de las palmeras (hierba alta: no chocan).
  const hojas: number[] = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    hojas.push(-s * 0.1, 0, c * 0.1, s * 0.1, 0, -c * 0.1, c * 0.75, 0.5, s * 0.75, c * 0.75 - s * 0.12, 0.5, s * 0.75 + c * 0.12, c * 0.75 + s * 0.12, 0.5, s * 0.75 - c * 0.12, c * 1.25, 0.2, s * 1.25);
  }
  const helecho = new THREE.BufferGeometry();
  helecho.setAttribute('position', new THREE.Float32BufferAttribute(hojas, 3));
  helecho.computeVertexNormals();
  const sitios = [...ARBOLES_RIO, ...PALMERAS_RIO].flatMap(([x, z]) => [0, 1, 2].map(() => [x + entre(azar, -2.4, 2.4), z + entre(azar, -2.4, 2.4)] as const)).filter(([x, z]) => Math.abs(x) > 7.5 && Math.max(Math.abs(x), Math.abs(z)) > CORCOVADO.abajo + 1);
  instancias(helecho, mate(0x6aa84a, { side: THREE.DoubleSide }), sitios.length, (i) => m.makeRotationY(i * 1.3).setPosition(sitios[i]![0], 0, sitios[i]![1]), undefined, false);
  return grupo;
}

/** El suelo: la hierba, el paseo de olas hasta la montaña, el seto de los bordes y la ciudad hasta el horizonte. */
function crearSuelo(olas: THREE.Texture): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'suelo-rio';
  const B = BORDES_RIO;
  const w = CORCOVADO.abajo;
  const paseo = new THREE.Mesh(
    mergeGeometries([enOlas(-7, 7, B.z0, -w, 0.03), enOlas(7, 36, -168, -138, 0.03), enOlas(-24, -7, -168, -138, 0.03), enOlas(-21, -7, -108, -76, 0.03), enOlas(7, 21, -108, -76, 0.03), enOlas(-46, -7, -57.5, -48, 0.03), enOlas(7, 13, -57.5, -48, 0.03)]),
    encimaDe(new THREE.MeshStandardMaterial({ map: olas, roughness: 0.95 }), 2),
  );
  const azar = crearAzar(1315);
  const hierba = lienzo(128, 128, (ctx) => {
    ctx.fillStyle = '#86b466';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = azar() < 0.5 ? 'rgba(100,152,78,0.22)' : 'rgba(164,200,122,0.18)';
      ctx.beginPath();
      ctx.arc(10 + azar() * 108, 10 + azar() * 108, 2 + azar() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const cesped = new THREE.Mesh(enOlas(B.x0, B.x1, B.z0, B.z1, 0, 14), encimaDe(new THREE.MeshStandardMaterial({ map: hierba, roughness: 1 })));
  const fuera = new THREE.Mesh(plano(-HORIZONTE, HORIZONTE, -HORIZONTE, HORIZONTE, -0.06), mate(0x8c9a6c, { roughness: 1 }));
  paseo.receiveShadow = cesped.receiveShadow = true;
  // El seto y su murete blanco, justo por fuera de hasta donde se anda.
  const setos: THREE.BufferGeometry[] = [];
  const murete: THREE.BufferGeometry[] = [];
  for (const [x0, x1, z0, z1] of [[B.x0 - 1.4, B.x1 + 1.4, B.z0 - 1.4, B.z0], [B.x0 - 1.4, B.x1 + 1.4, B.z1, B.z1 + 1.4], [B.x0 - 1.4, B.x0, B.z0, B.z1], [B.x1, B.x1 + 1.4, B.z0, B.z1]] as const) {
    murete.push(caja(x0, x1, 0, 0.8, z0, z1));
    setos.push(caja(x0 + 0.1, x1 - 0.1, 0.8, 1.7, z0 + 0.1, z1 - 0.1));
  }
  grupo.add(cesped, paseo, fuera, malla(0x5f8e44, ...setos), malla(BLANCO, ...murete));
  return grupo;
}

/** ¿Se puede poner un edificio con el centro en (x, z)? Fuera del recinto y de las vistas, y a menos de 900 m. */
function libreParaCasas(x: number, z: number): boolean {
  const B = BORDES_RIO;
  if (x > B.x0 - 52 && x < B.x1 + 52 && z > B.z0 - 52 && z < B.z1 + 76) return false;
  return Math.hypot(x, z) < 900 && !ocupadoPorVistasRio(x, z);
}

export interface EscenarioRio {
  grupo: THREE.Group;
  /** `llegada`: el Portal del paseo; `sidney`: el de la terraza. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, sidney: FaseApertura): void;
}

/** `seCaen`: los puestos de los salientes que se caen (no se dibujan aquí, decisión 141). */
export function crearRio(t: Corcovado, seCaen: ReadonlySet<number>): EscenarioRio {
  const grupo = new THREE.Group();
  grupo.name = 'rio';
  // En su sitio del mundo: lejos de todo y con el suelo a 1860 m.
  grupo.position.set(CENTRO_RIO.x, SUELO_RIO, CENTRO_RIO.z);
  // El cielo del atardecer: violeta arriba, naranja en el horizonte; y el sol, sobre el mar.
  const cielo = crearCielo(0x6f62b4, 0xffa872);
  cielo.add(crearSolPoniente());
  const ciudad = crearCiudad({
    semilla: 8130,
    cuantos: 640,
    colores: [0xf6e8d8, 0xf0d0b0, 0xe8c0b0, 0xfaf0e4, 0xd8c0c0, 0xf0dcc0, 0xc8b8c4],
    plantas: [3, 11],
    extension: 900,
    libre: libreParaCasas,
  });
  const olas = texturaOlas();
  const cascada = crearCascada();
  const arcos = crearArcos();
  const vistas = crearVistasRio();
  // Lo del paseo que no se mueve y es de un color liso, en una sola llamada (las plumas, por los dos lados).
  const fiesta = conSombra(fundir([...crearCarroza(), ...crearTrencito()]));
  (fiesta.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo. Las 9 marcas de su tanda, de València a Río, encendidas.
  const llegada = crearPortal(9, 0);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_RIO.x, 0, PORTAL_LLEGADA_RIO.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia Sídney, en la terraza: con la tanda siguiente de marcas (de Sídney en adelante), apagadas.
  const sidney = crearPortal(9);
  sidney.grupo.position.set(PORTAL_SIDNEY.x - PORTAL.x, CORCOVADO.alto - TORRES.alto, PORTAL_SIDNEY.z - PORTAL.z);
  grupo.add(cielo, crearSuelo(olas), crearMontana(), cascada.grupo, crearSalientes(t, seCaen), crearArriba(olas), crearCristo(), arcos.grupo, crearCasas(), fiesta, ...crearGuirnaldas(), crearSelva(), vistas.grupo, ciudad, giro, sidney.grupo);
  const medioViaje = PILARES_LAPA[PILARES_LAPA.length - 1]! - 5;
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseSidney) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      vistas.actualizar(tiempo);
      cascada.mapa.offset.y = (tiempo * 0.55) % 1;
      // El tranvía, de un lado a otro de los Arcos, despacio y parando en cada punta.
      const f = (tiempo / 44) % 1;
      const q = f < 0.5 ? f * 2 : 2 - f * 2;
      arcos.tranvia.position.x = THREE.MathUtils.lerp(-medioViaje, medioViaje, THREE.MathUtils.smoothstep(q, 0.08, 0.92));
      llegada.animar(tiempo, faseLlegada);
      sidney.animar(tiempo, faseSidney);
    },
  };
}
