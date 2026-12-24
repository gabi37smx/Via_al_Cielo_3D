/*
 * RUSIA que se ve (decisión 146): Moscú, una tarde de invierno nevando. LA
 * CATEDRAL DE SAN BASILIO: su torre central, de ladrillo rojo con franjas
 * blancas y frisos de arquillos (los «kokóshniki»), ancha abajo y estrecha
 * arriba; sus salientes de ladrillo con nieve encima; las tres GALERÍAS de
 * piedra blanca con su pretil y, en sus puntas, las CÚPULAS DE CEBOLLA de
 * colores (a rayas en espiral, a zigzag, a escamas, de oro); y la CUMBRE, con
 * la TIENDA octogonal (el chapitel) y su cupulita dorada. Abajo, la PLAZA
 * ROJA nevada: el MERCADO DE NAVIDAD (casetas de madera con lucecitas), el
 * gran ABETO adornado, el MONUMENTO a Minin y Pozharski, el LOBNOYE MESTO,
 * las farolas y unos muñecos de nieve; a un lado, la muralla roja del KREMLIN
 * con la torre SPÁSSKAYA (el reloj y la estrella roja); al otro, la fachada
 * de los almacenes GUM con sus luces; al fondo, el MUSEO DE HISTORIA. El
 * PORTAL DE LLEGADA (el de Madrid, girado) y, arriba, el PORTAL HACIA GRECIA.
 * Las vistas lejanas (el río, el Kremlin por dentro, la ciudad, la
 * Universidad…), en rusiaLejos.ts.
 *
 * Todo por código y de diseño propio, inspirado en el sitio de verdad. Lo que
 * se pisa y lo que choca sale de reglas/rusia.ts; lo dibujado no sobresale de
 * ahí (decisión 126).
 * Marco de Rusia: y = 0 el suelo (2460 m), el origen en el medio del pie de la
 * torre, +z hacia la catedral (el sur); el Kremlin, +x.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearAzar, entre } from '../reglas/azar.ts';
import { TORRES } from '../reglas/madrid.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import {
  ABETO,
  BORDES_RUSIA,
  CASETA,
  CASETAS,
  CENTRO_RUSIA,
  CUMBRE_RUSIA,
  CUPULA_RUSIA,
  FAROLAS_RUSIA,
  GALERIAS_RUSIA,
  GROSOR_CUMBRE_RUSIA,
  GROSOR_GALERIA_RUSIA,
  LOBNOYE,
  MONUMENTO,
  MUNECO,
  MUNECOS_NIEVE,
  PORTAL_GRECIA,
  PORTAL_LLEGADA_RUSIA,
  PRETIL_RUSIA,
  SAN_BASILIO,
  SPASSKAYA,
  SUELO_RUSIA,
  TIENDA_RUSIA,
  medioLadoSanBasilio,
  zCaraSalienteSanBasilio,
  type CupulaRusia,
  type SanBasilio,
} from '../reglas/rusia.ts';
import { caja, fundir, juntar, lienzo, mate, plano } from './formas.ts';
import { crearPortal } from './puerta.ts';
import { PLAZA_DIBUJADA, crearSolInvierno, crearVistasRusia } from './rusiaLejos.ts';
import { crearCielo } from './valencia.ts';

const malla = (color: number, ...piezas: THREE.BufferGeometry[]) => new THREE.Mesh(juntar(piezas), mate(color));
const conSombra = <T extends THREE.Mesh>(m: T): T => {
  m.castShadow = m.receiveShadow = true;
  return m;
};

/* ---------- Los colores ---------- */

const LADRILLO = 0xa8402e;
const PIEDRA_BLANCA = 0xeee8dc;
const NIEVE = 0xf4f7fb;
const ORO = 0xe8b440;

/* ---------- Las texturas ---------- */

/**
 * El ladrillo de la torre: hiladas rojas y, cada 8 m, una franja blanca con
 * su friso de arquillos (los kokóshniki) y unas ventanitas de arco. 8 × 8 m.
 */
function texturaTorre(): THREE.CanvasTexture {
  const azar = crearAzar(1621);
  return lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#8a3426';
    ctx.fillRect(0, 0, 256, 256);
    // Las hiladas (8 px = 25 cm), cada una desplazada media pieza.
    for (let y = 0; y < 256; y += 8)
      for (let x = (y / 8) % 2 ? -12 : 0; x < 256; x += 24) {
        const c = entre(azar, 0.88, 1.1);
        ctx.fillStyle = `rgb(${Math.round(176 * c)},${Math.round(70 * c)},${Math.round(50 * c)})`;
        ctx.fillRect(x + 1, y + 1, 22, 6);
      }
    // La franja blanca de arriba, con su friso de arquillos rojos.
    ctx.fillStyle = '#f2ece0';
    ctx.fillRect(0, 0, 256, 44);
    ctx.fillStyle = '#b4483a';
    for (let x = 0; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 4, 40);
      ctx.lineTo(x + 4, 24);
      ctx.quadraticCurveTo(x + 16, 2, x + 28, 24);
      ctx.lineTo(x + 28, 40);
      ctx.fill();
      ctx.fillStyle = '#f2ece0';
      ctx.beginPath();
      ctx.moveTo(x + 9, 40);
      ctx.lineTo(x + 9, 26);
      ctx.quadraticCurveTo(x + 16, 12, x + 23, 26);
      ctx.lineTo(x + 23, 40);
      ctx.fill();
      ctx.fillStyle = '#b4483a';
    }
    ctx.fillStyle = '#dcd4c4';
    ctx.fillRect(0, 44, 256, 4);
    // Un filete blanco a media altura y las ventanitas de arco, oscuras, con su marco blanco.
    ctx.fillStyle = '#f2ece0';
    ctx.fillRect(0, 150, 256, 6);
    for (const x of [40, 168]) {
      ctx.fillStyle = '#f2ece0';
      ctx.beginPath();
      ctx.roundRect(x - 2, 82, 28, 54, [14, 14, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#2a2a3a';
      ctx.beginPath();
      ctx.roundRect(x + 3, 88, 18, 46, [9, 9, 0, 0]);
      ctx.fill();
    }
  });
}

/** El suelo de la plaza: adoquines oscuros casi tapados por la nieve, con las rodadas pisadas más grises. 8 × 8 m. */
function texturaPlaza(): THREE.CanvasTexture {
  const azar = crearAzar(1622);
  return lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#9ea4ae';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 10)
      for (let x = (y / 10) % 2 ? -6 : 0; x < 256; x += 12) {
        const c = entre(azar, 0.8, 1.05);
        ctx.fillStyle = `rgb(${Math.round(96 * c)},${Math.round(100 * c)},${Math.round(110 * c)})`;
        ctx.fillRect(x + 1, y + 1, 10, 8);
      }
    // La nieve, a manchas grandes que lo tapan casi todo.
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = `rgba(${240 + Math.round(azar() * 15)},${244 + Math.round(azar() * 11)},255,${entre(azar, 0.55, 0.95)})`;
      ctx.beginPath();
      ctx.ellipse(azar() * 256, azar() * 256, 10 + azar() * 34, 8 + azar() * 22, azar() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(azar() * 256, azar() * 256, 2, 2);
    }
  });
}

/**
 * El dibujo de cada cúpula (a lo largo de su vuelta y de abajo arriba): 0, a
 * rayas verdes y blancas en espiral; 1, rojas y amarillas en espiral al
 * revés; 2, a zigzag azul y amarillo; 3, de oro; 4, a escamas verdes y
 * amarillas.
 */
function texturaCupula(dibujo: number): THREE.CanvasTexture {
  return lienzo(
    256,
    128,
    (ctx) => {
      if (dibujo === 3) {
        const g = ctx.createLinearGradient(0, 0, 0, 128);
        g.addColorStop(0, '#ffe28a');
        g.addColorStop(0.5, '#e8b440');
        g.addColorStop(1, '#b8862a');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 128);
        return;
      }
      const [a, b] = [['#2f8a4a', '#f4f0e4'], ['#c8302c', '#f4d04a'], ['#2a5aa8', '#f4d04a'], ['', ''], ['#2f8a4a', '#f4d04a']][dibujo]!;
      ctx.fillStyle = a!;
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = b!;
      if (dibujo === 0 || dibujo === 1) {
        // Rayas en espiral: cada una da media vuelta de abajo arriba.
        const s = dibujo === 0 ? 1 : -1;
        for (let k = -8; k < 16; k++) {
          const x = k * 32;
          ctx.beginPath();
          ctx.moveTo(x, 128);
          ctx.lineTo(x + 14, 128);
          ctx.lineTo(x + 14 + s * 128, 0);
          ctx.lineTo(x + s * 128, 0);
          ctx.fill();
        }
      } else if (dibujo === 2) {
        for (let y = 8; y < 128; y += 22) {
          ctx.beginPath();
          for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, y + (x / 16) % 2 * 10);
          for (let x = 256; x >= 0; x -= 16) ctx.lineTo(x, y + 7 + (x / 16) % 2 * 10);
          ctx.fill();
        }
      } else {
        for (let y = 0; y < 128; y += 16)
          for (let x = (y / 16) % 2 ? 8 : 0; x < 256; x += 16) {
            ctx.beginPath();
            ctx.moveTo(x + 8, y + 2);
            ctx.lineTo(x + 14, y + 9);
            ctx.lineTo(x + 8, y + 16);
            ctx.lineTo(x + 2, y + 9);
            ctx.fill();
          }
      }
    },
    true,
  );
}

const suelo = (x0: number, x1: number, z0: number, z1: number, y: number, mide = 8) => {
  const g = plano(x0, x1, z0, z1, y);
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / mide, p.getZ(i) / mide);
  return g;
};

/* ---------- La torre de San Basilio ---------- */

/**
 * El contorno de la torre a una altura: el cuadrado de medio lado `w` con las
 * esquinas redondas (de `r` m), siempre con los mismos puntos y en el mismo
 * orden, para coser un anillo con el siguiente (y lo andado, para la textura).
 */
function contornoTorre(w: number, r: number): { x: number; z: number; s: number }[] {
  const c = w - r;
  const LLANO = 6;
  const ARCO = 5;
  const puntos: { x: number; z: number; s: number }[] = [];
  let s = 0;
  const meter = (x: number, z: number) => {
    const u = puntos[puntos.length - 1];
    if (u) s += Math.hypot(x - u.x, z - u.z);
    puntos.push({ x, z, s });
  };
  const lados: [number, number, number, number][] = [
    [1, 0, 0, -1],
    [0, 1, 1, 0],
    [-1, 0, 0, 1],
    [0, -1, -1, 0],
  ];
  for (const [dx, dz, nx, nz] of lados) {
    for (let i = 0; i < LLANO; i++) {
      const t = -c + (2 * c * i) / LLANO;
      meter(nx * w + dx * t, nz * w + dz * t);
    }
    const a0 = Math.atan2(nz, nx);
    for (let i = 0; i < ARCO; i++) {
      const a = a0 + ((Math.PI / 2) * i) / ARCO;
      meter(nx * c + dx * c + Math.cos(a) * r, nz * c + dz * c + Math.sin(a) * r);
    }
  }
  // Cerrar la vuelta (el primero otra vez, con lo andado entero: la textura no da un salto).
  const p0 = puntos[0]!;
  meter(p0.x, p0.z);
  return puntos;
}

/** La torre: anillos de ladrillo, cada uno con la forma de lo que choca a su altura y un pelín metido (decisión 126). Arriba la tapa la cumbre. */
function crearTorre(textura: THREE.Texture): THREE.Mesh {
  const ANILLOS = 50;
  const arriba = SAN_BASILIO.alto - GROSOR_CUMBRE_RUSIA + 0.3;
  const pos: number[] = [];
  const uv: number[] = [];
  let n = 0;
  for (let j = 0; j <= ANILLOS; j++) {
    const h = -0.3 + ((arriba + 0.3) * j) / ANILLOS;
    const w = medioLadoSanBasilio(h) - 0.06;
    const anillo = contornoTorre(w, w * SAN_BASILIO.redondo);
    n = anillo.length;
    for (const q of anillo) {
      pos.push(q.x, h, q.z);
      uv.push(q.s / 8, h / 8);
    }
  }
  const indices: number[] = [];
  for (let j = 0; j < ANILLOS; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      indices.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = conSombra(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: textura, roughness: 0.95 })));
  m.name = 'san-basilio';
  return m;
}

/** Los salientes de la subida: de ladrillo, con nieve encima y el canto dorado (para que se distingan de la torre). */
function crearSalientes(t: SanBasilio, seCaen: ReadonlySet<number>): THREE.Group {
  const grupo = new THREE.Group();
  const cuerpos: THREE.BufferGeometry[] = [];
  const suelos: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const [i, v] of t.salientes.entries()) {
    if (seCaen.has(i)) continue; // los que se caen los dibuja bloques.ts (decisión 141)
    const h = v.y - SUELO_RUSIA;
    const zc = zCaraSalienteSanBasilio(v) + 0.3;
    const z0 = zCaraSalienteSanBasilio(v) - v.fondo;
    const [x0, x1] = [v.u - v.ancho / 2, v.u + v.ancho / 2];
    cuerpos.push(caja(x0, x1, h - v.grosor, h - 0.22, z0, zc), caja(x0, x1, h - 0.22, h - 0.07, z0 + 0.14, zc));
    suelos.push(caja(x0, x1, h - 0.07, h, z0 + 0.14, zc));
    cantos.push(caja(x0, x1, h - 0.22, h, z0, z0 + 0.14));
  }
  grupo.add(conSombra(malla(0x9a3a2a, ...cuerpos)), conSombra(malla(NIEVE, ...suelos)), conSombra(new THREE.Mesh(juntar(cantos), mate(0xffd27a, { emissive: 0x6a5420 }))));
  return grupo;
}

/**
 * Una cúpula de cebolla, apoyada en `y`: el tambor blanco con su friso rojo,
 * el bulbo (que se hincha y acaba en punta) y la cruz dorada. Mide
 * `CUPULA_RUSIA.alto` y no se sale de su radio (decisión 126).
 */
function geometriasCupula(c: { x: number; z: number; y: number }, escala = 1): { tambor: THREE.BufferGeometry[]; friso: THREE.BufferGeometry[]; bulbo: THREE.BufferGeometry; oro: THREE.BufferGeometry[] } {
  const R = CUPULA_RUSIA.r * escala;
  const TAMBOR = 1.4 * escala;
  const perfil = [
    [0.78, 0],
    [0.95, 0.3],
    [1, 0.62],
    [0.94, 0.95],
    [0.74, 1.3],
    [0.46, 1.66],
    [0.22, 2.02],
    [0.08, 2.32],
    [0, 2.45],
  ].map(([r, y]) => new THREE.Vector2(r! * R, y! * escala));
  const bulbo = new THREE.LatheGeometry(perfil, 16).translate(c.x, c.y + TAMBOR, c.z);
  const oroArriba = c.y + TAMBOR + 2.45 * escala;
  return {
    tambor: [new THREE.CylinderGeometry(0.8 * R, 0.84 * R, TAMBOR - 0.25 * escala, 12).translate(c.x, c.y + (TAMBOR - 0.25 * escala) / 2, c.z)],
    friso: [new THREE.CylinderGeometry(0.82 * R, 0.82 * R, 0.25 * escala, 12).translate(c.x, c.y + TAMBOR - 0.125 * escala, c.z)],
    bulbo,
    oro: [
      new THREE.CylinderGeometry(0.04 * escala, 0.04 * escala, 0.7 * escala, 5).translate(c.x, oroArriba + 0.3 * escala, c.z),
      new THREE.BoxGeometry(0.36 * escala, 0.06 * escala, 0.06 * escala).translate(c.x, oroArriba + 0.48 * escala, c.z),
      new THREE.BoxGeometry(0.22 * escala, 0.05 * escala, 0.05 * escala).rotateZ(-0.35).translate(c.x, oroArriba + 0.2 * escala, c.z),
    ],
  };
}

/** Todas las cúpulas (las de esta torre): una malla por dibujo, más los tambores, los frisos y las cruces. */
function crearCupulas(cupulas: readonly CupulaRusia[]): THREE.Object3D[] {
  const tambores: THREE.BufferGeometry[] = [];
  const frisos: THREE.BufferGeometry[] = [];
  const oros: THREE.BufferGeometry[] = [];
  const porDibujo = new Map<number, THREE.BufferGeometry[]>();
  for (const c of cupulas) {
    const g = geometriasCupula({ x: c.x, z: c.z, y: c.y - SUELO_RUSIA });
    tambores.push(...g.tambor);
    frisos.push(...g.friso);
    oros.push(...g.oro);
    porDibujo.set(c.color, [...(porDibujo.get(c.color) ?? []), g.bulbo]);
  }
  const mallas: THREE.Object3D[] = [];
  if (tambores.length) mallas.push(conSombra(malla(PIEDRA_BLANCA, ...tambores)), malla(LADRILLO, ...frisos), malla(ORO, ...oros));
  for (const [dibujo, bulbos] of porDibujo) {
    const m = conSombra(new THREE.Mesh(mergeGeometries(bulbos), new THREE.MeshStandardMaterial({ map: texturaCupula(dibujo), roughness: dibujo === 3 ? 0.35 : 0.6, metalness: dibujo === 3 ? 0.5 : 0 })));
    m.name = `cupulas-${dibujo}`;
    mallas.push(m);
  }
  return mallas;
}

/** Las galerías y la cumbre: la losa (piedra blanca con una franja de ladrillo), la nieve encima, los pretiles y la tienda de lo alto. */
function crearArriba(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'galerias-san-basilio';
  const blancas: THREE.BufferGeometry[] = [];
  const rojas: THREE.BufferGeometry[] = [];
  const nieves: THREE.BufferGeometry[] = [];
  const losa = (x0: number, x1: number, z0: number, z1: number, y: number, grosor: number) => {
    rojas.push(caja(x0, x1, y - grosor, y - grosor * 0.55, z0, z1));
    blancas.push(caja(x0, x1, y - grosor * 0.55, y - 0.06, z0, z1));
    nieves.push(caja(x0 + 0.02, x1 - 0.02, y - 0.06, y, z0 + 0.02, z1));
  };
  /** Un pretil de x0 a x1 (de y a y + alto): blanco, con su albardilla roja y nieve encima. */
  const pretil = (x0: number, x1: number, z0: number, z1: number, y: number, alto: number) => {
    blancas.push(caja(x0, x1, y, y + alto - 0.14, z0, z1));
    rojas.push(caja(x0, x1, y + alto - 0.14, y + alto - 0.04, z0, z1));
    nieves.push(caja(x0, x1, y + alto - 0.04, y + alto, z0, z1));
  };
  for (const g of GALERIAS_RUSIA) {
    const y = g.y - SUELO_RUSIA;
    const r = g.rect;
    // La losa entra un poco en la torre (no se ve el hueco con lo achaflanado de las esquinas).
    losa(r.x0, r.x1, r.z0, r.z1 + 1.2, y, GROSOR_GALERIA_RUSIA);
    const A = PRETIL_RUSIA.galeria;
    pretil(r.x0, r.x0 + 0.18, r.z0, r.z1 + 1.2, y, A);
    pretil(r.x1 - 0.18, r.x1, r.z0, r.z1 + 1.2, y, A);
  }
  const C = CUMBRE_RUSIA;
  const H = SAN_BASILIO.alto;
  losa(C.x0, C.x1, C.z0, C.z1, H, GROSOR_CUMBRE_RUSIA);
  const P = PRETIL_RUSIA.cumbre;
  pretil(C.x0, C.x0 + 0.2, C.z0, C.z1, H, P);
  pretil(C.x1 - 0.2, C.x1, C.z0, C.z1, H, P);
  pretil(C.x0, C.x1, C.z1 - 0.2, C.z1, H, P);
  // La tienda: el tambor octogonal blanco con sus arquillos, el chapitel de ocho caras y, arriba, la cupulita de oro.
  const T = TIENDA_RUSIA;
  const tambor = new THREE.CylinderGeometry(T.r - 0.1, T.r, 3.2, 8).translate(T.x, H + 1.6, T.z);
  const friso = new THREE.CylinderGeometry(T.r - 0.05, T.r - 0.05, 0.5, 8).translate(T.x, H + 3.45, T.z);
  const chapitel = new THREE.ConeGeometry(T.r - 0.25, 8.6, 8).translate(T.x, H + 3.7 + 4.3, T.z);
  const linterna = new THREE.CylinderGeometry(0.62, 0.66, 1.1, 8).translate(T.x, H + 12.6, T.z);
  const remate = geometriasCupula({ x: T.x, z: T.z, y: H + 13.15 }, 0.6);
  const tienda = conSombra(new THREE.Mesh(mergeGeometries([chapitel]), new THREE.MeshStandardMaterial({ map: texturaCupula(4), roughness: 0.6 })));
  grupo.add(
    conSombra(malla(PIEDRA_BLANCA, ...blancas, tambor, linterna)),
    conSombra(malla(LADRILLO, ...rojas, friso)),
    conSombra(malla(NIEVE, ...nieves)),
    tienda,
    conSombra(new THREE.Mesh(remate.bulbo, mate(ORO, { metalness: 0.5, roughness: 0.35 }))),
    malla(ORO, ...remate.oro),
  );
  return grupo;
}

/* ---------- La plaza ---------- */

/** Las casetas del mercado de Navidad: de madera, roja o verde, con el tejado de nieve, el mostrador hacia el pasillo y una tira de lucecitas. */
function crearCasetas(): THREE.Object3D[] {
  const C = CASETA;
  const piezas: THREE.Mesh[] = [];
  const luces: THREE.BufferGeometry[] = [];
  CASETAS.forEach(([x, z], i) => {
    const s = x < 0 ? 1 : -1; // hacia dónde da el mostrador (al pasillo del medio)
    const pared = i % 2 ? 0x2f6a3a : 0xa8302a;
    const xf = x + s * C.mx; // la cara del mostrador
    // La caseta, algo metida por el lado del mostrador: ahí, el hueco oscuro de la ventana (todo dentro de lo que choca).
    const xd = xf - s * 0.16;
    piezas.push(
      malla(pared, caja(Math.min(x - s * C.mx, xd), Math.max(x - s * C.mx, xd), 0, 2.2, z - C.mz, z + C.mz)),
      malla(pared, caja(Math.min(xd, xf), Math.max(xd, xf), 0, 1.0, z - C.mz, z + C.mz), caja(Math.min(xd, xf), Math.max(xd, xf), 2.0, 2.2, z - C.mz, z + C.mz)),
      malla(0x2a1e18, caja(Math.min(xd, xf - s * 0.04), Math.max(xd, xf - s * 0.04), 1.0, 2.0, z - C.mz, z + C.mz)),
      malla(0xc89a5a, caja(Math.min(xf - s * 0.3, xf), Math.max(xf - s * 0.3, xf), 0.95, 1.05, z - C.mz + 0.2, z + C.mz - 0.2)),
    );
    // El tejado a dos aguas, a lo largo de z, con nieve: un prisma dentro de la caja que choca.
    const forma = new THREE.Shape();
    forma.moveTo(-C.mx, 0);
    forma.lineTo(C.mx, 0);
    forma.lineTo(0, C.alto - 2.2);
    forma.closePath();
    const tejado = new THREE.ExtrudeGeometry(forma, { depth: 2 * C.mz, bevelEnabled: false }).translate(x, 2.2, z - C.mz);
    piezas.push(malla(NIEVE, tejado));
    for (let k = 0; k < 7; k++) luces.push(new THREE.SphereGeometry(0.06, 5, 4).translate(xf - s * 0.05, 2.12, z - C.mz + 0.2 + (k * (2 * C.mz - 0.4)) / 6));
  });
  const casetas = conSombra(fundir(piezas));
  casetas.name = 'casetas';
  const lucecitas = new THREE.Mesh(mergeGeometries(luces), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffc850, emissiveIntensity: 1.6 }));
  return [casetas, lucecitas];
}

/** El gran abeto: pisos de ramas, con nieve en las puntas, bolas rojas y doradas, lucecitas y la estrella. */
function crearAbeto(): THREE.Object3D[] {
  const A = ABETO;
  const azar = crearAzar(1623);
  const ramas: THREE.BufferGeometry[] = [];
  const nieve: THREE.BufferGeometry[] = [];
  const bolas: THREE.Mesh[] = [];
  const luces: THREE.BufferGeometry[] = [];
  const PISOS = 6;
  for (let k = 0; k < PISOS; k++) {
    const y0 = 1 + k * 1.7;
    const r = A.r * (1 - k / (PISOS + 0.6)) - 0.05;
    ramas.push(new THREE.ConeGeometry(r, 3, 10).translate(A.x, y0 + 1.5, A.z));
    nieve.push(new THREE.ConeGeometry(r * 0.55, 1.1, 10).translate(A.x, y0 + 2.45, A.z));
    for (let i = 0; i < 8; i++) {
      const a = azar() * Math.PI * 2;
      const q = r * entre(azar, 0.55, 0.8);
      bolas.push(malla(i % 2 ? 0xd8302c : ORO, new THREE.SphereGeometry(0.17, 8, 6).translate(A.x + Math.cos(a) * q, y0 + entre(azar, 0.5, 1.2), A.z + Math.sin(a) * q)));
      const b = azar() * Math.PI * 2;
      luces.push(new THREE.SphereGeometry(0.07, 5, 4).translate(A.x + Math.cos(b) * q * 0.95, y0 + entre(azar, 0.3, 1.4), A.z + Math.sin(b) * q * 0.95));
    }
  }
  const tronco = new THREE.CylinderGeometry(0.35, 0.45, 1.4, 8).translate(A.x, 0.7, A.z);
  const estrella = new THREE.OctahedronGeometry(0.55, 0).scale(1, 1.2, 0.4).translate(A.x, A.alto - 0.7, A.z);
  return [
    conSombra(malla(0x1f5a36, ...ramas)),
    malla(NIEVE, ...nieve),
    malla(0x5a3a26, tronco),
    conSombra(fundir(bolas)),
    new THREE.Mesh(mergeGeometries([...luces.map((g) => g.toNonIndexed()), estrella]), new THREE.MeshStandardMaterial({ color: 0xfff0b0, emissive: 0xffd060, emissiveIntensity: 1.8 })),
  ];
}

/** El monumento a Minin y Pozharski (el pedestal de granito con nieve y las dos figuras de bronce: uno de pie, que señala; el otro, sentado con su escudo), el Lobnoye Mesto, las farolas y los muñecos de nieve. */
function crearPlaza(): THREE.Object3D[] {
  const M = MONUMENTO;
  const y0 = M.pedestal;
  const granito = [caja(M.x - M.mx, M.x + M.mx, 0, y0 - 0.1, M.z - M.mz, M.z + M.mz)];
  const nieve = [caja(M.x - M.mx + 0.02, M.x + M.mx - 0.02, y0 - 0.1, y0, M.z - M.mz + 0.02, M.z + M.mz - 0.02)];
  const bronce = [
    // El de pie (Minin): el cuerpo con su túnica, la cabeza y el brazo que señala al Kremlin (+x).
    new THREE.CylinderGeometry(0.3, 0.5, 2.6, 8).translate(M.x - 0.2, y0 + 1.3, M.z - 0.6),
    new THREE.SphereGeometry(0.26, 8, 6).translate(M.x - 0.2, y0 + 2.85, M.z - 0.6),
    new THREE.CylinderGeometry(0.09, 0.09, 1, 6).rotateZ(Math.PI / 2 - 0.4).translate(M.x + 0.3, y0 + 2.55, M.z - 0.6),
    // El sentado (Pozharski): el asiento, el cuerpo, la cabeza y el escudo redondo apoyado.
    caja(M.x - 0.6, M.x + 0.4, y0, y0 + 0.9, M.z + 0.2, M.z + 1.2),
    new THREE.CylinderGeometry(0.28, 0.4, 1.4, 8).translate(M.x - 0.1, y0 + 1.6, M.z + 0.7),
    new THREE.SphereGeometry(0.24, 8, 6).translate(M.x - 0.1, y0 + 2.5, M.z + 0.7),
    new THREE.CylinderGeometry(0.55, 0.55, 0.08, 14).rotateZ(Math.PI / 2).translate(M.x + 0.55, y0 + 0.8, M.z + 0.7),
  ];
  // Lo de bronce cabe en la caja de las figuras (M.figuras).
  const L = LOBNOYE;
  const piedra = [new THREE.CylinderGeometry(L.r - 0.05, L.r - 0.05, L.alto - 0.35, 24).translate(L.x, (L.alto - 0.35) / 2, L.z), new THREE.CylinderGeometry(L.r - 0.05, L.r - 0.05, 0.3, 24, 1, true).translate(L.x, L.alto - 0.2, L.z)];
  const nieveL = [new THREE.CylinderGeometry(L.r - 0.3, L.r - 0.3, 0.06, 24).translate(L.x, L.alto - 0.32, L.z)];
  // Las farolas: el poste negro, el farol encendido y su tejadillo.
  const postes: THREE.BufferGeometry[] = [];
  const faroles: THREE.BufferGeometry[] = [];
  for (const [x, z] of FAROLAS_RUSIA) {
    postes.push(new THREE.CylinderGeometry(0.07, 0.12, 4.5, 6).translate(x, 2.25, z), new THREE.ConeGeometry(0.17, 0.25, 6).translate(x, 4.88, z));
    faroles.push(new THREE.CylinderGeometry(0.16, 0.12, 0.4, 6).translate(x, 4.6, z));
  }
  // Los muñecos de nieve: tres bolas, los botones, la nariz de zanahoria y la bufanda.
  const bolasNieve: THREE.BufferGeometry[] = [];
  const negro: THREE.BufferGeometry[] = [];
  const zanahorias: THREE.BufferGeometry[] = [];
  const bufandas: THREE.BufferGeometry[] = [];
  for (const [x, z] of MUNECOS_NIEVE) {
    const r = MUNECO.r - 0.08;
    bolasNieve.push(new THREE.SphereGeometry(r, 12, 8).translate(x, r - 0.06, z), new THREE.SphereGeometry(0.4, 12, 8).translate(x, 1.18, z), new THREE.SphereGeometry(0.26, 10, 8).translate(x, 1.6, z));
    // La cara, hacia el centro de la plaza.
    const s = x < 0 ? 1 : -1;
    negro.push(...[0.95, 1.15, 1.35].map((y) => new THREE.SphereGeometry(0.045, 5, 4).translate(x + s * Math.sqrt(0.4 ** 2 - (y - 1.18) ** 2), y, z)));
    negro.push(...[-0.08, 0.08].map((dz) => new THREE.SphereGeometry(0.035, 5, 4).translate(x + s * 0.23, 1.68, z + dz)));
    zanahorias.push(new THREE.ConeGeometry(0.05, 0.22, 6).rotateZ(-s * (Math.PI / 2)).translate(x + s * 0.32, 1.6, z));
    bufandas.push(new THREE.TorusGeometry(0.3, 0.07, 6, 14).rotateX(Math.PI / 2).translate(x, 1.42, z));
  }
  return [
    conSombra(malla(0x7a5a52, ...granito)),
    malla(NIEVE, ...nieve, ...nieveL),
    conSombra(new THREE.Mesh(juntar(bronce), mate(0x4e5e4a, { metalness: 0.4, roughness: 0.5 }))),
    conSombra(malla(PIEDRA_BLANCA, ...piedra)),
    conSombra(malla(0x24242a, ...postes, ...negro)),
    new THREE.Mesh(juntar(faroles), mate(0xffe2a0, { emissive: 0xffc060, emissiveIntensity: 1.5 })),
    conSombra(malla(0xffffff, ...bolasNieve)),
    malla(0xf08a2a, ...zanahorias),
    malla(0xc8302c, ...bufandas),
  ];
}

/** La torre Spásskaya: el cuerpo de ladrillo con sus remates blancos, el reloj (hacia la plaza y hacia la catedral), el chapitel verde y la estrella roja. */
function crearSpasskaya(): THREE.Object3D[] {
  const S = SPASSKAYA;
  const cx = (S.x0 + S.x1) / 2;
  const cz = (S.z0 + S.z1) / 2;
  const rojo = [
    caja(S.x0 + 0.05, S.x1 - 0.05, 0, S.alto - 0.05, S.z0 + 0.05, S.z1 - 0.05),
    caja(cx - 3.6, cx + 3.6, S.alto, S.alto + 4, cz - 3.6, cz + 3.6),
    new THREE.CylinderGeometry(2.6, 2.9, 3, 8).translate(cx, S.alto + 5.5, cz),
  ];
  const blanco = [
    caja(S.x0, S.x1, S.alto - 1.2, S.alto - 0.6, S.z0, S.z1),
    ...[
      [S.x0 + 0.4, S.z0 + 0.4],
      [S.x0 + 0.4, S.z1 - 0.4],
      [S.x1 - 0.4, S.z0 + 0.4],
      [S.x1 - 0.4, S.z1 - 0.4],
    ].map(([x, z]) => new THREE.ConeGeometry(0.4, 2.4, 4).translate(x!, S.alto + 1.2, z!)),
  ];
  // El reloj: esfera azul oscura con su aro dorado, en la cara que da a la plaza (−x) y en la de la catedral (+z).
  const esfera = new THREE.CircleGeometry(1.6, 24);
  const reloj = [esfera.clone().rotateY(-Math.PI / 2).translate(cx - 3.62, S.alto + 2, cz), esfera.clone().translate(cx, S.alto + 2, cz + 3.62)];
  const aro = new THREE.TorusGeometry(1.6, 0.12, 6, 24);
  const oro = [aro.clone().rotateY(-Math.PI / 2).translate(cx - 3.63, S.alto + 2, cz), aro.clone().translate(cx, S.alto + 2, cz + 3.63)];
  const chapitel = new THREE.ConeGeometry(2.6, S.chapitel - S.alto - 7, 8).translate(cx, S.alto + 7 + (S.chapitel - S.alto - 7) / 2, cz);
  const estrella = new THREE.OctahedronGeometry(0.9, 0).scale(1, 1, 0.3).translate(cx, S.chapitel + 0.8, cz);
  return [
    conSombra(malla(0xa8382c, ...rojo)),
    conSombra(malla(PIEDRA_BLANCA, ...blanco)),
    malla(0x1c2c58, ...reloj),
    malla(ORO, ...oro),
    conSombra(malla(0x2f6a4a, chapitel)),
    new THREE.Mesh(estrella, mate(0xd81c2c, { emissive: 0xc0101c, emissiveIntensity: 1.2 })),
  ];
}

/**
 * Lo que cierra la plaza, justo por fuera de los bordes: la muralla del
 * Kremlin (+x) con sus almenas de cola de golondrina y sus torres; la fachada
 * del GUM (−x), de piedra clara con sus arcos y las luces de Navidad; y, al
 * fondo (−z), el Museo de Historia, rojo y con sus torrecillas.
 */
function crearAlrededor(): THREE.Object3D[] {
  const B = BORDES_RUSIA;
  const rojo: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  const verde: THREE.BufferGeometry[] = [];
  const gum: THREE.BufferGeometry[] = [];
  const ventanas: THREE.BufferGeometry[] = [];
  const luces: THREE.BufferGeometry[] = [];
  // La muralla del Kremlin: de detrás del museo hasta pasada la catedral, con sus almenas.
  const [mz0, mz1] = [B.z0 - 20, B.z1 + 47];
  const xm = B.x1;
  rojo.push(caja(xm + 0.1, xm + 3, 0, 9, mz0, mz1));
  for (let z = mz0 + 0.6; z < mz1; z += 2) {
    if (z > SPASSKAYA.z0 - 1 && z < SPASSKAYA.z1 + 1) continue;
    rojo.push(caja(xm + 0.2, xm + 1.2, 9, 10.6, z, z + 1.1));
  }
  // Las torres de la muralla: la del Senado (con su chapitel verde) y la Nikólskaya, cerca del museo.
  for (const [z, alto] of [[-120, 20], [-205, 26]] as const) {
    rojo.push(caja(xm + 0.1, xm + 7, 0, alto, z - 3.5, z + 3.5));
    blanco.push(caja(xm + 0.05, xm + 7.05, alto - 1, alto - 0.5, z - 3.55, z + 3.55));
    verde.push(new THREE.ConeGeometry(3.4, alto * 0.6, 4).rotateY(Math.PI / 4).translate(xm + 3.6, alto + alto * 0.3, z));
  }
  // El GUM: un edificio largo de piedra clara, con tres pisos de ventanas de arco, sus torrecillas y una tira de luces en cada cornisa.
  const xg = B.x0;
  gum.push(caja(xg - 26, xg - 0.1, 0, 17, -205, -40));
  for (let z = -200; z < -44; z += 4.5)
    for (const y of [2.2, 7.2, 12.2]) {
      ventanas.push(caja(xg - 0.12, xg - 0.05, y, y + 3, z, z + 2.4));
    }
  for (const z of [-200, -150, -122, -94, -45]) gum.push(caja(xg - 4, xg - 0.1, 17, 22, z - 2.5, z + 2.5), new THREE.ConeGeometry(2.4, 4, 4).rotateY(Math.PI / 4).translate(xg - 2, 24, z));
  for (const y of [5.6, 10.6, 15.6, 17.1]) for (let z = -204; z < -40; z += 1.2) luces.push(new THREE.SphereGeometry(0.08, 4, 3).translate(xg - 0.15, y, z));
  // El Museo de Historia: rojo, ancho, con su torre del medio y sus torrecillas de tejado blanco y punta.
  const zm = B.z0;
  rojo.push(caja(-34, 34, 0, 20, zm - 22, zm - 0.1));
  rojo.push(caja(-6, 6, 20, 30, zm - 16, zm - 4));
  for (const x of [-30, -18, 18, 30]) {
    rojo.push(caja(x - 2.5, x + 2.5, 20, 27, zm - 6, zm - 1));
    blanco.push(new THREE.ConeGeometry(2.2, 9, 4).rotateY(Math.PI / 4).translate(x, 31.5, zm - 3.5));
  }
  blanco.push(new THREE.ConeGeometry(4.4, 14, 4).rotateY(Math.PI / 4).translate(0, 37, zm - 10));
  for (let x = -32; x < 32; x += 4) for (const y of [4, 11]) ventanas.push(caja(x, x + 2, y, y + 4, zm - 0.12, zm - 0.05));
  // La nieve encima de todo lo llano.
  const nieve = [caja(xm + 0.1, xm + 3, 9, 9.12, mz0, mz1), caja(xg - 26, xg - 0.1, 17, 17.15, -205, -40), caja(-34, 34, 20, 20.15, zm - 22, zm - 0.1)];
  return [
    conSombra(malla(0xa63a2c, ...rojo)),
    malla(PIEDRA_BLANCA, ...blanco),
    malla(0x2f6a4a, ...verde),
    conSombra(malla(0xe4d8c0, ...gum)),
    new THREE.Mesh(juntar(ventanas), mate(0x3a4458, { emissive: 0xffc070, emissiveIntensity: 0.25 })),
    new THREE.Mesh(juntar(luces), mate(0xfff2c0, { emissive: 0xffe080, emissiveIntensity: 1.6 })),
    malla(NIEVE, ...nieve),
  ];
}

/** El suelo: la plaza nevada (hasta bajo los edificios de alrededor) y, por detrás de la catedral, la bajada hacia el río. */
function crearSuelo(): THREE.Mesh {
  const P = PLAZA_DIBUJADA;
  const piso = new THREE.Mesh(suelo(P.x0, P.x1, P.z0, P.z1, 0, 8), new THREE.MeshStandardMaterial({ map: texturaPlaza(), roughness: 0.9 }));
  piso.receiveShadow = true;
  piso.name = 'suelo-rusia';
  return piso;
}

export interface EscenarioRusia {
  grupo: THREE.Group;
  /** `llegada`: el Portal de la plaza; `grecia`: el de la cumbre. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, grecia: FaseApertura): void;
}

/** `seCaen`: los salientes que se caen (no se dibujan aquí, decisión 141). */
export function crearRusia(t: SanBasilio, seCaen: ReadonlySet<number>): EscenarioRusia {
  const grupo = new THREE.Group();
  grupo.name = 'rusia';
  // En su sitio del mundo: lejos de todo y con el suelo a 2460 m.
  grupo.position.set(CENTRO_RUSIA.x, SUELO_RUSIA, CENTRO_RUSIA.z);
  // El cielo de la tarde de invierno: blanco azulado, más claro y algo rosado en el horizonte, con el sol bajo y pálido.
  const cielo = crearCielo(0x9fb8d6, 0xf2ece8);
  cielo.add(crearSolInvierno());
  const vistas = crearVistasRusia();
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo; con la marca de Rusia encendida.
  const llegada = crearPortal(13);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_RUSIA.x, 0, PORTAL_LLEGADA_RUSIA.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia Grecia, en la cumbre.
  const grecia = crearPortal(13);
  grecia.grupo.position.set(PORTAL_GRECIA.x - PORTAL.x, SAN_BASILIO.alto - TORRES.alto, PORTAL_GRECIA.z - PORTAL.z);
  grupo.add(
    cielo,
    crearSuelo(),
    crearTorre(texturaTorre()),
    crearSalientes(t, seCaen),
    crearArriba(),
    ...crearCupulas(t.cupulas),
    ...crearCasetas(),
    ...crearAbeto(),
    ...crearPlaza(),
    ...crearSpasskaya(),
    ...crearAlrededor(),
    vistas.grupo,
    giro,
    grecia.grupo,
  );
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseGrecia) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      vistas.actualizar(tiempo);
      llegada.animar(tiempo, faseLlegada);
      grecia.animar(tiempo, faseGrecia);
    },
  };
}

/** El color del polvo que levantan los salientes (nieve con ladrillo). */
export const POLVO_RUSIA = 0xe8e0dc;
