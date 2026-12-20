/*
 * MACHU PICCHU que se ve (decisión 145): la mañana entre nubes, con el sol aún
 * bajo por el este. EL HUAYNA PICCHU, de granito gris con musgo y matas
 * verdes; sus escalones incas (los salientes de la subida), los tres ANDENES
 * de hierba con su murete y, arriba, la CUMBRE con su roca. Abajo, el CAMINO
 * INCA de losas desde el Portal de llegada, entre CHOZAS de techo de paja;
 * la PORTADA de piedra en su muro, con el hueco en trapecio; y la PLAZA
 * SAGRADA, entre las casas de piedra sin tejado, el TEMPLO DEL SOL (redondo)
 * y el INTIHUATANA en su plataforma. A los lados, los ANDENES de cultivo, en
 * escalones. La bandera del Perú, árboles de flores rojas y rocas. El PORTAL
 * DE LLEGADA (el de Madrid, girado) y, arriba, el PORTAL HACIA RUSIA. Las
 * vistas lejanas (los Andes, el valle y el río, las nubes…), en
 * machuPicchuLejos.ts.
 *
 * Todo por código y de diseño propio, inspirado en el sitio de verdad. Lo que
 * se pisa y lo que choca sale de reglas/machuPicchu.ts; lo dibujado no
 * sobresale de ahí (decisión 126).
 * Marco de Machu Picchu: y = 0 el suelo (2310 m), el origen en el medio del pie
 * del pico, +z al norte (hacia el pico; el oeste, +x).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearAzar, entre } from '../reglas/azar.ts';
import { TORRES } from '../reglas/madrid.ts';
import {
  ANDENES_LADO,
  ANDENES_MACHU_PICCHU,
  ARBOLES_MACHU_PICCHU,
  BANDERA_PERU,
  BORDES_MACHU_PICCHU,
  CENTRO_MACHU_PICCHU,
  CHOZA,
  CHOZAS,
  CUMBRE_MACHU_PICCHU,
  GROSOR_ANDEN_MACHU_PICCHU,
  GROSOR_CUMBRE_MACHU_PICCHU,
  HUAYNA,
  INTIHUATANA,
  MURETE_MACHU_PICCHU,
  PORTADA,
  PORTAL_LLEGADA_MACHU_PICCHU,
  PORTAL_RUSIA,
  RECINTO,
  RECINTOS,
  ROCAS_MACHU_PICCHU,
  ROCA_CIMA,
  SUELO_MACHU_PICCHU,
  TEMPLO_SOL,
  medioLadoHuayna,
  zCaraSalienteHuayna,
  type Huayna,
} from '../reglas/machuPicchu.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import { caja, encimaDe, fundir, juntar, lienzo, mate, plano } from './formas.ts';
import { crearSolManana, crearVistasMachuPicchu } from './machuPicchuLejos.ts';
import { crearPortal } from './puerta.ts';
import { crearCielo } from './valencia.ts';

const malla = (color: number, ...piezas: THREE.BufferGeometry[]) => new THREE.Mesh(juntar(piezas), mate(color));
/** Para juntar en una malla piezas con y sin índice: todas sin. */
const sinIndice = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
const conSombra = <T extends THREE.Mesh>(m: T): T => {
  m.castShadow = m.receiveShadow = true;
  return m;
};

/* ---------- Los colores ---------- */

const GRANITO = 0x8a857a;
const GRANITO_CLARO = 0xa8a294;
const HIERBA = 0x7a9e4a;
const PAJA = 0xc8a45a;

/* ---------- Las texturas ---------- */

/** La piedra inca: bloques de granito de formas distintas, bien encajados, con las juntas finas. 4 × 4 m. */
function texturaPiedraInca(): THREE.CanvasTexture {
  const azar = crearAzar(1611);
  return lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#5a564e';
    ctx.fillRect(0, 0, 256, 256);
    let y = 0;
    while (y < 256) {
      const alto = entre(azar, 22, 40);
      let x = -entre(azar, 0, 30);
      while (x < 256) {
        const ancho = entre(azar, 28, 64);
        const c = entre(azar, 0.86, 1.08);
        ctx.fillStyle = `rgb(${Math.round(160 * c)},${Math.round(153 * c)},${Math.round(138 * c)})`;
        ctx.beginPath();
        ctx.roundRect(x + 1.5, y + 1.5, ancho - 3, Math.min(alto, 256 - y) - 3, 7);
        ctx.fill();
        // Un poco de luz arriba y de sombra abajo: los bloques se ven abombados.
        ctx.fillStyle = 'rgba(255,255,240,0.1)';
        ctx.fillRect(x + 4, y + 3, ancho - 8, 4);
        ctx.fillStyle = 'rgba(40,36,30,0.14)';
        ctx.fillRect(x + 4, y + alto - 8, ancho - 8, 4);
        x += ancho;
      }
      y += alto;
    }
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = azar() < 0.5 ? 'rgba(110,130,70,0.22)' : 'rgba(60,56,50,0.16)';
      ctx.beginPath();
      ctx.arc(azar() * 256, azar() * 256, 2 + azar() * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** La roca del pico: granito gris, con grietas, líquenes claros y manchas de musgo y matas. 16 × 16 m. */
function texturaRoca(): THREE.CanvasTexture {
  const azar = crearAzar(1612);
  return lienzo(512, 512, (ctx) => {
    ctx.fillStyle = '#7e796e';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const c = entre(azar, 0.78, 1.14);
      ctx.fillStyle = `rgba(${Math.round(130 * c)},${Math.round(125 * c)},${Math.round(114 * c)},0.5)`;
      ctx.beginPath();
      ctx.ellipse(azar() * 512, azar() * 512, 10 + azar() * 40, 6 + azar() * 22, azar() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(46,42,36,0.5)';
    for (let i = 0; i < 34; i++) {
      ctx.lineWidth = 1 + azar() * 2.5;
      ctx.beginPath();
      let [x, y] = [azar() * 512, azar() * 512];
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) ctx.lineTo((x += entre(azar, -30, 30)), (y += entre(azar, 10, 40)));
      ctx.stroke();
    }
    // El musgo y las matas: verdes, más en las repisas (bandas) que en el resto.
    for (let i = 0; i < 200; i++) {
      const banda = azar() < 0.88;
      const y = banda ? Math.floor(azar() * 6) * 85 + entre(azar, -10, 14) : azar() * 512;
      ctx.fillStyle = ['rgba(74,110,48,0.75)', 'rgba(98,132,58,0.7)', 'rgba(58,90,40,0.8)'][i % 3]!;
      ctx.beginPath();
      ctx.ellipse(azar() * 512, y, 10 + azar() * 40, 5 + azar() * 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = 'rgba(214,210,170,0.32)';
      ctx.beginPath();
      ctx.arc(azar() * 512, azar() * 512, 2 + azar() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** La hierba de la plaza y los andenes: verde, con matas más oscuras y florecitas. 8 × 8 m. */
function texturaHierba(): THREE.CanvasTexture {
  const azar = crearAzar(1613);
  return lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#7ea44c';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = azar() < 0.5 ? 'rgba(84,124,52,0.35)' : 'rgba(150,186,92,0.3)';
      ctx.fillRect(azar() * 256, azar() * 256, 2 + azar() * 5, 2 + azar() * 5);
    }
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = azar() < 0.5 ? '#f4e46a' : '#f8f4ec';
      ctx.fillRect(azar() * 256, azar() * 256, 2, 2);
    }
  });
}

/** Las losas del camino inca: piedras planas, irregulares, con hierba entre las juntas. 4 × 4 m. */
function texturaCamino(): THREE.CanvasTexture {
  const azar = crearAzar(1614);
  return lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#6a7a46';
    ctx.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 6; i++) {
        const c = entre(azar, 0.85, 1.1);
        ctx.fillStyle = `rgb(${Math.round(168 * c)},${Math.round(160 * c)},${Math.round(144 * c)})`;
        ctx.beginPath();
        const [x, y] = [i * 43 + entre(azar, -4, 4), j * 43 + entre(azar, -4, 4)];
        ctx.moveTo(x + entre(azar, 2, 8), y + 3);
        ctx.lineTo(x + 40 - entre(azar, 2, 8), y + entre(azar, 2, 6));
        ctx.lineTo(x + 40, y + 38 - entre(azar, 2, 8));
        ctx.lineTo(x + 36 - entre(azar, 2, 8), y + 40);
        ctx.lineTo(x + 3, y + 40 - entre(azar, 2, 6));
        ctx.closePath();
        ctx.fill();
      }
  });
}

/** El techo de paja (el «ichu»): hebras doradas en filas que se solapan. 2 × 2 m. */
function texturaPaja(): THREE.CanvasTexture {
  const azar = crearAzar(1615);
  return lienzo(128, 128, (ctx) => {
    ctx.fillStyle = '#b8944e';
    ctx.fillRect(0, 0, 128, 128);
    for (let fila = 0; fila < 8; fila++) {
      for (let i = 0; i < 70; i++) {
        const x = azar() * 128;
        const y = fila * 16 + azar() * 4;
        ctx.strokeStyle = azar() < 0.5 ? 'rgba(230,200,120,0.7)' : 'rgba(140,108,56,0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + entre(azar, -2, 2), y + 18);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(90,66,30,0.35)';
      ctx.fillRect(0, fila * 16 + 15, 128, 2);
    }
  });
}

/** La bandera del Perú: roja, blanca y roja, en franjas de pie. */
function texturaBandera(): THREE.CanvasTexture {
  return lienzo(
    96,
    64,
    (ctx) => {
      ctx.fillStyle = '#d91023';
      ctx.fillRect(0, 0, 96, 64);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(32, 0, 32, 64);
    },
    false,
  );
}

/** Las coordenadas de la textura, en metros (una vuelta cada `mide` m): `cara`, en un paño de pie; si no, en el suelo. */
function enMetros(g: THREE.BufferGeometry, mide: number, cara: 'x' | 'z' | false): THREE.BufferGeometry {
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (cara === 'z' ? p.getZ(i) : p.getX(i)) / mide, (cara ? p.getY(i) : p.getZ(i)) / mide);
  return g;
}
const suelo = (x0: number, x1: number, z0: number, z1: number, y: number, mide = 8) => enMetros(plano(x0, x1, z0, z1, y), mide, false);
/** Una caja con la textura en metros en sus seis caras (lo que mira a ±x, con z; lo demás, con x). */
function cajaPiedra(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mide = 4): THREE.BufferGeometry {
  const g = caja(x0, x1, y0, y1, z0, z1);
  const p = g.attributes.position!;
  const n = g.attributes.normal!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x / mide, z / mide);
    else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z / mide, y / mide);
    else uv.setXY(i, x / mide, y / mide);
  }
  return g;
}

/* ---------- El Huayna Picchu ---------- */

/**
 * El contorno del pico a una altura: el cuadrado de medio lado `w` con las
 * esquinas redondas (de `r` m), siempre con los mismos puntos y en el mismo
 * orden (para coser un anillo con el siguiente). Empieza en la cara de la
 * subida (z = −w) y da la vuelta. Cada punto lleva también si es de lo llano de
 * esa cara (y lo que se ha andado por el contorno, para la textura).
 */
function contornoPico(w: number, r: number): { x: number; z: number; cara: boolean; s: number }[] {
  const c = w - r;
  const LLANO = 8;
  const ARCO = 6;
  const puntos: { x: number; z: number; cara: boolean; s: number }[] = [];
  let s = 0;
  const meter = (x: number, z: number, cara: boolean) => {
    const u = puntos[puntos.length - 1];
    if (u) s += Math.hypot(x - u.x, z - u.z);
    puntos.push({ x, z, cara, s });
  };
  // Los cuatro lados: delante (−z), derecha (+x), detrás (+z) e izquierda (−x), cada uno con su esquina.
  const lados: [number, number, number, number][] = [
    [1, 0, 0, -1],
    [0, 1, 1, 0],
    [-1, 0, 0, 1],
    [0, -1, -1, 0],
  ];
  for (const [k, [dx, dz, nx, nz]] of lados.entries()) {
    for (let i = 0; i < LLANO; i++) {
      const t = -c + (2 * c * i) / LLANO;
      meter(nx * w + dx * t, nz * w + dz * t, k === 0);
    }
    // La esquina: de la normal de este lado a la del siguiente.
    const a0 = Math.atan2(nz, nx);
    for (let i = 0; i < ARCO; i++) {
      const a = a0 + ((Math.PI / 2) * i) / ARCO;
      meter(nx * c + dx * c + Math.cos(a) * r, nz * c + dz * c + Math.sin(a) * r, false);
    }
  }
  return puntos;
}

/**
 * El pico: anillos de roca, cada uno con la forma de lo que choca a su altura
 * y un poco metido (la roca, irregular, nunca se sale: decisión 126; por la
 * cara de la subida, casi nada, para que los escalones salgan de ella), con
 * manchas de selva. Arriba lo tapa la cumbre.
 */
function crearPico(roca: THREE.Texture): THREE.Mesh {
  const ANILLOS = 60;
  const arriba = HUAYNA.alto - GROSOR_CUMBRE_MACHU_PICCHU + 0.3;
  const pos: number[] = [];
  const uv: number[] = [];
  const color: number[] = [];
  const [gris, claro, selva, selvaClara] = [0xd8d3c8, 0xf2eee6, 0x6e9e52, 0x92bc70].map((h) => new THREE.Color(h));
  const k = new THREE.Color();
  let n = 0;
  for (let j = 0; j <= ANILLOS; j++) {
    const h = -0.5 + ((arriba + 0.5) * j) / ANILLOS;
    const w = medioLadoHuayna(h) - 0.05;
    const anillo = contornoPico(w, w * HUAYNA.redondo);
    n = anillo.length;
    for (const [i, q] of anillo.entries()) {
      // Lo que se mete la roca: poco abajo (por el suelo se anda alrededor) y en la cara de la subida.
      const ruido = 0.5 + 0.3 * Math.sin(i * 1.7 + j * 0.9) + 0.2 * Math.sin(i * 0.53 - j * 0.41 + 2);
      const hondo = (q.cara ? 0.25 : h < 3 ? 0.3 : 1.8) * Math.min(Math.max(ruido, 0), 1);
      const l = Math.hypot(q.x, q.z) || 1;
      pos.push(q.x - (q.x / l) * hondo, h, q.z - (q.z / l) * hondo);
      uv.push(q.s / 16, h / 16);
      // La selva, a manchas (más en los lados y por detrás que en la cara de la subida).
      const verde = 0.5 + 0.5 * Math.sin(i * 0.37 + j * 0.23 + Math.sin(j * 0.31 + i * 0.11) * 3);
      k.copy(gris).lerp(claro, 0.5 + 0.5 * Math.sin(i * 2.3 + j * 1.3));
      if (verde > (q.cara ? 0.7 : 0.45)) k.lerp(verde > 0.8 ? selva : selvaClara, 0.85);
      color.push(k.r, k.g, k.b);
    }
  }
  const indices: number[] = [];
  for (let j = 0; j < ANILLOS; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i;
      const b = j * n + ((i + 1) % n);
      // Con la cara hacia fuera (si no, desde fuera no se ve la de delante: solo, por dentro, la de detrás).
      indices.push(a, a + n, b, b, a + n, b + n);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = conSombra(new THREE.Mesh(g.toNonIndexed(), new THREE.MeshStandardMaterial({ map: roca, vertexColors: true, roughness: 1, flatShading: true })));
  m.geometry.computeVertexNormals();
  m.name = 'huayna-picchu';
  return m;
}

/** Los escalones incas de la subida: de granito, el suelo con musgo y el canto claro (para que se distingan de la roca). */
function crearSalientes(t: Huayna, seCaen: ReadonlySet<number>): THREE.Group {
  const grupo = new THREE.Group();
  const cuerpos: THREE.BufferGeometry[] = [];
  const suelos: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const [i, v] of t.salientes.entries()) {
    if (seCaen.has(i)) continue; // los que se caen los dibuja bloques.ts (decisión 141)
    const h = v.y - SUELO_MACHU_PICCHU;
    const zc = zCaraSalienteHuayna(v) + 0.3;
    const z0 = zCaraSalienteHuayna(v) - v.fondo;
    const [x0, x1] = [v.u - v.ancho / 2, v.u + v.ancho / 2];
    cuerpos.push(caja(x0, x1, h - v.grosor, h - 0.22, z0, zc), caja(x0, x1, h - 0.22, h - 0.07, z0 + 0.14, zc));
    suelos.push(caja(x0, x1, h - 0.07, h, z0 + 0.14, zc));
    cantos.push(caja(x0, x1, h - 0.22, h, z0, z0 + 0.14));
  }
  grupo.add(conSombra(malla(0x6e6a62, ...cuerpos)), conSombra(malla(0x7aa04a, ...suelos)), conSombra(new THREE.Mesh(juntar(cantos), mate(0xffe2a0, { emissive: 0x6a5420 }))));
  return grupo;
}

/** Los andenes del pico y la cumbre: la losa de piedra, la hierba de encima, el murete y, arriba, la roca de la cima. */
function crearArriba(piedra: THREE.Texture, hierba: THREE.Texture): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'cumbre-huayna';
  const C = CUMBRE_MACHU_PICCHU;
  const H = HUAYNA.alto;
  const muro: THREE.BufferGeometry[] = [cajaPiedra(C.x0, C.x1, H - GROSOR_CUMBRE_MACHU_PICCHU, H - 0.02, C.z0, C.z1)];
  const pastos = [suelo(C.x0 + 0.1, C.x1 - 0.1, C.z0 + 0.1, C.z1 - 0.1, H, 8)];
  // El murete de la cumbre: por los lados y por detrás, justo por fuera de hasta donde se llega.
  const M = MURETE_MACHU_PICCHU.cumbre;
  muro.push(cajaPiedra(C.x0 - 0.25, C.x0 + 0.1, H, H + M, C.z0, C.z1), cajaPiedra(C.x1 - 0.1, C.x1 + 0.25, H, H + M, C.z0, C.z1), cajaPiedra(C.x0, C.x1, H, H + M, C.z1 - 0.1, C.z1 + 0.25));
  for (const b of ANDENES_MACHU_PICCHU) {
    const y = b.y - SUELO_MACHU_PICCHU;
    const r = b.rect;
    muro.push(cajaPiedra(r.x0, r.x1, y - GROSOR_ANDEN_MACHU_PICCHU, y - 0.02, r.z0, r.z1 + 0.3));
    pastos.push(suelo(r.x0 + 0.1, r.x1 - 0.1, r.z0 + 0.1, r.z1, y, 4));
    const A = MURETE_MACHU_PICCHU.anden;
    for (const [x0, x1] of [[r.x0 - 0.25, r.x0 + 0.1], [r.x1 - 0.1, r.x1 + 0.25]] as const) muro.push(cajaPiedra(x0, x1, y - 0.02, y + A, r.z0, r.z1 + 0.3));
  }
  // La roca de la cima: un canto rodado enorme, como mucho del tamaño de lo que choca.
  const R = ROCA_CIMA;
  const azar = crearAzar(1616);
  const roca = new THREE.IcosahedronGeometry(1, 2);
  const p = roca.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const k = 0.86 + 0.14 * Math.sin(p.getX(i) * 4.1 + p.getZ(i) * 3.3) * Math.cos(p.getY(i) * 2.7);
    p.setXYZ(i, p.getX(i) * (R.medio - 0.2) * k, (p.getY(i) * R.alto) / 2, p.getZ(i) * (R.medio - 0.2) * k);
  }
  roca.computeVertexNormals();
  roca.translate(R.x, H + R.alto / 2, R.z);
  // Unas matas por la cumbre (bajitas, pegadas al murete: no estorban).
  const matas = Array.from({ length: 16 }, () => {
    const [x, z] = azar() < 0.5 ? [azar() < 0.5 ? C.x0 + 0.6 : C.x1 - 0.6, entre(azar, C.z0 + 4, C.z1 - 1)] : [entre(azar, C.x0 + 1, C.x1 - 1), C.z1 - 0.6];
    return new THREE.IcosahedronGeometry(0.5, 0).scale(1, 0.6, 1).translate(x, H + 0.25, z);
  });
  const piso = new THREE.Mesh(mergeGeometries(pastos), encimaDe(new THREE.MeshStandardMaterial({ map: hierba, roughness: 1 })));
  piso.receiveShadow = true;
  grupo.add(
    conSombra(new THREE.Mesh(mergeGeometries(muro), new THREE.MeshStandardMaterial({ map: piedra, roughness: 0.95 }))),
    conSombra(new THREE.Mesh(roca, mate(GRANITO, { flatShading: true }))),
    conSombra(malla(0x4e7a36, ...matas)),
    piso,
  );
  return grupo;
}

/* ---------- La ciudadela ---------- */

/** Un hueco en trapecio (las puertas y ventanas incas): medio ancho abajo y arriba, de y0 a y1. */
function trapecio(x: number, abajo: number, arriba: number, y0: number, y1: number): THREE.Shape {
  const f = new THREE.Shape();
  f.moveTo(x - abajo, y0);
  f.lineTo(x + abajo, y0);
  f.lineTo(x + arriba, y1);
  f.lineTo(x - arriba, y1);
  f.closePath();
  return f;
}

/** La portada: el muro con su hueco en trapecio y el dintel de una pieza; y el muro de los lados. */
function crearPortada(piedra: THREE.Texture): THREE.Mesh[] {
  const P = PORTADA;
  const cuerpo = new THREE.Shape();
  cuerpo.moveTo(-P.cuerpo, 0);
  cuerpo.lineTo(P.cuerpo, 0);
  cuerpo.lineTo(P.cuerpo, P.alto);
  cuerpo.lineTo(-P.cuerpo, P.alto);
  cuerpo.closePath();
  cuerpo.holes.push(trapecio(0, P.hueco.abajo, P.hueco.arriba, -0.01, P.dintel));
  const frente = new THREE.ExtrudeGeometry(cuerpo, { depth: 2 * P.fondo, bevelEnabled: false }).translate(0, 0, P.z - P.fondo);
  enMetros(frente, 4, 'x');
  const lados = [-1, 1].map((s) => cajaPiedra(Math.min(s * P.cuerpo, s * P.muro.x1), Math.max(s * P.cuerpo, s * P.muro.x1), 0, P.muro.alto, P.z - P.muro.fondo, P.z + P.muro.fondo));
  const dintel = caja(-P.hueco.arriba - 0.6, P.hueco.arriba + 0.6, P.dintel, P.dintel + 0.55, P.z - P.fondo - 0.01, P.z + P.fondo + 0.01);
  return [conSombra(new THREE.Mesh(mergeGeometries([frente, ...lados].map(sinIndice)), new THREE.MeshStandardMaterial({ map: piedra, roughness: 0.95 }))), conSombra(malla(GRANITO_CLARO, dintel))];
}

/** Las chozas: el muro de piedra (con su puerta oscura hacia el camino) y el techo de paja a dos aguas. */
function crearChozas(piedra: THREE.Texture, paja: THREE.Texture): THREE.Mesh[] {
  const C = CHOZA;
  const muros: THREE.BufferGeometry[] = [];
  const techos: THREE.BufferGeometry[] = [];
  const puertas: THREE.BufferGeometry[] = [];
  const [mx, mz] = [C.mx - 0.3, C.mz - 0.3];
  const caida = Math.atan2(C.alto - C.muro, C.mx);
  for (const [x, z] of CHOZAS) {
    muros.push(cajaPiedra(x - mx, x + mx, 0, C.muro, z - mz, z + mz, 3));
    // Los hastiales: el triángulo de piedra de cada punta, hasta la cumbrera.
    for (const s of [-1, 1]) {
      const f = new THREE.Shape();
      f.moveTo(-mx, 0);
      f.lineTo(mx, 0);
      f.lineTo(0, C.alto - C.muro - 0.2);
      f.closePath();
      muros.push(enMetros(new THREE.ExtrudeGeometry(f, { depth: 0.4, bevelEnabled: false }).translate(x, C.muro, z + s * mz - (s > 0 ? 0.4 : 0)), 3, 'x'));
    }
    // El techo: dos faldones de paja, del alero (en el borde de lo que choca) a la cumbrera.
    const largo = Math.hypot(C.mx, C.alto - C.muro) - 0.05;
    for (const s of [-1, 1]) techos.push(enMetros(new THREE.BoxGeometry(largo, 0.25, 2 * C.mz).rotateZ(-s * caida).translate(x + (s * C.mx) / 2, (C.muro + C.alto) / 2 - 0.12, z), 2, 'z'));
    // La puerta, oscura, en el muro que da al camino.
    const s = Math.sign(-x);
    puertas.push(new THREE.ShapeGeometry(trapecio(0, 0.6, 0.45, 0, 1.9)).rotateY((s * Math.PI) / 2).translate(x + s * (mx + 0.01), 0, z));
  }
  return [
    conSombra(new THREE.Mesh(mergeGeometries(muros.map(sinIndice)), new THREE.MeshStandardMaterial({ map: piedra, roughness: 0.95 }))),
    conSombra(new THREE.Mesh(mergeGeometries(techos), new THREE.MeshStandardMaterial({ map: paja, roughness: 1 }))),
    malla(0x2a2420, ...puertas),
  ];
}

/** Las casas sin tejado, el Templo del Sol, el Intihuatana y sus huecos en trapecio (oscuros). */
function crearCiudadela(piedra: THREE.Texture): THREE.Mesh[] {
  const R = RECINTO;
  const muros: THREE.BufferGeometry[] = [];
  const remates: THREE.BufferGeometry[] = [];
  const huecos: THREE.BufferGeometry[] = [];
  for (const r of RECINTOS) {
    const dentro = r.x0 > 0 ? [r.x0, r.x0 + R.muro] : [r.x1 - R.muro, r.x1];
    const fuera = r.x0 > 0 ? [r.x1 - R.muro, r.x1] : [r.x0, r.x0 + R.muro];
    const zm = (r.z0 + r.z1) / 2;
    const partes = [
      [r.x0, r.x1, r.z0, r.z0 + R.muro],
      [r.x0, r.x1, r.z1 - R.muro, r.z1],
      [fuera[0]!, fuera[1]!, r.z0 + R.muro, r.z1 - R.muro],
      [dentro[0]!, dentro[1]!, r.z0 + R.muro, zm - R.puerta],
      [dentro[0]!, dentro[1]!, zm + R.puerta, r.z1 - R.muro],
    ] as const;
    for (const [x0, x1, z0, z1] of partes) {
      muros.push(cajaPiedra(x0, x1, 0, R.alto - 0.2, z0, z1, 3));
      remates.push(caja(x0, x1, R.alto - 0.2, R.alto, z0, z1));
    }
    // Dos hornacinas en trapecio en el muro de fuera de cada punta (miran a la plaza por los lados largos).
    const cx = (r.x0 + r.x1) / 2;
    for (const [z, s] of [[r.z0, -1], [r.z1, 1]] as const)
      for (const dx of [-2.4, 2.4]) huecos.push(new THREE.ShapeGeometry(trapecio(0, 0.42, 0.3, 0.9, 1.9)).rotateY(s > 0 ? 0 : Math.PI).translate(cx + dx, 0, z + s * 0.01));
  }
  // El Templo del Sol: redondo, de piedra fina, con sus dos ventanas en trapecio.
  const T = TEMPLO_SOL;
  const torre = new THREE.CylinderGeometry(T.r, T.r, T.alto - 0.3, 36, 1, true).translate(T.x, (T.alto - 0.3) / 2, T.z);
  const p = torre.attributes.position!;
  const uv = torre.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.atan2(p.getZ(i) - T.z, p.getX(i) - T.x) * T.r) / 3, p.getY(i) / 3);
  muros.push(torre);
  remates.push(new THREE.CylinderGeometry(T.r, T.r, 0.3, 36).translate(T.x, T.alto - 0.15, T.z), new THREE.CircleGeometry(T.r - 0.05, 36).rotateX(-Math.PI / 2).translate(T.x, T.alto - 0.32, T.z));
  for (const a of [-Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5, Math.PI]) {
    huecos.push(new THREE.ShapeGeometry(trapecio(0, 0.45, 0.32, 2.8, 4.1)).rotateY(Math.PI / 2 - a).translate(T.x + Math.cos(a) * (T.r + 0.02), 0, T.z + Math.sin(a) * (T.r + 0.02)));
  }
  // El Intihuatana: la plataforma de piedra y la roca tallada (el poste y su base).
  const I = INTIHUATANA;
  muros.push(cajaPiedra(I.x - I.m, I.x + I.m, 0, I.plataforma, I.z - I.m, I.z + I.m, 3));
  remates.push(caja(I.x - I.roca, I.x + I.roca, I.plataforma, 1.7, I.z - I.roca, I.z + I.roca), caja(I.x - 0.28, I.x + 0.18, 1.7, I.alto, I.z - 0.22, I.z + 0.3));
  return [conSombra(new THREE.Mesh(mergeGeometries(muros.map(sinIndice)), new THREE.MeshStandardMaterial({ map: piedra, roughness: 0.95 }))), conSombra(malla(GRANITO_CLARO, ...remates)), malla(0x2e2924, ...huecos)];
}

/** La bandera del Perú, en su mástil blanco: ondea. */
function crearBandera(): { mallas: THREE.Mesh[]; ondear(t: number): void } {
  const B = BANDERA_PERU;
  const mastil = conSombra(malla(0xf2f2ee, new THREE.CylinderGeometry(0.08, 0.11, B.alto, 10).translate(B.x, B.alto / 2, B.z), new THREE.SphereGeometry(0.16, 10, 8).translate(B.x, B.alto + 0.1, B.z)));
  const tela = new THREE.PlaneGeometry(2.7, 1.8, 12, 4).translate(1.35 + 0.1, B.alto - 1.1, 0);
  const quieta = Float32Array.from(tela.attributes.position!.array);
  const bandera = new THREE.Mesh(tela, new THREE.MeshStandardMaterial({ map: texturaBandera(), side: THREE.DoubleSide, roughness: 0.9 }));
  bandera.position.set(B.x, 0, B.z);
  bandera.castShadow = true;
  return {
    mallas: [mastil, bandera],
    ondear(t) {
      const p = tela.attributes.position!;
      for (let i = 0; i < p.count; i++) {
        const x = quieta[i * 3]!;
        p.setZ(i, Math.sin(x * 2.2 - t * 4) * 0.16 * (x / 2.8));
      }
      p.needsUpdate = true;
    },
  };
}

/** Los árboles de flores rojas y las rocas grandes. */
function crearArbolesYRocas(): THREE.Object3D[] {
  const azar = crearAzar(1617);
  const m = new THREE.Matrix4();
  const copa = (x: number, y: number, z: number, r: number) => new THREE.IcosahedronGeometry(r, 0).scale(1, 0.8, 1).translate(x, y, z);
  const flores = Array.from({ length: 16 }, () => {
    const [a, h] = [azar() * Math.PI * 2, entre(azar, -0.6, 0.7)];
    const q = Math.sqrt(1 - h * h) * 1.75;
    return new THREE.OctahedronGeometry(0.13, 0).translate(Math.cos(a) * q, 4.3 + h * 1.4, Math.sin(a) * q);
  });
  const arbol = fundir([
    malla(0x5a4232, new THREE.CylinderGeometry(0.16, 0.26, 3.6, 7).translate(0, 1.8, 0)),
    malla(0x3f6e34, copa(0, 4.3, 0, 1.8)),
    malla(0x4f8238, copa(0.7, 4.8, 0.4, 1.2), copa(-0.7, 4, -0.5, 1.15)),
    malla(0xd8323a, ...flores),
  ]);
  const arboles = new THREE.InstancedMesh(arbol.geometry, mate(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.95 }), ARBOLES_MACHU_PICCHU.length);
  ARBOLES_MACHU_PICCHU.forEach(([x, z], i) => {
    m.makeRotationY(i * 2.3).setPosition(x, 0, z);
    arboles.setMatrixAt(i, m);
  });
  arboles.castShadow = true;
  arboles.computeBoundingSphere();
  // Las rocas: cantos de granito medio enterrados, como mucho del tamaño de lo que choca.
  const rocas = ROCAS_MACHU_PICCHU.map(([x, z, r], i) => new THREE.IcosahedronGeometry(r - 0.05, 1).scale(1, 0.75, 0.9).rotateY(i * 1.7).translate(x, 0, z));
  return [arboles, conSombra(new THREE.Mesh(juntar(rocas), mate(GRANITO, { flatShading: true })))];
}

/** El suelo: la hierba, el camino inca de losas y los senderos de la plaza; los andenes de cultivo de los lados y la pirca del borde. */
function crearSuelo(piedra: THREE.Texture, hierba: THREE.Texture): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'suelo-machupicchu';
  const B = BORDES_MACHU_PICCHU;
  const A = ANDENES_LADO;
  const xFin = B.x1 + 1;
  const [z0, z1] = [B.z0 - 1, B.z1 + 1];
  const pastos: THREE.BufferGeometry[] = [suelo(-A.desde, A.desde, z0, z1, 0, 8)];
  const muros: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    for (let k = 0; k < A.cuantos; k++) {
      const [a, b] = [A.desde + A.ancho * k, k === A.cuantos - 1 ? xFin : A.desde + A.ancho * (k + 1)];
      const y = A.sube * (k + 1);
      pastos.push(suelo(Math.min(s * a, s * b), Math.max(s * a, s * b), z0, z1, y, 8));
      // El muro de cada escalón (mira a la plaza) y, en las puntas, su cara de lado.
      muros.push(cajaPiedra(Math.min(s * a, s * (a + 0.3)), Math.max(s * a, s * (a + 0.3)), y - A.sube - 0.05, y - 0.02, z0, z1));
      for (const z of [z0, z1]) muros.push(cajaPiedra(Math.min(s * a, s * b), Math.max(s * a, s * b), -0.3, y - 0.02, z - 0.15, z + 0.15));
    }
    // La cara de fuera del último andén, hasta bien abajo (donde empieza la ladera), y su pirca.
    muros.push(cajaPiedra(Math.min(s * xFin, s * (xFin + 0.6)), Math.max(s * xFin, s * (xFin + 0.6)), -40, A.sube * A.cuantos + 1, z0, z1));
  }
  // La pirca del borde de delante y la de detrás del pico, y la ladera que cae bajo el borde.
  for (const [za, zb] of [[z0 - 0.6, z0 + 0.1], [z1 - 0.1, z1 + 0.6]] as const) muros.push(cajaPiedra(-A.desde, A.desde, -40, 1.1, za, zb));
  const camino = [suelo(-3.2, 3.2, PORTAL_LLEGADA_MACHU_PICCHU.z + 12, PORTADA.z - PORTADA.fondo, 0.02, 4), suelo(-2.4, 2.4, PORTADA.z + PORTADA.fondo, -HUAYNA.abajo - 4, 0.02, 4), suelo(-30, 30, -50, -43, 0.02, 4), suelo(-36, -18, -97, -93, 0.02, 4), suelo(18, 36, -97, -93, 0.02, 4)];
  const piso = new THREE.Mesh(mergeGeometries(pastos), new THREE.MeshStandardMaterial({ map: hierba, roughness: 1 }));
  const losas = new THREE.Mesh(mergeGeometries(camino), encimaDe(new THREE.MeshStandardMaterial({ map: texturaCamino(), roughness: 0.95 }), 2));
  piso.receiveShadow = losas.receiveShadow = true;
  grupo.add(piso, losas, conSombra(new THREE.Mesh(mergeGeometries(muros), new THREE.MeshStandardMaterial({ map: piedra, roughness: 0.95 }))));
  return grupo;
}

export interface EscenarioMachuPicchu {
  grupo: THREE.Group;
  /** `llegada`: el Portal del camino inca; `rusia`: el de la cumbre. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, rusia: FaseApertura): void;
}

/** `seCaen`: los escalones de los salientes que se caen (no se dibujan aquí, decisión 141). */
export function crearMachuPicchu(t: Huayna, seCaen: ReadonlySet<number>): EscenarioMachuPicchu {
  const grupo = new THREE.Group();
  grupo.name = 'machupicchu';
  // En su sitio del mundo: lejos de todo y con el suelo a 2310 m.
  grupo.position.set(CENTRO_MACHU_PICCHU.x, SUELO_MACHU_PICCHU, CENTRO_MACHU_PICCHU.z);
  // El cielo de la mañana: azul limpio arriba, blanco de bruma en el horizonte, con el sol aún bajo.
  const cielo = crearCielo(0x5f97d0, 0xeef2f2);
  cielo.add(crearSolManana());
  const piedra = texturaPiedraInca();
  const hierba = texturaHierba();
  const vistas = crearVistasMachuPicchu();
  const bandera = crearBandera();
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo; con la segunda tanda de marcas y la de Machu Picchu encendida.
  const llegada = crearPortal(12);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_MACHU_PICCHU.x, 0, PORTAL_LLEGADA_MACHU_PICCHU.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia Rusia, en la cumbre: con Machu Picchu encendida.
  const rusia = crearPortal(12);
  rusia.grupo.position.set(PORTAL_RUSIA.x - PORTAL.x, HUAYNA.alto - TORRES.alto, PORTAL_RUSIA.z - PORTAL.z);
  grupo.add(
    cielo,
    crearSuelo(piedra, hierba),
    crearPico(texturaRoca()),
    crearSalientes(t, seCaen),
    crearArriba(piedra, hierba),
    ...crearPortada(piedra),
    ...crearChozas(piedra, texturaPaja()),
    ...crearCiudadela(piedra),
    ...bandera.mallas,
    ...crearArbolesYRocas(),
    vistas.grupo,
    giro,
    rusia.grupo,
  );
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseRusia) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      vistas.actualizar(tiempo);
      bandera.ondear(tiempo);
      llegada.animar(tiempo, faseLlegada);
      rusia.animar(tiempo, faseRusia);
    },
  };
}

/** El color del polvo que levantan los escalones (granito). */
export const POLVO_MACHU_PICCHU = 0x9a958a;
export { HIERBA, PAJA };
