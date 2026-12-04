/*
 * NUEVA YORK que se ve (decisión 073): el atardecer dorado, la AVENIDA de
 * delante de la torre (asfalto, pasos de cebra, aceras, TAXIS AMARILLOS,
 * semáforos, bocas de incendio y farolas), el EMPIRE STATE (piedra caliza con
 * sus columnas de ventanas, algunas ya encendidas, la cornisa de cada
 * retranqueo, la corona escalonada iluminada y la antena), los salientes de
 * acero con el CANTO AMARILLO TAXI (como los salientes del 2D), el MIRADOR de
 * la planta 86 con su pretil y su verja, el PORTAL DE LLEGADA (el de Madrid,
 * girado de cara a la torre), el PORTAL HACIA ROMA en el mirador y Manhattan
 * alrededor, con rascacielos. Las vistas (Central Park, el Chrysler, la
 * Estatua de la Libertad…), en nuevaYorkLejos.ts (decisión 075).
 *
 * Todo por código y de diseño propio, inspirado en el sitio de verdad. Lo
 * que se pisa y lo que choca sale de reglas/nuevaYork.ts; esto solo dibuja.
 * Marco de Nueva York: y = 0 el suelo (1540 m), +z al norte.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  AUTOBUS_NUEVA_YORK,
  BOCAS_NUEVA_YORK,
  BORDES_NUEVA_YORK,
  CARRITO_NUEVA_YORK,
  CENTRO_NUEVA_YORK,
  FAROLAS_NUEVA_YORK,
  PEANA_TORO,
  SECCIONES_TORO,
  SEMAFOROS_NUEVA_YORK,
  TAXIS_NUEVA_YORK,
  TORO_NUEVA_YORK,
  seccionToro,
  EMPIRE,
  MIRADOR_NUEVA_YORK,
  PORTAL_LLEGADA_NUEVA_YORK,
  PORTAL_ROMA,
  SUELO_NUEVA_YORK,
  zCaraSalienteEmpire,
  type Empire,
} from '../reglas/nuevaYork.ts';
import type { Rectangulo } from '../reglas/valencia.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import { TORRES } from '../reglas/madrid.ts';
import { crearPortal } from './puerta.ts';
import { crearCielo, crearCiudad } from './valencia.ts';
import { caja, juntar, mate, plano } from './formas.ts';
import { crearVistasNuevaYork, ocupadoPorVistasNuevaYork } from './nuevaYorkLejos.ts';

/** La avenida de delante de la torre (asfalto) y lo que ocupa la manzana del Empire State. */
const AVENIDA: Rectangulo = { x0: -150, x1: 150, z0: -260, z1: -36 };
const MANZANA: Rectangulo = { x0: -60, x1: 60, z0: -36, z1: 45 };
const HORIZONTE = 1300;
/** El amarillo de los taxis de Nueva York (y de los salientes del 2D). */
const AMARILLO_TAXI = 0xf4c430;

/** Cuánto mide (m) una casilla de la textura de la fachada: dos columnas de ventanas de ancho y dos plantas de alto. */
const U = 4;
const V = 8;

/**
 * La fachada: piedra caliza clara con dos columnas de ventanas (el cristal
 * oscuro que refleja el atardecer, con la chapa de aluminio entre plantas) y
 * los pilares de piedra entre ellas. Algunas ventanas, ya encendidas.
 */
function texturaFachada(): THREE.CanvasTexture {
  const t = 256;
  const c = document.createElement('canvas');
  c.width = c.height = t;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#dcd0b8';
  ctx.fillRect(0, 0, t, t);
  // Vetas suaves de la piedra.
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(150,130,100,${0.04 + (i % 4) * 0.015})`;
    ctx.fillRect((i * 53) % t, (i * 89) % t, 18, 3);
  }
  // Dos columnas de ventanas por casilla y dos plantas (cada planta: ventana y chapa).
  const encendidas = new Set([1, 6]);
  let n = 0;
  for (let col = 0; col < 2; col++) {
    const x = col * 128 + 34;
    for (let planta = 0; planta < 2; planta++) {
      const y = planta * 128 + 14;
      // La chapa de aluminio entre plantas.
      ctx.fillStyle = '#a9a59c';
      ctx.fillRect(x, y + 74, 60, 40);
      // El cristal: reflejo del atardecer de arriba abajo, o encendido.
      for (let h = 0; h < 2; h++) {
        const yy = y + h * 38;
        if (encendidas.has(n++)) {
          ctx.fillStyle = '#ffd98a';
        } else {
          const g = ctx.createLinearGradient(0, yy, 0, yy + 34);
          g.addColorStop(0, '#5a6478');
          g.addColorStop(1, '#c4905c');
          ctx.fillStyle = g;
        }
        ctx.fillRect(x + 3, yy, 54, 34);
      }
      // El marco y el parteluz.
      ctx.fillStyle = '#7c776e';
      ctx.fillRect(x + 28, y, 4, 72);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Un cuerpo de la torre (una caja) con las coordenadas de textura en metros
 * en sus cuatro fachadas (una casilla cada U × V m, centrada en cada cara) y
 * la azotea lisa (la esquina de la textura es piedra).
 */
function prisma(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const cara = (a: number[], b: number[], ancho: number) => {
    // a, b: las esquinas de abajo (x, z), de izquierda a derecha vista desde fuera.
    const [ax, az] = a as [number, number];
    const [bx, bz] = b as [number, number];
    // (En este orden la cara mira hacia fuera.)
    pos.push(ax, y0, az, bx, y1, bz, bx, y0, bz, ax, y0, az, ax, y1, az, bx, y1, bz);
    const u0 = -ancho / 2 / U;
    const u1 = ancho / 2 / U;
    uv.push(u1, y0 / V, u0, y1 / V, u0, y0 / V, u1, y0 / V, u1, y1 / V, u0, y1 / V);
  };
  cara([x0, z0], [x1, z0], x1 - x0); // sur
  cara([x1, z0], [x1, z1], z1 - z0); // este
  cara([x1, z1], [x0, z1], x1 - x0); // norte
  cara([x0, z1], [x0, z0], z1 - z0); // oeste
  // La azotea.
  pos.push(x0, y1, z0, x1, y1, z1, x1, y1, z0, x0, y1, z0, x0, y1, z1, x1, y1, z1);
  for (let k = 0; k < 6; k++) uv.push(0.02, 0.02);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** La torre: los cuerpos, sus cornisas, la corona iluminada y la antena, los salientes y el mirador. */
function crearEmpire(t: Empire): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'empire-state';
  const cuerpos: THREE.BufferGeometry[] = [];
  const cornisas: THREE.BufferGeometry[] = [];
  let desde = 0;
  for (const c of EMPIRE.cuerpos) {
    cuerpos.push(prisma(-c.mx, c.mx, desde, c.hasta, c.zs, c.zn));
    // La cornisa de arriba de cada cuerpo: una banda de piedra que sobresale un poco (de adorno: se pisa la azotea).
    const s = 0.25;
    cornisas.push(
      caja(-c.mx - s, c.mx + s, c.hasta - 0.7, c.hasta - 0.05, c.zs - s, c.zs),
      caja(-c.mx - s, c.mx + s, c.hasta - 0.7, c.hasta - 0.05, c.zn, c.zn + s),
      caja(-c.mx - s, -c.mx, c.hasta - 0.7, c.hasta - 0.05, c.zs, c.zn),
      caja(c.mx, c.mx + s, c.hasta - 0.7, c.hasta - 0.05, c.zs, c.zn),
    );
    desde = c.hasta;
  }
  const piedra = new THREE.MeshStandardMaterial({ map: texturaFachada(), roughness: 0.75, metalness: 0.05 });
  // (Sin `juntar`, que quita las coordenadas de textura: aquí hacen falta para las ventanas.)
  const torre = new THREE.Mesh(mergeGeometries(cuerpos), piedra);
  torre.castShadow = torre.receiveShadow = true;

  // La corona: escalones de piedra cada vez más estrechos, iluminados (al atardecer ya se encienden), y la antena.
  const arriba = EMPIRE.cuerpos[EMPIRE.cuerpos.length - 1]!;
  const corona: THREE.BufferGeometry[] = [];
  const luces: THREE.BufferGeometry[] = [];
  let y = arriba.hasta;
  for (const [m, alto] of [[5.5, 6], [4.2, 6], [3, 5], [2, 4]] as const) {
    corona.push(caja(-m, m, y, y + alto, -m, m));
    // Una franja de luz en cada escalón (los focos de colores de la torre).
    luces.push(caja(-m - 0.05, m + 0.05, y + alto - 1.4, y + alto - 0.6, -m - 0.05, m + 0.05));
    y += alto;
  }
  const antena: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.35, 0.7, EMPIRE.antena.hasta - y, 8).translate(0, (y + EMPIRE.antena.hasta) / 2, 0)];
  luces.push(new THREE.SphereGeometry(0.5, 8, 6).translate(0, EMPIRE.antena.hasta, 0));

  // Los salientes de la subida: acero gris oscuro, la chapa más clara y el canto amarillo taxi.
  const losCuerpos: THREE.BufferGeometry[] = [];
  const chapas: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const v of t.salientes) {
    const h = v.y - SUELO_NUEVA_YORK;
    const zc = zCaraSalienteEmpire(v);
    const x0 = v.u - v.ancho / 2;
    const x1 = v.u + v.ancho / 2;
    const z0 = zc - v.fondo;
    losCuerpos.push(caja(x0, x1, h - v.grosor, h - 0.05, z0, zc + 0.4));
    chapas.push(caja(x0, x1, h - 0.05, h, z0 + 0.12, zc + 0.4));
    cantos.push(caja(x0, x1, h - 0.16, h, z0, z0 + 0.12));
  }

  // El mirador de la planta 86: un pretil de piedra y, encima, la verja de barrotes (por los lados y por detrás; la
  // subida, por el sur, queda abierta).
  const M = MIRADOR_NUEVA_YORK;
  const ym = EMPIRE.mirador;
  const pretil: THREE.BufferGeometry[] = [caja(M.x0 - 0.4, M.x0, ym, ym + 1, M.z0, M.z1 + 0.4), caja(M.x1, M.x1 + 0.4, ym, ym + 1, M.z0, M.z1 + 0.4), caja(M.x0, M.x1, ym, ym + 1, M.z1, M.z1 + 0.4)];
  const verja: THREE.BufferGeometry[] = [];
  for (let z = M.z0; z <= M.z1 + 1e-6; z += 0.8) for (const x of [M.x0 - 0.2, M.x1 + 0.2]) verja.push(caja(x - 0.03, x + 0.03, ym + 1, ym + 2.4, z - 0.03, z + 0.03));
  for (let x = M.x0; x <= M.x1 + 1e-6; x += 0.8) verja.push(caja(x - 0.03, x + 0.03, ym + 1, ym + 2.4, M.z1 + 0.17, M.z1 + 0.23));

  const pintar = (piezas: THREE.BufferGeometry[], m: THREE.Material, sombras = true) => {
    const malla = new THREE.Mesh(juntar(piezas), m);
    malla.castShadow = malla.receiveShadow = sombras;
    return malla;
  };
  const piedraLisa = mate(0xcfc2a8, { roughness: 0.8 });
  const acero = new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.45, metalness: 0.6 });
  grupo.add(
    torre,
    pintar([...cornisas, ...corona, ...pretil], piedraLisa),
    pintar(antena, acero),
    pintar(luces, new THREE.MeshBasicMaterial({ color: 0xffe0a0 }), false),
    pintar(losCuerpos, new THREE.MeshStandardMaterial({ color: 0x46494f, roughness: 0.5, metalness: 0.55 })),
    pintar(chapas, new THREE.MeshStandardMaterial({ color: 0x8d9098, roughness: 0.6, metalness: 0.35 })),
    pintar(cantos, new THREE.MeshStandardMaterial({ color: AMARILLO_TAXI, roughness: 0.45, metalness: 0.15, emissive: 0x3a2a04 })),
    pintar(verja, acero, false),
  );
  return grupo;
}

/** El suelo: la avenida de asfalto con sus rayas y pasos de cebra, las aceras de la manzana y la ciudad alrededor. */
function crearSuelo(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'suelo-nueva-york';
  const A = AVENIDA;
  const H = HORIZONTE;
  const asfalto = new THREE.Mesh(plano(A.x0, A.x1, A.z0, A.z1, 0), mate(0x66666a, { roughness: 0.6 }));
  asfalto.receiveShadow = true;
  // La acera de la manzana del Empire State, más clara, y el resto de la ciudad alrededor (sin pisarse).
  const acera = new THREE.Mesh(plano(MANZANA.x0, MANZANA.x1, MANZANA.z0, MANZANA.z1, 0.02), mate(0xa8a294, { roughness: 0.7 }));
  acera.receiveShadow = true;
  const calles = new THREE.Mesh(
    juntar([plano(-H, H, -H, A.z0, 0), plano(-H, A.x0, A.z0, H, 0), plano(A.x1, H, A.z0, H, 0), plano(A.x0, A.x1, A.z1, H, -0.01)]),
    mate(0x707074, { roughness: 0.6 }),
  );
  // Las rayas: la amarilla doble del medio (de este a oeste) y los pasos de cebra (blancos) a cada lado de la torre.
  const amarillas: THREE.BufferGeometry[] = [];
  const blancas: THREE.BufferGeometry[] = [];
  const zMedio = (A.z0 + A.z1) / 2 + 40;
  for (const dz of [-0.25, 0.25]) amarillas.push(plano(A.x0, A.x1, zMedio + dz - 0.08, zMedio + dz + 0.08, 0.03));
  for (const x of [-70, 70]) for (let z = A.z0 + 10; z < A.z1 - 4; z += 1.6) blancas.push(plano(x - 4, x + 4, z, z + 0.8, 0.03));
  for (let x = A.x0 + 6; x < A.x1 - 6; x += 9) blancas.push(plano(x, x + 4, zMedio - 30 - 0.1, zMedio - 30 + 0.1, 0.03), plano(x, x + 4, zMedio + 30 - 0.1, zMedio + 30 + 0.1, 0.03));
  grupo.add(asfalto, acera, calles, new THREE.Mesh(juntar(amarillas), mate(0xe8b828)), new THREE.Mesh(juntar(blancas), mate(0xe6e4de)));
  return grupo;
}

/** Un hueso redondo (cilindro de 12 lados que se afila de `r0` a `r1`) de `a` a `b`, con una bola en cada punta: patas, cuernos, la cola. */
function hueso(a: readonly [number, number, number], b: readonly [number, number, number], r0: number, r1: number): THREE.BufferGeometry {
  const desde = new THREE.Vector3(...a);
  const dir = new THREE.Vector3(...b).sub(desde);
  const largo = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, largo, 12, 1, true).translate(0, largo / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())).translate(...a);
  const puntas = [new THREE.SphereGeometry(r0, 10, 8).translate(...a), new THREE.SphereGeometry(r1, 10, 8).translate(...b)];
  return juntar([g, ...puntas]);
}

/**
 * El cuerpo del toro (decisión 089): un tubo de elipses que siguen las
 * secciones de las reglas (`seccionToro`), de la grupa al cuello, cerrado
 * por atrás. El lomo y la tripa quedan donde dicen las reglas: lo que se pisa.
 */
function cuerpoToro(): THREE.BufferGeometry {
  const S = SECCIONES_TORO;
  const x0 = S[0]!.x;
  const x1 = S[S.length - 1]!.x;
  const ANILLOS = 44;
  const LADOS = 20;
  const posiciones: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= ANILLOS; i++) {
    const x = x0 + ((x1 - x0) * i) / ANILLOS;
    const s = seccionToro(x)!;
    for (let j = 0; j < LADOS; j++) {
      const a = (j / LADOS) * Math.PI * 2;
      // La tripa, algo más plana que el lomo.
      const abajo = Math.sin(a) < 0 ? 0.85 : 1;
      posiciones.push(x, s.y + Math.sin(a) * s.alto * abajo, Math.cos(a) * s.ancho);
    }
  }
  for (let i = 0; i < ANILLOS; i++) {
    for (let j = 0; j < LADOS; j++) {
      const a = i * LADOS + j;
      const b = i * LADOS + ((j + 1) % LADOS);
      indices.push(a, a + LADOS, b, b, a + LADOS, b + LADOS);
    }
  }
  // La tapa de atrás (un abanico desde el centro del primer anillo).
  const c = posiciones.length / 3;
  posiciones.push(x0, S[0]!.y, 0);
  for (let j = 0; j < LADOS; j++) indices.push(c, j, (j + 1) % LADOS);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/**
 * Lo más típico a pie de calle (decisión 075; Gabi eligió «el toro de Wall
 * Street» y «el carrito y el autobús»): el TORO de bronce embistiendo, junto
 * al Portal de llegada; un CARRITO DE PERRITOS CALIENTES con su sombrilla, en
 * la acera de la torre; y un AUTOBÚS ESCOLAR amarillo aparcado. De diseño
 * propio. Chocan (decisión 083): dónde están viene de reglas/nuevaYork.ts.
 */
function crearCosasTipicas(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'cosas-tipicas';
  const bronce: THREE.BufferGeometry[] = [];
  const amarillo: THREE.BufferGeometry[] = [];
  const negro: THREE.BufferGeometry[] = [];
  const cristal: THREE.BufferGeometry[] = [];
  const metal: THREE.BufferGeometry[] = [];
  const azul: THREE.BufferGeometry[] = [];
  const rojo: THREE.BufferGeometry[] = [];
  const bola = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => new THREE.SphereGeometry(1, 14, 10).scale(sx, sy, sz).translate(x, y, z);

  // EL TORO (decisión 089, como el de la foto de Gabi): embistiendo hacia +x, la cabeza agachada y los cuernos
  // hacia delante, el lomo abultado en los hombros, las patas de delante adelantadas y las de atrás empujando,
  // y la cola en látigo hacia arriba. El cuerpo, de las secciones de las reglas (lo que se pisa).
  const toro: THREE.BufferGeometry[] = [cuerpoToro()];
  // La cabeza: el cráneo largo, el morro ancho y la testuz.
  toro.push(bola(2.95, 1.17, 0, 0.62, 0.42, 0.44), bola(3.45, 0.87, 0, 0.34, 0.3, 0.36), bola(2.7, 1.47, 0, 0.42, 0.32, 0.46));
  for (const s of [-1, 1]) {
    // Los cuernos: salen de lo alto de la cabeza hacia fuera y se curvan hacia delante y arriba, afilándose.
    toro.push(
      hueso([2.72, 1.63, s * 0.3], [2.85, 1.71, s * 0.72], 0.12, 0.1),
      hueso([2.85, 1.71, s * 0.72], [3.2, 1.93, s * 0.92], 0.1, 0.07),
      hueso([3.2, 1.93, s * 0.92], [3.55, 2.27, s * 0.82], 0.07, 0.02),
    );
    // Las orejas, hacia los lados, bajo los cuernos.
    toro.push(bola(2.6, 1.55, s * 0.5, 0.18, 0.07, 0.12));
    // Las patas de delante: el brazo musculoso, la rodilla, la caña y la pezuña, adelantadas (embiste).
    toro.push(bola(1.3, 1.7, s * 0.6, 0.58, 0.8, 0.34));
    toro.push(hueso([1.45, 1.3, s * 0.55], [1.95, 0.6, s * 0.58], 0.36, 0.21), hueso([1.95, 0.6, s * 0.58], [2.2, 0.2, s * 0.58], 0.19, 0.15));
    toro.push(new THREE.CylinderGeometry(0.2, 0.25, 0.24, 12).translate(2.24, 0.12, s * 0.58));
    // Las de atrás: el muslo, el corvejón hacia atrás, la caña y la pezuña (empujando).
    toro.push(bola(-1.95, 1.5, s * 0.55, 0.66, 0.85, 0.38));
    toro.push(hueso([-1.95, 1.05, s * 0.5], [-2.45, 0.65, s * 0.5], 0.42, 0.21), hueso([-2.45, 0.65, s * 0.5], [-2.2, 0.2, s * 0.5], 0.18, 0.15));
    toro.push(new THREE.CylinderGeometry(0.19, 0.24, 0.24, 12).translate(-2.18, 0.12, s * 0.5));
  }
  // La cola: sale de lo alto de la grupa y sube en látigo, curvándose hacia delante, con su borla.
  toro.push(
    hueso([-2.6, 2.5, 0], [-2.95, 3.0, 0.05], 0.11, 0.09),
    hueso([-2.95, 3.0, 0.05], [-2.85, 3.55, 0.1], 0.09, 0.07),
    hueso([-2.85, 3.55, 0.1], [-2.4, 3.8, 0.12], 0.07, 0.06),
    bola(-2.25, 3.83, 0.12, 0.17, 0.12, 0.13),
  );
  // Junto al Portal de llegada, a la izquierda de quien sale, embistiendo hacia la avenida (y un poco más grande que el de verdad).
  // Dónde y cuánto, de las reglas: así choca justo donde se ve (decisión 083).
  const T = TORO_NUEVA_YORK;
  const enSuSitio = new THREE.Matrix4().makeTranslation(T.x, PEANA_TORO.alto, T.z).multiply(new THREE.Matrix4().makeRotationY(T.giro)).multiply(new THREE.Matrix4().makeScale(T.escala, T.escala, T.escala));
  bronce.push(...toro.map((g) => g.applyMatrix4(enSuSitio)));
  // Su peana de granito (baja).
  metal.push(caja(PEANA_TORO.x0, PEANA_TORO.x1, 0, PEANA_TORO.alto, PEANA_TORO.z0, PEANA_TORO.z1));

  // EL CARRITO DE PERRITOS: de acero, con sus dos ruedas, el letrero rojo y la sombrilla de rayas azules y amarillas.
  const cx = CARRITO_NUEVA_YORK.x;
  const cz = CARRITO_NUEVA_YORK.z;
  metal.push(caja(cx - 1.1, cx + 1.1, 0.5, 1.45, cz - 0.6, cz + 0.6), new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6).translate(cx, 2.45, cz));
  for (const dx of [-0.75, 0.75]) negro.push(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 12).rotateX(Math.PI / 2).translate(cx + dx, 0.42, cz + 0.65));
  rojo.push(caja(cx - 1.0, cx + 1.0, 1.0, 1.35, cz - 0.62, cz - 0.6));
  for (let k = 0; k < 8; k++) {
    // La sombrilla: ocho gajos, alternando azul y amarillo.
    const gajo = new THREE.ConeGeometry(1.5, 0.55, 8, 1, true, (k * Math.PI) / 4, Math.PI / 4).translate(cx, 3.85, cz);
    (k % 2 === 0 ? azul : amarillo).push(gajo);
  }

  // EL AUTOBÚS ESCOLAR: amarillo, con el morro delante, las franjas negras, las ventanillas y las ruedas; aparcado de lado.
  const bx = AUTOBUS_NUEVA_YORK.x;
  const bz = AUTOBUS_NUEVA_YORK.z;
  amarillo.push(caja(bx - 5.5, bx + 4.2, 0.55, 3.2, bz - 1.25, bz + 1.25), caja(bx + 4.2, bx + 6, 0.55, 1.9, bz - 1.15, bz + 1.15));
  for (const y of [1.35, 1.85]) negro.push(caja(bx - 5.55, bx + 4.2, y, y + 0.1, bz - 1.28, bz + 1.28));
  for (let x = bx - 5; x < bx + 3.6; x += 1.05) cristal.push(caja(x, x + 0.8, 2.15, 2.85, bz - 1.27, bz + 1.27));
  cristal.push(caja(bx + 4.15, bx + 4.25, 2.0, 2.9, bz - 1.1, bz + 1.1));
  negro.push(caja(bx + 5.9, bx + 6.15, 0.45, 0.85, bz - 1.2, bz + 1.2), caja(bx - 5.75, bx - 5.5, 0.45, 0.85, bz - 1.2, bz + 1.2));
  for (const dx of [-3.8, 3.6]) for (const s of [-1, 1]) negro.push(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12).rotateX(Math.PI / 2).translate(bx + dx, 0.5, bz + s * 1.15));

  grupo.add(
    new THREE.Mesh(juntar(bronce), new THREE.MeshStandardMaterial({ color: 0x7a5630, roughness: 0.3, metalness: 0.75 })),
    new THREE.Mesh(juntar(amarillo), mate(0xf5b301, { roughness: 0.4 })),
    new THREE.Mesh(juntar(negro), mate(0x18191c, { roughness: 0.45, metalness: 0.3 })),
    new THREE.Mesh(juntar(cristal), mate(0x2c323a, { roughness: 0.1, metalness: 0.5 })),
    new THREE.Mesh(juntar(metal), mate(0xb9bcc2, { roughness: 0.3, metalness: 0.7 })),
    new THREE.Mesh(juntar(azul), mate(0x1f5fb8, { side: THREE.DoubleSide })),
    new THREE.Mesh(juntar(rojo), mate(0xc8241c)),
  );
  for (const m of grupo.children) m.castShadow = true;
  return grupo;
}

/** En la avenida: taxis amarillos, semáforos, bocas de incendio rojas y farolas (chocan: dónde están viene de las reglas, decisión 083). */
function crearAvenida(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'avenida-nueva-york';
  const amarillo: THREE.BufferGeometry[] = [];
  const negro: THREE.BufferGeometry[] = [];
  const cristal: THREE.BufferGeometry[] = [];
  const rojo: THREE.BufferGeometry[] = [];
  const luces: THREE.BufferGeometry[] = [];
  // Los taxis: aparcados a lo largo de la acera de la torre y por la avenida (de lado: a lo largo de x).
  for (const [x, z, giro] of TAXIS_NUEVA_YORK) {
    const piezas = [caja(-2.3, 2.3, 0.35, 1.2, -0.95, 0.95), caja(-1.2, 1.1, 1.2, 1.85, -0.85, 0.85)];
    const ruedas = [-1.5, 1.5].flatMap((dx) => [-0.9, 0.9].map((dz) => new THREE.CylinderGeometry(0.38, 0.38, 0.25, 10).rotateX(Math.PI / 2).translate(dx, 0.38, dz)));
    const ventanillas = [caja(-1.15, 1.05, 1.25, 1.8, -0.87, 0.87)];
    // El cartel de TAXI encima (encendido).
    const cartel = [caja(-0.35, 0.35, 1.85, 2.1, -0.15, 0.15)];
    const m = new THREE.Matrix4().makeRotationY(giro).setPosition(x, 0, z);
    amarillo.push(...piezas.map((g) => g.applyMatrix4(m)));
    negro.push(...ruedas.map((g) => g.applyMatrix4(m)));
    cristal.push(...ventanillas.map((g) => g.applyMatrix4(m)));
    luces.push(...cartel.map((g) => g.applyMatrix4(m)));
  }
  // Los semáforos (poste negro con la caja y una luz) en las esquinas de los pasos de cebra.
  for (const [x, z] of SEMAFOROS_NUEVA_YORK) {
    negro.push(new THREE.CylinderGeometry(0.12, 0.15, 5, 6).translate(x, 2.5, z), caja(x - 0.3, x + 0.3, 4, 5.2, z - 0.3, z + 0.3));
    luces.push(new THREE.SphereGeometry(0.16, 8, 6).translate(x, 4.4, z - 0.32));
  }
  // Las bocas de incendio rojas.
  for (const [x, z] of BOCAS_NUEVA_YORK) {
    rojo.push(new THREE.CylinderGeometry(0.2, 0.24, 0.7, 10).translate(x, 0.35, z), new THREE.SphereGeometry(0.2, 8, 6).translate(x, 0.7, z));
  }
  // Las farolas: poste negro y farol encendido (ya atardece).
  for (const [x, z] of FAROLAS_NUEVA_YORK) {
    negro.push(new THREE.CylinderGeometry(0.1, 0.14, 6, 6).translate(x, 3, z));
    luces.push(new THREE.SphereGeometry(0.3, 8, 6).translate(x, 6.2, z));
  }
  grupo.add(
    new THREE.Mesh(juntar(amarillo), mate(AMARILLO_TAXI, { roughness: 0.35, metalness: 0.2 })),
    new THREE.Mesh(juntar(negro), mate(0x18191c, { roughness: 0.45, metalness: 0.3 })),
    new THREE.Mesh(juntar(cristal), mate(0x2c323a, { roughness: 0.1, metalness: 0.5 })),
    new THREE.Mesh(juntar(rojo), mate(0xb8241c, { roughness: 0.4 })),
    new THREE.Mesh(juntar(luces), new THREE.MeshBasicMaterial({ color: 0xffe6a8 })),
  );
  return grupo;
}

/** ¿Se puede poner un edificio con el centro en (x, z)? Fuera de la avenida, de la manzana de la torre y de las vistas, y a menos de 900 m. */
function libreParaEdificios(x: number, z: number): boolean {
  const B = BORDES_NUEVA_YORK;
  if (x > B.x0 - 35 && x < B.x1 + 35 && z > B.z0 - 35 && z < B.z1 + 35) return false;
  if (ocupadoPorVistasNuevaYork(x, z)) return false;
  return Math.hypot(x, z) < 900;
}

export interface EscenarioNuevaYork {
  grupo: THREE.Group;
  /** `llegada`: el Portal de la avenida; `roma`: el del mirador. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, roma: FaseApertura): void;
}

export function crearNuevaYork(t: Empire): EscenarioNuevaYork {
  const grupo = new THREE.Group();
  grupo.name = 'nueva-york';
  // En su sitio del mundo: lejos de todo y con el suelo a 1540 m.
  grupo.position.set(CENTRO_NUEVA_YORK.x, SUELO_NUEVA_YORK, CENTRO_NUEVA_YORK.z);
  // El cielo del atardecer: azul arriba y dorado en el horizonte (como el 2D).
  const cielo = crearCielo(0x4f6390, 0xf3bf7c);
  // Manhattan: rascacielos de ladrillo, piedra y cristal, mucho más altos que en las otras ciudades.
  const ciudad = crearCiudad({
    semilla: 7301,
    cuantos: 640,
    colores: [0x9a6a52, 0xb89a7a, 0xd8ccb4, 0x7f8790, 0x5d6a78, 0xa47c5e, 0xc9b79a],
    plantas: [10, 48],
    extension: 1000,
    libre: libreParaEdificios,
  });
  // El Portal de llegada: el de Madrid (marco de Madrid, con la azotea a TORRES.alto), girado media vuelta y bajado
  // al suelo, con su anillo en PORTAL_LLEGADA_NUEVA_YORK. Las marcas: València, Madrid, París, Londres y Nueva York.
  const llegada = crearPortal(5);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_NUEVA_YORK.x, 0, PORTAL_LLEGADA_NUEVA_YORK.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia Roma, en el mirador: sin girar, con su azotea de Madrid a la altura del mirador.
  const roma = crearPortal(5);
  roma.grupo.position.set(PORTAL_ROMA.x - PORTAL.x, EMPIRE.mirador - TORRES.alto, PORTAL_ROMA.z - PORTAL.z);
  grupo.add(cielo, crearSuelo(), crearAvenida(), crearCosasTipicas(), crearEmpire(t), crearVistasNuevaYork(), ciudad, giro, roma.grupo);
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseRoma) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      llegada.animar(tiempo, faseLlegada);
      roma.animar(tiempo, faseRoma);
    },
  };
}
