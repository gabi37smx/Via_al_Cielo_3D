/*
 * SÍDNEY que se ve (decisión 140): la bahía al atardecer dorado y rosa. LA
 * ÓPERA, con sus velas blancas de azulejo encajadas unas en otras, el canto
 * liso y las cristaleras encendidas por dentro; las repisas de granito rosa de
 * la subida, los tres miradores y la terraza. Abajo, el muelle de losas, con
 * las JACARANDAS en flor, el FARO de rayas, la FURGONETA de surf, la caseta de
 * los SOCORRISTAS, las tablas y la señal de «ojo, canguros»; el PORTAL DE
 * LLEGADA (el de Madrid, girado) y el PORTAL HACIA MARRAKECH, arriba; y la
 * ciudad. Las vistas lejanas (el Harbour Bridge, los rascacielos, los ferris…), en
 * sidneyLejos.ts.
 *
 * Todo por código y de diseño propio, inspirado en los sitios de verdad. Lo
 * que se pisa y lo que choca sale de reglas/sidney.ts: las velas se dibujan
 * con las mismas funciones (`medioAnchoVela`, `lomoVela`, `detrasVela`) con
 * las que chocan; la cristalera va un poco metida.
 * Marco de Sídney: y = 0 el suelo (2010 m), el origen debajo de la terraza, +z
 * al norte (el oeste, +x).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearAzar, entre } from '../reglas/azar.ts';
import { TORRES } from '../reglas/madrid.ts';
import { PORTAL, type FaseApertura } from '../reglas/puerta.ts';
import {
  ALTOS_OPERA,
  BORDES_SIDNEY,
  CENTRO_SIDNEY,
  EUCALIPTOS,
  FARO,
  FURGONETA,
  GROSOR_MIRADOR_SIDNEY,
  GROSOR_TERRAZA_SIDNEY,
  JACARANDAS,
  MIRADORES_SIDNEY,
  PORTAL_LLEGADA_SIDNEY,
  PORTAL_MARRAKECH,
  SALAS_SIDNEY,
  SENAL_CANGURO,
  SOCORRISTA,
  SUELO_SIDNEY,
  TABLAS_SURF,
  TERRAZA_SIDNEY,
  detrasVela,
  lomoVela,
  medioAnchoVela,
  topeVela,
  zCaraSalienteOpera,
  zDetrasSalienteOpera,
  type Opera,
  type Sala,
} from '../reglas/sidney.ts';
import { barra, caja, encimaDe, fundir, juntar, lienzo, mate, plano } from './formas.ts';
import { crearPortal } from './puerta.ts';
import { AGUA_SIDNEY, ORILLA_SUR, crearSolSidney, crearVistasSidney, libreCiudadSidney, libreOrillaNorte } from './sidneyLejos.ts';
import { crearCielo, crearCiudad } from './valencia.ts';

const malla = (color: number, ...piezas: THREE.BufferGeometry[]) => new THREE.Mesh(juntar(piezas), mate(color));
const conSombra = <T extends THREE.Mesh>(m: T): T => {
  m.castShadow = m.receiveShadow = true;
  return m;
};

/* ---------- La Ópera ---------- */

/** Lo redondas que son las esquinas de una vela (como en las reglas: `REDONDO`). */
const REDONDO = 0.35;
/** Lo que va metida la cristalera respecto a la vela (m). */
const METIDA = 0.35;
/** Cuántas costillas tiene cada mitad de una vela (todas se juntan en la punta). */
const COSTILLAS = 9;

/** La baldosa de las velas: una costilla de ancho (u) y unos metros de alto (v); los azulejos en espiga, blancos y crema. */
function texturaVela(): THREE.CanvasTexture {
  return lienzo(128, 128, (ctx) => {
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, 128, 128);
    // La espiga: franjas en V de azulejo mate.
    ctx.strokeStyle = 'rgba(232,222,208,0.6)';
    ctx.lineWidth = 9;
    for (let y = -64; y < 192; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y + 40);
      ctx.lineTo(64, y);
      ctx.lineTo(128, y + 40);
      ctx.stroke();
    }
    // La junta de cada costilla.
    ctx.fillStyle = 'rgba(196,182,170,0.7)';
    ctx.fillRect(0, 0, 3, 128);
    ctx.fillRect(125, 0, 3, 128);
  });
}

/** La cristalera: el vidrio ahumado, que refleja el cielo, con algunas luces encendidas por dentro y sus montantes de bronce. */
function texturaCristal(): THREE.CanvasTexture {
  const azar = crearAzar(1411);
  return lienzo(128, 128, (ctx) => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        const luz = azar() < 0.2;
        ctx.fillStyle = luz ? `rgb(246,${186 + Math.round(azar() * 26)},128)` : `rgb(${140 + Math.round(azar() * 22)},${140 + Math.round(azar() * 18)},${172 + Math.round(azar() * 22)})`;
        ctx.fillRect(i * 32, j * 64, 32, 64);
      }
    ctx.fillStyle = '#6a5654';
    for (let i = 0; i < 4; i++) ctx.fillRect(i * 32, 0, 4, 128);
    for (let j = 0; j < 2; j++) ctx.fillRect(0, j * 64, 128, 3);
  });
}

/** Una malla de filas (todas con los mismos puntos): posiciones, uv y los triángulos entre fila y fila. */
class Filas {
  pos: number[] = [];
  uv: number[] = [];
  /** Cuánta luz le da a cada punto (1, toda). */
  luz: number[] = [];
  indices: number[] = [];
  private anterior = -1;
  fila(puntos: readonly { x: number; y: number; z: number; u: number; v: number; luz?: number }[]) {
    const desde = this.pos.length / 3;
    for (const p of puntos) {
      this.pos.push(p.x, p.y, p.z);
      this.uv.push(p.u, p.v);
      const l = p.luz ?? 1;
      this.luz.push(l, l * 0.985 ** ((1 - l) * 10), l ** 0.82);
    }
    if (this.anterior >= 0) {
      for (let i = 0; i < puntos.length - 1; i++) {
        const [a, b] = [this.anterior + i, desde + i];
        this.indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    this.anterior = desde;
  }
  /** La siguiente fila empieza otra malla (no se une con la de antes). */
  cortar() {
    this.anterior = -1;
  }
  geometria(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.luz, 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return g;
  }
}

/** El medio ancho (x) de una vela en un punto de su lado (z): la esquina redonda y, detrás, recto. */
function ladoEn(w: number, lomo: number, z: number): number {
  if (w <= 0) return 0;
  const r = w * REDONDO;
  const q = lomo + r - z;
  return q <= 0 ? w : w - r + Math.sqrt(Math.max(r * r - q * q, 0));
}

/** Medio contorno de una vela, del medio de su lomo hacia un lado, hasta `zFin`: siempre los mismos puntos, con lo recorrido (0-1). */
function medioContorno(w: number, lomo: number, zFin: number): { x: number; z: number; f: number }[] {
  const r = w * REDONDO;
  const puntos: { x: number; z: number; f: number }[] = [];
  const nFrente = 10;
  const nEsquina = 8;
  const nLado = 4;
  for (let i = 0; i < nFrente; i++) puntos.push({ x: ((w - r) * i) / nFrente, z: lomo, f: 0 });
  const tope = r > 0 ? Math.acos(THREE.MathUtils.clamp((lomo + r - zFin) / r, 0, 1)) : 0;
  for (let i = 0; i <= nEsquina; i++) {
    const a = (tope * i) / nEsquina;
    puntos.push({ x: w - r + r * Math.sin(a), z: lomo + r - r * Math.cos(a), f: 0 });
  }
  const z0 = puntos[puntos.length - 1]!.z;
  for (let i = 1; i <= nLado; i++) puntos.push({ x: puntos[nFrente + nEsquina]!.x, z: z0 + (Math.max(zFin - z0, 0) * i) / nLado, f: 0 });
  let s = 0;
  puntos.forEach((p, i) => {
    if (i > 0) s += Math.hypot(p.x - puntos[i - 1]!.x, p.z - puntos[i - 1]!.z);
    p.f = s;
  });
  for (const p of puntos) p.f /= s || 1;
  return puntos;
}

/** Las velas de una sala: el azulejo, el canto liso y la cristalera que las cierra por los lados y por detrás. */
function crearVelas(s: Sala, azulejo: Filas, canto: Filas, cristal: Filas) {
  s.velas.forEach((v, i) => {
    const tope = topeVela(v);
    const filas = Math.max(Math.round(tope / 4), 8);
    const ultima = i === s.velas.length - 1;
    const alturas = Array.from({ length: filas + 1 }, (_, j) => (tope * j) / filas);
    /** A cada altura: su medio ancho, su lomo, dónde acaba el azulejo y dónde acaba la vela. */
    const en = (h: number) => {
      const w = medioAnchoVela(v, Math.min(h, v.alto - 0.02));
      const lomo = lomoVela(v, h);
      const fin = detrasVela(s, i, h);
      return { w, lomo, fin, corte: lomo + (fin - lomo) * (ultima ? 0.6 : 0.66) };
    };
    // La sombra que le hace la vela de delante: pegado a ella, más oscuro (así se ve dónde acaba una y empieza otra).
    const antes = s.velas[i - 1];
    const luzEn = (x: number, h: number) => {
      if (!antes) return 1;
      const lejos = h < topeVela(antes) ? Math.max(x - medioAnchoVela(antes, h), 0) : Math.hypot(x, h - topeVela(antes));
      return 1 - 0.42 * Math.exp(-lejos / 4.5);
    };
    for (const h of alturas) {
      const q = en(h);
      const medio = medioContorno(q.w, q.lomo, q.corte);
      const v0 = h / 7;
      azulejo.fila([
        ...[...medio].reverse().map((p) => ({ x: s.x - p.x, y: h, z: p.z, u: -p.f * COSTILLAS, v: v0, luz: luzEn(p.x, h) })),
        ...medio.slice(1).map((p) => ({ x: s.x + p.x, y: h, z: p.z, u: p.f * COSTILLAS, v: v0, luz: luzEn(p.x, h) })),
      ]);
    }
    azulejo.cortar();
    for (const lado of [-1, 1]) {
      // El canto: del azulejo hacia dentro, hasta el cristal.
      for (const h of alturas) {
        const q = en(h);
        const x = ladoEn(q.w, q.lomo, q.corte);
        const dentro = Math.max(x - METIDA - 0.1, 0);
        const puntos = [{ x: s.x + lado * x, y: h, z: q.corte, u: 0, v: 0 }, { x: s.x + lado * dentro, y: h, z: q.corte, u: 1, v: 0 }];
        canto.fila(lado > 0 ? puntos : puntos.reverse());
      }
      canto.cortar();
    }
    // La cristalera: los dos lados, metidos, y en la última, también la pared de atrás, que se abomba.
    const w2 = (q: { w: number }) => Math.max(q.w - METIDA, 0);
    const paso = 6;
    for (const lado of ultima ? [1] : [-1, 1]) {
      for (const h of alturas) {
        const q = en(h);
        const fin = ultima ? q.fin - METIDA : q.fin;
        const pared = Array.from({ length: paso + 1 }, (_, k) => {
          const z = q.corte - 0.05 + ((fin - q.corte + 0.05) * k) / paso;
          return { x: s.x + lado * Math.max(ladoEn(q.w, q.lomo, z) - METIDA, 0), y: h, z, u: z / 8, v: h / 8 };
        });
        if (!ultima) cristal.fila(lado > 0 ? pared : pared.reverse());
        else {
          const u0 = pared[paso]!.u;
          const atras = Array.from({ length: 9 }, (_, k) => {
            const x = w2(q) * (1 - (2 * (k + 1)) / 10);
            return { x: s.x + x, y: h, z: fin, u: u0 + (w2(q) - x) / 8, v: h / 8 };
          });
          cristal.fila([...pared, ...atras, ...[...pared].reverse().map((p) => ({ ...p, x: 2 * s.x - p.x, u: -p.u }))]);
        }
      }
      cristal.cortar();
    }
  });
}

function crearOpera(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'opera';
  const azulejo = new Filas();
  const canto = new Filas();
  const cristal = new Filas();
  for (const s of SALAS_SIDNEY) crearVelas(s, azulejo, canto, cristal);
  grupo.add(
    conSombra(new THREE.Mesh(azulejo.geometria(), new THREE.MeshStandardMaterial({ map: texturaVela(), vertexColors: true, roughness: 0.42, emissive: 0x2c2426, side: THREE.DoubleSide }))),
    new THREE.Mesh(canto.geometria(), mate(0xf6ece0, { side: THREE.DoubleSide })),
    new THREE.Mesh(cristal.geometria(), new THREE.MeshStandardMaterial({ map: texturaCristal(), roughness: 0.25, metalness: 0.2, emissive: 0x342c3c, side: THREE.DoubleSide })),
  );
  return grupo;
}

/** Las repisas de la subida: granito rosa, el suelo claro y el canto dorado de delante (para que se distingan de la vela). */
function crearSalientes(t: Opera, seCaen: ReadonlySet<number>): THREE.Group {
  const grupo = new THREE.Group();
  const cuerpos: THREE.BufferGeometry[] = [];
  const suelos: THREE.BufferGeometry[] = [];
  const cantos: THREE.BufferGeometry[] = [];
  for (const [i, v] of t.salientes.entries()) {
    if (seCaen.has(i)) continue; // los que se caen los dibuja bloques.ts (decisión 141)
    const h = v.y - SUELO_SIDNEY;
    const zc = zDetrasSalienteOpera(v) + 0.3;
    const z0 = zCaraSalienteOpera(v) - v.fondo;
    const [x0, x1] = [v.u - v.ancho / 2, v.u + v.ancho / 2];
    cuerpos.push(caja(x0, x1, h - v.grosor, h - 0.22, z0, zc), caja(x0, x1, h - 0.22, h - 0.07, z0 + 0.14, zc));
    suelos.push(caja(x0, x1, h - 0.07, h, z0 + 0.14, zc));
    cantos.push(caja(x0, x1, h - 0.22, h, z0, z0 + 0.14));
  }
  grupo.add(conSombra(malla(0xa4685e, ...cuerpos)), conSombra(malla(0xe29a80, ...suelos)), conSombra(new THREE.Mesh(juntar(cantos), mate(0xffd87a, { emissive: 0x7a4c10 }))));
  return grupo;
}

/** Las losas de granito rosa del muelle, de los miradores y de la terraza. */
function texturaLosas(): THREE.CanvasTexture {
  const azar = crearAzar(1412);
  return lienzo(256, 256, (ctx) => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const c = 0.94 + azar() * 0.1;
        ctx.fillStyle = `rgb(${Math.round(226 * c)},${Math.round(194 * c)},${Math.round(180 * c)})`;
        ctx.fillRect(i * 64, j * 64, 64, 64);
      }
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = azar() < 0.5 ? 'rgba(150,110,108,0.22)' : 'rgba(255,240,230,0.3)';
      ctx.fillRect(azar() * 254, azar() * 254, 2, 2);
    }
    ctx.fillStyle = 'rgba(150,112,104,0.6)';
    for (let k = 0; k < 4; k++) {
      ctx.fillRect(k * 64, 0, 2, 256);
      ctx.fillRect(0, k * 64, 256, 2);
    }
  });
}

/** Un suelo plano con su textura en metros (una vuelta cada `mide` m). */
function enLosas(x0: number, x1: number, z0: number, z1: number, y: number, mide = 8): THREE.BufferGeometry {
  const g = plano(x0, x1, z0, z1, y);
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / mide, p.getZ(i) / mide);
  return g;
}

/** Los miradores y la terraza, con su barandilla de postes de bronce y barras, y sus farolitos. */
function crearArriba(losas: THREE.Texture): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'terraza-sidney';
  const T = TERRAZA_SIDNEY;
  const H = ALTOS_OPERA[3];
  const piedra: THREE.BufferGeometry[] = [caja(T.x0 + 0.1, T.x1 - 0.1, H - GROSOR_TERRAZA_SIDNEY, H - 0.4, T.z0 + 0.1, T.z1 - 0.1)];
  const claro: THREE.BufferGeometry[] = [caja(T.x0, T.x1, H - 0.4, H - 0.002, T.z0, T.z1)];
  const suelos = [enLosas(T.x0 + 0.4, T.x1 - 0.4, T.z0 + 0.4, T.z1 - 0.4, H, 6)];
  const barras: THREE.BufferGeometry[] = [];
  const luces: THREE.BufferGeometry[] = [];
  const postes: [number, number, number][] = [];
  const barandilla = (x0: number, z0: number, x1: number, z1: number, y: number) => {
    const n = Math.max(Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6), 1);
    for (let i = 0; i <= n; i++) postes.push([x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n]);
    const g = 0.05;
    const tramo = (a: number, b: number, m: number) => barras.push(caja(Math.min(x0, x1) - m, Math.max(x0, x1) + m, y + a, y + b, Math.min(z0, z1) - m, Math.max(z0, z1) + m));
    tramo(1, 1.08, g);
    for (const a of [0.25, 0.5, 0.75]) tramo(a, a + 0.03, 0.02);
  };
  const m = 0.12;
  barandilla(T.x0 + m, T.z0 + m, T.x0 + m, T.z1 - m, H);
  barandilla(T.x1 - m, T.z0 + m, T.x1 - m, T.z1 - m, H);
  barandilla(T.x0 + m, T.z1 - m, T.x1 - m, T.z1 - m, H);
  for (const q of MIRADORES_SIDNEY) {
    const y = q.y - SUELO_SIDNEY;
    const r = q.rect;
    piedra.push(caja(r.x0 + 0.06, r.x1 - 0.06, y - GROSOR_MIRADOR_SIDNEY, y - 0.25, r.z0 + 0.06, r.z1 + 0.6));
    claro.push(caja(r.x0, r.x1, y - 0.25, y - 0.002, r.z0, r.z1 + 0.6));
    suelos.push(enLosas(r.x0 + 0.25, r.x1 - 0.25, r.z0 + 0.25, r.z1, y, 6));
    barandilla(r.x0 + m, r.z0 + m, r.x0 + m, r.z1, y);
    barandilla(r.x1 - m, r.z0 + m, r.x1 - m, r.z1, y);
    // Un farolito en cada esquina de delante, sobre la barandilla.
    for (const x of [r.x0 + m, r.x1 - m]) luces.push(new THREE.SphereGeometry(0.16, 10, 8).translate(x, y + 1.24, r.z0 + m));
  }
  for (const x of [T.x0 + m, T.x1 - m]) for (const z of [T.z0 + m, (T.z0 + T.z1) / 2, T.z1 - m]) luces.push(new THREE.SphereGeometry(0.18, 10, 8).translate(x, H + 1.26, z));
  const todos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 1.04, 0.09).translate(0, 0.52, 0), mate(0x7a5844, { metalness: 0.4, roughness: 0.5 }), postes.length);
  const mat = new THREE.Matrix4();
  postes.forEach(([x, y, z], i) => todos.setMatrixAt(i, mat.makeTranslation(x, y, z)));
  todos.computeBoundingSphere();
  const suelo = new THREE.Mesh(mergeGeometries(suelos), encimaDe(new THREE.MeshStandardMaterial({ map: losas, roughness: 0.85 })));
  suelo.receiveShadow = true;
  grupo.add(conSombra(malla(0xf2d6c4, ...claro)), conSombra(malla(0xc8988a, ...piedra)), suelo, malla(0x8a6650, ...barras), todos, new THREE.Mesh(juntar(luces), mate(0xffeab4, { emissive: 0xe8a040 })));
  return grupo;
}

/* ---------- El muelle ---------- */

/** El faro de rayas rojas y blancas, con su galería y su linterna, y la caseta de al lado (de azotea: se pisa). */
function crearFaro(): THREE.Mesh[] {
  const F = FARO;
  const [rojo, blanco, gris]: THREE.BufferGeometry[][] = [[], [], []];
  const radio = (y: number) => F.radio - 0.7 * (y / 12.6);
  const franjas = 7;
  for (let i = 0; i < franjas; i++) {
    const [y0, y1] = [(12.6 * i) / franjas, (12.6 * (i + 1)) / franjas];
    (i % 2 ? rojo : blanco)!.push(new THREE.CylinderGeometry(radio(y1), radio(y0), y1 - y0, 28).translate(F.x, (y0 + y1) / 2, F.z));
  }
  gris!.push(new THREE.CylinderGeometry(F.radio - 0.1, 2.3, 0.5, 28).translate(F.x, 12.85, F.z), new THREE.TorusGeometry(F.radio - 0.16, 0.05, 5, 28).rotateX(Math.PI / 2).translate(F.x, 14.1, F.z));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    gris!.push(barra([F.x + Math.cos(a) * 2.74, 13.1, F.z + Math.sin(a) * 2.74], [F.x + Math.cos(a) * 2.74, 14.1, F.z + Math.sin(a) * 2.74], 0.035));
  }
  rojo!.push(new THREE.SphereGeometry(1.75, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1).translate(F.x, 15.4, F.z), new THREE.SphereGeometry(0.22, 8, 6).translate(F.x, 16.8, F.z));
  const luz = [new THREE.CylinderGeometry(1.35, 1.35, 2.3, 16).translate(F.x, 14.25, F.z)];
  // La caseta: blanca, con su azotea de borde rojo, una puerta y dos ventanas.
  const C = F.caseta;
  const [x0, x1, z0, z1] = [F.x + C.x0, F.x + C.x1, F.z - C.mz, F.z + C.mz];
  blanco!.push(caja(x0 + 0.04, x1, 0, C.alto - 0.3, z0 + 0.04, z1 - 0.04));
  rojo!.push(caja(x0, x1, C.alto - 0.3, C.alto, z0, z1));
  const azul = [caja(x0 + 1, x0 + 2, 0, 2.2, z0 + 0.02, z0 + 0.1), caja(x0 + 3, x0 + 4, 1, 2, z0 + 0.02, z0 + 0.1), caja(x0 + 0.02, x0 + 0.1, 1, 2, F.z - 0.6, F.z + 0.6)];
  return [malla(0xd8392f, ...rojo!), malla(0xfdf8ee, ...blanco!), malla(0x5c6068, ...gris!), malla(0xffd66a, ...luz), malla(0x3a78a8, ...azul)];
}

/** La furgoneta de surf: crema y turquesa, con sus tablas en el techo. Mira al norte. */
function crearFurgoneta(): THREE.Mesh[] {
  const V = FURGONETA;
  const en = (g: THREE.BufferGeometry) => g.translate(V.x, 0, V.z);
  const { mx, mz } = V;
  const ruedas = [-1, 1].flatMap((s) => [-1.6, 1.6].map((z) => new THREE.CylinderGeometry(0.36, 0.36, 0.22, 16).rotateZ(Math.PI / 2).translate(s * (mx - 0.13), 0.36, z)));
  const tapas = [-1, 1].flatMap((s) => [-1.6, 1.6].map((z) => new THREE.CylinderGeometry(0.17, 0.17, 0.03, 12).rotateZ(Math.PI / 2).translate(s * (mx - 0.01), 0.36, z)));
  const tabla = (x: number, largo: number) => new THREE.SphereGeometry(1, 12, 8).scale(0.27, 0.06, largo).translate(x, 2.2, 0);
  return [
    malla(0x35b0ac, en(caja(-mx + 0.03, mx - 0.03, 0.3, 1.12, -mz + 0.03, mz - 0.03))),
    malla(0xfbf0da, en(caja(-mx + 0.08, mx - 0.08, 1.12, 1.98, -mz + 0.1, mz - 0.1)), en(caja(-mx, mx, 1.06, 1.14, -mz, mz)), ...tapas.map(en)),
    malla(0x3c5468, ...[-1.9, -0.65, 0.6, 1.85].map((z) => en(caja(-mx + 0.06, mx - 0.06, 1.28, 1.82, z - 0.5, z + 0.5))), ...[-1, 1].map((s) => en(caja(-0.9, 0.9, 1.25, 1.84, s * (mz - 0.09) - 0.02, s * (mz - 0.09) + 0.02)))),
    malla(0x25222a, ...ruedas.map(en)),
    malla(0xffe9a0, ...[-1, 1].map((s) => en(new THREE.SphereGeometry(0.15, 10, 8).scale(1, 1, 0.4).translate(s * 0.72, 0.78, mz - 0.05)))),
    malla(0x6a5a50, ...[-1.2, 1.2].map((z) => en(caja(-0.95, 0.95, 2.02, 2.1, z - 0.04, z + 0.04)))),
    malla(0xff8a3c, en(tabla(-0.6, 1.9))),
    malla(0xf4f0e6, en(tabla(0.02, 2.2))),
    malla(0xe8508a, en(tabla(0.62, 1.8))),
  ];
}

/** La caseta de los socorristas, de rayas rojas y amarillas, con su ventana y su bandera; y las tablas clavadas al lado. */
function crearSocorristas(): THREE.Mesh[] {
  const S = SOCORRISTA;
  const m = S.m;
  const [rojo, amarillo]: THREE.BufferGeometry[][] = [[], []];
  const listones = 8;
  for (let i = 0; i < listones; i++) {
    const x0 = S.x - m + 0.06 + ((2 * m - 0.12) * i) / listones;
    (i % 2 ? rojo : amarillo)!.push(caja(x0, x0 + (2 * m - 0.12) / listones, 0.5, S.alto - 0.35, S.z - m + 0.06, S.z + m - 0.06));
  }
  rojo!.push(caja(S.x - 0.025, S.x + 1.1, 6.3, 6.65, S.z - 0.02, S.z + 0.02));
  amarillo!.push(caja(S.x - 0.025, S.x + 1.1, 5.95, 6.3, S.z - 0.02, S.z + 0.02));
  const blanco = [caja(S.x - m, S.x + m, S.alto - 0.35, S.alto, S.z - m, S.z + m), caja(S.x - m, S.x + m, 0, 0.5, S.z - m, S.z + m), barra([S.x, S.alto, S.z], [S.x, 6.7, S.z], 0.05)];
  const ventana = [caja(S.x - 1.2, S.x + 1.2, 1.7, 2.9, S.z - m + 0.02, S.z - m + 0.08)];
  const colores = [0x2f9ad0, 0xff7a3c, 0xfdf4e4, 0x3cb48c, 0xf0508a];
  return [
    malla(0xd8342c, ...rojo!),
    malla(0xffcf3a, ...amarillo!),
    malla(0xfdf8ee, ...blanco, ...TABLAS_SURF.map(([x, z]) => caja(x - 0.015, x + 0.015, 0.25, 2.25, z - 0.075, z - 0.06))),
    malla(0x3c5468, ...ventana),
    ...TABLAS_SURF.map(([x, z], i) => malla(colores[i]!, new THREE.SphereGeometry(1, 14, 10).scale(0.31, 1.28, 0.07).translate(x, 1.22, z))),
  ];
}

/** La señal amarilla, de rombo, con la silueta de un canguro. */
function crearSenal(): THREE.Mesh[] {
  const S = SENAL_CANGURO;
  const dibujo = lienzo(
    128,
    128,
    (ctx) => {
      ctx.fillStyle = '#f8c21c';
      ctx.fillRect(0, 0, 128, 128);
      ctx.translate(64, 64);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = '#1c1a18';
      ctx.strokeStyle = '#1c1a18';
      // El cuerpo, la cabeza, las orejas, la cola y las patas, en pleno salto.
      const mancha = (x: number, y: number, a: number, b: number, g: number) => {
        ctx.beginPath();
        ctx.ellipse(x, y, a, b, g, 0, Math.PI * 2);
        ctx.fill();
      };
      mancha(-4, 6, 19, 12, -0.5);
      mancha(13, -9, 11, 7, -0.9);
      mancha(25, -22, 9, 5, 0.1);
      mancha(20, -32, 2.6, 7, -0.2);
      ctx.lineCap = 'round';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-18, 12);
      ctx.quadraticCurveTo(-32, 16, -42, 4);
      ctx.moveTo(-8, 16);
      ctx.lineTo(6, 24);
      ctx.lineTo(-10, 34);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(16, -2);
      ctx.lineTo(24, 4);
      ctx.moveTo(-10, 34);
      ctx.lineTo(-22, 32);
      ctx.stroke();
    },
    false,
  );
  const z = S.z - 0.08;
  const rombo = (r: number, dz: number) => new THREE.PlaneGeometry(r, r).rotateY(Math.PI).rotateZ(Math.PI / 4).translate(S.x, 2.6, z - dz);
  return [
    new THREE.Mesh(rombo(0.98, 0.012), new THREE.MeshStandardMaterial({ map: dibujo, roughness: 0.7 })),
    malla(0x2a2624, new THREE.BoxGeometry(1.08, 1.08, 0.02).rotateZ(Math.PI / 4).translate(S.x, 2.6, z)),
    malla(0x8a8a8c, new THREE.CylinderGeometry(0.05, 0.05, S.alto, 8).translate(S.x, S.alto / 2, S.z)),
  ];
}

/** Las jacarandas en flor, con su alfombra de flores en el suelo, y los eucaliptos, altos y de tronco claro. */
function crearArboles(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'arboles-sidney';
  const azar = crearAzar(1413);
  const m = new THREE.Matrix4();
  const instancias = (g: THREE.BufferGeometry, mat: THREE.Material, sitios: readonly (readonly [number, number])[], colores?: THREE.Color[], sombra = true, suelo = false) => {
    const x = new THREE.InstancedMesh(g, mat, sitios.length);
    sitios.forEach(([a, b], i) => {
      m.makeRotationY(i * 2.3).scale(new THREE.Vector3(1, suelo ? 1 : 0.92 + ((i * 5) % 4) * 0.07, 1)).setPosition(a, 0, b);
      x.setMatrixAt(i, m);
      if (colores) x.setColorAt(i, colores[i % colores.length]!);
    });
    x.castShadow = sombra;
    x.receiveShadow = suelo;
    x.computeBoundingSphere();
    grupo.add(x);
  };
  const nube = (x: number, y: number, z: number, r: number, d = 1) => new THREE.IcosahedronGeometry(r, d).scale(1, 0.66, 1).translate(x, y, z);
  const copa = (g: THREE.BufferGeometry[]) => juntar(g);
  const pinta = mate(0xffffff, { flatShading: true, roughness: 1, emissive: 0x1c1226 });
  instancias(juntar([new THREE.CylinderGeometry(0.24, 0.33, 4.4, 8).translate(0, 2.2, 0), barra([0, 3.6, 0], [1.9, 5.6, 0.6], 0.16), barra([0, 3.4, 0], [-1.7, 5.6, 1], 0.16), barra([0, 3.8, 0], [0.2, 5.8, -1.8], 0.15)]), mate(0x6a5450), JACARANDAS);
  instancias(copa([nube(0, 7, 0, 2.6), nube(2.2, 6, 0.7, 2, 0), nube(-2, 6.1, 1.1, 2.1, 0), nube(0.3, 6, -2.1, 2.1, 0), nube(1, 6.6, 1.9, 1.6, 0)]), pinta, JACARANDAS, [0xa27ae2, 0x8f66d6, 0xb690ea].map((c) => new THREE.Color(c)));
  // Las flores caídas, al pie: pétalos sueltos, más juntos hacia el tronco.
  const petalos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 90; i++) {
    const [a, r] = [azar() * Math.PI * 2, 0.5 + Math.abs(azar() + azar() - 1) * 3.6];
    petalos.push(new THREE.CircleGeometry(entre(azar, 0.07, 0.17), 5).rotateX(-Math.PI / 2).translate(Math.cos(a) * r, 0.045, Math.sin(a) * r));
  }
  instancias(juntar(petalos), encimaDe(mate(0xb08ce8, { emissive: 0x20143a }), 3), JACARANDAS, undefined, false, true);
  instancias(juntar([new THREE.CylinderGeometry(0.26, 0.42, 8.4, 8).translate(0, 4.2, 0), barra([0, 6, 0], [2.2, 9.6, 0.8], 0.18), barra([0, 6.6, 0], [-2, 10.4, -0.6], 0.18), barra([0, 8, 0], [0.4, 11.6, 1.2], 0.18)]), mate(0xe4d4c4), EUCALIPTOS);
  instancias(copa([nube(0.4, 12.4, 1, 2.4), nube(2.6, 10.2, 0.9, 2.1, 0), nube(-2.3, 11, -0.7, 2.3, 0), nube(0, 9.6, -2, 1.7, 0)]), mate(0xffffff, { flatShading: true, roughness: 1 }), EUCALIPTOS, [0x86a888, 0x789c74, 0x94b08a].map((c) => new THREE.Color(c)));
  return grupo;
}

/** El muelle: las losas, el césped de los lados y el pretil de piedra de la orilla, que baja al agua. */
function crearSuelo(losas: THREE.Texture): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'suelo-sidney';
  const B = BORDES_SIDNEY;
  const azar = crearAzar(1414);
  const piso = new THREE.Mesh(enLosas(B.x0, B.x1, B.z0, B.z1, 0), new THREE.MeshStandardMaterial({ map: losas, roughness: 0.9 }));
  const hierba = lienzo(128, 128, (ctx) => {
    ctx.fillStyle = '#93b46c';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = azar() < 0.5 ? 'rgba(108,150,82,0.22)' : 'rgba(176,200,124,0.2)';
      ctx.beginPath();
      ctx.arc(10 + azar() * 108, 10 + azar() * 108, 2 + azar() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const prados = [[18, 124, -262, -202], [18, 124, -196, -120], [-124, -18, -262, -202], [-124, -18, -196, -112], [70, 124, -66, 86], [-124, -126 + 4, -66, 86]] as const;
  const cesped = new THREE.Mesh(mergeGeometries(prados.map(([x0, x1, z0, z1]) => enLosas(x0, x1, z0, z1, 0.02, 14))), encimaDe(new THREE.MeshStandardMaterial({ map: hierba, roughness: 1 }), 2));
  piso.receiveShadow = cesped.receiveShadow = true;
  // El pretil: un murete bajo, justo por fuera de hasta donde se anda, y la pared hasta el agua.
  const muro: THREE.BufferGeometry[] = [];
  const tapa: THREE.BufferGeometry[] = [];
  const g = 1;
  for (const [x0, x1, z0, z1] of [[B.x0 - g, B.x1 + g, B.z0 - g, B.z0], [B.x0 - g, B.x1 + g, B.z1, B.z1 + g], [B.x0 - g, B.x0, B.z0, B.z1], [B.x1, B.x1 + g, B.z0, B.z1]] as const) {
    muro.push(caja(x0, x1, AGUA_SIDNEY - 1.4, 0.72, z0, z1));
    tapa.push(caja(x0 - 0.08, x1 + 0.08, 0.72, 0.9, z0 - 0.08, z1 + 0.08));
  }
  // Del muelle a la ciudad, la explanada.
  const explanada = plano(B.x0, B.x1, ORILLA_SUR - 30, B.z0 - g, -0.06);
  grupo.add(piso, cesped, conSombra(malla(0xd0a48c, ...muro)), conSombra(malla(0xf0d4c0, ...tapa)), malla(0xd8b4a0, explanada, caja(B.x0, B.x1, AGUA_SIDNEY - 1, -0.07, ORILLA_SUR, B.z0 - g)));
  return grupo;
}

/** Las banderolas del paseo: cuerdas de bombillas de jacaranda a jacaranda, por encima de la cabeza. */
function crearGuirnaldas(): THREE.Mesh[] {
  const cuerda: THREE.BufferGeometry[] = [];
  const bombillas: THREE.BufferGeometry[] = [];
  for (const z of [-180, -164, -148, -132, -116, -100]) {
    const n = 22;
    const p = (i: number): [number, number, number] => [-13 + (26 * i) / n, 5.3 - 4 * 1.1 * (i / n) * (1 - i / n), z];
    for (let i = 0; i < n; i++) {
      cuerda.push(barra(p(i), p(i + 1), 0.014));
      const q = p(i + 0.5);
      bombillas.push(new THREE.SphereGeometry(0.1, 6, 5).translate(q[0], q[1] - 0.1, q[2]));
    }
  }
  return [malla(0x5a4a48, ...cuerda), new THREE.Mesh(juntar(bombillas), mate(0xffeab4, { emissive: 0xf0a83c }))];
}

export interface EscenarioSidney {
  grupo: THREE.Group;
  /** `llegada`: el Portal del muelle; `marrakech`: el de la terraza. */
  actualizar(camara: THREE.Vector3, t: number, llegada: FaseApertura, marrakech: FaseApertura): void;
}

/** `seCaen`: los puestos de los salientes que se caen (no se dibujan aquí, decisión 141). */
export function crearSidney(t: Opera, seCaen: ReadonlySet<number>): EscenarioSidney {
  const grupo = new THREE.Group();
  grupo.name = 'sidney';
  // En su sitio del mundo: lejos de todo y con el suelo a 2010 m.
  grupo.position.set(CENTRO_SIDNEY.x, SUELO_SIDNEY, CENTRO_SIDNEY.z);
  // El cielo del atardecer: azul lavanda arriba, rosa dorado en el horizonte; y el sol, sobre la bahía.
  const cielo = crearCielo(0x7c90d8, 0xffc4a4);
  cielo.add(crearSolSidney());
  const ciudad = crearCiudad({ semilla: 8140, cuantos: 230, colores: [0xf0dcc8, 0xd8c8c4, 0xb8c4d4, 0xe8c8a8, 0xc8b4b0, 0xf4e8dc], plantas: [9, 34], extension: 930, libre: libreCiudadSidney });
  const orilla = crearCiudad({ semilla: 8141, cuantos: 170, colores: [0xf4e4d0, 0xe8c4a8, 0xd8a890, 0xf8f0e4, 0xd4c8c0], plantas: [3, 9], extension: 930, libre: libreOrillaNorte, tejado: 'tejas' });
  const losas = texturaLosas();
  const vistas = crearVistasSidney();
  // Lo del muelle que no se mueve y es de un color liso, en una sola llamada.
  const muelle = conSombra(fundir([...crearFaro(), ...crearFurgoneta(), ...crearSocorristas()]));
  muelle.name = 'muelle-sidney';
  // El Portal de llegada: el de Madrid, girado media vuelta y bajado al suelo; con la segunda tanda de marcas y la de Sídney encendida.
  const llegada = crearPortal(10);
  const giro = new THREE.Group();
  giro.position.set(PORTAL_LLEGADA_SIDNEY.x, 0, PORTAL_LLEGADA_SIDNEY.z);
  giro.rotation.y = Math.PI;
  llegada.grupo.position.set(-PORTAL.x, -TORRES.alto, -PORTAL.z);
  giro.add(llegada.grupo);
  // El Portal hacia Marrakech, en la terraza: con Sídney encendida.
  const marrakech = crearPortal(10);
  marrakech.grupo.position.set(PORTAL_MARRAKECH.x - PORTAL.x, ALTOS_OPERA[3] - TORRES.alto, PORTAL_MARRAKECH.z - PORTAL.z);
  grupo.add(cielo, crearSuelo(losas), crearOpera(), crearSalientes(t, seCaen), crearArriba(losas), muelle, ...crearSenal(), ...crearGuirnaldas(), crearArboles(), vistas.grupo, ciudad, orilla, giro, marrakech.grupo);
  return {
    grupo,
    actualizar(camara, tiempo, faseLlegada, faseMarrakech) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      vistas.actualizar(tiempo);
      llegada.animar(tiempo, faseLlegada);
      marrakech.animar(tiempo, faseMarrakech);
    },
  };
}
