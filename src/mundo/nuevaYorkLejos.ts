/*
 * Las VISTAS DE NUEVA YORK desde el Empire State (decisión 075). Solo se ven:
 * no se pisan ni chocan. Por código, de diseño propio e inspirado en los
 * sitios de verdad, puestos más o menos donde están según se mira desde la
 * torre (el norte, +z, es Central Park; el este, −x, a la derecha) pero más
 * cerca: la cámara ve hasta 1 km.
 *
 * - Al norte, CENTRAL PARK: el gran rectángulo verde con sus árboles y el
 *   lago del embalse, entre rascacielos.
 * - Al nordeste, el CHRYSLER BUILDING: la corona de arcos de acero brillante
 *   con sus ventanas en triángulo y la aguja.
 * - Al noroeste, TIMES SQUARE: las fachadas cubiertas de pantallas de colores,
 *   ya encendidas al atardecer.
 * - Al sur, cerca, el FLATIRON (la cuña) y, más lejos, el ONE WORLD TRADE
 *   CENTER (el obelisco de cristal con su aguja) y, en la bahía, la ESTATUA
 *   DE LA LIBERTAD en su isla, con la antorcha encendida.
 * - Los dos ríos, el HUDSON (al oeste) y el EAST RIVER (al este), con el
 *   PUENTE DE BROOKLYN (sus torres de piedra de arcos góticos y los cables)
 *   y algún barco.
 *
 * Marco de Nueva York: y = 0 el suelo (1540 m), +z al norte.
 */
import * as THREE from 'three';
import { arboles, barra, caja, juntar, mate, plano } from './formas.ts';

/** Los ríos (de x0 a x1: el Hudson, al oeste; el East River, al este, con la orilla de Manhattan en x1) y la bahía (al sur de z1). */
export const AGUA_NUEVA_YORK = {
  hudson: { x0: 420, x1: 600 },
  eastRiver: { x0: -600, x1: -420 },
  bahia: { z1: -650 },
} as const;
const A = AGUA_NUEVA_YORK;

/** Central Park: de dónde a dónde. */
export const CENTRAL_PARK = { x0: -160, x1: 180, z0: 380, z1: 860 } as const;

/** Dónde está cada cosa (marco de Nueva York). */
export const MONUMENTOS_NUEVA_YORK = {
  chrysler: { x: -150, z: 210 },
  timesSquare: { x: 190, z: 230 },
  flatiron: { x: 40, z: -230 },
  oneWorldTrade: { x: 110, z: -520 },
  libertad: { x: 240, z: -750 },
  puenteBrooklyn: { z: -430 },
} as const;

/** ¿Hay algo de las vistas en (x, z)? (para no poner ahí rascacielos) */
export function ocupadoPorVistasNuevaYork(x: number, z: number): boolean {
  if ((x > A.hudson.x0 - 20 && x < A.hudson.x1 + 20) || (x > A.eastRiver.x0 - 20 && x < A.eastRiver.x1 + 20) || z < A.bahia.z1 + 20) return true;
  const P = CENTRAL_PARK;
  if (x > P.x0 - 20 && x < P.x1 + 20 && z > P.z0 - 20 && z < P.z1 + 20) return true;
  const M = MONUMENTOS_NUEVA_YORK;
  for (const m of [M.chrysler, M.flatiron, M.oneWorldTrade]) if (Math.hypot(x - m.x, z - m.z) < 45) return true;
  if (Math.abs(x - M.timesSquare.x) < 45 && Math.abs(z - M.timesSquare.z) < 70) return true;
  // La cabecera del puente de Brooklyn (la calle que llega a él).
  if (x > A.eastRiver.x1 - 5 && x < A.eastRiver.x1 + 60 && Math.abs(z - M.puenteBrooklyn.z) < 25) return true;
  if (x > A.eastRiver.x0 - 90 && x < A.eastRiver.x0 + 5 && Math.abs(z - M.puenteBrooklyn.z) < 25) return true;
  return false;
}

/** El agua (los dos ríos y la bahía), un poco por encima del suelo de la ciudad, y Central Park con sus árboles y su lago. */
function crearAguaYParque(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'agua-y-parque';
  const H = 1300;
  const agua = new THREE.Mesh(
    juntar([plano(A.hudson.x0, A.hudson.x1, A.bahia.z1, H, 0.05), plano(A.eastRiver.x0, A.eastRiver.x1, A.bahia.z1, H, 0.05), plano(-H, H, -H, A.bahia.z1, 0.05)]),
    mate(0x3f5f78, { roughness: 0.15, metalness: 0.4, emissive: 0x2a1a08 }),
  );
  const P = CENTRAL_PARK;
  const cesped = new THREE.Mesh(plano(P.x0, P.x1, P.z0, P.z1, 0.08), mate(0x5e8a44));
  // El embalse (Jacqueline Kennedy Onassis Reservoir): un óvalo de agua en medio del parque, con su camino alrededor.
  const lago = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(110, 1, 75).translate(10, 0.12, 640), mate(0x4f7590, { roughness: 0.15, metalness: 0.4 }));
  const camino = new THREE.Mesh(new THREE.RingGeometry(1, 1.08, 40).rotateX(-Math.PI / 2).scale(110, 1, 75).translate(10, 0.1, 640), mate(0xc9b89a));
  // Los árboles: en cuadrícula con algo de desorden, sin meterse en el lago.
  const sitios: [number, number][] = [];
  for (let x = P.x0 + 8; x < P.x1 - 4; x += 14) {
    for (let z = P.z0 + 8; z < P.z1 - 4; z += 14) {
      const jx = x + Math.sin(x * 12.9898 + z * 78.233) * 5;
      const jz = z + Math.cos(x * 39.346 + z * 11.135) * 5;
      if (((jx - 10) / 118) ** 2 + ((jz - 640) / 83) ** 2 < 1) continue;
      sitios.push([jx, jz]);
    }
  }
  grupo.add(agua, cesped, lago, camino, ...arboles(sitios, 0x4f7d36, 3.4));
  return grupo;
}

/** El Chrysler Building: el cuerpo de ladrillo claro, los retranqueos y la corona de arcos de acero con la aguja. */
function crearChrysler(piedra: THREE.BufferGeometry[], acero: THREE.BufferGeometry[], luces: THREE.BufferGeometry[]) {
  const { x, z } = MONUMENTOS_NUEVA_YORK.chrysler;
  piedra.push(caja(x - 22, x + 22, 0, 40, z - 22, z + 22), caja(x - 15, x + 15, 40, 150, z - 15, z + 15), caja(x - 12, x + 12, 150, 162, z - 12, z + 12));
  // La corona: arcos que se estrechan (aquí, siete escalones de acero de cuatro caras redondeadas) con sus ventanas en triángulo encendidas.
  let y = 162;
  for (let k = 0; k < 7; k++) {
    const r = 11 - k * 1.45;
    const alto = 6.5 - k * 0.4;
    acero.push(new THREE.CylinderGeometry(r * 0.88, r, alto, 4, 1).rotateY(Math.PI / 4).translate(x, y + alto / 2, z));
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      luces.push(new THREE.ConeGeometry(0.9, 2.4, 3).translate(x + sx * (r * 0.66), y + alto * 0.45, z + sz * (r * 0.66)));
    }
    y += alto;
  }
  acero.push(new THREE.ConeGeometry(1.1, 34, 8).translate(x, y + 17, z));
}

/** El One World Trade Center: un obelisco de cristal (el cuadrado de abajo gira 45° hasta arriba: ocho triángulos) y su aguja. */
function crearOneWorldTrade(cristal: THREE.BufferGeometry[], acero: THREE.BufferGeometry[]) {
  const { x, z } = MONUMENTOS_NUEVA_YORK.oneWorldTrade;
  const alto = 240;
  const w = 24;
  const abajo = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([a, b]) => [x + a!, 20, z + b!] as const);
  const arriba = [[0, -w], [w, 0], [0, w], [-w, 0]].map(([a, b]) => [x + a! * 0.72, alto, z + b! * 0.72] as const);
  const pos: number[] = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    // El triángulo de cada cara (de dos esquinas de abajo a una de arriba) y el de cada esquina (de una de abajo a dos de arriba).
    pos.push(...abajo[i]!, ...arriba[i]!, ...abajo[j]!);
    pos.push(...abajo[j]!, ...arriba[i]!, ...arriba[j]!);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  cristal.push(g, caja(x - w, x + w, 0, 20, z - w, z + w), caja(x - w * 0.72, x + w * 0.72, alto, alto + 4, z - w * 0.72, z + w * 0.72));
  acero.push(new THREE.CylinderGeometry(0.6, 1.4, 70, 6).translate(x, alto + 39, z));
}

/** El Flatiron: una cuña de piedra con la proa estrecha hacia el norte. */
function crearFlatiron(piedra: THREE.BufferGeometry[]) {
  const { x, z } = MONUMENTOS_NUEVA_YORK.flatiron;
  // (Al tumbarla, la y de la forma pasa a −z: la proa, en y = −46, queda al norte.)
  const forma = new THREE.Shape([new THREE.Vector2(-22, 0), new THREE.Vector2(-1.5, -46), new THREE.Vector2(1.5, -46), new THREE.Vector2(22, 0)]);
  const cuerpo = new THREE.ExtrudeGeometry(forma, { depth: 70, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(x, 0, z - 20);
  piedra.push(cuerpo);
}

/** Times Square: unos edificios con las fachadas cubiertas de pantallas de colores (encendidas: se ven al atardecer). */
function crearTimesSquare(piedra: THREE.BufferGeometry[], pantallas: THREE.BufferGeometry[][]) {
  const { x, z } = MONUMENTOS_NUEVA_YORK.timesSquare;
  const edificios: [number, number, number, number, number][] = [
    [x - 30, z - 55, 18, 70, 16],
    [x + 30, z - 40, 18, 90, 16],
    [x - 28, z + 5, 16, 110, 14],
    [x + 28, z + 20, 16, 80, 14],
    [x, z + 58, 24, 60, 14],
  ];
  edificios.forEach(([cx, cz, ancho, alto, fondo], i) => {
    piedra.push(caja(cx - ancho / 2, cx + ancho / 2, 0, alto, cz - fondo / 2, cz + fondo / 2));
    // Las pantallas, en la cara que da a la plaza (hacia x) y en la del sur, a varias alturas y de varios colores.
    const lado = cx < x ? 1 : -1;
    for (let k = 0; k < 4; k++) {
      const y0 = 8 + k * 12;
      const color = (i + k) % pantallas.length;
      pantallas[color]!.push(caja(cx + lado * (ancho / 2) - 0.2, cx + lado * (ancho / 2) + 0.2, y0, y0 + 9, cz - fondo / 2 + 1, cz + fondo / 2 - 1));
      pantallas[(color + 2) % pantallas.length]!.push(caja(cx - ancho / 2 + 1, cx + ancho / 2 - 1, y0 + 3, y0 + 10, cz - fondo / 2 - 0.4, cz - fondo / 2));
    }
  });
}

/** La Estatua de la Libertad en su isla: el fuerte en estrella, el pedestal de granito y la estatua de cobre verde con la antorcha. */
function crearLibertad(piedraFuera: THREE.BufferGeometry[], cobreFuera: THREE.BufferGeometry[], lucesFuera: THREE.BufferGeometry[], cesped: THREE.BufferGeometry[]) {
  const { x, z } = MONUMENTOS_NUEVA_YORK.libertad;
  // Se construye a tamaño de verdad y, al final, un 30 % más grande (de lejos, entre la bruma del atardecer, se perdía).
  const piedra: THREE.BufferGeometry[] = [];
  const cobre: THREE.BufferGeometry[] = [];
  const luces: THREE.BufferGeometry[] = [];
  cesped.push(new THREE.CylinderGeometry(70, 75, 2, 24).translate(x, 0.5, z));
  // El fuerte en estrella (once puntas en la de verdad; aquí, dos cuadrados girados) y el pedestal que se estrecha.
  piedra.push(caja(x - 24, x + 24, 1, 9, z - 24, z + 24));
  const estrella = caja(-24, 24, 1, 9, -24, 24).rotateY(Math.PI / 4).translate(x, 0, z);
  piedra.push(estrella, new THREE.CylinderGeometry(9, 12, 34, 4).rotateY(Math.PI / 4).translate(x, 26, z), caja(x - 10, x + 10, 43, 46, z - 10, z + 10));
  // La estatua: la túnica (un cono), los hombros, la cabeza con la corona de rayos, el brazo derecho en alto con la antorcha y la tabla.
  const base = 46;
  cobre.push(new THREE.CylinderGeometry(4.2, 7, 26, 10).translate(x, base + 13, z));
  cobre.push(new THREE.SphereGeometry(4.4, 10, 8).scale(1.2, 0.8, 0.9).translate(x, base + 26.5, z));
  cobre.push(new THREE.SphereGeometry(2.6, 10, 8).translate(x, base + 31, z - 0.4));
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + ((k - 3) * Math.PI) / 9;
    cobre.push(barra([x, base + 32.5, z - 0.4], [x + Math.cos(a) * 5.5, base + 33.5 + Math.abs(k - 3) * -0.4 + 1.2, z - 0.4 + Math.sin(a) * 5.5], 0.35));
  }
  // El brazo derecho (hacia +x, que desde el Empire queda a la izquierda del todo) en alto, con la antorcha dorada encendida.
  cobre.push(barra([x + 3.5, base + 27, z], [x + 6.5, base + 44, z - 1], 1.3));
  cobre.push(new THREE.CylinderGeometry(1.4, 0.8, 3, 8).translate(x + 6.7, base + 45.5, z - 1));
  luces.push(new THREE.ConeGeometry(1.5, 4, 8).translate(x + 6.7, base + 49, z - 1));
  // La tabla, apoyada en el brazo izquierdo.
  cobre.push(caja(x - 7, x - 4.6, base + 16, base + 24, z - 2.5, z + 2.5));
  const mayor = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeScale(1.3, 1.3, 1.3)).multiply(new THREE.Matrix4().makeTranslation(-x, 0, -z));
  for (const [de, a] of [[piedra, piedraFuera], [cobre, cobreFuera], [luces, lucesFuera]] as const) a.push(...de.map((g) => g.applyMatrix4(mayor)));
}

/** El puente de Brooklyn sobre el East River: el tablero, las dos torres de piedra con sus arcos góticos y los cables. */
function crearPuenteBrooklyn(piedra: THREE.BufferGeometry[], oscuro: THREE.BufferGeometry[], cables: THREE.BufferGeometry[]) {
  const z = MONUMENTOS_NUEVA_YORK.puenteBrooklyn.z;
  const enManhattan = A.eastRiver.x1 + 30; // la orilla de Manhattan es la de x mayor
  const enBrooklyn = A.eastRiver.x0 - 60;
  const torres = [A.eastRiver.x1 - 25, A.eastRiver.x0 + 25];
  const alto = 64;
  piedra.push(caja(enBrooklyn, enManhattan, 12, 13.5, z - 11, z + 11));
  for (const tx of torres) {
    piedra.push(caja(tx - 6, tx + 6, 0, alto, z - 15, z + 15));
    // Los dos arcos góticos (el hueco oscuro de cada calzada) y la cornisa de arriba.
    for (const dz of [-7, 7]) {
      oscuro.push(caja(tx - 6.2, tx + 6.2, 13.5, 40, z + dz - 3.6, z + dz + 3.6));
      oscuro.push(new THREE.ConeGeometry(3.6, 7, 4).rotateY(Math.PI / 4).scale(1.75, 1, 1).translate(tx, 43.5, z + dz));
    }
    piedra.push(caja(tx - 7, tx + 7, alto, alto + 2.5, z - 16, z + 16));
  }
  // Los cables principales: de cada orilla a lo alto de las torres y, entre ellas, la curva hacia abajo; y algunas péndolas.
  for (const dz of [-12, -4, 4, 12]) {
    const [ta, tb] = torres as [number, number];
    const tramo = (desde: number, hasta: number, hDesde: number, hHasta: number, cuelga: number) => {
      const n = 10;
      for (let k = 0; k < n; k++) {
        const u0 = k / n;
        const u1 = (k + 1) / n;
        const h = (u: number) => hDesde + (hHasta - hDesde) * u - cuelga * 4 * u * (1 - u);
        const xa = desde + (hasta - desde) * u0;
        const xb = desde + (hasta - desde) * u1;
        cables.push(barra([xa, h(u0), z + dz], [xb, h(u1), z + dz], 0.35));
        if (dz === -12 || dz === 12) cables.push(barra([xb, 13.5, z + dz], [xb, h(u1), z + dz], 0.12));
      }
    };
    tramo(enManhattan, ta, 14, alto - 2, 4);
    tramo(ta, tb, alto - 2, alto - 2, 44);
    tramo(tb, enBrooklyn, alto - 2, 14, 4);
  }
}

/** Unos barcos por el agua: ferris naranjas (como los de Staten Island) y alguno blanco. */
function crearBarcos(naranja: THREE.BufferGeometry[], blanco: THREE.BufferGeometry[]) {
  for (const [x, z, giro] of [[150, -860, 0.4], [-450, -880, -0.2], [660, -300, Math.PI / 2], [-650, 150, Math.PI / 2]] as const) {
    const m = new THREE.Matrix4().makeRotationY(giro).setPosition(x, 0, z);
    naranja.push(caja(-18, 18, 0, 4, -6, 6).applyMatrix4(m));
    blanco.push(caja(-12, 12, 4, 8, -4.5, 4.5).applyMatrix4(m), caja(-6, 6, 8, 10.5, -3.5, 3.5).applyMatrix4(m));
  }
}

export function crearVistasNuevaYork(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'vistas-nueva-york';
  const piedra: THREE.BufferGeometry[] = [];
  const piedraClara: THREE.BufferGeometry[] = [];
  const acero: THREE.BufferGeometry[] = [];
  const luces: THREE.BufferGeometry[] = [];
  const cristal: THREE.BufferGeometry[] = [];
  const cobre: THREE.BufferGeometry[] = [];
  const cesped: THREE.BufferGeometry[] = [];
  const oscuro: THREE.BufferGeometry[] = [];
  const cables: THREE.BufferGeometry[] = [];
  const naranja: THREE.BufferGeometry[] = [];
  const blanco: THREE.BufferGeometry[] = [];
  const pantallas: THREE.BufferGeometry[][] = [[], [], [], []];
  crearChrysler(piedraClara, acero, luces);
  crearOneWorldTrade(cristal, acero);
  crearFlatiron(piedraClara);
  crearTimesSquare(piedra, pantallas);
  crearLibertad(piedra, cobre, luces, cesped);
  crearPuenteBrooklyn(piedra, oscuro, cables);
  crearBarcos(naranja, blanco);
  const malla = (piezas: THREE.BufferGeometry[], m: THREE.Material) => new THREE.Mesh(juntar(piezas), m);
  grupo.add(
    crearAguaYParque(),
    malla(piedra, mate(0xb7a58a)),
    malla(piedraClara, mate(0xd8ccb6)),
    malla(acero, new THREE.MeshStandardMaterial({ color: 0xd4d8de, roughness: 0.25, metalness: 0.85 })),
    malla(luces, new THREE.MeshBasicMaterial({ color: 0xffd27a })),
    malla(cristal, new THREE.MeshStandardMaterial({ color: 0x6f8aa6, roughness: 0.15, metalness: 0.6, emissive: 0x1a1208 })),
    malla(cobre, mate(0x6fae94, { roughness: 0.6 })),
    malla(cesped, mate(0x5e8a44)),
    malla(oscuro, mate(0x2a2a2e)),
    malla(cables, mate(0x8a8578, { roughness: 0.5 })),
    malla(naranja, mate(0xe0702a)),
    malla(blanco, mate(0xeeeae2)),
    ...pantallas.map((p, i) => malla(p, new THREE.MeshBasicMaterial({ color: [0xff3a5c, 0x3aa8ff, 0xffd83a, 0xc85aff][i] }))),
  );
  return grupo;
}
