/*
 * TOKIO que se ve (decisión 128): el templo Senso-ji de Asakusa al amanecer,
 * con los cerezos en flor. LA PAGODA roja de cinco pisos (las paredes de
 * pilares rojos, paneles claros y celosías verdes; los cuatro TEJADOS de teja
 * gris, inclinados y con las esquinas hacia arriba; la terraza con su
 * barandilla, el tejadillo del remate y la aguja dorada, el sorin), las vigas
 * de la subida con el canto dorado; la PUERTA DEL TRUENO (Kaminarimon) con su
 * gran farol rojo, la calle de tiendas NAKAMISE, el templo (el HONDO), un
 * torii, faroles de piedra y cerezos; el PORTAL DE LLEGADA (el de Madrid,
 * girado de cara a la pagoda) y el PORTAL HACIA RÍO, arriba; y la ciudad. Las
 * vistas lejanas (el Fuji, la Skytree, la Torre de Tokio, el río Sumida), en
 * tokioLejos.ts.
 *
 * Todo por código y de diseño propio, inspirado en el sitio de verdad. Lo
 * que se pisa y lo que choca sale de reglas/tokio.ts; esto solo dibuja. Los
 * tejados se dibujan con la MISMA función que se pisa (`alturaTejado`).
 * Marco de Tokio: y = 0 el suelo (1710 m), el centro de la pagoda en el
 * origen, +z al norte (el oeste, +x).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TORRES } from '../reglas/madrid.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import {
  BORDES_TOKIO,
  CENTRO_TOKIO,
  CEREZOS,
  FAROLES_TOKIO,
  GROSOR_TEJADO,
  GROSOR_TERRAZA_PAGODA,
  HONDO,
  KAMINARIMON,
  NAKAMISE,
  PAGODA,
  PORTAL_LLEGADA_TOKIO,
  PORTAL_RIO,
  REMATE,
  SUELO_TOKIO,
  TEJADOS,
  TERRAZA_PAGODA,
  TORII,
  alturaTejado,
  zCaraSalientePagoda,
  type Pagoda,
  type Tejado,
} from '../reglas/tokio.ts';
import { barra, caja, encimaDe, juntar, mate, plano } from './formas.ts';
import { crearPortal } from './puerta.ts';
import { crearVistasTokio, ocupadoPorVistasTokio } from './tokioLejos.ts';
import { crearCielo, crearCiudad } from './valencia.ts';

const ROJO = 0xc8342c;
const CREMA = 0xf0e4d2;
const TEJA = 0x59616e;
const ORO = 0xe2b04a;
const HORIZONTE = 1000;

function lienzo(ancho: number, alto: number, pintar: (ctx: CanvasRenderingContext2D) => void, repetir = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  pintar(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16; // (three.js lo baja a lo que dé la tarjeta): de lado y de lejos, que no «baile»
  return t;
}

/** Lo que cubre la textura de la pared (m): un hueco entre pilares, de lado, y una planta de alto. */
const VANO = { ancho: 4, alto: 5 } as const;

/** La pared de la pagoda: pilares y vigas rojos, paneles claros, una celosía verde y, arriba, las ménsulas (dibujadas). */
function texturaPared(): THREE.CanvasTexture {
  return lienzo(256, 320, (ctx) => {
    ctx.fillStyle = '#f0e2cc';
    ctx.fillRect(0, 0, 256, 320);
    // La celosía verde (renji), con su marco.
    ctx.fillStyle = '#96392d';
    ctx.fillRect(58, 120, 140, 132);
    ctx.fillStyle = '#356050';
    ctx.fillRect(68, 130, 120, 112);
    ctx.fillStyle = '#48755f';
    for (let x = 74; x < 186; x += 23) ctx.fillRect(x, 130, 12, 112);
    // Las vigas: abajo, sobre la celosía y arriba.
    ctx.fillStyle = '#b04636';
    ctx.fillRect(0, 280, 256, 40);
    ctx.fillRect(0, 84, 256, 24);
    ctx.fillRect(0, 0, 256, 18);
    // Las ménsulas (tokyō): bloques escalonados rojos con el canto dorado.
    for (const cx of [64, 192]) {
      ctx.fillStyle = '#a84a3a';
      ctx.fillRect(cx - 12, 60, 24, 24);
      ctx.fillRect(cx - 28, 42, 56, 18);
      ctx.fillRect(cx - 44, 18, 88, 24);
      ctx.fillStyle = '#e2b04a';
      for (const d of [-44, -8, 28]) ctx.fillRect(cx + d, 26, 16, 10);
    }
    // El pilar (a caballo entre dos vanos), con su luz y su sombra.
    for (const x of [-22, 234]) {
      ctx.fillStyle = '#b8483a';
      ctx.fillRect(x, 0, 44, 320);
      ctx.fillStyle = 'rgba(255,200,170,0.2)';
      ctx.fillRect(x + 8, 0, 10, 320);
      ctx.fillStyle = 'rgba(60,10,0,0.18)';
      ctx.fillRect(x + 34, 0, 10, 320);
      ctx.fillStyle = '#e2b04a';
      ctx.fillRect(x, 276, 44, 6);
      ctx.fillRect(x, 108, 44, 5);
    }
    ctx.fillStyle = 'rgba(40,10,10,0.35)';
    ctx.fillRect(0, 108, 256, 5);
    ctx.fillRect(0, 316, 256, 4);
  });
}

/** Las tejas: hileras redondas que bajan por la pendiente (u, a lo largo del alero; v, hacia arriba). */
function texturaTejas(): THREE.CanvasTexture {
  return lienzo(64, 64, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, '#555d69');
    g.addColorStop(0.28, '#727c89');
    g.addColorStop(0.5, '#616a76');
    g.addColorStop(0.62, '#4c535e');
    g.addColorStop(1, '#555d69');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = 'rgba(20,24,30,0.22)';
    ctx.fillRect(0, 58, 64, 6);
    ctx.fillStyle = 'rgba(220,230,240,0.14)';
    ctx.fillRect(0, 0, 64, 5);
  });
}

/** Una cara con sus coordenadas de textura: dos triángulos de a, b, c, d (a-b abajo, d-c arriba, vistos de frente). */
class Caras {
  private pos: number[] = [];
  private uv: number[] = [];
  cara(p: readonly (readonly [number, number, number])[], uv: readonly (readonly [number, number])[]) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(...p[i]!);
      this.uv.push(...uv[i]!);
    }
  }
  geometria(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
}

/** Del marco de la cara sur (u de lado, z) a cada una de las cuatro caras. */
function girar(k: number, u: number, z: number): [number, number] {
  const giros: [number, number][] = [[u, z], [-z, u], [-u, -z], [z, -u]];
  return giros[k % 4]!;
}

/** Las cuatro caras de una caja de medio lado `w`, de y0 a y1, con la textura de la pared en metros (centrada). */
function paredes(c: Caras, w: number, y0: number, y1: number) {
  for (let k = 0; k < 4; k++) {
    const p = (u: number, y: number): [number, number, number] => {
      const [x, z] = girar(k, u, -w);
      return [x, y, z];
    };
    const tu = w / VANO.ancho;
    // Vista desde fuera (la cara sur mira a −z): +u queda a la izquierda.
    c.cara([p(w, y0), p(-w, y0), p(-w, y1), p(w, y1)], [[-tu, y0 / VANO.alto], [tu, y0 / VANO.alto], [tu, y1 / VANO.alto], [-tu, y1 / VANO.alto]]);
  }
}

/** Un tejado: la cara de arriba (la que se pisa: `alturaTejado`), el canto y la cara de abajo, llana. */
function tejado(t: Tejado, tejas: Caras, canto: THREE.BufferGeometry[], oro: THREE.BufferGeometry[], debajo: THREE.BufferGeometry[]) {
  const base = t.y - SUELO_TOKIO;
  const alto = (x: number, z: number) => alturaTejado(t, x, z) - SUELO_TOKIO;
  const N = 44;
  const M = 7;
  const bajo = base - GROSOR_TEJADO;
  const tiraCanto: number[] = [];
  const tiraOro: number[] = [];
  for (let k = 0; k < 4; k++) {
    const p = (s: number, m: number): [number, number, number] => {
      const [x, z] = girar(k, s * m, -m);
      return [x, alto(x, z), z];
    };
    const radio = (j: number) => t.fuera + ((t.dentro - t.fuera) * j) / M;
    for (let i = 0; i < N; i++) {
      const s0 = -1 + (2 * i) / N;
      const s1 = -1 + (2 * (i + 1)) / N;
      for (let j = 0; j < M; j++) {
        const m0 = radio(j);
        const m1 = radio(j + 1);
        const uv = (s: number, m: number): [number, number] => [(s * m) / 0.75, (t.fuera - m) / 0.9];
        tejas.cara([p(s1, m0), p(s0, m0), p(s0, m1), p(s1, m1)], [uv(s1, m0), uv(s0, m0), uv(s0, m1), uv(s1, m1)]);
      }
      // El canto: de la teja a la cara de abajo; y, en medio, una línea dorada (los remates de las tejas).
      const a = p(s1, t.fuera);
      const b = p(s0, t.fuera);
      const cuadro = (tira: number[], ya0: number, yb0: number, ya1: number, yb1: number, sale: number) => {
        const f = 1 + sale / t.fuera;
        const A0 = [a[0] * f, ya0, a[2] * f];
        const B0 = [b[0] * f, yb0, b[2] * f];
        const A1 = [a[0] * f, ya1, a[2] * f];
        const B1 = [b[0] * f, yb1, b[2] * f];
        tira.push(...A0, ...B0, ...B1, ...A0, ...B1, ...A1);
      };
      cuadro(tiraCanto, bajo, bajo, a[1], b[1], 0);
      cuadro(tiraOro, a[1] - 0.2, b[1] - 0.2, a[1] - 0.06, b[1] - 0.06, 0.012);
    }
    // El caballete de cada esquina: baja de la pared al alero.
    const d0 = t.dentro;
    const puntos = [0, 0.35, 0.7, 1].map((q) => p(-1, d0 + (t.fuera - 0.15 - d0) * q));
    for (let i = 0; i < 3; i++) canto.push(barra(puntos[i]!, puntos[i + 1]!, 0.17));
  }
  for (const [tira, lista] of [[tiraCanto, canto], [tiraOro, oro]] as const) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tira, 3));
    g.computeVertexNormals();
    lista.push(g);
  }
  // Por debajo: la tabla roja y los cabios (marcados con listones pegados a ella, que no sobresalen).
  const F = t.fuera;
  debajo.push(new THREE.PlaneGeometry(F * 2, F * 2).rotateX(Math.PI / 2).translate(0, bajo, 0));
}

/** La pagoda: paredes, tejados, la terraza con su barandilla, el tejadillo y la aguja. */
function crearPagoda(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'pagoda';
  const pared = new Caras();
  PAGODA.pisos.forEach((w, i) => {
    const y0 = i * PAGODA.altoPiso;
    paredes(pared, w, y0, y0 + PAGODA.altoPiso - (i === PAGODA.pisos.length - 1 ? GROSOR_TERRAZA_PAGODA : GROSOR_TEJADO));
  });
  const tejas = new Caras();
  const canto: THREE.BufferGeometry[] = [];
  const oro: THREE.BufferGeometry[] = [];
  const debajo: THREE.BufferGeometry[] = [];
  for (const t of TEJADOS) tejado(t, tejas, canto, oro, debajo);

  // La terraza: el suelo de madera, el canto de teja con su línea dorada y la barandilla roja (menos por el sur).
  const T = TERRAZA_PAGODA;
  const H = PAGODA.alto;
  const madera: THREE.BufferGeometry[] = [caja(T.x0 + 0.35, T.x1 - 0.35, H - 0.1, H, T.z0 + 0.35, T.z1 - 0.35)];
  canto.push(caja(T.x0, T.x1, H - GROSOR_TERRAZA_PAGODA, H - 0.02, T.z0, T.z1));
  for (const [x0, x1, z0, z1] of [[T.x0, T.x1, T.z0, T.z0 + 0.02], [T.x0, T.x1, T.z1 - 0.02, T.z1], [T.x0, T.x0 + 0.02, T.z0, T.z1], [T.x1 - 0.02, T.x1, T.z0, T.z1]] as const) oro.push(caja(x0 - 0.01, x1 + 0.01, H - 0.4, H - 0.22, z0 - 0.01, z1 + 0.01));
  const rojo: THREE.BufferGeometry[] = [];
  for (const [y, g] of [[0.35, 0.05], [0.65, 0.05], [1, 0.08]] as const) {
    rojo.push(barra([T.x0 + 0.12, H + y, T.z0 + 0.1], [T.x0 + 0.12, H + y, T.z1 - 0.12], g), barra([T.x1 - 0.12, H + y, T.z0 + 0.1], [T.x1 - 0.12, H + y, T.z1 - 0.12], g), barra([T.x0 + 0.12, H + y, T.z1 - 0.12], [T.x1 - 0.12, H + y, T.z1 - 0.12], g));
  }
  for (let v = T.z0 + 0.12; v <= T.z1; v += (T.z1 - T.z0 - 0.24) / 16) {
    for (const x of [T.x0 + 0.12, T.x1 - 0.12]) rojo.push(caja(x - 0.08, x + 0.08, H, H + 1.05, v - 0.08, v + 0.08));
    const u = v - T.z0 + T.x0;
    rojo.push(caja(u - 0.08, u + 0.08, H, H + 1.05, T.z1 - 0.2, T.z1 - 0.04));
  }

  // El remate: un cuerpo bajo, su tejadillo de laderas curvas (por dentro del que choca, recto) y la aguja con sus nueve aros.
  const R = REMATE;
  const alero = 1.6;
  const ancho = (y: number) => R.medio * (1 - y / R.alto);
  const cuerpo = new Caras();
  paredes(cuerpo, ancho(alero) - 0.5, 0, alero);
  const pared2 = cuerpo.geometria().translate(R.x, H, R.z);
  const perfil = Array.from({ length: 9 }, (_, i) => {
    const q = i / 8;
    return new THREE.Vector2(Math.max(ancho(alero) * (1 - q) ** 1.5, 0.5) * Math.SQRT2, alero + (R.alto - alero) * q);
  });
  const tejadillo = new THREE.LatheGeometry(perfil, 4).rotateY(Math.PI / 4).translate(R.x, H, R.z).toNonIndexed();
  tejadillo.computeVertexNormals();
  tejadillo.deleteAttribute('uv');
  canto.push(tejadillo, caja(R.x - ancho(alero) + 0.02, R.x + ancho(alero) - 0.02, H + alero - 0.1, H + alero, R.z - ancho(alero) + 0.02, R.z + ancho(alero) - 0.02));
  const aguja = (r0: number, r1: number, y0: number, y1: number) => oro.push(new THREE.CylinderGeometry(r1, r0, y1 - y0, 12).translate(R.x, H + (y0 + y1) / 2, R.z));
  aguja(0.25, 0.14, R.alto - 1, R.punta);
  aguja(0.88, 0.7, R.alto - 0.6, R.alto + 0.5);
  for (let i = 0; i < 9; i++) {
    const r = 0.86 - i * 0.045;
    aguja(r, r, R.alto + 2 + i * 1.9, R.alto + 2.5 + i * 1.9);
  }
  oro.push(new THREE.SphereGeometry(0.5, 12, 10).translate(R.x, H + R.punta - 2.6, R.z), new THREE.SphereGeometry(0.34, 10, 8).scale(1, 1.5, 1).translate(R.x, H + R.punta - 1, R.z));

  const sombra = (m: THREE.Mesh) => {
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  grupo.add(
    sombra(new THREE.Mesh(mergeGeometries([pared.geometria(), pared2]), new THREE.MeshStandardMaterial({ map: texturaPared(), roughness: 0.8 }))),
    sombra(new THREE.Mesh(tejas.geometria(), new THREE.MeshStandardMaterial({ map: texturaTejas(), roughness: 0.75 }))),
    sombra(new THREE.Mesh(juntar(canto), mate(TEJA, { side: THREE.DoubleSide }))),
    new THREE.Mesh(juntar(debajo), mate(0x9a2c24)),
    new THREE.Mesh(juntar(oro), encimaDe(mate(ORO, { metalness: 0.55, roughness: 0.4, emissive: 0x3a2604 }))),
    sombra(new THREE.Mesh(juntar(madera), mate(0xc49a6c))),
    sombra(new THREE.Mesh(juntar(rojo), mate(ROJO))),
  );
  return grupo;
}

/** Los salientes de la subida: vigas lacadas oscuras, la cara de arriba clara y el canto dorado. */
function crearSalientes(t: Pagoda): THREE.Group {
  const grupo = new THREE.Group();
  const cuerpos: THREE.BufferGeometry[] = [];
  const chapas: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const v of t.salientes) {
    const h = v.y - SUELO_TOKIO;
    const zc = zCaraSalientePagoda(v);
    const x0 = v.u - v.ancho / 2;
    const x1 = v.u + v.ancho / 2;
    const z0 = zc - v.fondo;
    // El cuerpo, en dos trozos: donde va el canto dorado, por detrás de él (en el mismo plano, parpadearía).
    cuerpos.push(caja(x0, x1, h - v.grosor, h - 0.16, z0, zc + 0.1), caja(x0, x1, h - 0.16, h - 0.05, z0 + 0.12, zc + 0.1));
    chapas.push(caja(x0, x1, h - 0.05, h, z0 + 0.12, zc + 0.1));
    cantos.push(caja(x0, x1, h - 0.16, h, z0, z0 + 0.12));
  }
  const pintar = (piezas: THREE.BufferGeometry[], m: THREE.Material) => {
    const malla = new THREE.Mesh(juntar(piezas), m);
    malla.castShadow = malla.receiveShadow = true;
    return malla;
  };
  // Que se distingan de la pared roja y crema: la madera lacada en negro, la cara de arriba, clara, y el canto, dorado y vivo.
  grupo.add(pintar(cuerpos, mate(0x6a4a52, { emissive: 0x1c1014 })), pintar(chapas, mate(0xf6e2c0)), pintar(cantos, mate(0xf2c04a, { emissive: 0x7a4a10 })));
  return grupo;
}

/** Un tejado a cuatro aguas: de un rectángulo (su alero) a una cumbrera de medio largo `cumbre` a lo largo de x. */
function cuatroAguas(x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, cumbre: number): THREE.BufferGeometry {
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const a: [number, number, number][] = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]];
  const c: [number, number, number][] = [[cx - cumbre, y1, cz], [cx + cumbre, y1, cz]];
  const caras = new Caras();
  const t = (p: readonly [number, number, number], alLargo: 0 | 2): [number, number] => [p[alLargo] / 0.9, (p[1] - y0) / 1.1];
  const sur = [a[1]!, a[0]!, c[0]!, c[1]!];
  const norte = [a[3]!, a[2]!, c[1]!, c[0]!];
  const este = [a[0]!, a[3]!, c[0]!, c[0]!];
  const oeste = [a[2]!, a[1]!, c[1]!, c[1]!];
  for (const l of [sur, norte]) caras.cara(l, l.map((p) => t(p, 0)));
  for (const l of [este, oeste]) caras.cara(l, l.map((p) => t(p, 2)));
  return caras.geometria();
}

/** La Puerta del Trueno (Kaminarimon), las tiendas de Nakamise, el templo y el torii. */
function crearTemplo(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'templo-tokio';
  const K = KAMINARIMON;
  const rojo: THREE.BufferGeometry[] = [];
  const crema: THREE.BufferGeometry[] = [];
  const verde: THREE.BufferGeometry[] = [];
  const negro: THREE.BufferGeometry[] = [];
  const oro: THREE.BufferGeometry[] = [];
  const gris: THREE.BufferGeometry[] = [];
  const tejas: THREE.BufferGeometry[] = [];

  // La Puerta: en cada cuerpo, cuatro pilares rojos en las esquinas y, dentro, el nicho del dios (tras su celosía).
  for (const s of [-1, 1]) {
    const x0 = Math.min(s * K.hueco, s * K.ancho);
    const x1 = Math.max(s * K.hueco, s * K.ancho);
    const z0 = K.z - K.fondo;
    const z1 = K.z + K.fondo;
    for (const x of [x0, x1 - 0.8]) for (const z of [z0, z1 - 0.8]) rojo.push(caja(x, x + 0.8, 0, K.alto, z, z + 0.8));
    crema.push(caja(x0 + 0.15, x1 - 0.15, 0, K.alto, z0 + 0.15, z1 - 0.15));
    for (const z of [z0 + 0.05, z1 - 0.2]) {
      negro.push(caja(x0 + 0.8, x1 - 0.8, 0.9, 5, z, z + 0.15));
      for (let x = x0 + 1; x < x1 - 0.9; x += 0.32) verde.push(caja(x, x + 0.1, 0.9, 5, z - 0.03, z + 0.18));
      rojo.push(caja(x0, x1, 0.5, 0.9, z - 0.05, z + 0.2), caja(x0, x1, 5, 5.5, z - 0.05, z + 0.2));
    }
  }
  const TJ = K.tejado;
  rojo.push(caja(-K.ancho, K.ancho, K.alto, K.alto + 0.5, K.z - K.fondo, K.z + K.fondo));
  crema.push(caja(-TJ.medio + 0.1, TJ.medio - 0.1, K.alto + 0.02, K.alto + 0.3, K.z - TJ.fondo + 0.1, K.z + TJ.fondo - 0.1));
  gris.push(caja(-TJ.medio, TJ.medio, K.alto + 0.3, K.alto + 0.6, K.z - TJ.fondo, K.z + TJ.fondo));
  tejas.push(cuatroAguas(-TJ.medio, TJ.medio, K.z - TJ.fondo, K.z + TJ.fondo, K.alto + 0.6, TJ.alto - 0.1, TJ.medio * 0.72));
  gris.push(caja(-TJ.medio * 0.74, TJ.medio * 0.74, TJ.alto - 0.45, TJ.alto, K.z - 0.25, K.z + 0.25));
  // El farol: el papel rojo con su letrero («Kaminarimon») y los aros negros y dorados.
  const F = K.farol;
  const papel = lienzo(512, 256, (ctx) => {
    ctx.fillStyle = '#d42a22';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = 'rgba(90,0,0,0.35)';
    for (let y = 0; y < 256; y += 16) ctx.fillRect(0, y, 512, 2);
    ctx.fillStyle = '#16100e';
    ctx.strokeStyle = '#f6efe4';
    ctx.lineWidth = 5;
    ctx.font = '900 92px "Yu Mincho", "Noto Serif CJK JP", "MS Mincho", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Dos veces: se lee al llegar y al mirar atrás.
    for (const x of [128, 384]) {
      [...'雷門'].forEach((l, i) => {
        ctx.strokeText(l, x, 76 + i * 104);
        ctx.fillText(l, x, 76 + i * 104);
      });
    }
  }, false);
  const farol = new THREE.Mesh(new THREE.CylinderGeometry(F.radio - 0.05, F.radio - 0.05, 2.9, 28, 1, true).rotateY(-Math.PI / 2).translate(0, F.y0 + 1.85, K.z), new THREE.MeshStandardMaterial({ map: papel, roughness: 0.7, emissive: 0x5a0c06 }));
  for (const [y0, y1] of [[F.y0 + 0.1, F.y0 + 0.42], [F.y0 + 3.28, F.y0 + 3.6]] as const) negro.push(new THREE.CylinderGeometry(F.radio - 0.02, F.radio - 0.02, y1 - y0, 28).translate(0, (y0 + y1) / 2, K.z));
  oro.push(new THREE.CylinderGeometry(F.radio, F.radio, 0.08, 28).translate(0, F.y0 + 0.45, K.z), new THREE.CylinderGeometry(F.radio, F.radio, 0.08, 28).translate(0, F.y0 + 3.25, K.z), new THREE.CylinderGeometry(0.9, 0.9, 0.1, 20).translate(0, F.y0 + 0.05, K.z));

  // Nakamise: cada tienda, tres puertas con su cortina (noren) y el género; el tejadillo, dentro de lo que choca.
  const N = NAKAMISE;
  const largo = N.tramos[0]![1] - N.tramos[0]![0];
  const fachada = lienzo(768, 256, (ctx) => {
    ctx.fillStyle = '#efe2cf';
    ctx.fillRect(0, 0, 768, 256);
    const telas = ['#2a4a8c', '#b8302a', '#3c7a5a'];
    for (let i = 0; i < 3; i++) {
      const x = i * 256;
      ctx.fillStyle = '#34241e';
      ctx.fillRect(x + 22, 84, 212, 172);
      // El mostrador con cosas de colores.
      ctx.fillStyle = '#8a5a38';
      ctx.fillRect(x + 22, 190, 212, 66);
      const cosas = ['#f0b040', '#e86a7a', '#f6f0e0', '#7ab0d8', '#9cc078'];
      for (let k = 0; k < 24; k++) {
        ctx.fillStyle = cosas[(k * 7 + i) % cosas.length]!;
        ctx.fillRect(x + 30 + (k % 8) * 25, 150 + Math.floor(k / 8) * 26, 19, 17);
      }
      ctx.fillStyle = telas[i]!;
      for (let k = 0; k < 4; k++) ctx.fillRect(x + 24 + k * 53, 84, 49, 52);
      ctx.fillStyle = '#f6efe4';
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.arc(x + 48 + k * 53, 108, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#c8342c';
      ctx.fillRect(x, 0, 18, 256);
      ctx.fillRect(x + 238, 0, 18, 256);
      ctx.fillRect(x, 60, 256, 22);
    }
    ctx.fillStyle = '#2f6a50';
    ctx.fillRect(0, 0, 768, 40);
  });
  const caraTienda = new Caras();
  for (const [z0, z1] of N.tramos) {
    for (const s of [-1, 1]) {
      const x = s * N.x0;
      const [za, zb] = s > 0 ? [z1, z0] : [z0, z1];
      // La fachada mira al paseo (por poco delante de la pared).
      const f = x - s * 0.012;
      caraTienda.cara([[f, 0, zb], [f, 0, za], [f, N.alto - 0.35, za], [f, N.alto - 0.35, zb]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      crema.push(caja(Math.min(x, s * N.x1), Math.max(x, s * N.x1), 0, N.alto - 0.35, z0, z1));
      gris.push(caja(Math.min(x, s * N.x1), Math.max(x, s * N.x1), N.alto - 0.35, N.alto, z0, z1));
      // Los farolillos, en fila bajo el tejadillo (pegados a la pared).
      for (let k = 0; k < 6; k++) oro.push(new THREE.SphereGeometry(0.16, 8, 6).scale(0.5, 1, 1).translate(f, N.alto - 0.62, z0 + (largo * (k + 0.5)) / 6));
    }
  }

  // El templo (Hondo): pilares rojos y paneles, y su tejado enorme a cuatro aguas, con la cumbrera.
  const H = HONDO;
  const C = H.cuerpo;
  crema.push(caja(C.x0 + 0.3, C.x1 - 0.3, 0, H.alto, C.z0 + 0.3, C.z1 - 0.3));
  for (let x = C.x0; x <= C.x1 - 0.9; x += (C.x1 - C.x0 - 1) / 10) for (const z of [C.z0, C.z1 - 1]) rojo.push(caja(x, x + 1, 0, H.alto, z, z + 1));
  for (let z = C.z0; z <= C.z1 - 0.9; z += (C.z1 - C.z0 - 1) / 8) for (const x of [C.x0, C.x1 - 1]) rojo.push(caja(x, x + 1, 0, H.alto, z, z + 1));
  for (const y of [0.4, 6.4, H.alto - 1]) rojo.push(caja(C.x0 + 0.1, C.x1 - 0.1, y, y + 0.7, C.z0 + 0.1, C.z1 - 0.1));
  for (let i = 0; i < 10; i++) {
    const x = C.x0 + 1.3 + (i * (C.x1 - C.x0 - 1)) / 10;
    if (i > 2 && i < 7) negro.push(caja(x, x + 3.4, 1.1, 6.4, C.z0 + 0.15, C.z0 + 0.35));
    else verde.push(caja(x, x + 3.4, 1.6, 6, C.z0 + 0.15, C.z0 + 0.35));
  }
  const TH = H.tejado;
  crema.push(caja(TH.x0 + 0.3, TH.x1 - 0.3, H.alto + 0.02, H.alto + 0.5, TH.z0 + 0.3, TH.z1 - 0.3));
  gris.push(caja(TH.x0, TH.x1, H.alto + 0.5, H.alto + 1.3, TH.z0, TH.z1));
  const cumbre = 17;
  tejas.push(cuatroAguas(TH.x0, TH.x1, TH.z0, TH.z1, H.alto + 1.3, TH.alto - 0.6, cumbre));
  const tx = (TH.x0 + TH.x1) / 2;
  const tz = (TH.z0 + TH.z1) / 2;
  gris.push(caja(tx - cumbre - 0.6, tx + cumbre + 0.6, TH.alto - 1.5, TH.alto - 0.1, tz - 0.6, tz + 0.6));
  for (const s of [-1, 1]) oro.push(caja(tx + s * cumbre - 0.5, tx + s * cumbre + 0.5, TH.alto - 1.4, TH.alto, tz - 0.7, tz + 0.7));

  // El torii: los dos postes y los dos travesaños (el de arriba, más largo, con la tapa negra).
  const O = TORII;
  for (const s of [-1, 1]) {
    rojo.push(new THREE.CylinderGeometry(O.radio * 0.86, O.radio, O.alto, 14).translate(O.x + s * O.medio, O.alto / 2, O.z));
    negro.push(new THREE.CylinderGeometry(O.radio, O.radio, 0.9, 14).translate(O.x + s * O.medio, 0.45, O.z));
  }
  rojo.push(caja(O.x - O.medio - 1.2, O.x + O.medio + 1.2, O.alto - 2.8, O.alto - 2, O.z - 0.3, O.z + 0.3), caja(O.x - O.medio - 2.4, O.x + O.medio + 2.4, O.alto - 0.5, O.alto + 0.3, O.z - 0.45, O.z + 0.45));
  negro.push(caja(O.x - O.medio - 2.7, O.x + O.medio + 2.7, O.alto + 0.3, O.alto + 0.7, O.z - 0.55, O.z + 0.55));

  // La tapia del recinto: blanca, con su caperuza de teja, justo por fuera de hasta donde se anda.
  const B = BORDES_TOKIO;
  for (const [x0, x1, z0, z1] of [[B.x0 - 1, B.x1 + 1, B.z0 - 1, B.z0], [B.x0 - 1, B.x1 + 1, B.z1, B.z1 + 1], [B.x0 - 1, B.x0, B.z0, B.z1], [B.x1, B.x1 + 1, B.z0, B.z1]] as const) {
    crema.push(caja(x0, x1, 0, 2.6, z0, z1));
    gris.push(caja(x0 - 0.3, x1 + 0.3, 2.6, 3, z0 - 0.3, z1 + 0.3));
  }

  const malla = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const r = new THREE.Mesh(g, m);
    r.castShadow = r.receiveShadow = true;
    return r;
  };
  grupo.add(
    malla(juntar(rojo), mate(ROJO)),
    malla(juntar(crema), mate(CREMA)),
    malla(juntar(verde), mate(0x2f6a50)),
    malla(juntar(negro), mate(0x2a2022)),
    malla(juntar(gris), mate(TEJA)),
    malla(juntar(oro), mate(ORO, { metalness: 0.5, roughness: 0.45 })),
    malla(mergeGeometries(tejas), new THREE.MeshStandardMaterial({ map: texturaTejas(), roughness: 0.75 })),
    malla(caraTienda.geometria(), encimaDe(new THREE.MeshStandardMaterial({ map: fachada, roughness: 0.9 }))),
    farol,
  );
  return grupo;
}

/** Los cerezos en flor (tronco, ramas y copa) con sus pétalos caídos alrededor, y los faroles de piedra. Dónde están viene de las reglas. */
function crearJardin(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'jardin-tokio';
  const tronco = juntar([
    new THREE.CylinderGeometry(0.28, 0.4, 3.4, 8).translate(0, 1.7, 0),
    barra([0, 3, 0], [1.7, 5.4, 0.6], 0.17),
    barra([0, 3, 0], [-1.5, 5.6, 0.9], 0.17),
    barra([0, 3.2, 0], [0.2, 5.8, -1.7], 0.16),
  ]);
  // La copa, por encima de la cabeza: nubes de flores.
  const nube = (x: number, y: number, z: number, r: number) => new THREE.IcosahedronGeometry(r, 1).scale(1, 0.72, 1).translate(x, y, z);
  const copa = juntar([nube(0, 7.2, 0, 2.3), nube(2, 6.3, 0.7, 1.8), nube(-1.8, 6.5, 1.1, 1.9), nube(0.4, 6.4, -2, 1.8), nube(-1.5, 6.1, -1, 1.5)]);
  const troncos = new THREE.InstancedMesh(tronco, mate(0x5a4038), CEREZOS.length);
  const copas = new THREE.InstancedMesh(copa, mate(0xffffff, { flatShading: true, roughness: 0.95, emissive: 0x3a1420 }), CEREZOS.length);
  const caidos = new THREE.InstancedMesh(new THREE.CircleGeometry(4.6, 20).rotateX(-Math.PI / 2), encimaDe(mate(0xf2b8c8), 3), CEREZOS.length);
  const m = new THREE.Matrix4();
  const tonos = [0xf8b4ca, 0xfac8d6, 0xf49cba].map((c) => new THREE.Color(c));
  CEREZOS.forEach(([x, z], i) => {
    const s = 1 + ((i * 7) % 4) * 0.08;
    m.makeRotationY(i * 1.9).scale(new THREE.Vector3(1, s, 1)).setPosition(x, 0, z);
    troncos.setMatrixAt(i, m);
    copas.setMatrixAt(i, m);
    copas.setColorAt(i, tonos[i % 3]!);
    caidos.setMatrixAt(i, m.makeTranslation(x, 0.05 + (i % 3) * 0.003, z));
  });
  // Los faroles de piedra (tōrō): la base, el pie, la caja de la luz y su sombrero.
  const piedra = juntar([
    new THREE.CylinderGeometry(0.42, 0.5, 0.35, 6).translate(0, 0.17, 0),
    new THREE.CylinderGeometry(0.17, 0.2, 1.1, 8).translate(0, 0.9, 0),
    new THREE.CylinderGeometry(0.4, 0.26, 0.2, 6).translate(0, 1.5, 0),
    new THREE.CylinderGeometry(0.1, 0.5, 0.42, 6).translate(0, 2.25, 0),
    new THREE.SphereGeometry(0.11, 8, 6).translate(0, 2.49, 0),
  ]);
  const luz = new THREE.CylinderGeometry(0.28, 0.28, 0.46, 6).translate(0, 1.82, 0);
  const faroles = new THREE.InstancedMesh(piedra, mate(0xa8a29c), FAROLES_TOKIO.length);
  const luces = new THREE.InstancedMesh(luz, mate(0xffe0a0, { emissive: 0xd88a30 }), FAROLES_TOKIO.length);
  FAROLES_TOKIO.forEach(([x, z], i) => {
    m.makeTranslation(x, 0, z);
    faroles.setMatrixAt(i, m);
    luces.setMatrixAt(i, m);
  });
  for (const x of [troncos, copas, faroles]) x.castShadow = true;
  caidos.receiveShadow = true;
  grupo.add(troncos, copas, caidos, faroles, luces);
  for (const x of grupo.children as THREE.InstancedMesh[]) x.computeBoundingSphere();
  return grupo;
}

/** El suelo: la grava clara del recinto, el paseo de losas hasta la pagoda y la ciudad hasta el horizonte. */
function crearSuelo(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'suelo-tokio';
  const B = BORDES_TOKIO;
  const losas = lienzo(256, 256, (ctx) => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const t = 188 + ((i * 7 + j * 13) % 5) * 6;
        ctx.fillStyle = `rgb(${t},${t - 8},${t - 8})`;
        ctx.fillRect(i * 64 + (j % 2) * 32, j * 64, 64, 64);
        if (j % 2 && i === 3) ctx.fillRect(0, j * 64, 32, 64);
      }
    ctx.strokeStyle = 'rgba(90,80,84,0.55)';
    ctx.lineWidth = 3;
    for (let j = 0; j < 4; j++) {
      ctx.strokeRect(-4, j * 64, 264, 64);
      for (let i = 0; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 64 + (j % 2) * 32, j * 64);
        ctx.lineTo(i * 64 + (j % 2) * 32, j * 64 + 64);
        ctx.stroke();
      }
    }
  });
  const enLosas = (x0: number, x1: number, z0: number, z1: number, y: number) => {
    const g = plano(x0, x1, z0, z1, y);
    const p = g.attributes.position!;
    const uv = g.attributes.uv!;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6, p.getZ(i) / 6);
    return g;
  };
  const w = PAGODA.pisos[0] + PAGODA.vuelo + 4;
  const paseo = new THREE.Mesh(mergeGeometries([enLosas(-6.5, 6.5, B.z0, -w, 0.03), enLosas(-w, w, -w, w, 0.03), enLosas(w, HONDO.cuerpo.x0, -14, 4, 0.03), enLosas(TORII.x, -w, TORII.z - 4, TORII.z + 4, 0.03)]), encimaDe(new THREE.MeshStandardMaterial({ map: losas, roughness: 0.95 }), 2));
  const grava = new THREE.Mesh(plano(B.x0, B.x1, B.z0, B.z1, 0), encimaDe(mate(0xd6c8c2, { roughness: 1 })));
  const fuera = new THREE.Mesh(plano(-HORIZONTE, HORIZONTE, -HORIZONTE, HORIZONTE, -0.06), mate(0xa89ea6, { roughness: 1 }));
  grava.receiveShadow = paseo.receiveShadow = true;
  grupo.add(grava, paseo, fuera);
  return grupo;
}

/** ¿Se puede poner un edificio con el centro en (x, z)? Fuera del recinto y de las vistas, y a menos de 900 m. */
function libreParaCasas(x: number, z: number): boolean {
  const B = BORDES_TOKIO;
  if (x > B.x0 - 34 && x < B.x1 + 34 && z > B.z0 - 34 && z < B.z1 + 34) return false;
  return Math.hypot(x, z) < 900 && !ocupadoPorVistasTokio(x, z);
}

export interface EscenarioTokio {
  grupo: THREE.Group;
  /** `llegada`: el Portal del recinto; `rio`: el de la terraza. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, rio: FaseApertura): void;
}

export function crearTokio(t: Pagoda): EscenarioTokio {
  const grupo = new THREE.Group();
  grupo.name = 'tokio';
  // En su sitio del mundo: lejos de todo y con el suelo a 1710 m.
  grupo.position.set(CENTRO_TOKIO.x, SUELO_TOKIO, CENTRO_TOKIO.z);
  // El cielo del amanecer: lila suave arriba, rosa en el horizonte (como el 2D).
  const cielo = crearCielo(0xa9a4d8, 0xf6c4cc);
  // La ciudad: edificios claros, bajos cerca del templo.
  const ciudad = crearCiudad({
    semilla: 8128,
    cuantos: 760,
    colores: [0xe6dcdc, 0xd6ccd4, 0xc6c0cc, 0xf0e6e2, 0xb6b0be, 0xdcc4c8, 0xc8a8a4],
    plantas: [3, 13],
    extension: 900,
    libre: libreParaCasas,
  });
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo. Las marcas: de València a Tokio, encendidas.
  const llegada = crearPortal(8);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_TOKIO.x, 0, PORTAL_LLEGADA_TOKIO.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia Río, en la terraza: sin girar, con su azotea de Madrid a esa altura.
  const vistas = crearVistasTokio();
  const rio = crearPortal(8);
  rio.grupo.position.set(PORTAL_RIO.x - PORTAL.x, PAGODA.alto - TORRES.alto, PORTAL_RIO.z - PORTAL.z);
  grupo.add(cielo, crearSuelo(), crearPagoda(), crearSalientes(t), crearTemplo(), crearJardin(), vistas.grupo, ciudad, giro, rio.grupo);
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseRio) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      vistas.actualizar(tiempo);
      llegada.animar(tiempo, faseLlegada);
      rio.animar(tiempo, faseRio);
    },
  };
}
