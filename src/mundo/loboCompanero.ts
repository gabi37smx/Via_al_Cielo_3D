/*
 * El LOBO COMPAÑERO que se ve (decisiones 094 y 096; diseño propio). Gabi:
 * «hazlo un poco más realista, es demasiado cuadrado». Ahora con formas
 * redondeadas de pocos polígonos: el tronco (una cápsula), el pecho y la grupa
 * más anchos, el cuello, la cabeza con el hocico que se afina, las orejas de
 * punta, la cola peluda (más gorda en el medio) y las patas de lobo, en tres trozos
 * y la zarpa (decisión 116: más abajo). El pelo, por colores en cada
 * vértice: más oscuro por el lomo, gris por los lados y claro por la barriga,
 * el hocico y la punta de la cola. Ojos ámbar y, al cuello, un collar y un
 * pañuelo con las barras de la senyera (como el paracaídas: decisión 091).
 *
 * Y se mueve SUAVE: gira poco a poco hacia donde va, la zancada sigue a la
 * velocidad (sin cambios de golpe), al trote las patas en diagonal (cada una se
 * levanta al ir hacia delante), sentado, oliendo (cabeza baja, cola contenta) y saltando
 * (agachado al salir, estirado en el aire). Lo que hace sale de
 * bots/companero.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Companero } from '../bots/companero.ts';
import { crearHueso } from './hueso.ts';
import { prendaLobo } from './prendasLobo.ts';
import { PATA_DELANTERA, PATA_TRASERA, pataAndando } from './patasLobo.ts';

const LOMO = new THREE.Color(0x4c4f56);
const GRIS = new THREE.Color(0x8b8e95);
const CLARO = new THREE.Color(0xe2dccf);
const NEGRO = 0x151517;
const AMBAR = 0xe3a21a;
const AMARILLO = new THREE.Color(0xf2c400);
const ROJO = new THREE.Color(0xc8102e);

type Pelo = (n: THREE.Vector3, p: THREE.Vector3) => THREE.Color;

/** El pelo de siempre: oscuro por arriba, gris por los lados y claro por debajo (según hacia dónde mira cada cara). */
const peloLobo: Pelo = (n) => {
  if (n.y > 0.2) return GRIS.clone().lerp(LOMO, Math.min((n.y - 0.2) / 0.6, 1));
  if (n.y < -0.25) return GRIS.clone().lerp(CLARO, Math.min((-n.y - 0.25) / 0.5, 1));
  return GRIS.clone();
};
const liso =
  (c: number): Pelo =>
  () =>
    new THREE.Color(c);

/** Colorea cada vértice (sin índices, con sus normales) con `pelo`. */
function pintar(g: THREE.BufferGeometry, pelo: Pelo): THREE.BufferGeometry {
  const sin = g.index ? g.toNonIndexed() : g;
  sin.computeVertexNormals();
  const pos = sin.attributes.position!;
  const nor = sin.attributes.normal!;
  const colores = new Float32Array(pos.count * 3);
  const n = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    n.fromBufferAttribute(nor, i);
    p.fromBufferAttribute(pos, i);
    const c = pelo(n, p);
    colores.set([c.r, c.g, c.b], i * 3);
  }
  sin.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  sin.deleteAttribute('uv');
  return sin;
}

/** Una bola (deformada con `escala`) en (x, y, z). */
function bola(r: number, escala: [number, number, number], x: number, y: number, z: number, pelo: Pelo = peloLobo, lados = 10): THREE.BufferGeometry {
  return pintar(new THREE.SphereGeometry(r, lados, Math.max(6, Math.round(lados * 0.7))).scale(...escala).translate(x, y, z), pelo);
}

/** Un tubo que se afina, de `a` (radio ra) a `b` (radio rb). */
function tubo(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, pelo: Pelo = peloLobo, lados = 8): THREE.BufferGeometry {
  const largo = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(rb, ra, largo, lados, 1);
  g.translate(0, largo / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
  return pintar(g.translate(a.x, a.y, a.z), pelo);
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** El tronco (mirando a +z; los pies en y = 0): la cápsula, el pecho, la grupa, el cuello y el collar de la senyera. */
function tronco(): THREE.BufferGeometry {
  const capsula = pintar(new THREE.CapsuleGeometry(0.17, 0.62, 4, 10).rotateX(Math.PI / 2).scale(0.9, 1.05, 1).translate(0, 0.64, -0.04), peloLobo);
  // El collar: un aro con las nueve barras (amarilla, roja, amarilla…), según el ángulo.
  const collar = pintar(new THREE.TorusGeometry(0.115, 0.028, 6, 18).rotateX(Math.PI / 2 - 0.9).translate(0, 0.79, 0.43), (_n, p) => {
    const a = Math.atan2(p.x, p.y - 0.79);
    return Math.floor(((a + Math.PI) / (2 * Math.PI)) * 9) % 2 === 0 ? AMARILLO : ROJO;
  });
  return mergeGeometries([
    capsula,
    bola(0.22, [0.95, 1.05, 1], 0, 0.66, 0.3), // el pecho
    bola(0.19, [0.95, 1, 1], 0, 0.64, -0.38), // la grupa
    tubo(v(0, 0.68, 0.32), v(0, 0.86, 0.5), 0.15, 0.11), // el cuello
    bola(0.13, [1.1, 0.9, 1], 0, 0.62, 0.44, () => CLARO.clone(), 8), // el pecho claro
    collar,
  ]);
}

/** La cabeza, desde la nuca (el origen), mirando a +z: el cráneo, el hocico que se afina, la nariz, los ojos y las orejas. */
export function cabeza(): THREE.BufferGeometry {
  const ojo = (x: number) => bola(0.022, [1, 0.8, 0.6], x, 0.075, 0.13, liso(AMBAR), 6);
  const pupila = (x: number) => bola(0.011, [1, 1, 0.5], x, 0.075, 0.143, liso(NEGRO), 5);
  const oreja = (x: number) => pintar(new THREE.ConeGeometry(0.055, 0.15, 5).rotateZ(-x * 1.6).translate(x, 0.17, -0.01), (n) => (n.z > 0.3 ? new THREE.Color(0x6a6d74) : LOMO.clone()));
  return mergeGeometries([
    bola(0.13, [1, 0.88, 1.12], 0, 0.04, 0.03),
    bola(0.1, [1.15, 0.75, 0.9], 0, -0.02, 0.06, () => CLARO.clone(), 8), // las mejillas
    tubo(v(0, 0.0, 0.1), v(0, -0.015, 0.31), 0.075, 0.035, (n) => (n.y > 0.4 ? GRIS.clone() : CLARO.clone())),
    bola(0.028, [1.1, 0.85, 0.9], 0, 0.0, 0.31, liso(NEGRO), 6), // la nariz
    ojo(-0.06),
    ojo(0.06),
    pupila(-0.06),
    pupila(0.06),
    oreja(-0.07),
    oreja(0.07),
  ]);
}

/** El pañuelo de la senyera, colgando del collar (un triángulo con las barras). */
function panuelo(): THREE.Mesh {
  const lienzo = document.createElement('canvas');
  lienzo.width = 64;
  lienzo.height = 64;
  const ctx = lienzo.getContext('2d')!;
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f2c400' : '#c8102e';
    ctx.fillRect((i * 64) / 9, 0, 64 / 9 + 1, 64);
  }
  const forma = new THREE.Shape();
  forma.moveTo(-0.11, 0);
  forma.lineTo(0.11, 0);
  forma.lineTo(0, -0.16);
  forma.closePath();
  const g = new THREE.ShapeGeometry(forma);
  const pos = g.attributes.position!;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) uv.set([(pos.getX(i) + 0.11) / 0.22, (pos.getY(i) + 0.16) / 0.16], i * 2);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: textura, side: THREE.DoubleSide, roughness: 0.8 }));
  m.position.set(0, 0.77, 0.5);
  m.rotation.x = -0.35;
  return m;
}

/** La cola, desde su raíz (el origen), hacia atrás: peluda (más gorda en el medio) y con la punta clara. */
function cola(): THREE.BufferGeometry {
  const perfil = [v(0.035, 0, 0), v(0.07, 0.12, 0), v(0.085, 0.27, 0), v(0.07, 0.4, 0), v(0.035, 0.5, 0), v(0.0, 0.55, 0)].map((p) => new THREE.Vector2(p.x, p.y));
  const g = new THREE.LatheGeometry(perfil, 8).rotateX(-Math.PI / 2);
  return pintar(g, (n, p) => (p.z < -0.42 ? CLARO.clone() : peloLobo(n, p)));
}

/*
 * LAS PATAS, como las de un lobo (decisión 116; Gabi: «se mueven como las de
 * persona, no tienen rodillas»). Tres trozos y la zarpa, y no se doblan como
 * una pierna:
 * - Las de ATRÁS: el muslo baja hacia DELANTE hasta la rodilla; la tibia,
 *   hacia atrás hasta el corvejón (el «talón», alto y que apunta atrás); y de
 *   ahí el metatarso, largo y casi recto, hasta la zarpa: pisa de puntillas.
 * - Las de DELANTE: el brazo baja hacia atrás hasta el codo (pegado al
 *   pecho); el antebrazo, recto; y la cuartilla, algo inclinada, hasta la zarpa.
 *   Al levantarla, la muñeca se dobla hacia atrás y la zarpa queda colgando.
 */
type Trozo = { largo: number; forma: () => THREE.BufferGeometry };
const OSCURO = new THREE.Color(0x3a3b40);
const [MUSLO, TIBIA, METATARSO] = PATA_TRASERA.largos;
const [BRAZO, ANTEBRAZO, CUARTILLA] = PATA_DELANTERA.largos;
const TRASERA: readonly Trozo[] = [
  { largo: MUSLO, forma: () => mergeGeometries([bola(0.1, [0.75, 1.3, 1.15], 0, -0.06, 0), tubo(v(0, 0, 0), v(0, -MUSLO, 0), 0.075, 0.048)]) },
  { largo: TIBIA, forma: () => mergeGeometries([bola(0.05, [0.8, 1.5, 1], 0, -0.05, -0.008), tubo(v(0, 0, 0), v(0, -TIBIA, 0), 0.046, 0.03)]) },
  { largo: METATARSO, forma: () => mergeGeometries([bola(0.033, [1, 1, 1.1], 0, 0, 0, peloLobo, 7), tubo(v(0, 0, 0), v(0, -METATARSO, 0), 0.028, 0.025)]) },
];
const DELANTERA: readonly Trozo[] = [
  { largo: BRAZO, forma: () => mergeGeometries([bola(0.08, [0.8, 1.25, 1.1], 0, -0.035, 0), tubo(v(0, 0, 0), v(0, -BRAZO, 0), 0.062, 0.045)]) },
  { largo: ANTEBRAZO, forma: () => mergeGeometries([bola(0.044, [1, 1, 1.05], 0, 0, 0, peloLobo, 7), tubo(v(0, 0, 0), v(0, -ANTEBRAZO, 0), 0.042, 0.03)]) },
  { largo: CUARTILLA, forma: () => mergeGeometries([bola(0.031, [1, 1, 1], 0, 0, 0, peloLobo, 7), tubo(v(0, 0, 0), v(0, -CUARTILLA, 0), 0.029, 0.027)]) },
];
/** La zarpa (desde el final de la pata): ovalada, con los dedos oscuros por debajo. */
function zarpa(): THREE.BufferGeometry {
  return bola(0.045, [1, 0.55, 1.35], 0, -0.005, 0.022, (n) => (n.y > 0.3 ? GRIS.clone() : OSCURO.clone()), 7);
}
/** Sentado (con el cuerpo inclinado CUERPO_SENTADO): las de atrás plegadas sobre los corvejones, las de delante rectas. */
const SENTADO = { trasera: [-0.9, 2.02, -2.22], delantera: [0.85, -0.65, -0.05] } as const;
const CUERPO_SENTADO = -0.4;
/** En el aire, saltando: las de delante estiradas hacia delante y las de atrás hacia atrás. */
const EN_EL_AIRE = { trasera: [0.6, 0.5, -0.3], delantera: [-0.7, -0.2, 0.6] } as const;

/** Dónde va cada cosa (marco del lobo, pies en y = 0). */
const NUCA = { y: 0.88, z: 0.52 };
const RAIZ_COLA = { y: 0.72, z: -0.52 };
const PATAS = [
  { x: -0.1, y: 0.5, z: 0.32, delante: true, lado: -1 },
  { x: 0.1, y: 0.5, z: 0.32, delante: true, lado: 1 },
  { x: -0.11, y: 0.5, z: -0.38, delante: false, lado: -1 },
  { x: 0.11, y: 0.5, z: -0.38, delante: false, lado: 1 },
];

export interface LoboVista {
  grupo: THREE.Group;
  pintar(c: Companero, alfa: number, dt: number): void;
  /** Aúlla (decisión 118): alza el morro un rato. */
  aullar(): void;
  /** Come el hueso (decisión 137): lo tiene en la boca `s` segundos, royéndolo. */
  comer(s: number): void;
  /** Lo suyo de la tienda (decisión 138: su id; sin nada, el pañuelo de la senyera de siempre). */
  vestir(id: string | undefined): void;
}

/** El ángulo `a` acercado a `b` por el camino corto, como mucho la fracción `f`. */
function acercarAngulo(a: number, b: number, f: number): number {
  let d = (b - a) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return a + d * f;
}

export function crearLoboVista(): LoboVista {
  const grupo = new THREE.Group();
  grupo.name = 'lobo-companero';
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const malla = (g: THREE.BufferGeometry, padre: THREE.Object3D) => {
    const m = new THREE.Mesh(g, material);
    m.castShadow = true;
    padre.add(m);
    return m;
  };
  // El cuerpo gira (sentado, saltando) alrededor de las caderas.
  const cuerpo = new THREE.Group();
  cuerpo.position.set(0, 0.5, -0.38);
  grupo.add(cuerpo);
  const dentro = new THREE.Group();
  dentro.position.set(0, -0.5, 0.38);
  cuerpo.add(dentro);
  malla(tronco(), dentro);
  const deSerie = panuelo();
  dentro.add(deSerie);
  const nuca = new THREE.Group();
  nuca.position.set(0, NUCA.y, NUCA.z);
  dentro.add(nuca);
  malla(cabeza(), nuca);
  const hueso = crearHueso();
  hueso.position.set(0, -0.045, 0.27);
  hueso.visible = false;
  nuca.add(hueso);
  const rabo = new THREE.Group();
  rabo.position.set(0, RAIZ_COLA.y, RAIZ_COLA.z);
  dentro.add(rabo);
  malla(cola(), rabo);
  const patas = PATAS.map((p) => {
    // Cada articulación es un grupo hijo de la anterior, al final del trozo de arriba.
    const juntas: THREE.Group[] = [];
    let padre: THREE.Object3D = dentro;
    let y = 0;
    for (const trozo of p.delante ? DELANTERA : TRASERA) {
      const j = new THREE.Group();
      if (padre === dentro) j.position.set(p.x, p.y, p.z);
      else j.position.set(0, y, 0);
      padre.add(j);
      malla(trozo.forma(), j);
      juntas.push(j);
      padre = j;
      y = -trozo.largo;
    }
    const pie = new THREE.Group();
    pie.position.set(0, y, 0);
    padre.add(pie);
    malla(zarpa(), pie);
    return { juntas, pie };
  });

  let rumbo: number | null = null;
  let rapidez = 0;
  let fase = 0;
  let sentado = 0;
  let oliendo = 0;
  let alegria = 0;
  let inclinado = 0;
  /** Lo que le queda aullando (s) y lo alzado que tiene el morro (0-1). */
  let aullido = 0;
  let morro = 0;
  let prenda: ReturnType<typeof prendaLobo> = null;
  let vestido: string | undefined;
  /** Lo que le queda comiendo (s). */
  let comiendo = 0;
  return {
    grupo,
    aullar() {
      aullido = 1.9; // lo que dura el aullido que suena (2,2 s), sin la cola
    },
    vestir(id) {
      if (id === vestido) return;
      vestido = id;
      if (prenda) {
        prenda.malla.removeFromParent();
        prenda.malla.geometry.dispose();
        (prenda.malla.material as THREE.Material).dispose();
      }
      prenda = prendaLobo(id);
      if (prenda) (prenda.donde === 'cabeza' ? nuca : dentro).add(prenda.malla);
      deSerie.visible = prenda?.donde !== 'cuello';
    },
    comer(s) {
      comiendo = s;
    },
    pintar(c, alfa, dt) {
      const e = c.cuerpo;
      const x = c.antes.x + (e.x - c.antes.x) * alfa;
      const y = c.antes.y + (e.y - c.antes.y) * alfa;
      const z = c.antes.z + (e.z - c.antes.z) * alfa;
      const poco = (actual: number, quiere: number, rapido = 6) => actual + (quiere - actual) * Math.min(dt * rapido, 1);
      // La velocidad y el giro, suaves: sin cambios de golpe.
      const ahora = Math.min(Math.hypot(e.x - c.antes.x, e.z - c.antes.z) * 60, 14);
      rapidez = poco(rapidez, ahora, 8);
      rumbo = rumbo === null ? e.orientacion : acercarAngulo(rumbo, e.orientacion, Math.min(dt * 9, 1));
      sentado = poco(sentado, c.estado === 'sentado' ? 1 : 0, 4);
      oliendo = poco(oliendo, c.estado === 'olfatea' ? 1 : 0, 5);
      alegria += dt * (c.estado === 'olfatea' ? 13 : 3 + rapidez);
      const saltando = c.estado === 'salta' && c.salto ? c.salto.t / c.salto.dura : -1;
      // En el salto: agachado al salir (hacia arriba el morro) y hacia abajo al caer.
      inclinado = poco(inclinado, saltando >= 0 ? (saltando < 0.5 ? -0.3 : 0.25) : 0, 10);
      const enSalto = saltando >= 0 ? Math.sin(Math.PI * saltando) : 0;

      // El paso va con la velocidad (corriendo, más rápido, hasta un tope) y la zancada crece hasta que va al trote.
      fase += Math.min(rapidez * 5, 26) * dt;
      const zancada = Math.min(rapidez / 5, 1) * 0.6;
      const andando = Math.min(rapidez / 1.5, 1) * (1 - sentado);
      // Al trote el cuerpo sube y baja dos veces por paso (una por cada pareja de patas).
      const subida = (1 - Math.cos(fase * 2)) * 0.012 * andando;
      grupo.position.set(x, y - 0.27 * sentado + subida, z);
      grupo.rotation.y = rumbo;
      cuerpo.rotation.x = CUERPO_SENTADO * sentado + inclinado;
      patas.forEach(({ juntas, pie }, i) => {
        const p = PATAS[i]!;
        const lado = p.delante ? 'delantera' : 'trasera';
        // Al trote, en diagonal: delantera izquierda con trasera derecha, y al revés (media vuelta después).
        const diagonal = (p.delante ? 1 : -1) * p.lado;
        const u = fase / (2 * Math.PI) + (diagonal > 0 ? 0 : 0.5);
        // Dónde va la zarpa (apoyada empujando o en el aire avanzando) y cómo se dobla la pata para llegar (patasLobo.ts).
        const a: number[] = pataAndando(p.delante ? PATA_DELANTERA : PATA_TRASERA, u, 0.36 * andando, 0.09 * andando, subida);
        const t = u - Math.floor(u);
        const levanta = t < 0.5 ? 0 : Math.sin(Math.PI * (t - 0.5) * 2) * andando;
        // Sentado y saltando: hacia esas posturas, poco a poco.
        for (let k = 0; k < 3; k++) {
          a[k] = a[k]! + (SENTADO[lado][k]! - a[k]!) * sentado;
          if (saltando >= 0) a[k] = a[k]! + (EN_EL_AIRE[lado][k]! - a[k]!) * enSalto;
        }
        juntas.forEach((j, k) => (j.rotation.x = a[k]!));
        // La zarpa, plana en el suelo (contra lo que se ha girado todo lo de arriba); levantada, cuelga un poco.
        pie.rotation.x = -(cuerpo.rotation.x + a[0]! + a[1]! + a[2]!) * (1 - 0.5 * levanta);
      });
      // La cabeza: baja oliendo y algo arriba sentado; un leve vaivén al trote.
      aullido = Math.max(aullido - dt, 0);
      morro = poco(morro, aullido > 0 ? 1 : 0, 7);
      nuca.rotation.x = (0.6 * oliendo + 0.4 * sentado - 0.1 + Math.sin(fase * 2) * 0.05 * zancada) * (1 - morro) - 0.85 * morro;
      // Comiendo: roe el hueso con sacudidas cortas, ladeando la cabeza.
      comiendo = Math.max(comiendo - dt, 0);
      hueso.visible = comiendo > 0;
      nuca.rotation.z = comiendo > 0 ? Math.sin(comiendo * 7) * 0.22 : 0;
      if (comiendo > 0) nuca.rotation.x += Math.sin(comiendo * 19) * 0.07;
      // La cola: caída paseando, más alta oliendo (contento), en el suelo sentado; se mueve de lado.
      rabo.rotation.x = -0.75 + 0.55 * sentado + 0.65 * oliendo - 0.15 * zancada;
      rabo.rotation.y = Math.sin(alegria) * (0.12 + 0.45 * oliendo);
    },
  };
}
