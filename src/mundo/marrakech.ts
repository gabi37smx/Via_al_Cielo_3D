/*
 * MARRAKECH que se ve (decisión 144): el anochecer, con el último sol en el
 * horizonte, el cielo violeta con las primeras estrellas y los farolillos ya
 * encendidos. LA KOUTOUBIA, de arenisca rosa, con sus arcos ciegos de
 * herradura, sus paños de rombos (la «sebka»), la banda de azulejo turquesa,
 * las almenas, la linterna con su cúpula y las bolas doradas; las repisas de
 * la subida, los tres balcones y la terraza. Abajo, el paseo de los naranjos y
 * las palmeras, la PUERTA DE LA MEDINA en la muralla roja y la PLAZA, con los
 * puestos (zumo de naranja, especias, lámparas, cerámica y cestas), la fuente
 * de azulejos, las alfombras, la calesa, los taxis viejos, la mezquita baja y
 * las columnas rotas; el PORTAL DE LLEGADA (el de Madrid, girado) y, arriba,
 * el PORTAL HACIA MACHU PICCHU. Las vistas lejanas (el Atlas nevado, el
 * palmeral, los globos…), en marrakechLejos.ts.
 *
 * Todo por código y de diseño propio, inspirado en los sitios de verdad. Lo
 * que se pisa y lo que choca sale de reglas/marrakech.ts; lo dibujado no
 * sobresale de ahí: el muro de la torre va 25 cm metido y sus relieves llegan
 * justo hasta donde choca.
 * Marco de Marrakech: y = 0 el suelo (2160 m), el origen en el medio de la
 * torre, +z al sur (el este, +x).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearAzar, entre } from '../reglas/azar.ts';
import { TORRES } from '../reglas/madrid.ts';
import {
  ALFOMBRAS,
  ALMENAS_MARRAKECH,
  BALCONES_MARRAKECH,
  BORDES_MARRAKECH,
  CALESA,
  CENTRO_MARRAKECH,
  COLUMNAS_ROTAS,
  FUENTE_MARRAKECH,
  GROSOR_BALCON_MARRAKECH,
  GROSOR_TERRAZA_MARRAKECH,
  KOUTOUBIA,
  LINTERNA,
  MEZQUITA,
  NARANJOS,
  PALMERAS_MARRAKECH,
  PORTAL_LLEGADA_MARRAKECH,
  PORTAL_MACHU_PICCHU,
  PUERTA_MEDINA,
  PUESTOS_MARRAKECH,
  PUESTO_MARRAKECH,
  SUELO_MARRAKECH,
  TAXIS_MARRAKECH,
  TAXI_MARRAKECH,
  TERRAZA_MARRAKECH,
  zCaraSalienteKoutoubia,
  type Koutoubia,
} from '../reglas/marrakech.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import { barra, caja, encimaDe, fundir, juntar, lienzo, mate, plano } from './formas.ts';
import { crearLunaYSol, crearVistasMarrakech, libreMedina } from './marrakechLejos.ts';
import { crearPortal } from './puerta.ts';
import { hojasDePalmera } from './rio.ts';
import { crearCielo, crearCiudad } from './valencia.ts';

const malla = (color: number, ...piezas: THREE.BufferGeometry[]) => new THREE.Mesh(juntar(piezas), mate(color));
const conSombra = <T extends THREE.Mesh>(m: T): T => {
  m.castShadow = m.receiveShadow = true;
  return m;
};
/** Lo que brilla solo (farolillos, ventanas encendidas): todo en una llamada, cada cosa de su color. */
function luces(mallas: THREE.Mesh[]): THREE.Mesh {
  return new THREE.Mesh(fundir(mallas).geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
}

/* ---------- Los colores ---------- */

const ARENISCA = 0xe0a884;
const RELIEVE = 0xefbf98;
const HUECO = 0x9c5a48;
const MURALLA = 0xd67e5c;
const ORO = 0xffc94a;
const TEJA_VERDE = 0x2f8a62;

/* ---------- Las texturas ---------- */

/** La sillería de la torre: hiladas de piedra rosa, cada una de su tono, 8 × 8 m. */
function texturaPiedra(): THREE.CanvasTexture {
  const azar = crearAzar(1501);
  return lienzo(512, 512, (ctx) => {
    ctx.fillStyle = '#b98468';
    ctx.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 16; j++) {
      const tonos = Array.from({ length: 8 }, () => [0.9 + azar() * 0.16, azar() * 10] as const);
      for (let i = -1; i < 8; i++) {
        // (la de la izquierda y la de la derecha son la misma piedra: la baldosa casa)
        const [c, rojo] = tonos[(i + 8) % 8]!;
        ctx.fillStyle = `rgb(${Math.round(224 * c + rojo)},${Math.round(172 * c)},${Math.round(138 * c)})`;
        ctx.fillRect(i * 64 + (j % 2) * 30 + 1.5, j * 32 + 1.5, 61, 29);
      }
    }
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = 'rgba(140,84,66,0.14)';
      ctx.fillRect(azar() * 490, azar() * 500, 8 + azar() * 14, 4 + azar() * 6);
    }
  });
}

/** El azulejo («zellige»): estrellas de ocho puntas sobre turquesa, con las tiras blancas que las enlazan. */
function texturaAzulejo(): THREE.CanvasTexture {
  return lienzo(128, 128, (ctx) => {
    ctx.fillStyle = '#1d8f8c';
    ctx.fillRect(0, 0, 128, 128);
    const estrella = (x: number, y: number, r: number, color: string) => {
      ctx.fillStyle = color;
      for (const g of [0, Math.PI / 4]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(g);
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }
    };
    const esquinas = [[0, 0], [128, 0], [0, 128], [128, 128]] as const;
    ctx.strokeStyle = '#f4ead2';
    ctx.lineWidth = 4;
    for (const [x, y] of [...esquinas, [64, 64] as const]) {
      ctx.beginPath();
      ctx.moveTo(x - 64, y);
      ctx.lineTo(x, y - 64);
      ctx.lineTo(x + 64, y);
      ctx.lineTo(x, y + 64);
      ctx.closePath();
      ctx.stroke();
    }
    for (const [x, y] of esquinas) {
      estrella(x, y, 23, '#f4ead2');
      estrella(x, y, 18, '#23509c');
      estrella(x, y, 7, '#f0b848');
    }
    estrella(64, 64, 23, '#f4ead2');
    estrella(64, 64, 18, '#1f6a4e');
    estrella(64, 64, 7, '#f4ead2');
  });
}

/** El suelo de la plaza: baldosas de barro, con una estrella clara en medio de cada paño. */
function texturaPlaza(): THREE.CanvasTexture {
  const azar = crearAzar(1502);
  return lienzo(256, 256, (ctx) => {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const c = 0.93 + azar() * 0.12;
        const [r, g, b] = (i + j) % 2 ? [208, 142, 108] : [222, 160, 124];
        ctx.fillStyle = `rgb(${Math.round(r! * c)},${Math.round(g! * c)},${Math.round(b! * c)})`;
        ctx.fillRect(i * 32, j * 32, 32, 32);
      }
    ctx.fillStyle = 'rgba(138,82,62,0.45)';
    for (let k = 0; k < 8; k++) {
      ctx.fillRect(k * 32, 0, 1.5, 256);
      ctx.fillRect(0, k * 32, 256, 1.5);
    }
    for (const g of [0, Math.PI / 4]) {
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(g);
      ctx.fillStyle = 'rgba(250,226,190,0.75)';
      ctx.fillRect(-26, -26, 52, 52);
      ctx.restore();
    }
    ctx.fillStyle = '#2a8a86';
    ctx.beginPath();
    ctx.arc(128, 128, 15, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** La tierra de los jardines: rojiza, con motas. */
function texturaTierra(): THREE.CanvasTexture {
  const azar = crearAzar(1503);
  return lienzo(128, 128, (ctx) => {
    ctx.fillStyle = '#d09a6c';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 130; i++) {
      ctx.fillStyle = azar() < 0.5 ? 'rgba(168,104,70,0.2)' : 'rgba(240,200,150,0.22)';
      ctx.beginPath();
      ctx.arc(8 + azar() * 112, 8 + azar() * 112, 1 + azar() * 7, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Tres alfombras bereberes, una al lado de otra: rombos, zigzag y cenefas. */
function texturaAlfombras(): THREE.CanvasTexture {
  const telas = [
    ['#b02c34', '#f0c460', '#1f3f6c', '#f4e8d0'],
    ['#1f6a78', '#f4e2bc', '#d8683c', '#f0b848'],
    ['#d88a34', '#7a2030', '#f6ecd4', '#2a5a54'],
  ] as const;
  return lienzo(
    384,
    192,
    (ctx) => {
      telas.forEach(([fondo, a, b, c], k) => {
        const x = k * 128;
        ctx.fillStyle = fondo;
        ctx.fillRect(x, 0, 128, 192);
        ctx.fillStyle = b;
        ctx.fillRect(x + 8, 8, 112, 176);
        ctx.fillStyle = fondo;
        ctx.fillRect(x + 15, 15, 98, 162);
        for (let j = 0; j < 3; j++) {
          const y = 44 + j * 52;
          for (const [r, color] of [[25, a], [17, b], [9, c]] as const) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(x + 64 - r * 1.6, y);
            ctx.lineTo(x + 64, y - r);
            ctx.lineTo(x + 64 + r * 1.6, y);
            ctx.lineTo(x + 64, y + r);
            ctx.fill();
          }
        }
        ctx.strokeStyle = c;
        ctx.lineWidth = 3;
        for (const dx of [20, 108]) {
          ctx.beginPath();
          for (let i = 0; i <= 20; i++) ctx.lineTo(x + dx + (i % 2 ? 4 : -4), 16 + i * 8);
          ctx.stroke();
        }
        ctx.fillStyle = '#f4e8d0';
        for (let i = 0; i < 21; i++) ctx.fillRect(x + 2 + i * 6, 186, 3, 6);
      });
    },
    false,
  );
}

/** Las coordenadas de la textura, en metros (una vuelta cada `mide` m): `cara`, en un paño de pie; si no, en el suelo. */
function enMetros(g: THREE.BufferGeometry, mide: number, cara: boolean): THREE.BufferGeometry {
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / mide, (cara ? p.getY(i) : p.getZ(i)) / mide);
  return g;
}
const suelo = (x0: number, x1: number, z0: number, z1: number, y: number, mide = 8) => enMetros(plano(x0, x1, z0, z1, y), mide, false);
/** Un paño de pie, de x0 a x1 y de y0 a y1, mirando a +z, a `z`. */
const pano = (x0: number, x1: number, y0: number, y1: number, z: number, mide: number) => enMetros(new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, z), mide, true);

/* ---------- Los arcos ---------- */

type Punto = [number, number];
const enForma = (puntos: Punto[]) => new THREE.Shape(puntos.map(([x, y]) => new THREE.Vector2(x, y)));

/** El borde de un hueco en arco de HERRADURA: medio ancho `w`, el centro de su círculo a `cy`; abajo, las jambas (un poco más estrechas) hasta `y0`. Con `lobulos`, polilobulado. */
function bordeHerradura(x: number, w: number, cy: number, y0: number, lobulos = 0): Punto[] {
  const baja = Math.acos(0.94);
  const n = lobulos ? lobulos * 6 : 20;
  const puntos: Punto[] = [[x + w * 0.94, y0]];
  for (let i = 0; i <= n; i++) {
    const a = -baja + ((Math.PI + 2 * baja) * i) / n;
    const r = lobulos ? w * (0.86 + 0.14 * Math.abs(Math.sin((Math.PI * lobulos * i) / n))) : w;
    puntos.push([x + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  puntos.push([x - w * 0.94, y0]);
  return puntos;
}
/** Un paño rectangular con un hueco en arco abierto por abajo, de `hondo` m de grueso (de z 0 a `hondo`). */
function panoConArco(x0: number, x1: number, y0: number, y1: number, hueco: Punto[], hondo: number): THREE.BufferGeometry {
  return new THREE.ExtrudeGeometry(enForma([[x0, y0], ...[...hueco].reverse(), [x1, y0], [x1, y1], [x0, y1]]), { depth: hondo, bevelEnabled: false });
}
const relleno = (hueco: Punto[], z: number) => new THREE.ShapeGeometry(enForma(hueco)).translate(0, 0, z);

/** Un paño de rombos en relieve (la «sebka»), dentro de su marco. */
function rombos(x0: number, x1: number, y0: number, y1: number, paso: number, grueso: number, hondo: number): THREE.BufferGeometry[] {
  const piezas: THREE.BufferGeometry[] = [];
  const alto = 1.35; // lo empinadas que van las tiras
  const corre = (y1 - y0) / alto;
  for (const s of [-1, 1])
    for (let c = x0 - corre; c < x1 + corre; c += paso) {
      // La tira x = c + s·(y − y0)/alto, recortada al marco.
      const en = (y: number) => c + (s * (y - y0)) / alto;
      const cortes = [x0, x1].map((x) => y0 + ((x - c) * alto) / s);
      const a = Math.max(y0, Math.min(...cortes));
      const b = Math.min(y1, Math.max(...cortes));
      if (b - a < 0.4) continue;
      const dx = en(b) - en(a);
      piezas.push(new THREE.BoxGeometry(grueso, Math.hypot(dx, b - a), hondo).rotateZ(-Math.atan2(dx, b - a)).translate((en(a) + en(b)) / 2, (a + b) / 2, hondo / 2));
    }
  const m = grueso * 1.2;
  piezas.push(caja(x0 - m, x1 + m, y0 - m, y0, 0, hondo), caja(x0 - m, x1 + m, y1, y1 + m, 0, hondo), caja(x0 - m, x0, y0, y1, 0, hondo), caja(x1, x1 + m, y0, y1, 0, hondo));
  return piezas;
}

/** Una fila de almenas escalonadas, de x0 a x1, de pie en `y0`, de `alto` y con su grueso de z0 a z1. */
function almenas(x0: number, x1: number, y0: number, alto: number, z0: number, z1: number, cada: number): THREE.BufferGeometry[] {
  const n = Math.max(Math.round((x1 - x0) / cada), 1);
  const paso = (x1 - x0) / n;
  const piezas = [caja(x0, x1, y0, y0 + alto * 0.4, z0, z1)];
  for (let i = 0; i < n; i++) {
    const x = x0 + paso * (i + 0.5);
    piezas.push(caja(x - paso * 0.36, x + paso * 0.36, y0 + alto * 0.4, y0 + alto * 0.7, z0, z1), caja(x - paso * 0.18, x + paso * 0.18, y0 + alto * 0.7, y0 + alto, z0, z1));
  }
  return piezas;
}

/** Unas piezas en las cuatro caras de un prisma cuadrado (a `medio` m del centro), con el centro en (x, z) y de pie en `y`. */
function enCuatroCaras(hacer: () => THREE.BufferGeometry[], medio: number, x = 0, y = 0, z = 0): THREE.BufferGeometry[] {
  return [0, 1, 2, 3].flatMap((k) => hacer().map((g) => g.translate(0, 0, medio).rotateY((k * Math.PI) / 2).translate(x, y, z)));
}

/* ---------- La Koutoubia ---------- */

/** Lo que va metido el muro: los relieves llegan justo hasta donde choca. */
const HONDO = 0.25;

function crearTorre(piedra: THREE.Texture, azulejo: THREE.Texture): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'koutoubia';
  const W = KOUTOUBIA.medio;
  const Y = KOUTOUBIA.alto;
  const L = LINTERNA;
  const enTorre = (hacer: () => THREE.BufferGeometry[]) => enCuatroCaras(hacer, W - HONDO);
  const enLinterna = (hacer: () => THREE.BufferGeometry[]) => enCuatroCaras(hacer, L.medio - HONDO, L.x, Y, L.z);
  /** Los arcos ciegos de cada cara: [x, medio ancho, centro del arco, desde abajo, lóbulos]. */
  const arcos: [number, number, number, number, number][] = [
    [-7, 3, 24, 10, 0], [7, 3, 24, 10, 0],
    [-10, 2.5, 62, 47, 7], [0, 2.5, 62, 47, 7], [10, 2.5, 62, 47, 7],
    [-7, 3.2, 99, 83, 0], [7, 3.2, 99, 83, 0],
  ];
  const esquina = (w: number, ancho: number, y0: number, y1: number) => [caja(-w, -w + ancho, y0, y1, 0, HONDO), caja(w - ancho, w, y0, y1, 0, HONDO)];
  const relieves = enTorre(() => [
    caja(-W, W, 0, 3.2, 0, HONDO),
    ...esquina(W, 2.6, 3.2, 141.4),
    ...[35.2, 73.2, 111.2].map((y) => caja(-W + 2.6, W - 2.6, y, y + 1, 0, HONDO)),
    ...arcos.map(([x, w, cy, y0, n]) => panoConArco(x - w * 1.45, x + w * 1.45, y0, cy + w * 1.6, bordeHerradura(x, w, cy, y0, n), HONDO)),
    ...rombos(-14, 14, 117, 137, 3.5, 0.5, HONDO),
    caja(-W, W, 141.4, 142.2, 0, HONDO),
    caja(-W, W, 147.2, 148.9, 0, HONDO),
  ]);
  const relievesL = enLinterna(() => [
    ...esquina(L.medio, 1, 0, 18.4),
    ...[-2.6, 2.6].map((x) => panoConArco(x - 2.2, x + 2.2, 1, 9.6, bordeHerradura(x, 1.5, 7, 1, 5), HONDO)),
    ...rombos(-4.8, 4.8, 11, 17.4, 1.8, 0.26, HONDO),
    caja(-L.medio, L.medio, 18.4, 19, 0, HONDO),
    caja(-L.medio, L.medio, 21.2, 22, 0, HONDO),
    ...almenas(-L.medio, L.medio, 22, L.alto - 22, -0.4, HONDO, 1.9),
  ]);
  const huecos = [...enTorre(() => arcos.map(([x, w, cy, y0, n]) => relleno(bordeHerradura(x, w, cy, y0, n), 0.03))), ...enLinterna(() => [-2.6, 2.6].map((x) => relleno(bordeHerradura(x, 1.5, 7, 1, 5), 0.03)))];
  // Dentro de cada arco, una ventanita encendida.
  const ventanas = [...enTorre(() => arcos.map(([x, w, cy]) => relleno(bordeHerradura(x, w * 0.36, cy - w * 0.4, cy - w * 2.4), 0.06))), ...enLinterna(() => [-2.6, 2.6].map((x) => relleno(bordeHerradura(x, 0.6, 6, 2.4), 0.06)))];
  const muro = mergeGeometries([...enTorre(() => [pano(-W + HONDO, W - HONDO, 0, Y - 0.5, 0, 8)]), ...enLinterna(() => [pano(-L.medio + HONDO, L.medio - HONDO, 0, L.alto - 1, 0, 8)])]);
  const banda = mergeGeometries([...enTorre(() => [pano(-W, W, 142.2, 147.2, HONDO - 0.04, 2.5)]), ...enLinterna(() => [pano(-L.medio, L.medio, 19, 21.2, HONDO - 0.04, 2.2)])]);
  // La cúpula, a gajos, y las bolas doradas con su aguja (solo se ven).
  const cupula = new THREE.SphereGeometry(1, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = cupula.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const k = 0.9 + 0.1 * Math.abs(Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 6));
    p.setXYZ(i, p.getX(i) * 4.9 * k, p.getY(i) * 6.4, p.getZ(i) * 4.9 * k);
  }
  cupula.computeVertexNormals();
  const C = Y + L.alto - 1.4;
  const bola = (y: number, r: number) => new THREE.SphereGeometry(r, 20, 14).translate(L.x, C + y, L.z);
  const oro = new THREE.Mesh(
    juntar([bola(7.9, 1.6), bola(10.7, 1.2), bola(12.8, 0.85), bola(14.3, 0.55), new THREE.CylinderGeometry(0.06, 0.22, 13.5, 10).translate(L.x, C + 12.8, L.z)]),
    mate(ORO, { metalness: 0.55, roughness: 0.28, emissive: 0x6a3c08 }),
  );
  const m = L.medio - HONDO;
  grupo.add(
    conSombra(new THREE.Mesh(muro, new THREE.MeshStandardMaterial({ map: piedra, roughness: 0.95 }))),
    conSombra(malla(RELIEVE, ...relieves, ...relievesL, cupula.translate(L.x, C, L.z), caja(L.x - m, L.x + m, C - 0.6, C, L.z - m, L.z + m))),
    malla(HUECO, ...huecos),
    luces([malla(0xffc468, ...ventanas)]),
    new THREE.Mesh(banda, new THREE.MeshStandardMaterial({ map: azulejo, roughness: 0.35, emissive: 0x0a2c2c })),
    oro,
  );
  return grupo;
}

/** Las repisas de la subida: de color teja, el suelo claro y el canto dorado de delante (para que se distingan de la piedra). */
function crearSalientes(t: Koutoubia, seCaen: ReadonlySet<number>): THREE.Group {
  const grupo = new THREE.Group();
  const cuerpos: THREE.BufferGeometry[] = [];
  const suelos: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const [i, v] of t.salientes.entries()) {
    if (seCaen.has(i)) continue; // los que se caen los dibuja bloques.ts (decisión 141)
    const h = v.y - SUELO_MARRAKECH;
    const zc = zCaraSalienteKoutoubia(v) + 0.3;
    const z0 = zCaraSalienteKoutoubia(v) - v.fondo;
    const [x0, x1] = [v.u - v.ancho / 2, v.u + v.ancho / 2];
    cuerpos.push(caja(x0, x1, h - v.grosor, h - 0.22, z0, zc), caja(x0, x1, h - 0.22, h - 0.07, z0 + 0.14, zc));
    suelos.push(caja(x0, x1, h - 0.07, h, z0 + 0.14, zc));
    cantos.push(caja(x0, x1, h - 0.22, h, z0, z0 + 0.14));
  }
  grupo.add(conSombra(malla(0x7e3226, ...cuerpos)), conSombra(malla(0xd65a42, ...suelos)), conSombra(new THREE.Mesh(juntar(cantos), mate(0xffd27a, { emissive: 0x7a4c10 }))));
  return grupo;
}

/** Un farolillo de cristal de color, con el centro en (x, y, z), y su remate de hierro. */
function farol(x: number, y: number, z: number, r: number): { cristal: THREE.BufferGeometry; hierro: THREE.BufferGeometry } {
  return { cristal: new THREE.OctahedronGeometry(r, 0).scale(0.8, 1.2, 0.8).translate(x, y, z), hierro: new THREE.ConeGeometry(r * 0.5, r * 0.7, 6).translate(x, y + r * 1.2, z) };
}

/** Los balcones y la terraza: la losa con su cornisa, el suelo, el pretil (o las almenas) y sus farolillos. */
function crearArriba(losas: THREE.Texture): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'terraza-marrakech';
  const T = TERRAZA_MARRAKECH;
  const H = KOUTOUBIA.alto;
  const losa: THREE.BufferGeometry[] = [caja(T.x0 + 0.12, T.x1 - 0.12, H - GROSOR_TERRAZA_MARRAKECH, H - 0.45, T.z0 + 0.12, T.z1 - 0.12)];
  const clara: THREE.BufferGeometry[] = [caja(T.x0, T.x1, H - 0.45, H - 0.002, T.z0, T.z1)];
  const suelos = [suelo(T.x0 + 0.4, T.x1 - 0.4, T.z0 + 0.4, T.z1 - 0.4, H, 8)];
  const brillos: THREE.BufferGeometry[] = [];
  const hierro: THREE.BufferGeometry[] = [];
  const poner = (x: number, y: number, z: number, r: number) => {
    const f = farol(x, y + r * 1.2, z, r);
    brillos.push(f.cristal);
    hierro.push(f.hierro);
  };
  // Las almenas, por los lados y por detrás, justo por fuera de hasta donde se llega.
  const A = ALMENAS_MARRAKECH.terraza;
  for (const g of [0, 1, 3]) clara.push(...almenas(T.x0, T.x1, H, A, -0.1, 0.35, 2.25).map((q) => q.translate(0, 0, T.x1).rotateY((g * Math.PI) / 2)));
  for (const x of [T.x0, T.x1]) for (const z of [T.z0 + 1.1, 0, T.z1]) poner(x, H + A, z, 0.34);
  for (const b of BALCONES_MARRAKECH) {
    const y = b.y - SUELO_MARRAKECH;
    const r = b.rect;
    losa.push(caja(r.x0 + 0.08, r.x1 - 0.08, y - GROSOR_BALCON_MARRAKECH, y - 0.25, r.z0 + 0.08, r.z1 + 0.3));
    clara.push(caja(r.x0, r.x1, y - 0.25, y - 0.002, r.z0, r.z1 + 0.3));
    suelos.push(suelo(r.x0 + 0.25, r.x1 - 0.25, r.z0 + 0.25, r.z1, y, 4));
    const P = ALMENAS_MARRAKECH.balcon;
    for (const [x0, x1] of [[r.x0 - 0.25, r.x0 + 0.1], [r.x1 - 0.1, r.x1 + 0.25]] as const) {
      clara.push(caja(x0, x1, y - 0.25, y + P - 0.12, r.z0, r.z1 + 0.3));
      losa.push(caja(x0 - 0.04, x1 + 0.04, y + P - 0.12, y + P, r.z0, r.z1 + 0.3));
      poner((x0 + x1) / 2, y + P, r.z0 + 0.25, 0.26);
    }
  }
  const piso = new THREE.Mesh(mergeGeometries(suelos), encimaDe(new THREE.MeshStandardMaterial({ map: losas, roughness: 0.85 })));
  piso.receiveShadow = true;
  grupo.add(conSombra(malla(0xf2c8a2, ...clara)), conSombra(malla(0xb4705a, ...losa)), piso, luces([malla(0xffc860, ...brillos), malla(0x4a3428, ...hierro)]));
  return grupo;
}

/* ---------- La plaza ---------- */

/** La puerta de la medina, con su arco de herradura y su friso de azulejos, la muralla roja con almenas, los torreones y, encima, los nidos de las cigüeñas. */
function crearPuertaMedina(azulejo: THREE.Texture): THREE.Object3D[] {
  const P = PUERTA_MEDINA;
  const M = P.muro;
  const T = P.torreon;
  const rojo: THREE.BufferGeometry[] = [];
  const claro: THREE.BufferGeometry[] = [];
  // El hueco, con las jambas rectas hasta donde chocan y el arco por encima.
  const arco = bordeHerradura(0, P.hueco, P.clave - P.hueco, 0).map(([x, y]): Punto => [y === 0 ? Math.sign(x) * P.hueco : x, y]);
  rojo.push(panoConArco(-P.cuerpo, P.cuerpo, 0, P.alto - 1.3, arco, 2 * P.fondo - 0.4).translate(0, 0, P.z - P.fondo + 0.2));
  for (const z of [P.z - P.fondo, P.z + P.fondo - 0.2]) claro.push(panoConArco(-6.2, 6.2, 0, 10.6, arco, 0.2).translate(0, 0, z));
  rojo.push(...almenas(-P.cuerpo, P.cuerpo, P.alto - 1.3, 1.3, P.z - P.fondo, P.z + P.fondo, 1.8));
  const agujeros: THREE.BufferGeometry[] = [];
  const [nido, blanco, negro, coral]: [THREE.BufferGeometry[], THREE.BufferGeometry[], THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], [], [], []];
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [P.cuerpo, M.x1] : [-M.x1, -P.cuerpo];
    rojo.push(caja(a, b, 0, M.alto - 1, P.z - M.fondo, P.z + M.fondo), ...almenas(a, b, M.alto - 1, 1, P.z - M.fondo, P.z + M.fondo, 1.75));
    const cx = s * (M.x1 + T.medio);
    rojo.push(caja(cx - T.medio, cx + T.medio, 0, T.alto - 1.1, P.z - T.medio, P.z + T.medio), ...almenas(cx - T.medio, cx + T.medio, T.alto - 1.1, 1.1, P.z - T.medio, P.z + T.medio, 1.66));
    // Las filas de agujeros del adobe (las de los andamios de entonces).
    for (const y of [2.4, 4.6]) for (let x = P.cuerpo + 2; x < M.x1 - 1; x += 2.6) for (const d of [-1, 1]) agujeros.push(caja(s * x - 0.1, s * x + 0.1, y, y + 0.2, P.z + d * M.fondo - 0.01, P.z + d * M.fondo + 0.01));
    // La cigüeña, en su nido.
    const en = (g: THREE.BufferGeometry) => g.rotateY(s * 0.9).translate(cx, T.alto, P.z);
    nido.push(en(new THREE.CylinderGeometry(1.3, 0.9, 0.7, 12).translate(0, 0.3, 0)));
    blanco.push(en(new THREE.SphereGeometry(1, 12, 8).scale(0.26, 0.28, 0.52).rotateX(-0.35).translate(0, 1.75, 0)), en(barra([0, 1.95, 0.35], [0, 2.5, 0.55], 0.07)), en(new THREE.SphereGeometry(0.13, 8, 6).translate(0, 2.56, 0.58)));
    negro.push(en(new THREE.SphereGeometry(1, 10, 6).scale(0.28, 0.16, 0.42).rotateX(-0.45).translate(0, 1.68, -0.3)));
    coral.push(en(barra([0, 2.54, 0.66], [0, 2.4, 1.1], 0.035)), ...[-0.1, 0.1].map((x) => en(barra([x, 0.6, 0], [x, 1.55, 0], 0.03))));
  }
  const friso = mergeGeometries([0, Math.PI].map((g) => pano(-6, 6, 10.75, 11.95, P.fondo - 0.18, 1.2).rotateY(g).translate(0, 0, P.z)));
  return [
    conSombra(fundir([malla(MURALLA, ...rojo), malla(RELIEVE, ...claro), malla(0x7a3426, ...agujeros), malla(0x7a5a3a, ...nido), malla(0xfaf6ee, ...blanco), malla(0x22201f, ...negro), malla(0xe8583a, ...coral)])),
    new THREE.Mesh(friso, new THREE.MeshStandardMaterial({ map: azulejo, roughness: 0.4 })),
  ];
}

/** Junta piezas por colores: al final, una malla por color. */
function porColores() {
  const m = new Map<number, THREE.BufferGeometry[]>();
  return {
    poner(color: number, ...g: THREE.BufferGeometry[]) {
      const lista = m.get(color);
      if (lista) lista.push(...g);
      else m.set(color, g);
    },
    mallas: () => [...m].map(([c, g]) => malla(c, ...g)),
  };
}
interface Piezas {
  liso: THREE.Mesh[];
  brilla: THREE.Mesh[];
}

/** Los puestos: el mostrador, los palos, el toldo a rayas a dos aguas y lo que vende cada uno. */
function crearPuestos(): Piezas {
  const Q = PUESTO_MARRAKECH;
  const T = Q.toldo;
  const liso = porColores();
  const luz = porColores();
  const rayas = [[0xc8382e, 0xf8e8c8], [0x2a8a5a, 0xf8e8c8], [0xe08a2c, 0xfff0d0], [0x2a6aa8, 0xf4ecd8], [0xb03068, 0xfae4c4]] as const;
  const vivos = [0xff5a3c, 0xffb02c, 0x3cc8b0, 0x5a8aff, 0xff7ac0, 0x9ae04a];
  const tabla = 0.78;
  PUESTOS_MARRAKECH.forEach(([x, z], k) => {
    liso.poner(0x8a5634, caja(x - Q.mx, x + Q.mx, 0, tabla - 0.08, z - Q.mz, z + Q.mz));
    liso.poner(0xb87a48, caja(x - Q.mx, x + Q.mx, tabla - 0.08, tabla, z - Q.mz, z + Q.mz));
    for (const s of [-1, 1]) for (const q of [-1, 1]) liso.poner(0x6a4028, new THREE.CylinderGeometry(Q.palo.r, Q.palo.r, T.y0 + 0.05, 6).translate(x + s * Q.palo.dx, T.y0 / 2, z + q * Q.palo.dz));
    // El toldo: nueve franjas, a dos aguas (la cumbrera, a lo largo), con su volante recortado en pico.
    const tonos = rayas[k % rayas.length]!;
    const n = 9;
    const franja = (2 * T.mz) / n;
    const agua = Math.atan2(T.y1 - T.y0 - 0.06, T.mx);
    for (let i = 0; i < n; i++) {
      const zc = z - T.mz + franja * (i + 0.5);
      for (const s of [-1, 1]) {
        liso.poner(tonos[i % 2]!, new THREE.BoxGeometry(T.mx / Math.cos(agua) - 0.02, 0.05, franja).rotateZ(-s * agua).translate(x + (s * T.mx) / 2, (T.y0 + T.y1) / 2, zc));
        liso.poner(tonos[(i + 1) % 2]!, new THREE.ConeGeometry(franja / 2, 0.26, 4, 1).rotateX(Math.PI).scale(0.1, 1, 1).translate(x + s * (T.mx - 0.04), T.y0 - 0.1, zc));
      }
    }
    luz.poner(0xffe2a0, new THREE.SphereGeometry(0.09, 8, 6).translate(x, T.y0 + 0.02, z)); // su bombilla
    const tipo = k % 5;
    if (tipo === 0) {
      // Zumo de naranja: pirámides de naranjas, y los vasos.
      for (const dz of [-1.3, 0.2])
        for (let piso = 0; piso < 3; piso++)
          for (let i = 0; i < 4 - piso; i++)
            for (let j = 0; j < 4 - piso; j++) liso.poner((i + j) % 3 ? 0xff8c1e : 0xffa83c, new THREE.IcosahedronGeometry(0.125, 0).translate(x - 0.36 + piso * 0.12 + i * 0.24, tabla + 0.12 + piso * 0.19, z + dz - 0.36 + piso * 0.12 + j * 0.24));
      for (let i = 0; i < 6; i++) liso.poner(0xffb43c, new THREE.CylinderGeometry(0.06, 0.05, 0.2, 8).translate(x - 0.4 + (i % 2) * 0.22, tabla + 0.1, z + 1.35 + Math.floor(i / 2) * 0.22));
    } else if (tipo === 1) {
      // Especias, en conos de colores dentro de su saco.
      [0xe8a01c, 0xc8341c, 0x9a5a24, 0xf0c83c, 0x6a8a2c, 0xd8682c, 0x7a2c1c, 0xb83a5c].forEach((color, i) => {
        const [sx, sz] = [x - 0.62 + (i % 2) * 1.24, z - 1.6 + Math.floor(i / 2) * 1.07];
        liso.poner(0xd8b888, new THREE.CylinderGeometry(0.42, 0.36, 0.2, 12).translate(sx, tabla + 0.1, sz));
        liso.poner(color, new THREE.ConeGeometry(0.38, 0.42, 10).translate(sx, tabla + 0.41, sz));
      });
    } else if (tipo === 2) {
      // Lámparas de cristal de colores, colgadas y en el mostrador.
      for (let i = 0; i < 12; i++) {
        const [lx, ly, lz] = [x - 1 + (i % 3), 2.2 - (i % 2) * 0.22, z - 1.9 + Math.floor(i / 3) * 1.26];
        const f = farol(lx, ly, lz, 0.2);
        luz.poner(vivos[i % vivos.length]!, f.cristal);
        liso.poner(0x4a3428, f.hierro, caja(lx - 0.006, lx + 0.006, ly, 2.85, lz - 0.006, lz + 0.006));
      }
      for (let i = 0; i < 6; i++) {
        const f = farol(x - 0.6 + (i % 2) * 1.2, tabla + 0.3, z - 1.4 + Math.floor(i / 2) * 1.4, 0.25);
        luz.poner(vivos[(i + 2) % vivos.length]!, f.cristal);
        liso.poner(0x4a3428, f.hierro);
      }
    } else if (tipo === 3) {
      // Cerámica: platos de pie, cuencos y tajines.
      const loza = [0x23509c, 0x1d8f8c, 0xe8b43c, 0xf4ead2, 0xb8442c];
      for (let i = 0; i < 10; i++) {
        const [sx, sz] = [x - 0.75 + (i % 2) * 1.5, z - 1.75 + Math.floor(i / 2) * 0.88];
        if (i % 3 === 0) {
          liso.poner(loza[i % 5]!, new THREE.CylinderGeometry(0.28, 0.2, 0.12, 14).translate(sx, tabla + 0.06, sz));
          liso.poner(0xc8683a, new THREE.ConeGeometry(0.25, 0.4, 14).translate(sx, tabla + 0.3, sz));
        } else {
          const gira = i % 2 ? 1.2 : -1.2;
          liso.poner(loza[i % 5]!, new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16).rotateZ(gira).translate(sx, tabla + 0.3, sz));
          liso.poner(loza[(i + 2) % 5]!, new THREE.CylinderGeometry(0.18, 0.18, 0.07, 12).rotateZ(gira).translate(sx, tabla + 0.3, sz));
        }
      }
    } else {
      // Cestas de palma y babuchas.
      for (let i = 0; i < 4; i++) liso.poner(i % 2 ? 0xd8a860 : 0xc08a48, new THREE.CylinderGeometry(0.34, 0.26, 0.36, 12).translate(x - 0.6 + (i % 2) * 1.2, tabla + 0.18, z - 1.6 + Math.floor(i / 2)));
      for (let i = 0; i < 12; i++) liso.poner(vivos[i % 6]!, new THREE.SphereGeometry(0.1, 6, 4).scale(0.8, 0.6, 1.7).translate(x - 0.8 + (i % 4) * 0.52, tabla + 0.06, z + 0.7 + Math.floor(i / 4) * 0.5));
    }
  });
  return { liso: liso.mallas(), brilla: luz.mallas() };
}

/** Las cuerdas de farolillos: por el paseo, de naranjo a naranjo, y de toldo a toldo por la plaza, por encima de la cabeza. */
function crearGuirnaldas(): Piezas {
  const vivos = [0xff6a3c, 0xffc23c, 0x4ad0b4, 0x7a9aff, 0xff86c8];
  const liso = porColores();
  const luz = porColores();
  let k = 0;
  const tender = (x: number, y: number, cae: number, z: number, n: number) => {
    const p = (i: number): [number, number, number] => [-x + (2 * x * i) / n, y - 4 * cae * (i / n) * (1 - i / n), z];
    for (let i = 0; i < n; i++) {
      liso.poner(0x4a3428, barra(p(i), p(i + 1), 0.014));
      if (i === 0) continue;
      const q = p(i);
      const f = farol(q[0], q[1] - 0.26, q[2], 0.17);
      luz.poner(vivos[k++ % vivos.length]!, f.cristal);
      liso.poner(0x4a3428, f.hierro);
    }
  };
  for (const [, z] of PUESTOS_MARRAKECH.filter(([x]) => x > 0)) {
    // Un mástil fino sale de cada toldo (por encima de la cabeza).
    for (const s of [-1, 1]) liso.poner(0x6a4028, caja(s * 11 - 0.04, s * 11 + 0.04, 2.8, 5.6, z - 0.04, z + 0.04));
    tender(11, 5.5, 1.1, z, 12);
  }
  for (const z of [-162, -148, -134, -121]) tender(9.4, 4.9, 0.9, z, 11);
  return { liso: liso.mallas(), brilla: luz.mallas() };
}

/** La fuente de azulejos: la pila, delante, y el muro con su arco y su tejadillo verde. */
function crearFuente(azulejo: THREE.Texture): { liso: THREE.Mesh[]; azul: THREE.Mesh } {
  const F = FUENTE_MARRAKECH;
  const [x0, x1, z0, z1] = [F.x - F.mx, F.x + F.mx, F.z - F.mz, F.z + F.mz];
  const arco = bordeHerradura(0, 1.7, 2.1, 0);
  const canos = [-0.8, 0, 0.8];
  return {
    liso: [
      malla(
        RELIEVE,
        caja(x0 + 0.02, x1 - 0.02, 0, F.alto - 0.75, F.z + 0.2, z1 - 0.02),
        panoConArco(-F.mx, F.mx, 0, F.alto - 0.75, arco, 0.2).translate(F.x, 0, F.z),
        caja(x0, x1, F.pila - 0.14, F.pila, z0, z0 + 0.3),
        caja(x0, x0 + 0.3, F.pila - 0.14, F.pila, z0, F.z),
        caja(x1 - 0.3, x1, F.pila - 0.14, F.pila, z0, F.z),
      ),
      malla(TEJA_VERDE, caja(x0, x1, F.alto - 0.75, F.alto - 0.35, F.z + 0.02, z1), caja(x0 + 0.2, x1 - 0.2, F.alto - 0.35, F.alto, F.z + 0.3, z1 - 0.3)),
      malla(0x3fb4c8, caja(x0 + 0.28, x1 - 0.28, 0.1, F.pila - 0.12, z0 + 0.28, F.z)),
      malla(ORO, ...canos.map((d) => barra([F.x + d, 1.35, F.z + 0.22], [F.x + d, 1.3, F.z - 0.16], 0.05))),
      malla(0xd8f4f8, ...canos.map((d) => caja(F.x + d - 0.02, F.x + d + 0.02, F.pila - 0.12, 1.3, F.z - 0.18, F.z - 0.14))),
    ],
    azul: new THREE.Mesh(
      mergeGeometries([
        pano(-1.7, 1.7, 0.6, 3.75, 0, 1.2).rotateY(Math.PI).translate(F.x, 0, F.z + 0.19),
        pano(-F.mx, F.mx, 0, F.pila - 0.14, 0, 0.76).rotateY(Math.PI).translate(F.x, 0, z0 + 0.01),
        pano(-F.mz / 2, F.mz / 2, 0, F.pila - 0.14, 0, 0.76).rotateY(Math.PI / 2).translate(x1 - 0.01, 0, F.z - F.mz / 2),
        pano(-F.mz / 2, F.mz / 2, 0, F.pila - 0.14, 0, 0.76).rotateY(-Math.PI / 2).translate(x0 + 0.01, 0, F.z - F.mz / 2),
        pano(-F.mx + 0.3, F.mx - 0.3, 0.3, 3.4, 0, 1.2).translate(F.x, 0, z1 - 0.005),
      ]),
      new THREE.MeshStandardMaterial({ map: azulejo, roughness: 0.35 }),
    ),
  };
}

/** El tendedero: un armazón de madera con tres alfombras por cada lado. */
function crearAlfombras(): { liso: THREE.Mesh[]; telas: THREE.Mesh } {
  const A = ALFOMBRAS;
  const [x0, x1, z0, z1] = [A.x - A.mx, A.x + A.mx, A.z - A.mz, A.z + A.mz];
  const tela = (s: number) => new THREE.PlaneGeometry(A.mx * 2 - 0.34, A.alto - 0.22).rotateY(s > 0 ? 0 : Math.PI).translate(A.x, (A.alto - 0.22) / 2 + 0.05, A.z + s * (A.mz - 0.02));
  return {
    liso: [
      malla(0x7a4a2c, caja(x0, x1, A.alto - 0.16, A.alto, z0, z1), caja(x0, x0 + 0.16, 0, A.alto - 0.16, z0, z1), caja(x1 - 0.16, x1, 0, A.alto - 0.16, z0, z1)),
      malla(0x8a3028, caja(x0 + 0.16, x1 - 0.16, 0.05, A.alto - 0.16, z0 + 0.06, z1 - 0.06)),
    ],
    telas: conSombra(new THREE.Mesh(mergeGeometries([tela(-1), tela(1)]), new THREE.MeshStandardMaterial({ map: texturaAlfombras(), roughness: 1 }))),
  };
}

/** La calesa verde, con sus ruedas de radios, los asientos rojos y la capota. */
function crearCalesa(): THREE.Mesh[] {
  const C = CALESA;
  const en = (g: THREE.BufferGeometry) => g.translate(C.x, 0, C.z);
  const rueda = (s: number, z: number, r: number) => [
    en(new THREE.TorusGeometry(r - 0.05, 0.05, 6, 22).rotateY(Math.PI / 2).translate(s * (C.mx - 0.06), r, z)),
    ...[0, 1, 2, 3].map((i) => en(new THREE.BoxGeometry(0.04, r * 1.9, 0.04).rotateX((i * Math.PI) / 4).translate(s * (C.mx - 0.06), r, z))),
  ];
  const capota = new THREE.CylinderGeometry(0.86, 0.86, 1.64, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-0.5).translate(0, 1.5, 1.2);
  return [
    malla(0xc8382e, ...[-1, 1].flatMap((s) => [...rueda(s, 1, 0.72), ...rueda(s, -1.25, 0.5)]), en(caja(-0.72, 0.72, 1.16, 1.34, 0.5, 1.2)), en(caja(-0.72, 0.72, 1.16, 1.3, -0.7, -0.2)), en(caja(-0.72, 0.72, 1.3, 1.9, 1.2, 1.36))),
    malla(0x1f7a4c, en(caja(-0.8, 0.8, 0.72, 1.16, -0.8, 1.5)), en(caja(-0.7, 0.7, 1, 1.5, -1.6, -1.1)), en(caja(-0.6, 0.6, 0.66, 0.8, -1.9, -0.6))),
    malla(0x2a2422, en(capota)),
    malla(ORO, ...[-1, 1].map((s) => en(new THREE.SphereGeometry(0.12, 8, 6).translate(s * 0.82, 1.56, -1.1))), en(caja(-0.82, 0.82, 1.12, 1.17, -0.82, 1.52))),
  ];
}

/** Los taxis viejos: crema, con la franja y el techo rojos. Miran hacia el Portal. */
function crearTaxis(): THREE.Mesh[] {
  const { mx, mz } = TAXI_MARRAKECH;
  const p = porColores();
  for (const [x, z] of TAXIS_MARRAKECH) {
    const en = (g: THREE.BufferGeometry) => g.translate(x, 0, z);
    const cabina = new THREE.CylinderGeometry(Math.SQRT1_2 * 0.84, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(mx * 2 - 0.16, 0.5, 2.3);
    p.poner(0xf4deb0, en(caja(-mx + 0.02, mx - 0.02, 0.28, 0.82, -mz + 0.1, mz - 0.1)), en(caja(-mx + 0.08, mx - 0.08, 0.82, 0.88, -mz + 0.16, mz - 0.16)));
    p.poner(0xc8342c, en(caja(-mx, mx, 0.5, 0.62, -mz + 0.08, mz - 0.08)), en(caja(-mx + 0.2, mx - 0.2, 1.36, 1.41, -0.7, 1.1)), en(caja(-0.25, 0.25, 1.4, 1.45, 0.1, 0.35)));
    p.poner(0x5a7088, en(cabina.translate(0, 1.12, 0.2)));
    p.poner(0x2a2624, ...[-1, 1].flatMap((s) => [-1.4, 1.4].map((d) => en(new THREE.CylinderGeometry(0.31, 0.31, 0.2, 14).rotateZ(Math.PI / 2).translate(s * (mx - 0.1), 0.31, d)))), en(caja(-mx + 0.04, mx - 0.04, 0.3, 0.42, -mz, -mz + 0.12)), en(caja(-mx + 0.04, mx - 0.04, 0.3, 0.42, mz - 0.12, mz)));
    p.poner(0xfff0b8, ...[-0.6, 0.6].map((d) => en(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12).rotateX(Math.PI / 2).translate(d, 0.71, -mz + 0.08))));
  }
  return p.mallas();
}

/** La mezquita baja: los muros rosas con su fila de arcos, la cornisa de teja verde y la azotea llana; y las columnas rotas de la vieja. */
function crearMezquita(): THREE.Mesh[] {
  const M = MEZQUITA;
  const d = 0.22;
  const relieve: THREE.BufferGeometry[] = [];
  const huecos: THREE.BufferGeometry[] = [];
  const teja: THREE.BufferGeometry[] = [];
  const lado = (largo: number, poner: (g: THREE.BufferGeometry) => THREE.BufferGeometry) => {
    const n = Math.round(largo / 6.4);
    const w = largo / n;
    for (let i = 0; i < n; i++) {
      const x = -largo / 2 + w * (i + 0.5);
      const arco = bordeHerradura(x, 1.9, 4.2, 0, i % 2 ? 7 : 0);
      relieve.push(poner(panoConArco(x - w / 2, x + w / 2, 0, 7.6, arco, d)));
      huecos.push(poner(relleno(arco, 0.03)));
    }
    teja.push(poner(caja(-largo / 2, largo / 2, 7.6, M.alto, 0, d - 0.06)));
    for (let x = -largo / 2 + 0.3; x < largo / 2 - 0.1; x += 0.9) teja.push(poner(caja(x - 0.14, x + 0.14, 7.7, M.alto - 0.1, d - 0.06, d)));
  };
  const [cx, cz] = [(M.x0 + M.x1) / 2, (M.z0 + M.z1) / 2];
  lado(M.x1 - M.x0, (g) => g.rotateY(Math.PI).translate(cx, 0, M.z0 + d));
  lado(M.x1 - M.x0, (g) => g.translate(cx, 0, M.z1 - d));
  lado(M.z1 - M.z0, (g) => g.rotateY(Math.PI / 2).translate(M.x1 - d, 0, cz));
  const columnas = COLUMNAS_ROTAS.flatMap(([x, z, alto]) => [new THREE.CylinderGeometry(0.46, 0.5, alto, 14).translate(x, alto / 2, z), caja(x - 0.42, x + 0.42, 0, 0.25, z - 0.42, z + 0.42)]);
  return [malla(ARENISCA, caja(M.x0, M.x1 - d, 0, M.alto - 0.01, M.z0 + d, M.z1 - d)), malla(RELIEVE, ...relieve, ...columnas), malla(0x8a4c3c, ...huecos), malla(TEJA_VERDE, ...teja)];
}

/** Los naranjos, con sus naranjas y sus flores, y las palmeras, con sus dátiles. */
function crearArboles(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'arboles-marrakech';
  const azar = crearAzar(1505);
  const m = new THREE.Matrix4();
  const instancias = (g: THREE.BufferGeometry, mat: THREE.Material, sitios: readonly (readonly [number, number])[]) => {
    const x = new THREE.InstancedMesh(g, mat, sitios.length);
    sitios.forEach(([a, b], i) => {
      m.makeRotationY(i * 2.3).scale(new THREE.Vector3(1, 1 + ((i * 5) % 4) * 0.05, 1)).setPosition(a, 0, b);
      x.setMatrixAt(i, m);
    });
    x.castShadow = true;
    x.computeBoundingSphere();
    grupo.add(x);
  };
  const copa = (x: number, y: number, z: number, r: number, d: number) => new THREE.IcosahedronGeometry(r, d).scale(1, 0.85, 1).translate(x, y, z);
  /** Cositas repartidas por fuera de la copa. */
  const porLaCopa = (n: number, r: number, hacer: () => THREE.BufferGeometry) =>
    Array.from({ length: n }, () => {
      const [a, h] = [azar() * Math.PI * 2, entre(azar, -0.75, 0.75)];
      const q = Math.sqrt(1 - h * h) * r;
      return hacer().translate(Math.cos(a) * q, 3.9 + h * r * 0.85, Math.sin(a) * q);
    });
  const naranjo = fundir([
    malla(0x6a4a34, new THREE.CylinderGeometry(0.13, 0.2, 2.8, 7).translate(0, 1.4, 0)),
    malla(0x3f7a38, copa(0, 3.9, 0, 1.8, 0)),
    malla(0x548e3e, copa(0.7, 4.3, 0.5, 1.25, 0), copa(-0.8, 3.6, -0.5, 1.2, 0)),
    malla(0xff8e1e, ...porLaCopa(12, 1.8, () => new THREE.OctahedronGeometry(0.14, 0))),
    malla(0xfff8e8, ...porLaCopa(12, 1.84, () => new THREE.OctahedronGeometry(0.06, 0))),
  ]);
  instancias(naranjo.geometry, mate(0xffffff, { vertexColors: true, flatShading: true, roughness: 0.95 }), NARANJOS);
  const tronco = Array.from({ length: 5 }, (_, i) => new THREE.CylinderGeometry(0.3 - i * 0.016, 0.22, 1.86, 6, 1, true).translate(0, 0.93 + i * 1.8, 0));
  const datiles = [0, 1, 2, 3].map((k) => new THREE.OctahedronGeometry(0.22, 0).scale(1, 1.8, 1).translate(Math.cos(k * 1.6) * 0.36, 8.5, Math.sin(k * 1.6) * 0.36));
  instancias(fundir([malla(0x8a6444, ...tronco), malla(0xd8862c, ...datiles)]).geometry, mate(0xffffff, { vertexColors: true }), PALMERAS_MARRAKECH);
  instancias(hojasDePalmera().translate(0, 9, 0), mate(0x5c8e44, { side: THREE.DoubleSide }), PALMERAS_MARRAKECH);
  return grupo;
}

/** El suelo: la tierra de los jardines, la plaza y el paseo de baldosas, los parterres verdes y la tapia de alrededor. */
function crearSuelo(losas: THREE.Texture): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'suelo-marrakech';
  const B = BORDES_MARRAKECH;
  const tierra = new THREE.Mesh(suelo(B.x0 - 2, B.x1 + 2, B.z0 - 2, B.z1 + 2, 0, 14), new THREE.MeshStandardMaterial({ map: texturaTierra(), roughness: 1 }));
  const baldosas = new THREE.Mesh(
    mergeGeometries([suelo(-8, 8, -200, -111, 0.015), suelo(-44, 44, -111, -21, 0.015), suelo(-30, 30, -21, 24, 0.015)]),
    encimaDe(new THREE.MeshStandardMaterial({ map: losas, roughness: 0.9 }), 2),
  );
  // Los parterres, con su bordillo (bajito: se anda por encima).
  const prados = [[-40, -13, -172, -152], [-40, -13, -136, -117], [13, 40, -176, -157], [40, 70, -154, -118], [-70, -46, -108, -50], [46, 70, -108, -50], [-72, -24, 20, 58], [-74, -32, -18, 8]] as const;
  const hierba = new THREE.Mesh(juntar(prados.map(([x0, x1, z0, z1]) => plano(x0, x1, z0, z1, 0.02))), encimaDe(mate(0x8aa458), 2));
  const bordillo = prados.flatMap(([x0, x1, z0, z1]) => [caja(x0 - 0.2, x1 + 0.2, 0, 0.06, z0 - 0.2, z0), caja(x0 - 0.2, x1 + 0.2, 0, 0.06, z1, z1 + 0.2), caja(x0 - 0.2, x0, 0, 0.06, z0, z1), caja(x1, x1 + 0.2, 0, 0.06, z0, z1)]);
  tierra.receiveShadow = baldosas.receiveShadow = hierba.receiveShadow = true;
  // La tapia de adobe, justo por fuera de hasta donde se anda.
  const g = 0.9;
  const tapia = ([[B.x0 - g, B.x1 + g, B.z0 - g, B.z0], [B.x0 - g, B.x1 + g, B.z1, B.z1 + g], [B.x0 - g, B.x0, B.z0, B.z1], [B.x1, B.x1 + g, B.z0, B.z1]] as const).flatMap(([x0, x1, z0, z1]) => [caja(x0, x1, 0, 1.9, z0, z1), caja(x0 - 0.1, x1 + 0.1, 1.9, 2.1, z0 - 0.1, z1 + 0.1)]);
  grupo.add(tierra, baldosas, hierba, conSombra(fundir([malla(MURALLA, ...tapia), malla(0xe8bc94, ...bordillo)])));
  return grupo;
}

export interface EscenarioMarrakech {
  grupo: THREE.Group;
  /** `llegada`: el Portal del paseo; `machuPicchu`: el de la terraza. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, machuPicchu: FaseApertura): void;
}

/** `seCaen`: los puestos de los salientes que se caen (no se dibujan aquí, decisión 141). */
export function crearMarrakech(t: Koutoubia, seCaen: ReadonlySet<number>): EscenarioMarrakech {
  const grupo = new THREE.Group();
  grupo.name = 'marrakech';
  // En su sitio del mundo: lejos de todo y con el suelo a 2160 m.
  grupo.position.set(CENTRO_MARRAKECH.x, SUELO_MARRAKECH, CENTRO_MARRAKECH.z);
  // El cielo del anochecer: violeta arriba, naranja en el horizonte, con las primeras estrellas, la luna y el último sol.
  const cielo = crearCielo(0x5a4a9c, 0xffa268);
  cielo.add(crearLunaYSol());
  const medina = crearCiudad({ semilla: 9140, cuantos: 520, colores: [0xe0946c, 0xd8845c, 0xeaa47c, 0xcc7452, 0xf0b890, 0xd89070], plantas: [1, 4], extension: 620, libre: libreMedina });
  medina.name = 'medina';
  const azulejo = texturaAzulejo();
  const losas = texturaPlaza();
  const vistas = crearVistasMarrakech();
  const puestos = crearPuestos();
  const guirnaldas = crearGuirnaldas();
  const fuente = crearFuente(azulejo);
  const alfombras = crearAlfombras();
  // Lo de la plaza que no se mueve y es de un color liso, en una sola llamada; y lo que brilla, en otra.
  const plaza = conSombra(fundir([...puestos.liso, ...guirnaldas.liso, ...fuente.liso, ...alfombras.liso, ...crearCalesa(), ...crearTaxis(), ...crearMezquita()]));
  plaza.name = 'plaza-marrakech';
  const farolillos = luces([...puestos.brilla, ...guirnaldas.brilla]);
  farolillos.name = 'farolillos';
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo; con la segunda tanda de marcas y la de Marrakech encendida.
  const llegada = crearPortal(11);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_MARRAKECH.x, 0, PORTAL_LLEGADA_MARRAKECH.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia Machu Picchu, en la terraza: con Marrakech encendida.
  const machuPicchu = crearPortal(11);
  machuPicchu.grupo.position.set(PORTAL_MACHU_PICCHU.x - PORTAL.x, KOUTOUBIA.alto - TORRES.alto, PORTAL_MACHU_PICCHU.z - PORTAL.z);
  grupo.add(cielo, crearSuelo(losas), crearTorre(texturaPiedra(), azulejo), crearSalientes(t, seCaen), crearArriba(losas), plaza, farolillos, fuente.azul, alfombras.telas, ...crearPuertaMedina(azulejo), crearArboles(), vistas.grupo, medina, giro, machuPicchu.grupo);
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseMachuPicchu) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      vistas.actualizar(tiempo);
      llegada.animar(tiempo, faseLlegada);
      machuPicchu.animar(tiempo, faseMachuPicchu);
    },
  };
}
