/*
 * El escalador y la escaladora (idea I5), de Kenney Mini Characters (CC0),
 * con brazos, piernas y sus propias animaciones (ver CREDITOS.md):
 * - escalador: el «trabajador», con casco de obra;
 * - escaladora: `character-female-f`, la única con pelo largo, con la ropa
 *   cambiada a rosa (jugador/paleta.ts). Los dos tienen el mismo esqueleto
 *   y las mismas animaciones, así que todo lo demás sirve igual.
 *
 * La animación la decide la POSTURA (quieto, corriendo, subiendo, cayendo,
 * doble salto), no las teclas: así servirá igual para el jugador, los
 * rivales de la red y los del ordenador. Por encima del modelo se añaden la
 * voltereta del doble salto y el aplastamiento al aterrizar.
 *
 * Kenney no trae animación de colgarse ni de trepar (idea I3): se hacen con
 * sus propias animaciones (`fall`, `crouch`) y levantando los brazos a mano,
 * girando los huesos `arm-left` y `arm-right` después de la animación.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as clonarConEsqueleto } from 'three/addons/utils/SkeletonUtils.js';
import { CONFIG } from '../config.ts';
import type { Aspecto } from '../red/protocolo.ts';
import type { Postura } from './control.ts';
import { ROPA_ESCALADORA, casillaDe, recolocarEnPaleta, type CambioColor } from './paleta.ts';
import { materialPrenda, pegarDibujo, piolet, prenda, texturaDibujo } from './prendas.ts';

export interface Personaje {
  raiz: THREE.Group;
  /** Coloca los pies en (x, y, z) mirando hacia `orientacion`. */
  colocar(x: number, y: number, z: number, orientacion: number): void;
  /** `progreso` va de 0 a 1 durante el doble salto y al trepar (ver `progresoPostura`). */
  animar(postura: Postura, rapidez: number, progreso: number, dt: number): void;
  /** Aplastamiento breve al tocar el suelo. */
  aterrizar(fuerza: number): void;
  /** Enseña u oculta los crampones de las botas (decisión 041). */
  ponerCrampones(puestos: boolean): void;
  /**
   * Lo comprado en la tienda (decisión 109): los colores de la ropa (cambios de la paleta, sobre la ropa de
   * serie), la mochila de escalada (`mochila`: su color, o null sin mochila) y las prendas con forma o dibujo
   * (`prendas`: sus id, decisión 138). Solo cambia a este personaje.
   */
  vestir(cambios: readonly CambioColor[], mochila: string | null, prendas?: readonly string[]): void;
  /** Con la mochila del paracaídas puesta, la de escalada se esconde (irían en el mismo sitio). */
  taparMochila(tapada: boolean): void;
  /**
   * Medio transparente (decisión 123: los rivales de la carrera, para que no tapen los salientes); 1 = entero.
   * La primera vez que deja de ser entero, el personaje se hace sus propios materiales (los comparte con los demás).
   */
  transparentar(opacidad: number): void;
}

/**
 * Altura del muñeco (m) para medir lo que se le pone (la mochila, los crampones, la voltereta).
 * Luego, todo junto se encoge a lo alto del cuerpo que choca (`CONFIG.escalador.alto`): si no,
 * su cabeza asomaba 20 cm por encima y se metía en los bloques sin chocar (decisión 126).
 */
const ALTURA = 1.7;
/** Altura del centro de giro de la voltereta (m). */
const CENTRO = 0.85;
/** Por debajo de esta rapidez (m/s) anda en vez de correr. */
const RAPIDEZ_ANDAR = 3;
/** Duración del fundido entre animaciones (s). */
const FUNDIDO = 0.15;

/** Qué animación del modelo corresponde a cada postura. */
const ANIMACION: Record<Postura, string> = {
  quieto: 'idle',
  corriendo: 'sprint',
  subiendo: 'jump',
  cayendo: 'fall',
  dobleSalto: 'jump',
  colgado: 'fall',
  trepando: 'crouch',
  cuerda: 'fall',
  piolets: 'fall',
};

/** Giro de los brazos para tenerlos estirados hacia arriba (rad). */
/**
 * Giro de cada brazo para tenerlo arriba, agarrado al borde. En el modelo, el
 * brazo en reposo apunta HACIA EL LADO (pose en T) y las animaciones lo bajan
 * girando en z. Se sube con 90° en z (en espejo: + el izquierdo, − el
 * derecho) y luego 0,45 rad en x para echarlo hacia delante. Medido: apunta
 * arriba (0,82) y hacia delante (0,57).
 */
function giroBrazoArriba(lado: 1 | -1): THREE.Quaternion {
  const enZ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, (lado * Math.PI) / 2));
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(0.45, 0, 0)).multiply(enZ);
}

/** El archivo de cada aspecto y los cambios de color de su ropa. */
const MODELOS: Record<Aspecto, { archivo: string; ropa: readonly CambioColor[] }> = {
  escalador: { archivo: 'escalador.glb', ropa: [] },
  escaladora: { archivo: 'escaladora.glb', ropa: ROPA_ESCALADORA },
};

const modelosCargados = new Map<Aspecto, Promise<GLTF>>();

/**
 * Cambia el color de la ropa apuntando sus vértices a otras casillas de la
 * paleta (ver jugador/paleta.ts). Se hace una vez sobre el modelo cargado:
 * todos los clones comparten la geometría y salen ya con la ropa cambiada.
 */
function cambiarRopa(gltf: GLTF, cambios: readonly CambioColor[]) {
  if (cambios.length === 0) return;
  gltf.scene.traverse((o) => {
    const malla = o as THREE.SkinnedMesh;
    if (!malla.isSkinnedMesh) return;
    const uv = malla.geometry.attributes.uv!;
    const huesos = huesosDeVertices(malla);
    for (let i = 0; i < uv.count; i++) {
      const [u, v] = recolocarEnPaleta(uv.getX(i), uv.getY(i), huesos[i]!, cambios);
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  });
}

/** El hueso que más mueve cada vértice de la malla (por su nombre). */
function huesosDeVertices(malla: THREE.SkinnedMesh): string[] {
  const indices = malla.geometry.attributes.skinIndex!;
  const pesos = malla.geometry.attributes.skinWeight!;
  return Array.from({ length: indices.count }, (_, i) => {
    let mejor = 0;
    for (let k = 1; k < 4; k++) if (pesos.getComponent(i, k) > pesos.getComponent(i, mejor)) mejor = k;
    return malla.skeleton.bones[indices.getComponent(i, mejor)]?.name ?? '';
  });
}

/**
 * La mochila de escalada (decisión 109), en metros, con la espalda en z = 0 y
 * hacia −z: el cuerpo, la tapa, un bolsillo y una cuerda enrollada encima. El
 * color del cuerpo es el comprado; lo demás, oscuro.
 */
function crearMochila(): { grupo: THREE.Group; tela: THREE.MeshStandardMaterial } {
  const tela = new THREE.MeshStandardMaterial({ color: 0xcf5250, roughness: 0.85 });
  const oscuro = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.8 });
  const cuerda = new THREE.MeshStandardMaterial({ color: 0xe8c45a, roughness: 0.9 });
  const grupo = new THREE.Group();
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.18), tela);
  cuerpo.position.set(0, 0, -0.09);
  const tapa = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.2), oscuro);
  tapa.position.set(0, 0.17, -0.09);
  const bolsillo = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.05), oscuro);
  bolsillo.position.set(0, -0.05, -0.2);
  // La cuerda enrollada, debajo (encima chocaría con la cabeza).
  const rollo = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 14), cuerda);
  rollo.rotation.y = Math.PI / 2;
  rollo.position.set(0, -0.2, -0.1);
  grupo.add(cuerpo, tapa, bolsillo, rollo);
  grupo.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return { grupo, tela };
}

/** Descarga cada modelo UNA vez; todos los que lo usan (tú y los rivales) lo comparten. */
export function cargarModelo(aspecto: Aspecto): Promise<GLTF> {
  let promesa = modelosCargados.get(aspecto);
  if (!promesa) {
    const { archivo, ropa } = MODELOS[aspecto];
    promesa = new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}modelos/${archivo}`).then((gltf) => {
      cambiarRopa(gltf, ropa);
      return gltf;
    });
    modelosCargados.set(aspecto, promesa);
  }
  return promesa;
}

/** Los dos modelos, para poder dibujar a cualquier rival de la sala. */
export async function cargarModelos(): Promise<Record<Aspecto, GLTF>> {
  const [escalador, escaladora] = await Promise.all([cargarModelo('escalador'), cargarModelo('escaladora')]);
  return { escalador, escaladora };
}

/**
 * La suela de cada bota del modelo a 1,7 m (m), medida con el esqueleto
 * aplicado: 30 cm de ancho y 46 de largo, centrada un poco hacia el talón.
 */
const SUELA = { ancho: 0.3, largo: 0.46, centroZ: -0.017, alto: 0.085 } as const;

/**
 * Dónde va la mochila (m, con el escalador de pie en el origen mirando a +z):
 * su centro, a esta altura. En estos muñecos la cabeza es enorme (de 0,7 a
 * 1,7 m) y el torso va de 0,4 a 0,7 m: más arriba, se metería en la cabeza.
 * Hacia atrás, se pega a lo último del torso de cada modelo (se mide: la
 * escaladora ya trae una mochilita de serie y la nueva va encima).
 */
const MOCHILA = { alto: 0.55 } as const;

/** Las casillas de la paleta que usa el casco de obra del escalador (la escaladora no lleva). */
const CASILLAS_CASCO = [{ columna: 1, fila: 3 }, { columna: 0, fila: 3 }] as const;

/** Un crampón (en metros, con la planta en y = 0): se comparte entre todos. */
let cramponModelo: THREE.Group | undefined;
function crearCrampones(): THREE.Group {
  if (cramponModelo) return cramponModelo;
  // Acero oscuro (la suela es gris clara: así se distingue) y correas rojas.
  const metal = new THREE.MeshStandardMaterial({ color: 0x3d434b, metalness: 0.85, roughness: 0.3 });
  const correa = new THREE.MeshStandardMaterial({ color: 0xd8312a, roughness: 0.7 });
  const { ancho, largo, alto } = SUELA;
  const g = new THREE.Group();
  // El marco, un poco más grande que la suela: asoma por los lados.
  const marco = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.03, 0.03, largo + 0.02), metal);
  marco.position.y = 0.015;
  g.add(marco);
  // Pinchos por el borde, hacia abajo y un poco hacia fuera (se ven de lado).
  const pincho = new THREE.ConeGeometry(0.022, 0.08, 5);
  pincho.rotateX(Math.PI); // la punta hacia abajo
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(pincho, metal);
      p.position.set(lado * (ancho / 2 + 0.005), -0.015, (i / 3 - 0.5) * largo * 0.8);
      p.rotation.z = -lado * 0.35;
      g.add(p);
    }
    // Las dos puntas de delante, hacia delante y abajo.
    const punta = new THREE.Mesh(pincho, metal);
    punta.rotation.x = -Math.PI / 2.6;
    punta.position.set(lado * ancho * 0.18, 0.005, largo / 2 + 0.03);
    g.add(punta);
  }
  // Las correas rojas: una sobre la punta de la bota y otra por el talón.
  const delante = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.04, 0.035, 0.06), correa);
  delante.position.set(0, alto + 0.01, largo * 0.22);
  const detras = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.04, 0.035, 0.06), correa);
  detras.position.set(0, alto + 0.01, -largo * 0.38);
  g.add(delante, detras);
  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  cramponModelo = g;
  return g;
}

/**
 * Un escalador nuevo a partir del modelo ya descargado. Se clona con
 * `SkeletonUtils.clone`: con `clone()` normal todos los clones compartirían
 * los huesos y se moverían a la vez (tropiezo de la sesión 3 del curso).
 */
export function crearPersonaje(gltf: GLTF): Personaje {
  const modelo = clonarConEsqueleto(gltf.scene);
  modelo.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      // Three.js lo descartaría por la caja de la postura de reposo y
      // desaparecería en los bordes (tropiezo de la sesión 3 del curso).
      o.frustumCulled = false;
    }
  });

  // Medir con el esqueleto aplicado (`true`) y escalar a 1,7 m con los pies en y = 0.
  modelo.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(modelo, true);
  const escala = ALTURA / (caja.max.y - caja.min.y);
  modelo.scale.setScalar(escala);
  modelo.position.y = -caja.min.y * escala - CENTRO;

  const raiz = new THREE.Group();
  raiz.name = 'escalador';
  const cuerpo = new THREE.Group(); // gira en la voltereta y se aplasta al aterrizar
  cuerpo.position.y = CENTRO;
  cuerpo.add(modelo);
  raiz.add(cuerpo);
  // Lo que se ve mide lo que choca (decisión 126): el muñeco y todo lo que lleva, a la vez.
  raiz.scale.setScalar(CONFIG.escalador.alto / ALTURA);

  // Animaciones: una acción por clip; se pasa de una a otra con un fundido.
  const mezclador = new THREE.AnimationMixer(modelo);
  const acciones = new Map<string, THREE.AnimationAction>();
  for (const clip of gltf.animations) acciones.set(clip.name, mezclador.clipAction(clip));
  for (const nombre of ['jump']) {
    // El salto se hace una vez y se queda en la última pose.
    const a = acciones.get(nombre);
    if (a) {
      a.setLoop(THREE.LoopOnce, 1);
      a.clampWhenFinished = true;
    }
  }
  let actual: THREE.AnimationAction | undefined;
  let posturaAnterior: Postura | undefined;
  const brazos = (
    [
      ['arm-left', giroBrazoArriba(1)],
      ['arm-right', giroBrazoArriba(-1)],
    ] as const
  ).flatMap(([nombre, arriba]) => {
    const hueso = modelo.getObjectByName(nombre);
    return hueso ? [{ hueso, arriba }] : [];
  });

  function cambiarA(nombre: string, reiniciar = false) {
    const nueva = acciones.get(nombre);
    if (!nueva || (nueva === actual && !reiniciar)) return;
    nueva.reset().play();
    if (actual && actual !== nueva) nueva.crossFadeFrom(actual, FUNDIDO, false);
    actual = nueva;
  }

  // Los crampones: un marco de metal con pinchos bajo cada bota y una correa
  // roja. Van pegados al hueso de cada pierna: se mueven con el pie.
  const crampones = crearCrampones();
  for (const nombre of ['leg-left', 'leg-right']) {
    const pierna = modelo.getObjectByName(nombre);
    if (!pierna) continue;
    modelo.updateMatrixWorld(true);
    const centro = new THREE.Vector3();
    pierna.getWorldPosition(centro);
    const escalaPierna = new THREE.Vector3();
    pierna.getWorldScale(escalaPierna);
    const crampon = crampones.clone();
    crampon.scale.setScalar(1 / escalaPierna.x);
    // Bajo la suela: en el suelo (y = 0 de la raíz), centrado en la bota.
    crampon.position.copy(pierna.worldToLocal(new THREE.Vector3(centro.x, 0, SUELA.centroZ)));
    crampon.visible = false;
    crampon.name = 'crampon';
    pierna.add(crampon);
  }
  const piezasCrampon: THREE.Object3D[] = [];
  modelo.traverse((o) => {
    if (o.name === 'crampon') piezasCrampon.push(o);
  });

  // Lo de la tienda (decisión 109): cada personaje vestido tiene su PROPIA copia de la geometría (los demás
  // clones comparten la del modelo), y se recolocan sus coordenadas de textura desde las de serie.
  const mallas: { malla: THREE.SkinnedMesh; deSerie: Float32Array; huesos: string[]; propia: boolean; posDeSerie?: Float32Array }[] = [];
  modelo.traverse((o) => {
    const malla = o as THREE.SkinnedMesh;
    if (malla.isSkinnedMesh) mallas.push({ malla, deSerie: Float32Array.from(malla.geometry.attributes.uv!.array), huesos: huesosDeVertices(malla), propia: false });
  });
  // La mochila, escondida hasta que se compre: pegada al hueso del torso (se mueve con él), como los crampones
  // a las piernas. Se coloca ahora, en la postura de reposo y con el escalador en el origen.
  const mochila = crearMochila();
  mochila.grupo.visible = false;
  let conMochila = false;
  let tapada = false;
  const torso = modelo.getObjectByName('torso');
  if (torso) {
    raiz.updateMatrixWorld(true); // desde la raíz: los pies, en y = 0
    // Lo más atrasado del torso, con el esqueleto aplicado.
    let espalda = 0;
    const v = new THREE.Vector3();
    for (const m of mallas) {
      for (let i = 0; i < m.huesos.length; i++) {
        if (m.huesos[i] !== 'torso') continue;
        espalda = Math.min(espalda, m.malla.getVertexPosition(i, v).applyMatrix4(m.malla.matrixWorld).z);
      }
    }
    const centro = new THREE.Vector3();
    torso.getWorldPosition(centro);
    const escalaTorso = new THREE.Vector3();
    torso.getWorldScale(escalaTorso);
    mochila.grupo.scale.setScalar(1 / escalaTorso.x);
    mochila.grupo.position.copy(torso.worldToLocal(new THREE.Vector3(centro.x, MOCHILA.alto, espalda + 0.01)));
    torso.add(mochila.grupo);
  }

  // Las prendas con forma (decisión 138) van colgadas de su hueso. Dónde cae el muñeco en reposo visto desde cada
  // hueso se mide ahora: al vestirse, ya estará en medio de una animación.
  raiz.updateMatrixWorld(true);
  const enReposo = modelo.getObjectByName('body-mesh')?.parent ?? modelo;
  const colgadores = new Map<string, THREE.Object3D>();
  for (const nombre of ['head', 'torso', 'arm-left', 'arm-right']) {
    const hueso = modelo.getObjectByName(nombre);
    if (!hueso) continue;
    const colgador = new THREE.Group();
    hueso.matrixWorld.clone().invert().multiply(enReposo.matrixWorld).decompose(colgador.position, colgador.quaternion, colgador.scale);
    hueso.add(colgador);
    colgadores.set(nombre, colgador);
  }
  const aReposo = enReposo.matrixWorld.clone().invert();
  // Dónde tiene la mano en reposo: lo más lejos del brazo izquierdo (y a qué altura).
  let mano = 0;
  let alturaMano = 0;
  for (const m of mallas) {
    m.huesos.forEach((hueso, i) => {
      if (hueso !== 'arm-left') return;
      const v = m.malla.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.malla.matrixWorld).applyMatrix4(aReposo);
      if (Math.abs(v.x) > mano) {
        mano = Math.abs(v.x);
        alturaMano = v.y;
      }
    });
  }
  /** Los vértices de las caras del torso (en reposo), para pegarles el dibujo de la camiseta. */
  const carasTorso: THREE.Vector3[] = [];
  for (const m of mallas) {
    const indice = m.malla.geometry.index;
    for (let i = 0; i < (indice?.count ?? m.huesos.length); i += 3) {
      const cara = [i, i + 1, i + 2].map((k) => indice?.getX(k) ?? k);
      if (!cara.every((j) => m.huesos[j] === 'torso')) continue;
      for (const j of cara) carasTorso.push(m.malla.getVertexPosition(j, new THREE.Vector3()).applyMatrix4(m.malla.matrixWorld).applyMatrix4(aReposo));
    }
  }
  let prendasPuestas: { objeto: THREE.Object3D; material: THREE.Material; propia: THREE.BufferGeometry | null }[] = [];
  let quePrendas = '';
  let capa: THREE.Object3D | null = null;
  /** Los piolets (decisión 143): cruzados a la espalda o, trepando con ellos, uno en cada mano. */
  let enLaEspalda: THREE.Object3D | null = null;
  const enLasManos: THREE.Mesh[] = [];
  let vuelo = 0;
  function ponerPrendas(ids: readonly string[]) {
    const clave = `${ids.join()}|${conMochila}`;
    if (clave === quePrendas) return;
    quePrendas = clave;
    for (const p of prendasPuestas) {
      p.objeto.removeFromParent();
      p.material.dispose();
      p.propia?.dispose();
    }
    prendasPuestas = [];
    capa = enLaEspalda = null;
    for (const m of enLasManos.splice(0)) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    for (const id of ids) {
      const p = prenda(id);
      const dibujo = p ? undefined : texturaDibujo(id);
      let malla: THREE.Mesh;
      if (p) malla = new THREE.Mesh(p.geometria, materialPrenda(p));
      // Con alphaTest, lo que no es dibujo no se pinta; y va un pelo por delante de la tela.
      else if (dibujo) malla = new THREE.Mesh(pegarDibujo(carasTorso), new THREE.MeshStandardMaterial({ map: dibujo, alphaTest: 0.5, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
      else continue;
      malla.castShadow = p !== undefined;
      let objeto: THREE.Object3D = malla;
      // Por detrás de lo que haya en la espalda (la escaladora trae una mochilita).
      const bulto = -0.163 - Math.min(...carasTorso.map((q) => q.z)) + (conMochila ? 0.15 : 0);
      if (p?.espalda) {
        malla.position.z = -bulto - (ids.includes('cuello-capa') ? 0.06 : 0);
        enLaEspalda = malla;
        for (const [nombre, lado] of [['arm-left', 1], ['arm-right', -1]] as const) {
          // En reposo, el brazo apunta hacia su lado: el mango sale de la mano hacia fuera y, con el brazo en alto, hacia arriba.
          const enMano = new THREE.Mesh(piolet(0.2).rotateZ((-lado * Math.PI) / 2).translate(lado * (mano - 0.035), alturaMano, 0.02), malla.material);
          enMano.castShadow = true;
          enMano.visible = false;
          colgadores.get(nombre)?.add(enMano);
          enLasManos.push(enMano);
        }
      }
      if (p?.cuelgaDe) {
        // La capa gira alrededor de donde cuelga.
        const [x, y, z] = p.cuelgaDe;
        objeto = capa = new THREE.Group();
        objeto.position.set(x, y, z);
        malla.position.set(-x, -y, -z - bulto);
        objeto.add(malla);
      }
      const material = malla.material as THREE.Material;
      ponerOpacidad(material, opacidadActual);
      colgadores.get(p?.hueso ?? 'torso')?.add(objeto);
      prendasPuestas.push({ objeto, material, propia: p ? null : malla.geometry });
    }
  }
  /** Con un gorro: el casco de obra se encoge dentro de la cabeza (no se ve) y el pelo de arriba se aplasta, que no asome. */
  let conGorro = false;
  function prepararCabeza(si: boolean) {
    if (si === conGorro) return;
    conGorro = si;
    for (const m of mallas) {
      if (!m.huesos.includes('head')) continue;
      const pos = m.malla.geometry.attributes.position!;
      const deSerie = (m.posDeSerie ??= Float32Array.from(pos.array));
      m.huesos.forEach((hueso, i) => {
        if (hueso !== 'head') return;
        const [x, y, z] = [deSerie[i * 3]!, deSerie[i * 3 + 1]!, deSerie[i * 3 + 2]!];
        const c = casillaDe(m.deSerie[i * 2]!, m.deSerie[i * 2 + 1]!);
        if (!si) pos.setXYZ(i, x, y, z);
        else if (CASILLAS_CASCO.some((k) => k.columna === c.columna && k.fila === c.fila)) pos.setXYZ(i, 0, 0.5, 0);
        // Por encima de la frente (las coletas, que van por fuera, se quedan).
        else if (y > 0.55 && Math.abs(x) < 0.23) pos.setXYZ(i, x * 0.8, Math.min(y, 0.65), z * 0.8);
      });
      pos.needsUpdate = true;
    }
  }

  let aplastado = 0;
  /** Lo transparente (decisión 123): los materiales propios (los copia al hacerse transparente por primera vez). */
  let opacidadActual = 1;
  let propios: THREE.Material[] | null = null;
  function ponerOpacidad(m: THREE.Material, o: number) {
    const antes = m.transparent;
    m.transparent = o < 1;
    m.opacity = o;
    // Con depthWrite, del cuerpo solo se ve la cara de delante (no los brazos por dentro de la cabeza).
    m.depthWrite = true;
    if (antes !== m.transparent) m.needsUpdate = true;
  }
  function materialesPropios(): THREE.Material[] {
    if (propios) return propios;
    const copias = new Map<THREE.Material, THREE.Material>();
    const copiar = (m: THREE.Material) => {
      let c = copias.get(m);
      if (!c) {
        c = m.clone();
        copias.set(m, c);
      }
      return c;
    };
    raiz.traverse((o) => {
      const malla = o as THREE.Mesh;
      if (!malla.isMesh || prendasPuestas.some((p) => p.material === malla.material)) return; // las prendas ya son solo suyas
      malla.material = Array.isArray(malla.material) ? malla.material.map(copiar) : copiar(malla.material);
    });
    // La tela de la mochila se tiñe al vestir: la copia.
    mochila.tela = (copias.get(mochila.tela) as THREE.MeshStandardMaterial | undefined) ?? mochila.tela;
    propios = [...copias.values()];
    return propios;
  }

  return {
    raiz,
    colocar(x, y, z, orientacion) {
      raiz.position.set(x, y, z);
      raiz.rotation.y = orientacion;
    },
    animar(postura, rapidez, progreso, dt) {
      let nombre = ANIMACION[postura];
      if (postura === 'corriendo' && rapidez < RAPIDEZ_ANDAR) nombre = 'walk';
      // El doble salto vuelve a empezar la animación de salto.
      cambiarA(nombre, postura === 'dobleSalto' && posturaAnterior !== 'dobleSalto');
      if (actual && (nombre === 'walk' || nombre === 'sprint')) {
        // Que los pies acompañen a la velocidad real.
        actual.timeScale = Math.max(rapidez / (nombre === 'walk' ? 2 : 6), 0.5);
      }
      posturaAnterior = postura;
      mezclador.update(dt);

      // Colgado y trepando: brazos arriba, agarrados al borde. Al trepar se
      // bajan mientras el cuerpo sube (60 % del tiempo) y se inclina hacia
      // delante al pasar encima del saliente.
      const arriba = postura === 'colgado' ? 1 : postura === 'trepando' ? Math.max(1 - progreso / 0.6, 0) : 0;
      // Se funde la pose de la animación con «brazos arriba».
      if (arriba > 0) for (const b of brazos) b.hueso.quaternion.slerp(b.arriba, arriba);
      // Por la cuerda y con los piolets (decisión 143): un brazo arriba mientras el otro tira, por turnos.
      const aTurnos = postura === 'cuerda' || postura === 'piolets';
      if (aTurnos) brazos.forEach((b, i) => b.hueso.quaternion.slerp(b.arriba, 0.72 + 0.28 * Math.sin((progreso + i / 2) * Math.PI * 2)));
      if (enLaEspalda) enLaEspalda.visible = postura !== 'piolets' && !tapada;
      for (const m of enLasManos) m.visible = postura === 'piolets';
      const inclinado = postura === 'trepando' ? Math.sin(Math.PI * Math.min(Math.max((progreso - 0.4) / 0.6, 0), 1)) * 0.5 : 0;

      // Voltereta del doble salto y aplastamiento al aterrizar, encima de la animación.
      aplastado = Math.max(aplastado - dt * 6, 0);
      // La capa se levanta al correr y, cayendo, vuela hacia arriba.
      vuelo += ((postura === 'cayendo' ? 1.1 : Math.min(rapidez / 12, 1) * 0.75) - vuelo) * Math.min(dt * 6, 1);
      if (capa) capa.rotation.x = vuelo * (1 + Math.sin(performance.now() / 90) * 0.06);
      cuerpo.rotation.x = postura === 'dobleSalto' ? progreso * Math.PI * 2 : inclinado;
      cuerpo.scale.set(1 + aplastado * 0.15, 1 - aplastado * 0.25, 1 + aplastado * 0.15);
    },
    aterrizar(fuerza) {
      aplastado = Math.min(Math.max(fuerza, 0.3), 1);
    },
    ponerCrampones(puestos) {
      for (const c of piezasCrampon) c.visible = puestos;
    },
    vestir(cambios, colorDeMochila, prendas = []) {
      const gorro = prendas.some((id) => id.startsWith('gorro-'));
      for (const m of mallas) {
        if (!m.propia && cambios.length === 0 && !gorro) continue; // de serie y sin copia: ya está
        if (!m.propia) {
          m.malla.geometry = m.malla.geometry.clone();
          m.propia = true;
        }
        const uv = m.malla.geometry.attributes.uv!;
        for (let i = 0; i < uv.count; i++) {
          const [u, v] = recolocarEnPaleta(m.deSerie[i * 2]!, m.deSerie[i * 2 + 1]!, m.huesos[i]!, cambios);
          uv.setXY(i, u, v);
        }
        uv.needsUpdate = true;
      }
      conMochila = colorDeMochila !== null;
      mochila.grupo.visible = conMochila && !tapada;
      if (colorDeMochila) mochila.tela.color.set(colorDeMochila);
      prepararCabeza(gorro);
      ponerPrendas(prendas);
      if (capa) capa.visible = !tapada;
    },
    taparMochila(si) {
      tapada = si;
      mochila.grupo.visible = conMochila && !tapada;
      if (capa) capa.visible = !tapada;
    },
    transparentar(opacidad) {
      const o = Math.min(Math.max(opacidad, 0), 1);
      if (o === opacidadActual) return;
      opacidadActual = o;
      for (const m of materialesPropios()) ponerOpacidad(m, o);
      for (const p of prendasPuestas) ponerOpacidad(p.material, o);
    },
  };
}
