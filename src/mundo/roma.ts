/*
 * ROMA que se ve (decisión 077): un mediodía de sol, la PLAZA de adoquines de
 * delante del Coliseo (el ARCO DE CONSTANTINO junto al Portal de llegada,
 * pinos piñoneros, cipreses, Vespas y un Fiat 500), EL COLISEO (el muro en
 * elipse de travertino con sus cuatro pisos: tres de arcos y el ático con
 * ventanas, las cornisas y, dentro, la arena con las galerías de debajo),
 * los salientes de piedra con el canto verde (como los salientes del 2D), EL
 * ANDAMIO de la restauración (tubos, tablones, red verde y una grúa), la
 * PLATAFORMA DE ARRIBA con su barandilla, el PORTAL DE LLEGADA (el de Madrid,
 * girado de cara al Coliseo) y el PORTAL HACIA EL CAIRO, arriba; y la ciudad
 * de tejados bajos y colores cálidos alrededor.
 *
 * Todo por código y de diseño propio, inspirado en el sitio de verdad. Lo
 * que se pisa y lo que choca sale de reglas/roma.ts; esto solo dibuja.
 * Marco de Roma: y = 0 el suelo (1760 m), el centro de la arena en el
 * origen, +z al norte.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ANDAMIO, BORDES_ROMA, CENTRO_ROMA, COLISEO, D_ARENA, ESCENARIO, GRADAS, HIPOGEO, PORTAL_EL_CAIRO, PORTAL_LLEGADA_ROMA, PUERTAS_COLISEO, SUELO_ROMA, zCaraSalienteRoma, type Coliseo } from '../reglas/roma.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import { TORRES } from '../reglas/madrid.ts';
import { crearPortal } from './puerta.ts';
import { crearCielo, crearCiudad } from './valencia.ts';
import { crearVistasRoma, ocupadoPorVistasRoma } from './romaLejos.ts';
import { barra, caja, juntar, mate, plano } from './formas.ts';

/** El verde de los salientes (como los del 2D en Roma, y la bandera). */
const VERDE = 0x1f7a3a;
const HORIZONTE = 1300;
/** Cuántos trozos tiene la elipse (más: más redonda, más triángulos). */
const LADOS = 160;
/** El ancho de un arco (m, a lo largo del muro) y la altura del muro: la textura cubre un arco de arriba abajo. */
const ARCO = 17;

/** Un punto de la elipse de fuera (o metida `d` m hacia dentro, si d < 0), en el ángulo `a`. */
function enElipse(a: number, d = 0): [number, number] {
  const x = COLISEO.a * Math.cos(a);
  const z = COLISEO.b * Math.sin(a);
  const r = Math.hypot(x, z);
  return [x * (1 + d / r), z * (1 + d / r)];
}

/**
 * La fachada: el travertino con los tres pisos de arcos (cada arco con su
 * media columna a los lados) y el ático de pilastras con una ventana, de
 * abajo arriba en una casilla de un arco de ancho y todo el muro de alto.
 */
function texturaFachada(): THREE.CanvasTexture {
  const ancho = 128;
  const alto = 1024;
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d9c8a2';
  ctx.fillRect(0, 0, ancho, alto);
  // Las manchas del travertino, más oscuras abajo (siglos de polvo).
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(120,95,60,${0.03 + (i % 5) * 0.012})`;
    ctx.fillRect((i * 37) % ancho, (i * 113) % alto, 10 + (i % 7) * 3, 3);
  }
  const g = ctx.createLinearGradient(0, 0, 0, alto);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(70,55,35,0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ancho, alto);
  /** De metros (desde abajo) a píxeles (desde arriba). */
  const py = (h: number) => alto - (h / COLISEO.atico) * alto;
  // Los tres pisos de arcos.
  const pisos = [0, ...COLISEO.pisos];
  for (let k = 0; k < 3; k++) {
    const base = pisos[k]!;
    const techo = pisos[k + 1]!;
    const altoArco = (techo - base) * 0.72;
    const x0 = ancho * 0.2;
    const x1 = ancho * 0.8;
    const r = (x1 - x0) / 2;
    // El hueco del arco, en sombra (más claro arriba, donde da el sol de dentro).
    const hueco = ctx.createLinearGradient(0, py(base + altoArco), 0, py(base));
    hueco.addColorStop(0, '#4a3c2c');
    hueco.addColorStop(1, '#2c241a');
    ctx.fillStyle = hueco;
    ctx.beginPath();
    ctx.moveTo(x0, py(base + 1));
    ctx.lineTo(x0, py(base + altoArco) + r);
    ctx.arc(ancho / 2, py(base + altoArco) + r, r, Math.PI, 0);
    ctx.lineTo(x1, py(base + 1));
    ctx.closePath();
    ctx.fill();
    // Las dovelas del arco (el borde claro) y las medias columnas de los lados.
    ctx.strokeStyle = '#efe2c4';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ancho / 2, py(base + altoArco) + r, r + 2, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#e8d9b8';
    ctx.fillRect(0, py(techo - 1.5), 10, py(base) - py(techo - 1.5));
    ctx.fillRect(ancho - 10, py(techo - 1.5), 10, py(base) - py(techo - 1.5));
    // La cornisa de encima del piso (banda oscura bajo la que sobresale de verdad).
    ctx.fillStyle = '#b8a47e';
    ctx.fillRect(0, py(techo), ancho, py(techo - 1.6) - py(techo));
  }
  // El ático: pilastras y una ventana cuadrada en cada casilla, y la cornisa de arriba.
  const a0 = COLISEO.pisos[2]!;
  ctx.fillStyle = '#e8d9b8';
  ctx.fillRect(0, py(COLISEO.atico), 8, py(a0) - py(COLISEO.atico));
  ctx.fillRect(ancho - 8, py(COLISEO.atico), 8, py(a0) - py(COLISEO.atico));
  ctx.fillStyle = '#3a2f22';
  ctx.fillRect(ancho * 0.38, py(a0 + 20), ancho * 0.24, py(a0 + 14) - py(a0 + 20));
  ctx.fillStyle = '#b8a47e';
  ctx.fillRect(0, 0, ancho, 10);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** La vuelta entera, de 0 a 2π. */
const VUELTA: readonly (readonly [number, number])[] = [[0, Math.PI * 2]];

/**
 * La vuelta sin los huecos de las dos puertas (decisión 078), para una pared o
 * banda metida `d` m: los ángulos en los que |z| pasa de medio ancho de puerta
 * en los extremos del eje largo (θ = 0 y θ = π).
 */
function sinPuertas(d: number): [number, number][] {
  const g = Math.asin(PUERTAS_COLISEO.ancho / 2 / (COLISEO.b * (1 + d / COLISEO.a)));
  return [
    [g, Math.PI - g],
    [Math.PI + g, Math.PI * 2 - g],
  ];
}

/** Cuántos trozos le tocan a un arco de la elipse (de a0 a a1 rad). */
const trozos = (a0: number, a1: number) => Math.max(2, Math.ceil((LADOS * (a1 - a0)) / (Math.PI * 2)));

/**
 * Una pared alrededor de la elipse (metida `d` m), de y0 a y1, con la textura
 * en metros (un arco por casilla), por los tramos de ángulo de `tramos` (sin
 * ellos, la vuelta entera). `haciaFuera`: hacia dónde mira.
 */
function paredElipse(d: number, y0: number, y1: number, haciaFuera: boolean, tramos = VUELTA): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const v0 = y0 / COLISEO.atico;
  const v1 = y1 / COLISEO.atico;
  for (const [a0, a1] of tramos) {
    const n = trozos(a0, a1);
    // La textura sigue donde iría dando la vuelta entera (más o menos: con el radio medio).
    let largo = a0 * ((COLISEO.a + COLISEO.b) / 2 + d);
    let antes = enElipse(a0, d);
    for (let i = 0; i < n; i++) {
      const a = enElipse(a0 + ((i + 1) / n) * (a1 - a0), d);
      const l = Math.hypot(a[0] - antes[0], a[1] - antes[1]);
      const u0 = largo / ARCO;
      const u1 = (largo + l) / ARCO;
      const [p, q] = haciaFuera ? [antes, a] : [a, antes];
      const [up, uq] = haciaFuera ? [u0, u1] : [u1, u0];
      pos.push(p[0], y0, p[1], q[0], y1, q[1], q[0], y0, q[1], p[0], y0, p[1], p[0], y1, p[1], q[0], y1, q[1]);
      uv.push(up, v0, uq, v1, uq, v0, up, v0, up, v1, uq, v1);
      largo += l;
      antes = a;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Una banda plana alrededor de la elipse (de d0 a d1 m, fuera +), a la altura `y`, mirando arriba (o abajo), por los tramos de `tramos`. */
function bandaElipse(d0: number, d1: number, y: number, arriba = true, tramos = VUELTA): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const [a0, a1] of tramos) {
    const n = trozos(a0, a1);
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * (a1 - a0);
      const b = a0 + ((i + 1) / n) * (a1 - a0);
      const [p0, p1, q0, q1] = [enElipse(a, d0), enElipse(a, d1), enElipse(b, d0), enElipse(b, d1)];
      const tri = arriba ? [p0, q1, p1, p0, q0, q1] : [p0, p1, q1, p0, q1, q0];
      for (const t of tri) pos.push(t[0], y, t[1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Un cartel: el texto (y una flecha) en blanco sobre su color, con el
 * muñeco que corre si es de salida. `flecha`: −1 a la izquierda, 1 a la
 * derecha, 0 sin flecha.
 */
function texturaCartel(texto: string, fondo: string, flecha: number, salida: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
  ctx.fillStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // La flecha, a su lado.
  if (flecha !== 0) {
    const xf = flecha > 0 ? c.width - 70 : 70;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(xf - flecha * 40, 80);
    ctx.lineTo(xf + flecha * 20, 80);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(xf + flecha * 42, 80);
    ctx.lineTo(xf + flecha * 4, 42);
    ctx.lineTo(xf + flecha * 4, 118);
    ctx.closePath();
    ctx.fill();
  }
  let x0 = 30;
  let x1 = c.width - 30;
  if (flecha > 0) x1 -= 120;
  if (flecha < 0) x0 += 120;
  // El muñeco que corre (el de las salidas de emergencia), hacia la flecha.
  if (salida) {
    const s = flecha < 0 ? -1 : 1;
    const mx = s > 0 ? x0 + 45 : x1 - 45;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(mx + s * 10, 38, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(mx + s * 4, 56);
    ctx.lineTo(mx - s * 6, 92);
    ctx.lineTo(mx + s * 16, 128);
    ctx.moveTo(mx - s * 6, 92);
    ctx.lineTo(mx - s * 28, 120);
    ctx.moveTo(mx + s * 26, 76);
    ctx.lineTo(mx + s * 2, 62);
    ctx.lineTo(mx - s * 22, 68);
    ctx.stroke();
    if (s > 0) x0 += 90;
    else x1 -= 90;
  }
  // El texto, lo más grande que quepa.
  let tam = 78;
  ctx.font = `bold ${tam}px system-ui, sans-serif`;
  while (ctx.measureText(texto).width > x1 - x0 && tam > 20) {
    tam -= 2;
    ctx.font = `bold ${tam}px system-ui, sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, (x0 + x1) / 2, 84);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Los textos de los carteles (en el idioma del juego: los pone main.ts). */
export interface CartelesRoma {
  /** El de las salidas de la arena («SALIDA · EXIT»). */
  salida: string;
  /** El de fuera de las puertas, hacia la subida («SUBIDA»). */
  subida: string;
}

/**
 * Los carteles (decisión 078): «salida» encima de cada puerta, por dentro, y
 * en postes por la arena y el escenario, con la flecha hacia la puerta más
 * cercana; y fuera de cada puerta, uno hacia la subida (la fachada sur). Los
 * de poste, por las dos caras (con la flecha según quién mira desde cada una).
 */
function crearCarteles(textos: CartelesRoma): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'carteles-roma';
  const VERDE_SALIDA = '#0f8a3c';
  const AZUL = '#1f4e8c';
  const materiales = new Map<string, { m: THREE.MeshBasicMaterial; piezas: THREE.BufferGeometry[] }>();
  /** Una cara de cartel de `w` m de ancho en (x, y, z), mirando a `giro` (0 = hacia +z). */
  const cara = (texto: string, fondo: string, flecha: number, salida: boolean, w: number, x: number, y: number, z: number, giro: number) => {
    const clave = `${texto}|${fondo}|${flecha}|${salida}`;
    let e = materiales.get(clave);
    if (!e) {
      e = { m: new THREE.MeshBasicMaterial({ map: texturaCartel(texto, fondo, flecha, salida) }), piezas: [] };
      materiales.set(clave, e);
    }
    e.piezas.push(new THREE.PlaneGeometry(w, (w * 160) / 512).rotateY(giro).translate(x, y, z));
  };
  const poste: THREE.BufferGeometry[] = [];
  /** Un poste con el cartel de salida mirando a ±z, que señala hacia +x (haciaX = 1) o −x (−1). */
  const salidaEn = (x: number, z: number, haciaX: number, y0 = 0, w = 3.2) => {
    // Quien lo mira desde +z (hacia −z) tiene +x a la derecha; desde −z, a la izquierda.
    cara(textos.salida, VERDE_SALIDA, haciaX, true, w, x, y0 + 3.4, z + 0.06, 0);
    cara(textos.salida, VERDE_SALIDA, -haciaX, true, w, x, y0 + 3.4, z - 0.06, Math.PI);
    poste.push(caja(x - 0.08, x + 0.08, y0, y0 + 3, z - 0.08, z + 0.08));
  };
  for (const s of [1, -1]) {
    // Encima de cada puerta, por dentro, grande, mirando a la arena (sin flecha: es ahí).
    cara(textos.salida, VERDE_SALIDA, 0, true, 9, s * (COLISEO.a - COLISEO.muro - 0.35), PUERTAS_COLISEO.alto + 1.7, 0, -s * (Math.PI / 2));
    // Y en postes, al pie de las gradas, a los lados del hueco.
    for (const lado of [1, -1]) salidaEn(s * (COLISEO.a + D_ARENA - 6), lado * (PUERTAS_COLISEO.ancho / 2 + 3), s);
  }
  // Por la arena, a los dos lados del hipogeo, y en el escenario: hacia la puerta más cercana.
  for (const x of [-185, -120, -60, 0, 60, 120, 185]) {
    for (const z of [HIPOGEO.z1 + 8, HIPOGEO.z0 - 8]) salidaEn(x, z, x < 0 ? -1 : 1);
  }
  salidaEn(ESCENARIO.x1 - 4, ESCENARIO.rampa.ancho / 2 + 2, 1, ESCENARIO.alto);
  salidaEn(ESCENARIO.x0 + 6, 0, 1, ESCENARIO.alto);
  // Fuera de cada puerta, hacia la subida (la fachada sur, −z): quien mira desde +x (hacia −x) tiene −z a la derecha.
  for (const s of [1, -1]) {
    const x = s * (COLISEO.a + 14);
    const z = PUERTAS_COLISEO.ancho / 2 + 4;
    cara(textos.subida, AZUL, s, false, 3.6, x + s * 0.06, 3.4, z, s * (Math.PI / 2));
    cara(textos.subida, AZUL, -s, false, 3.6, x - s * 0.06, 3.4, z, -s * (Math.PI / 2));
    poste.push(caja(x - 0.08, x + 0.08, 0, 3, z - 0.08, z + 0.08));
  }
  // (Con mergeGeometries, que deja las coordenadas de textura: `juntar` las quita y el cartel salía liso.)
  for (const { m, piezas } of materiales.values()) grupo.add(new THREE.Mesh(mergeGeometries(piezas), m));
  grupo.add(new THREE.Mesh(juntar(poste), mate(0x5a5e63, { metalness: 0.6, roughness: 0.4 })));
  return grupo;
}

/** La textura de los estandartes: «SPQR» en dorado sobre rojo, con una corona de laurel. */
function texturaEstandarte(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#9c1c1c';
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#e8b830';
  ctx.fillRect(0, 0, 128, 10);
  ctx.fillRect(0, 246, 128, 10);
  ctx.strokeStyle = '#e8b830';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(64, 70, 34, Math.PI * 0.65, Math.PI * 2.35);
  ctx.stroke();
  for (let k = 0; k < 8; k++) {
    const a = Math.PI * 0.7 + (k / 7) * Math.PI * 1.6;
    ctx.beginPath();
    ctx.ellipse(64 + Math.cos(a) * 34, 70 + Math.sin(a) * 34, 7, 3, a + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = 'bold 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPQR', 64, 170);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Un gladiador de bronce (de diseño propio), de pie en (x, y, z): el casco con su cresta, el escudo redondo y la espada en alto. */
function gladiador(x: number, y: number, z: number, giro: number, e = 1.7): THREE.BufferGeometry[] {
  const piezas = [
    new THREE.CylinderGeometry(0.13, 0.11, 0.9, 8).translate(-0.17, 0.45, 0.1), // las piernas (una adelantada)
    new THREE.CylinderGeometry(0.13, 0.11, 0.9, 8).rotateX(-0.25).translate(0.17, 0.45, -0.1),
    caja(-0.3, 0.3, 0.85, 1.2, -0.18, 0.18), // la falda
    caja(-0.27, 0.27, 1.2, 1.75, -0.16, 0.16), // el pecho
    new THREE.SphereGeometry(0.17, 10, 8).translate(0, 1.95, 0), // la cabeza con el casco
    caja(-0.03, 0.03, 2.05, 2.35, -0.22, 0.2), // la cresta
    new THREE.CylinderGeometry(0.42, 0.42, 0.08, 16).rotateX(Math.PI / 2).translate(-0.42, 1.35, 0.25), // el escudo
    new THREE.CylinderGeometry(0.06, 0.06, 0.6, 6).rotateZ(0.6).translate(0.42, 1.75, 0), // el brazo en alto
    caja(0.6, 0.66, 1.95, 2.75, -0.03, 0.03), // la espada
  ];
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro), new THREE.Vector3(e, e, e));
  return piezas.map((g) => g.applyMatrix4(m));
}

/**
 * Lo de la arena (decisión 078): en el escenario, dos gladiadores de bronce en
 * su peana, lanzas y escudos de legionario; por la arena, una cuadriga (sin
 * caballos), escudos redondos y lanzas tirados, ánforas; y los estandartes
 * rojos con «SPQR» colgados del podio. De adorno: no chocan.
 */
function crearCosasDeLaArena(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'arena-cosas';
  const E = ESCENARIO;
  const bronce: THREE.BufferGeometry[] = [];
  const marmol: THREE.BufferGeometry[] = [];
  const madera: THREE.BufferGeometry[] = [];
  const hierro: THREE.BufferGeometry[] = [];
  const rojo: THREE.BufferGeometry[] = [];
  const barro: THREE.BufferGeometry[] = [];
  // Los dos gladiadores, en el escenario, mirándose, cada uno en su peana.
  const PEANA = 1.4;
  for (const [x, z, giro] of [[85, 20, Math.PI], [85, -20, 0]] as const) {
    marmol.push(caja(x - 1.2, x + 1.2, E.alto, E.alto + PEANA, z - 1.2, z + 1.2));
    bronce.push(...gladiador(x, E.alto + PEANA, z, giro));
  }
  // Lanzas apoyadas en un travesaño y escudos rectangulares rojos (los de los legionarios), en el escenario.
  for (let k = 0; k < 5; k++) {
    const z = -6 + k * 3;
    madera.push(barra([120, E.alto, z], [120.6, E.alto + 3.2, z], 0.05));
    hierro.push(new THREE.ConeGeometry(0.1, 0.4, 6).translate(120.6, E.alto + 3.4, z));
  }
  madera.push(caja(119.9, 120.9, E.alto + 2.2, E.alto + 2.35, -7, 7));
  for (let k = 0; k < 3; k++) rojo.push(caja(123, 123.15, E.alto, E.alto + 1.8, -4 + k * 3, -2.9 + k * 3));
  // La cuadriga, en la arena del lado este (−x): la caja abierta por detrás, dos ruedas y la lanza.
  const cx = -178;
  const cz = 30;
  rojo.push(caja(cx - 0.9, cx + 0.9, 0.9, 2, cz + 0.2, cz + 0.35), caja(cx - 0.9, cx - 0.75, 0.9, 2, cz - 1.1, cz + 0.35), caja(cx + 0.75, cx + 0.9, 0.9, 2, cz - 1.1, cz + 0.35));
  madera.push(caja(cx - 0.9, cx + 0.9, 0.8, 0.95, cz - 1.1, cz + 0.35), barra([cx, 0.9, cz + 0.3], [cx, 1.1, cz + 4.5], 0.08), caja(cx - 1.2, cx + 1.2, 1.05, 1.15, cz + 4.4, cz + 4.6));
  for (const s of [-1, 1]) {
    hierro.push(new THREE.TorusGeometry(0.75, 0.06, 6, 20).rotateY(Math.PI / 2).translate(cx + s * 1.05, 0.8, cz - 0.4));
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      hierro.push(barra([cx + s * 1.05, 0.8, cz - 0.4], [cx + s * 1.05, 0.8 + Math.sin(a) * 0.72, cz - 0.4 + Math.cos(a) * 0.72], 0.025));
    }
  }
  // Escudos redondos y lanzas tirados por la arena, y ánforas de barro en grupos (unas en el escenario).
  for (const [x, z] of [[-170, -40], [-190, -10], [175, 60], [190, -55]] as const) {
    bronce.push(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 16).rotateX(1.2).translate(x, 0.55, z));
    madera.push(barra([x + 1, 0.05, z - 1.5], [x + 2.2, 0.2, z + 1.6], 0.04));
  }
  for (const [x, z, y0] of [[-185, 55, 0], [-160, -70, 0], [195, 20, 0], [168, -75, 0], [110, 60, E.alto]] as const) {
    for (let k = 0; k < 4; k++) {
      const ax = x + (k % 2) * 0.9;
      const az = z + Math.floor(k / 2) * 0.9;
      barro.push(new THREE.SphereGeometry(0.35, 10, 8).scale(1, 1.6, 1).translate(ax, y0 + 0.6, az), new THREE.CylinderGeometry(0.1, 0.16, 0.35, 8).translate(ax, y0 + 1.25, az));
    }
  }
  // Los estandartes: colgados del podio, mirando a la arena, cada 20° (las puertas caen entre dos).
  const tela: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2 + Math.PI / 18;
    const [x, z] = enElipse(a, D_ARENA - 0.05);
    tela.push(new THREE.PlaneGeometry(1.8, 3.6).rotateY(Math.atan2(-x, -z)).translate(x, 2.9, z));
  }
  const estandartes = new THREE.Mesh(mergeGeometries(tela), new THREE.MeshStandardMaterial({ map: texturaEstandarte(), roughness: 0.9, side: THREE.DoubleSide }));
  grupo.add(
    new THREE.Mesh(juntar(bronce), mate(0x8a5a2c, { metalness: 0.7, roughness: 0.35 })),
    new THREE.Mesh(juntar(marmol), mate(0xe6dcc6)),
    new THREE.Mesh(juntar(madera), mate(0x7a5634)),
    new THREE.Mesh(juntar(hierro), mate(0x4a4a4e, { metalness: 0.7, roughness: 0.4 })),
    new THREE.Mesh(juntar(rojo), mate(0xa0221c)),
    new THREE.Mesh(juntar(barro), mate(0xb0623a)),
    estandartes,
  );
  for (const m of grupo.children) m.castShadow = true;
  return grupo;
}

/**
 * El Coliseo: el muro (fachada, cara de dentro y lo alto) con los túneles de
 * sus dos puertas, las cornisas, las gradas en escalones (con el hueco de las
 * puertas) y la arena con el hipogeo y el escenario de madera y su rampa.
 */
function crearAnfiteatro(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'coliseo';
  const C = COLISEO;
  const P = PUERTAS_COLISEO;
  const fachada = new THREE.MeshStandardMaterial({ map: texturaFachada(), roughness: 0.85 });
  // El muro: por debajo de lo alto de las puertas, con sus huecos; encima, entero.
  // (Sin `juntar`, que quita las coordenadas de textura: aquí hacen falta para los arcos.)
  const muro = new THREE.Mesh(
    mergeGeometries([
      paredElipse(0, 0, P.alto, true, sinPuertas(0)),
      paredElipse(0, P.alto, C.atico, true),
      paredElipse(-C.muro, 0, P.alto, false, sinPuertas(-C.muro)),
      paredElipse(-C.muro, P.alto, C.atico, false),
    ]),
    fachada,
  );
  muro.castShadow = true;
  // Lo alto del muro y las cornisas de los pisos (con su canto).
  const piedra: THREE.BufferGeometry[] = [bandaElipse(-C.muro, 0.2, C.atico)];
  for (const h of C.pisos) {
    piedra.push(bandaElipse(-0.1, C.cornisa, h), bandaElipse(-0.1, C.cornisa, h - 0.9, false), paredElipse(C.cornisa, h - 0.9, h, true));
  }
  // Los túneles de las puertas: los lados y el techo; por fuera, un marco de travertino claro.
  const tunel: THREE.BufferGeometry[] = [];
  const marco: THREE.BufferGeometry[] = [];
  for (const s of [1, -1]) {
    const xf = s * C.a;
    const xd = s * (C.a - C.muro);
    const xa = Math.min(xd - s * 0.3, xf + s * 0.2);
    const xb = Math.max(xd - s * 0.3, xf + s * 0.2);
    tunel.push(caja(xa, xb, 0, P.alto, P.ancho / 2, P.ancho / 2 + 0.6), caja(xa, xb, 0, P.alto, -P.ancho / 2 - 0.6, -P.ancho / 2), caja(xa, xb, P.alto, P.alto + 0.6, -P.ancho / 2 - 0.6, P.ancho / 2 + 0.6));
    const m0 = Math.min(xf, xf + s * 0.5);
    const m1 = Math.max(xf, xf + s * 0.5);
    marco.push(caja(m0, m1, 0, P.alto + 1.4, P.ancho / 2, P.ancho / 2 + 1.4), caja(m0, m1, 0, P.alto + 1.4, -P.ancho / 2 - 1.4, -P.ancho / 2), caja(m0, m1, P.alto, P.alto + 1.4, -P.ancho / 2, P.ancho / 2));
  }
  // Las gradas: macizas, en escalones (arriba los peldaños; de frente, los muretes), con el hueco de cada puerta.
  const asientos: THREE.BufferGeometry[] = [];
  const muretes: THREE.BufferGeometry[] = [];
  for (let k = 0; k < GRADAS.escalones; k++) {
    const dFuera = -C.muro - k * GRADAS.fondo;
    const dDentro = dFuera - GRADAS.fondo;
    const h = (GRADAS.escalones - k) * GRADAS.alto;
    asientos.push(bandaElipse(dDentro, dFuera, h, true, sinPuertas(dDentro)));
    muretes.push(paredElipse(dDentro, h - GRADAS.alto, h, false, sinPuertas(dDentro)));
    // Los lados del hueco de las puertas, escalón a escalón.
    for (const s of [1, -1]) {
      const x0 = Math.min(s * (C.a + dDentro), s * (C.a + dFuera));
      const x1 = Math.max(s * (C.a + dDentro), s * (C.a + dFuera));
      muretes.push(caja(x0, x1, 0, h, P.ancho / 2, P.ancho / 2 + 0.3), caja(x0, x1, 0, h, -P.ancho / 2 - 0.3, -P.ancho / 2));
    }
  }
  // La arena (hasta el podio) y el hipogeo: muros de ladrillo en cuadrícula (los de reglas/roma.ts).
  const H = HIPOGEO;
  const g = H.grueso / 2;
  const ladrillo: THREE.BufferGeometry[] = [];
  for (let x = H.x0; x <= H.x1 + 1e-6; x += H.pasoX) ladrillo.push(caja(x - g, x + g, -0.3, H.alto, H.z0 - g, H.z1 + g));
  for (let z = H.z0; z <= H.z1 + 1e-6; z += H.pasoZ) ladrillo.push(caja(H.x0 - g, H.x1 + g, -0.3, H.alto, z - g, z + g));
  const arena = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2).scale(C.a + D_ARENA + 0.5, 1, C.b + D_ARENA + 0.5).translate(0, 0.05, 0), mate(0xc9a86e));
  // El suelo de las galerías, más oscuro (tierra), entre los muros.
  const fondo = new THREE.Mesh(plano(H.x0, H.x1, H.z0, H.z1, 0.07), mate(0x8a7458));
  // El escenario de madera: el tablero, sus costados y la rampa, con sus barandillas.
  const E = ESCENARIO;
  const tablas: THREE.BufferGeometry[] = [caja(E.x0, E.x1, E.alto - 0.3, E.alto, E.z0, E.z1)];
  const vigas: THREE.BufferGeometry[] = [
    caja(E.x0, E.x1, 0, E.alto - 0.3, E.z0, E.z0 + 0.3),
    caja(E.x0, E.x1, 0, E.alto - 0.3, E.z1 - 0.3, E.z1),
    caja(E.x0, E.x0 + 0.3, 0, E.alto - 0.3, E.z0, E.z1),
    caja(E.x1 - 0.3, E.x1, 0, E.alto - 0.3, E.z0, E.z1),
  ];
  const pendiente = Math.atan2(E.alto, E.rampa.largo);
  tablas.push(new THREE.BoxGeometry(Math.hypot(E.alto, E.rampa.largo), 0.3, E.rampa.ancho).rotateZ(-pendiente).translate(E.x1 + E.rampa.largo / 2, E.alto / 2 - 0.15, 0));
  for (const s of [1, -1]) {
    const z = s * (E.rampa.ancho / 2 - 0.1);
    vigas.push(barra([E.x1, E.alto + 1, z], [E.x1 + E.rampa.largo, 1, z], 0.05));
    for (let k = 0; k <= 4; k++) {
      const x = E.x1 + (k / 4) * E.rampa.largo;
      const y = E.alto * (1 - k / 4);
      vigas.push(barra([x, y, z], [x, y + 1, z], 0.05));
    }
  }
  grupo.add(
    muro,
    new THREE.Mesh(juntar(piedra), mate(0xcdbb94)),
    new THREE.Mesh(juntar(tunel), mate(0x8a7a5e)),
    new THREE.Mesh(juntar(marco), mate(0xe8dcc0)),
    new THREE.Mesh(juntar(asientos), mate(0xd8caa6)),
    new THREE.Mesh(juntar(muretes), mate(0xb3a17c)),
    new THREE.Mesh(juntar(ladrillo), mate(0xa0623e)),
    arena,
    fondo,
    new THREE.Mesh(juntar(tablas), mate(0x9a7448)),
    new THREE.Mesh(juntar(vigas), mate(0x6a4c2e)),
  );
  for (const m of grupo.children) m.receiveShadow = true;
  return grupo;
}

/** El andamio de la restauración: la torre de tubos, los tablones, la red verde, las plataformas, la de arriba con su barandilla y una grúa. */
function crearAndamio(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'andamio';
  const A = ANDAMIO;
  const y0 = COLISEO.atico;
  const tubos: THREE.BufferGeometry[] = [];
  const tablones: THREE.BufferGeometry[] = [];
  // Los pies (dos filas, cada 3 m), los largueros cada 4 m y alguna diagonal.
  for (let x = A.x0; x <= A.x1 + 1e-6; x += 3) for (const z of [A.z0, A.z1]) tubos.push(barra([x, y0, z], [x, A.cima, z], 0.08));
  for (let y = y0 + 2; y < A.cima; y += 4) {
    for (const z of [A.z0, A.z1]) tubos.push(barra([A.x0, y, z], [A.x1, y, z], 0.06));
    for (let x = A.x0; x <= A.x1 + 1e-6; x += 6) tubos.push(barra([x, y, A.z0], [x, y, A.z1], 0.05));
  }
  for (let y = y0; y < A.cima - 8; y += 8) for (let x = A.x0; x < A.x1 - 1; x += 6) tubos.push(barra([x, y, A.z0], [x + 3, y + 8, A.z0], 0.05));
  // Las plataformas (tablones delante de la cara) y la de arriba (más grande, sobre la arena), con barandilla menos por el sur.
  for (const h of A.plataformas) tablones.push(caja(A.x0 - 1, A.x1 + 1, h - 0.35, h, A.z0 - A.vuelo, A.z0));
  const B = A.arriba;
  tablones.push(caja(B.x0, B.x1, A.cima - 0.5, A.cima, B.z0, B.z1));
  for (const x of [B.x0, B.x1]) {
    tubos.push(barra([x, A.cima + 1.1, B.z0], [x, A.cima + 1.1, B.z1], 0.05));
    for (let z = B.z0; z <= B.z1 + 1e-6; z += 2.5) tubos.push(barra([x, A.cima, z], [x, A.cima + 1.1, z], 0.05));
  }
  tubos.push(barra([B.x0, A.cima + 1.1, B.z1], [B.x1, A.cima + 1.1, B.z1], 0.05));
  for (let x = B.x0; x <= B.x1 + 1e-6; x += 2.5) tubos.push(barra([x, A.cima, B.z1], [x, A.cima + 1.1, B.z1], 0.05));
  // Los puntales de la plataforma de arriba (de la torre a sus esquinas).
  for (const x of [B.x0, B.x1]) for (const z of [B.z0, B.z1]) tubos.push(barra([Math.max(Math.min(x, A.x1), A.x0), A.cima - 12, z < A.z0 ? A.z0 : A.z1], [x, A.cima - 0.5, z], 0.1));
  // La red verde de los lados (la de las obras), algo transparente. Por detrás no: teñía de verde toda la arena al subir.
  const red = new THREE.Mesh(
    juntar([caja(A.x0 - 0.05, A.x0 + 0.05, y0 + 4, A.cima - 2, A.z0, A.z1), caja(A.x1 - 0.05, A.x1 + 0.05, y0 + 4, A.cima - 2, A.z0, A.z1)]),
    new THREE.MeshStandardMaterial({ color: 0x3f8a4a, roughness: 0.9, transparent: true, opacity: 0.55 }),
  );
  // Una grúa torre amarilla junto al Coliseo (de adorno): el mástil, la pluma y el contrapeso.
  const grua: THREE.BufferGeometry[] = [];
  const gx = 60;
  const gz = -COLISEO.b - 40;
  const alto = 250;
  for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]] as const) grua.push(barra([gx + dx, 0, gz + dz], [gx + dx, alto, gz + dz], 0.18));
  for (let y = 0; y < alto; y += 6) grua.push(barra([gx - 1.2, y, gz - 1.2], [gx + 1.2, y + 6, gz + 1.2], 0.08), barra([gx + 1.2, y, gz - 1.2], [gx - 1.2, y + 6, gz + 1.2], 0.08));
  grua.push(caja(gx - 70, gx + 18, alto, alto + 2.4, gz - 1, gz + 1), barra([gx, alto + 10, gz], [gx - 68, alto + 2.4, gz], 0.12), barra([gx, alto + 10, gz], [gx + 16, alto + 2.4, gz], 0.12), caja(gx - 1.5, gx + 1.5, alto, alto + 10, gz - 1.5, gz + 1.5));
  const contrapeso = caja(gx + 12, gx + 18, alto - 3, alto, gz - 1.5, gz + 1.5);
  grupo.add(
    new THREE.Mesh(juntar(tubos), new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.4, metalness: 0.7 })),
    new THREE.Mesh(juntar(tablones), mate(0x9a7448)),
    red,
    new THREE.Mesh(juntar(grua), mate(0xf2b705, { roughness: 0.5 })),
    new THREE.Mesh(contrapeso, mate(0x7a7a7a)),
  );
  for (const m of grupo.children) m.castShadow = true;
  return grupo;
}

/** Los salientes de la subida: piedra clara con el canto verde. */
function crearSalientes(t: Coliseo): THREE.Group {
  const grupo = new THREE.Group();
  const cuerpos: THREE.BufferGeometry[] = [];
  const chapas: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const v of t.salientes) {
    const h = v.y - SUELO_ROMA;
    const zc = zCaraSalienteRoma(v);
    const x0 = v.u - v.ancho / 2;
    const x1 = v.u + v.ancho / 2;
    const z0 = zc - v.fondo;
    cuerpos.push(caja(x0, x1, h - v.grosor, h - 0.05, z0, zc + 0.4));
    chapas.push(caja(x0, x1, h - 0.05, h, z0 + 0.12, zc + 0.4));
    cantos.push(caja(x0, x1, h - 0.16, h, z0, z0 + 0.12));
  }
  const pintar = (piezas: THREE.BufferGeometry[], m: THREE.Material) => {
    const malla = new THREE.Mesh(juntar(piezas), m);
    malla.castShadow = malla.receiveShadow = true;
    return malla;
  };
  grupo.add(pintar(cuerpos, mate(0xb9a47c)), pintar(chapas, mate(0xe2d4b4)), pintar(cantos, mate(VERDE, { emissive: 0x062a12 })));
  return grupo;
}

/** El suelo: los adoquines de la plaza (y alrededor del Coliseo) y la ciudad de alrededor (sin pisarse). */
function crearSuelo(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'suelo-roma';
  const B = BORDES_ROMA;
  const H = HORIZONTE;
  const adoquines = new THREE.Mesh(plano(B.x0 - 30, B.x1 + 30, B.z0 - 30, B.z1 + 30, 0), mate(0x8c8478, { roughness: 0.75 }));
  adoquines.receiveShadow = true;
  const calles = new THREE.Mesh(
    juntar([plano(-H, H, -H, B.z0 - 30, -0.01), plano(-H, H, B.z1 + 30, H, -0.01), plano(-H, B.x0 - 30, B.z0 - 30, B.z1 + 30, -0.01), plano(B.x1 + 30, H, B.z0 - 30, B.z1 + 30, -0.01)]),
    mate(0x9a9284),
  );
  // Unas franjas de césped seco (los parterres del Foro, al oeste).
  const cesped = new THREE.Mesh(juntar([plano(B.x0 + 10, B.x0 + 70, -360, -230, 0.03), plano(B.x1 - 70, B.x1 - 10, -360, -230, 0.03)]), mate(0x8a9a52));
  grupo.add(adoquines, calles, cesped);
  return grupo;
}

/** En la plaza: el Arco de Constantino, pinos piñoneros, cipreses, Vespas y un Fiat 500 (todo de adorno: no choca). */
function crearPlaza(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'plaza-roma';
  const marmol: THREE.BufferGeometry[] = [];
  const sombra: THREE.BufferGeometry[] = [];
  // EL ARCO DE CONSTANTINO: tres arcos (el del medio, grande), las columnas de delante, el ático con la inscripción y las estatuas.
  const ax = -55;
  const az = PORTAL_LLEGADA_ROMA.z + 35;
  const e = 1.4; // algo más grande que el de verdad
  const ancho = 26 * e;
  const fondo = 7.4 * e;
  const alto = 21 * e;
  marmol.push(caja(ax - ancho / 2, ax + ancho / 2, 0, alto * 0.72, az - fondo / 2, az + fondo / 2), caja(ax - ancho / 2 - 0.3, ax + ancho / 2 + 0.3, alto * 0.72, alto, az - fondo / 2 - 0.3, az + fondo / 2 + 0.3));
  // Los huecos de los arcos (en sombra, de lado a lado).
  for (const [dx, w, h] of [[0, 6.5 * e, 11.5 * e], [-8.6 * e, 3.4 * e, 7.4 * e], [8.6 * e, 3.4 * e, 7.4 * e]] as const) {
    sombra.push(caja(ax + dx - w / 2, ax + dx + w / 2, 0, h - w / 2, az - fondo / 2 - 0.05, az + fondo / 2 + 0.05));
    sombra.push(new THREE.CylinderGeometry(w / 2, w / 2, fondo + 0.1, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(ax + dx, h - w / 2, az));
  }
  // Las cuatro columnas de cada cara y las estatuas de encima.
  for (const dz of [-fondo / 2 - 0.8, fondo / 2 + 0.8]) {
    for (const dx of [-11, -4.2, 4.2, 11]) {
      marmol.push(new THREE.CylinderGeometry(0.55 * e, 0.6 * e, alto * 0.62, 12).translate(ax + dx * e, alto * 0.31 + 0.6, az + dz));
      marmol.push(caja(ax + dx * e - 0.8, ax + dx * e + 0.8, alto * 0.72, alto * 0.72 + 1.2, az + dz - 0.8, az + dz + 0.8));
      sombra.push(new THREE.CylinderGeometry(0.45, 0.55, 3.2, 8).translate(ax + dx * e, alto + 1.6, az + dz * 0.6));
    }
  }
  // Pinos piñoneros (tronco alto e inclinado y la copa ancha y plana) y cipreses (altos y estrechos).
  const troncos: THREE.BufferGeometry[] = [];
  const copas: THREE.BufferGeometry[] = [];
  const cipreses: THREE.BufferGeometry[] = [];
  const pinos: [number, number][] = [[-120, -330], [-150, -280], [-95, -230], [110, -330], [145, -265], [95, -225], [-200, -150], [200, -140], [-230, 40], [230, 60], [-180, 180], [170, 190]];
  pinos.forEach(([x, z], i) => {
    const inclina = ((i % 3) - 1) * 1.2;
    troncos.push(barra([x, 0, z], [x + inclina, 13, z], 0.45));
    copas.push(new THREE.SphereGeometry(1, 12, 8).scale(7, 2.4, 7).translate(x + inclina, 14.5, z));
  });
  for (const [x, z] of [[-30, -350], [30, -350], [-30, -380], [30, -380], [-250, -300], [250, -300]] as const) cipreses.push(new THREE.ConeGeometry(1.6, 15, 8).translate(x, 7.5, z));
  // Vespas (de colores) y un Fiat 500, aparcados al borde de la plaza.
  const colores: THREE.BufferGeometry[][] = [[], [], []];
  const negro: THREE.BufferGeometry[] = [];
  const vespas: [number, number][] = [[40, -330], [43, -330], [46, -331], [-70, -345], [-67, -346]];
  vespas.forEach(([x, z], i) => {
    const c = colores[i % 3]!;
    c.push(caja(x - 0.3, x + 0.3, 0.3, 0.9, z - 0.8, z + 0.6), caja(x - 0.28, x + 0.28, 0.9, 1.05, z - 0.5, z + 0.3), barra([x, 0.6, z + 0.6], [x, 1.25, z + 0.75], 0.05));
    for (const dz of [-0.75, 0.6]) negro.push(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10).rotateZ(Math.PI / 2).translate(x, 0.28, z + dz));
  });
  const fx = 70;
  const fz = -350;
  colores[1]!.push(caja(fx - 0.75, fx + 0.75, 0.3, 0.95, fz - 1.5, fz + 1.5), new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.72, 0.62, 1.15).translate(fx, 0.95, fz - 0.1));
  for (const dz of [-1, 1]) for (const s of [-1, 1]) negro.push(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10).rotateZ(Math.PI / 2).translate(fx + s * 0.72, 0.3, fz + dz));
  grupo.add(
    new THREE.Mesh(juntar(marmol), mate(0xe6dcc6)),
    new THREE.Mesh(juntar(sombra), mate(0x6a5e4c)),
    new THREE.Mesh(juntar(troncos), mate(0x6a4a30)),
    new THREE.Mesh(juntar(copas), mate(0x3f6a34, { flatShading: true })),
    new THREE.Mesh(juntar(cipreses), mate(0x2c4a2a, { flatShading: true })),
    new THREE.Mesh(juntar(colores[0]!), mate(0x9fd0c0)),
    new THREE.Mesh(juntar(colores[1]!), mate(0xd8402c)),
    new THREE.Mesh(juntar(colores[2]!), mate(0xf0e6c8)),
    new THREE.Mesh(juntar(negro), mate(0x1a1a1a)),
  );
  for (const m of grupo.children) m.castShadow = true;
  return grupo;
}

/** ¿Se puede poner un edificio con el centro en (x, z)? Fuera de la plaza, del Coliseo y de las vistas (decisión 078), y a menos de 1200 m. */
function libreParaEdificios(x: number, z: number): boolean {
  const B = BORDES_ROMA;
  if (x > B.x0 - 45 && x < B.x1 + 45 && z > B.z0 - 45 && z < B.z1 + 45) return false;
  return Math.hypot(x, z) < 1200 && !ocupadoPorVistasRoma(x, z);
}

export interface EscenarioRoma {
  grupo: THREE.Group;
  /** `llegada`: el Portal de la plaza; `elCairo`: el de lo alto del andamio. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, elCairo: FaseApertura): void;
}

export function crearRoma(t: Coliseo, carteles: CartelesRoma): EscenarioRoma {
  const grupo = new THREE.Group();
  grupo.name = 'roma';
  // En su sitio del mundo: lejos de todo y con el suelo a 1760 m.
  grupo.position.set(CENTRO_ROMA.x, SUELO_ROMA, CENTRO_ROMA.z);
  // El cielo de mediodía: azul intenso arriba, más claro en el horizonte.
  const cielo = crearCielo(0x2a76d2, 0xd6eafa);
  // La ciudad: casas bajas de colores cálidos (ocre, siena, terracota, crema).
  const ciudad = crearCiudad({
    semilla: 7701,
    cuantos: 1100,
    colores: [0xd9a05b, 0xc0703a, 0xe8c48a, 0xb9573a, 0xf0dcb0, 0xd48a4a],
    plantas: [3, 7],
    extension: 1200,
    libre: libreParaEdificios,
    // Los tejados de teja a cuatro aguas (decisión 078), los de las casas de Roma.
    tejado: 'tejas',
  });
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo, con su anillo en PORTAL_LLEGADA_ROMA.
  // Las marcas: València, Madrid, París, Londres, Nueva York y Roma, encendidas.
  const llegada = crearPortal(6);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_ROMA.x, 0, PORTAL_LLEGADA_ROMA.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia El Cairo, en la plataforma de arriba: sin girar, con su azotea de Madrid a esa altura.
  const elCairo = crearPortal(6);
  elCairo.grupo.position.set(PORTAL_EL_CAIRO.x - PORTAL.x, ANDAMIO.cima - TORRES.alto, PORTAL_EL_CAIRO.z - PORTAL.z);
  grupo.add(cielo, crearSuelo(), crearPlaza(), crearAnfiteatro(), crearCosasDeLaArena(), crearCarteles(carteles), crearAndamio(), crearSalientes(t), crearVistasRoma(), ciudad, giro, elCairo.grupo);
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseElCairo) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      llegada.animar(tiempo, faseLlegada);
      elCairo.animar(tiempo, faseElCairo);
    },
  };
}
