/*
 * Los MURCIÉLAGOS que se ven: los de la cueva, los de la grieta y los rat
 * penats del Palau (decisión 098). Gabi (3-dic): más finos, con alas de
 * membrana y con orejas. Antes eran una bola con dos alas planas.
 *
 * Ahora, como uno de verdad (diseño propio, de pocos polígonos):
 * - El CUERPO, fino y peludo (más claro por la barriga), la cabeza con el
 *   hocico corto y dos OREJAS grandes de punta (rosadas por dentro), las patas
 *   hacia atrás y, entre ellas y la cola, otra membrana (el uropatagio).
 * - Cada ALA, en dos trozos, como un brazo con su mano:
 *   · el BRAZO (del hombro a la muñeca, con el codo), con la membrana que va
 *     del costado al tobillo;
 *   · la MANO, desde la muñeca: tres dedos largos que abren la membrana hasta
 *     la punta del ala, con el borde FESTONEADO entre dedo y dedo, y el pulgar
 *     con su uña delante.
 *   Los huesos (brazo y dedos) van más oscuros que la membrana.
 * - Al ALETEAR, el brazo sube y baja desde el hombro y la mano va con retraso,
 *   girando sobre el último dedo: al subir el ala se dobla hacia abajo y al
 *   bajar se abre del todo. El cuerpo sube un poco en cada golpe hacia abajo.
 *
 * Los ojos siguen siendo rojos y brillantes: en la oscuridad de la cueva es lo
 * que se ve primero. Todo con instancias: como mucho 7 llamadas de dibujo
 * (cuerpo, brazos y manos de cerca y de lejos, y los ojos) para todos. Dónde está cada uno lo deciden reglas/partida.ts
 * y reglas/ratpenat.ts; esto solo dibuja.
 *
 * NIVELES DE DETALLE (LOD, decisión 106): antes se dibujaban los 56 siempre,
 * con su sombra, aunque estuvieran a cientos de metros (en Londres se pintaban
 * los de la cueva: 110 000 triángulos, la mitad de la pantalla). Ahora, según
 * la calidad gráfica, cerca de la cámara van con todo el detalle; más lejos,
 * uno sencillo (la silueta: el cuerpo con pocas caras, las orejas y las
 * membranas, sin huesos ni ojos); y más lejos aún, no se dibujan. Solo
 * proyectan sombra en Alta (pequeños y lejos de la pared, casi no se nota).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { posicionMurcielago, rumboMurcielago, type Murcielago } from '../reglas/partida.ts';
import { claveAve, desvioHuida, rumboHuida, type Espantadas } from '../reglas/espanto.ts';
import { PERFILES, detalleA, type Perfil } from '../nucleo/calidad.ts';

const PELO = new THREE.Color(0x5e4b40);
const BARRIGA = new THREE.Color(0x86705e);
const HOCICO = new THREE.Color(0x4a3a33);
const MEMBRANA = new THREE.Color(0x46363f);
const HUESO = new THREE.Color(0x221a1f);
const OREJA_DENTRO = new THREE.Color(0x9a6a66);

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * Los puntos del ala izquierda: sale hacia +x desde el hombro, mirando el
 * murciélago a +z, en el plano y = 0. El hombro y el tobillo quedan en el eje
 * del aleteo (x = 0, y = 0): al aletear no se despegan del cuerpo.
 */
export const ALA = {
  hombro: v(0, 0, 0.05),
  codo: v(0.15, 0, 0),
  muneca: v(0.31, 0, 0.11),
  /** La punta del ala. */
  dedo3: v(0.7, 0, 0.08),
  dedo4: v(0.6, 0, -0.16),
  dedo5: v(0.37, 0, -0.22),
  tobillo: v(0, 0, -0.17),
};
/** Dónde va el hombro izquierdo en el cuerpo (el derecho, en espejo). */
export const HOMBRO = v(0.045, 0.02, 0);
/**
 * Más grande que un murciélago de verdad (2,2 m de punta a punta): a 7 m de la
 * cámara y en la oscuridad, a tamaño real (unos 40 cm) no se veía venir.
 */
export const TAMANO = 1.5;
/** Ritmo del aleteo (radianes por segundo: unos 2,5 golpes por segundo). */
const ALETEO = 16;

type Color = (n: THREE.Vector3, p: THREE.Vector3) => THREE.Color;
const liso =
  (c: THREE.Color): Color =>
  () =>
    c.clone();

/** Colorea cada vértice (sin índices, con sus normales) con `color`. */
function pintar(g: THREE.BufferGeometry, color: Color): THREE.BufferGeometry {
  const sin = g.index ? g.toNonIndexed() : g;
  sin.computeVertexNormals();
  const pos = sin.attributes.position!;
  const nor = sin.attributes.normal!;
  const colores = new Float32Array(pos.count * 3);
  const n = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const c = color(n.fromBufferAttribute(nor, i), p.fromBufferAttribute(pos, i));
    colores.set([c.r, c.g, c.b], i * 3);
  }
  sin.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  sin.deleteAttribute('uv');
  return sin;
}

function bola(r: number, escala: [number, number, number], x: number, y: number, z: number, color: Color, lados = 8): THREE.BufferGeometry {
  return pintar(new THREE.SphereGeometry(r, lados, Math.max(5, Math.round(lados * 0.7))).scale(...escala).translate(x, y, z), color);
}

/** Un hueso (o una pata): un tubo fino que se afina de `a` a `b`. */
function hueso(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, color: Color = liso(HUESO)): THREE.BufferGeometry {
  const largo = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(rb, ra, largo, 4, 1).translate(0, largo / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize()));
  return pintar(g.translate(a.x, a.y, a.z), color);
}

/** Una membrana plana (en el plano y = 0) por los puntos (x, z) dados en orden. */
function membrana(puntos: [number, number][], color: Color = liso(MEMBRANA)): THREE.BufferGeometry {
  const forma = new THREE.Shape(puntos.map(([x, z]) => new THREE.Vector2(x, z)));
  // rotateX(90°) lleva el plano de la forma (x, y) al suelo: (x, y, 0) → (x, 0, y).
  return pintar(new THREE.ShapeGeometry(forma).rotateX(Math.PI / 2), color);
}

/** El pelo: más claro por la barriga. */
const pelo: Color = (n) => (n.y < -0.3 ? PELO.clone().lerp(BARRIGA, Math.min((-n.y - 0.3) / 0.4, 1)) : PELO.clone());

/** Con todo el detalle (cerca de la cámara) o sencillo (lejos: decisión 106). */
export type Detalle = 'cerca' | 'lejos';

/**
 * El cuerpo, mirando a +z (el centro en el origen): el tronco, la cabeza, el hocico, las orejas, las patas
 * y el uropatagio. `lejos`: con menos caras y sin la nariz, las patas ni la cola (de lejos no se ven).
 */
export function geometriaCuerpo(detalle: Detalle = 'cerca'): THREE.BufferGeometry {
  const lejos = detalle === 'lejos';
  const oreja = (lado: number) =>
    pintar(
      new THREE.ConeGeometry(0.03, 0.11, lejos ? 3 : 6)
        .scale(1, 1, 0.45) // aplastada: abierta hacia delante
        .rotateX(-0.3) // echada hacia atrás
        .rotateZ(-lado * 0.38) // y hacia fuera
        .translate(lado * 0.036, 0.115, 0.15),
      (n) => (n.z > 0.35 ? OREJA_DENTRO.clone() : PELO.clone()),
    );
  const pata = (lado: number) => hueso(v(lado * 0.03, -0.025, -0.08), v(lado * 0.045, -0.005, -0.14), 0.013, 0.008);
  if (lejos) {
    return mergeGeometries([
      bola(0.1, [0.72, 0.68, 1.45], 0, 0, -0.01, pelo, 5),
      bola(0.07, [1.05, 0.85, 1], 0, 0.01, 0.08, pelo, 4),
      bola(0.06, [1, 0.92, 1.05], 0, 0.025, 0.16, pelo, 4),
      oreja(-1),
      oreja(1),
    ]);
  }
  return mergeGeometries([
    bola(0.1, [0.72, 0.68, 1.45], 0, 0, -0.01, pelo, 10), // el tronco, fino y largo
    bola(0.07, [1.05, 0.85, 1], 0, 0.01, 0.08, pelo), // los hombros y el pecho
    bola(0.06, [1, 0.92, 1.05], 0, 0.025, 0.16, pelo), // la cabeza
    bola(0.032, [0.9, 0.75, 1.15], 0, 0.012, 0.21, liso(HOCICO), 6), // el hocico
    bola(0.011, [1.3, 0.8, 0.8], 0, 0.02, 0.243, liso(HUESO), 5), // la nariz
    oreja(-1),
    oreja(1),
    pata(-1),
    pata(1),
    hueso(v(0, -0.01, -0.12), v(0, -0.005, -0.24), 0.008, 0.004), // la cola
    // El uropatagio: la membrana de las patas a la punta de la cola.
    membrana([
      [0.045, -0.12],
      [0.05, -0.155],
      [0.02, -0.215],
      [0, -0.25],
      [-0.02, -0.215],
      [-0.05, -0.155],
      [-0.045, -0.12],
    ]),
  ]);
}

/** El brazo del ala izquierda (desde el hombro): la membrana del costado al tobillo y los huesos del brazo y el antebrazo (`lejos`: solo la membrana). */
export function geometriaBrazo(detalle: Detalle = 'cerca'): THREE.BufferGeometry {
  const { hombro, codo, muneca, dedo5, tobillo } = ALA;
  const piel = membrana([
    [hombro.x, hombro.z],
    [muneca.x, muneca.z],
    [dedo5.x, dedo5.z],
    [0.18, -0.15], // el festón entre el último dedo y el tobillo
    [tobillo.x, tobillo.z],
  ]);
  if (detalle === 'lejos') return piel;
  return mergeGeometries([
    piel,
    hueso(hombro, codo, 0.016, 0.012), // el húmero
    hueso(codo, muneca, 0.012, 0.009), // el antebrazo
  ]);
}

/** La mano del ala izquierda (en el mismo marco que el brazo): los dedos, la membrana festoneada y el pulgar (`lejos`: solo la membrana). */
export function geometriaMano(detalle: Detalle = 'cerca'): THREE.BufferGeometry {
  const { muneca, dedo3, dedo4, dedo5 } = ALA;
  const piel = membrana([
    [muneca.x, muneca.z],
    [dedo3.x, dedo3.z],
    [0.59, -0.02], // festón
    [dedo4.x, dedo4.z],
    [0.47, -0.13], // festón
    [dedo5.x, dedo5.z],
  ]);
  if (detalle === 'lejos') return piel;
  return mergeGeometries([
    piel,
    hueso(muneca, v(0.6, 0, 0.09), 0.008, 0.004), // el segundo dedo, por el borde de delante
    hueso(muneca, dedo3, 0.008, 0.004),
    hueso(muneca, dedo4, 0.008, 0.004),
    hueso(muneca, dedo5, 0.008, 0.004),
    hueso(muneca, v(0.32, 0.012, 0.16), 0.01, 0.003), // el pulgar con su uña
  ]);
}

/** El eje de la mano: gira sobre la línea de la muñeca a la punta del último dedo (así no se despega del brazo). */
const EJE_MANO = ALA.dedo5.clone().sub(ALA.muneca).normalize();
const ESPEJO = new THREE.Matrix4().makeScale(-1, 1, 1);
const HACIA_HOMBRO = new THREE.Matrix4().makeTranslation(HOMBRO.x, HOMBRO.y, HOMBRO.z);
const A_MUNECA = new THREE.Matrix4().makeTranslation(ALA.muneca.x, ALA.muneca.y, ALA.muneca.z);
const DESDE_MUNECA = new THREE.Matrix4().makeTranslation(-ALA.muneca.x, -ALA.muneca.y, -ALA.muneca.z);
const giroTmp = new THREE.Matrix4();

/** Cuánto sube el brazo desde el hombro y cuánto se dobla la mano en el momento `fase` del aleteo (radianes). */
export function posturaAla(fase: number): { brazo: number; mano: number } {
  return {
    // Un poco hacia arriba de media (en uve) y ±0,75 rad.
    brazo: 0.15 + 0.75 * Math.sin(fase),
    // Con retraso: al subir (cos > 0) la punta se queda abajo; al bajar, abierta.
    mano: 0.55 * Math.cos(fase),
  };
}

/**
 * Las matrices del brazo y de la mano de un ala (`lado` 1, la izquierda, +x;
 * -1, la derecha) a partir de la del cuerpo, `base`, en el momento `fase`.
 */
export function matricesAla(base: THREE.Matrix4, fase: number, lado: 1 | -1, brazo: THREE.Matrix4, mano: THREE.Matrix4): void {
  const p = posturaAla(fase);
  brazo.copy(base);
  if (lado < 0) brazo.multiply(ESPEJO);
  brazo.multiply(HACIA_HOMBRO).multiply(giroTmp.makeRotationZ(p.brazo));
  mano.copy(brazo).multiply(A_MUNECA).multiply(giroTmp.makeRotationAxis(EJE_MANO, p.mano)).multiply(DESDE_MUNECA);
}

/** Dónde van los ojos en el cuerpo (el izquierdo; el derecho, con x cambiada). */
const OJO = v(0.03, 0.04, 0.21);

export function crearMurcielagos(murcielagos: Murcielago[]) {
  const n = murcielagos.length;
  // Un brillo muy flojo: en la oscuridad de la cueva se adivina la silueta (y los ojos, rojos).
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x150f13 });
  /** Las piezas de un nivel de detalle: cuerpos, brazos y manos (con sitio para todos; se dibujan `count`). */
  const nivel = (detalle: Detalle) => ({
    cuerpos: new THREE.InstancedMesh(geometriaCuerpo(detalle), material, n),
    brazos: new THREE.InstancedMesh(geometriaBrazo(detalle), material, n * 2),
    manos: new THREE.InstancedMesh(geometriaMano(detalle), material, n * 2),
  });
  const cerca = nivel('cerca');
  const lejos = nivel('lejos');
  // Los ojos, solo de cerca (de lejos serían un píxel).
  const ojos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3b30 }), n * 2);
  const proyectan = [...Object.values(cerca), ...Object.values(lejos)];
  const partes = [...proyectan, ojos];
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.count = 0;
  }
  const grupo = new THREE.Group();
  grupo.name = 'murcielagos';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const brazo = new THREE.Matrix4();
  const mano = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const ojo = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const ejeY = v(0, 1, 0);
  const pos = new THREE.Vector3();
  const tamano = v(TAMANO, TAMANO, TAMANO);
  let perfil: Perfil = PERFILES.alta;

  /** Cuántos se ven de cada nivel (para las pruebas y el panel). */
  const vistos = { cerca: 0, lejos: 0 };

  return {
    grupo,
    vistos,
    /** La calidad gráfica (decisión 106): hasta dónde se ven, con cuánto detalle y si dan sombra. */
    calidad(p: Perfil) {
      perfil = p;
      for (const m of proyectan) m.castShadow = p.sombrasPequenas;
    },
    /** `camara`: desde dónde se mira (los lejanos, sencillos o sin dibujar). `espantadas`: los que huyen del lobo (decisión 118). */
    actualizar(tiempo: number, camara: THREE.Vector3Like, espantadas?: Espantadas) {
      let kc = 0;
      let kl = 0;
      for (const [n, m] of murcielagos.entries()) {
        const p = { ...posicionMurcielago(m, tiempo) };
        const clave = claveAve('murcielago', n);
        const huye = desvioHuida(espantadas, clave, tiempo);
        if (huye) {
          p.x += huye.x;
          p.y += huye.y;
          p.z += huye.z;
        }
        const detalle = detalleA(Math.hypot(p.x - camara.x, p.y - camara.y, p.z - camara.z), perfil);
        if (detalle === 'nada') continue;
        const piezas = detalle === 'cerca' ? cerca : lejos;
        const i = detalle === 'cerca' ? kc++ : kl++;
        const fase = tiempo * ALETEO + m.fase;
        // Mira hacia donde vuela (la tangente de su vuelta o, en línea recta,
        // hacia donde va) y sube un poco en cada golpe de ala hacia abajo.
        giro.setFromAxisAngle(ejeY, rumboHuida(espantadas, clave, tiempo) ?? rumboMurcielago(m, tiempo));
        base.compose(pos.set(p.x, p.y - 0.05 * TAMANO * Math.cos(fase), p.z), giro, tamano);
        piezas.cuerpos.setMatrixAt(i, base);
        for (const lado of [1, -1] as const) {
          const j = i * 2 + (lado > 0 ? 0 : 1);
          matricesAla(base, fase, lado, brazo, mano);
          piezas.brazos.setMatrixAt(j, brazo);
          piezas.manos.setMatrixAt(j, mano);
          if (detalle === 'cerca') ojos.setMatrixAt(j, tmp.multiplyMatrices(base, ojo.makeTranslation(lado * OJO.x, OJO.y, OJO.z)));
        }
      }
      cerca.cuerpos.count = kc;
      cerca.brazos.count = cerca.manos.count = ojos.count = kc * 2;
      lejos.cuerpos.count = kl;
      lejos.brazos.count = lejos.manos.count = kl * 2;
      vistos.cerca = kc;
      vistos.lejos = kl;
      // Ninguno cerca: el grupo, fuera (ni llamadas de dibujo ni sombras).
      grupo.visible = kc + kl > 0;
      for (const m of partes) if (m.count > 0) m.instanceMatrix.needsUpdate = true;
    },
  };
}
