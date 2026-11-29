/*
 * El escenario del tramo 5: MADRID, la PUERTA DE EUROPA (idea I10, decisión
 * 047). Dibuja lo que calcula reglas/madrid.ts:
 *
 * - La ESTACIÓN en trinchera: la zanja de hormigón con la vía, el andén con
 *   su raya amarilla, el rótulo y las bocas del túnel en las dos puntas.
 * - La ESCALERA hasta la plaza, con su marquesina de cristal y barandillas.
 * - La PLAZA de granito con la Castellana (asfalto y árboles) entre las dos
 *   TORRES, inclinadas 15° la una hacia la otra: cristal azulado con su
 *   perfilería, pilares en las esquinas y bandas claras cada pocas plantas.
 *   Encima de la de la derecha, un helipuerto.
 * - El OBELISCO dorado (una aguja retorcida) en medio de su fuente.
 * - La estatua del OSO Y EL MADROÑO (bronce, en su pedestal con placa),
 *   junto a la salida de la escalera: para que se vea que es Madrid.
 * - Alrededor, la ciudad (pisos de ladrillo y piedra), unos rascacielos
 *   lejos al norte y un cielo azul de meseta.
 *
 * Todo hecho por código con formas sencillas: nada que descargar ni acreditar.
 * Inspirado en los sitios de verdad, no copiado: proporciones de juego. Lo
 * que se pisa y lo que choca sale de reglas/madrid.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearAzar, entre } from '../reglas/azar.ts';
import {
  ALTO_BARANDILLA,
  ALTO_PELDANO,
  BARANDILLAS,
  CENTRO_MADRID,
  DESPLOME,
  ESCALERA,
  ESTACION_MADRID,
  HUECO_ESCALERA,
  OBELISCO,
  OSO,
  SUELO_MADRID,
  TORRES,
  type LadoTorre,
} from '../reglas/madrid.ts';
import { rotulo } from './estacion.ts';
import { crearTexturaRoca, materialRoca } from './texturas.ts';
import { crearCielo, crearCiudad } from './valencia.ts';
import { crearOficinas } from './oficinas.ts';
import { crearVistasMadrid, ocupadoPorVistasMadrid } from './madridLejos.ts';
import { crearSubidaPuerta } from './puerta.ts';
import { faseApertura, type FaseApertura, type Puerta } from '../reglas/puerta.ts';

const E = ESTACION_MADRID;
/** Alturas del dibujo: la plaza es y = 0 (el grupo va a 880 m). */
const FONDO = E.fondo - SUELO_MADRID;
const ANDEN = E.alturaAnden - SUELO_MADRID;

function juntar(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry {
  return mergeGeometries(piezas.map((g) => (g.index ? g.toNonIndexed() : g)));
}

/** Una caja por sus esquinas (x0..x1, y0..y1, z0..z1). */
function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/** Una losa horizontal con las coordenadas de textura en metros (`baldosa` m por repetición). */
function losa(x0: number, x1: number, z0: number, z1: number, y: number, baldosa: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / baldosa, p.getZ(i) / baldosa);
  return g;
}

/** Que se pinte encima de lo que está en el mismo plano (sin parpadeo). */
function encima<T extends THREE.Material>(m: T, capa = 1): T {
  m.polygonOffset = true;
  m.polygonOffsetFactor = m.polygonOffsetUnits = -capa;
  return m;
}

const HORMIGON = () => materialRoca(crearTexturaRoca({ oscuro: '#a9a59d', claro: '#d3cfc6', semilla: 61, relieve: 2 }), 1, 1);

/* ---------- La plaza ---------- */

/** La plaza (granito) con los huecos de la trinchera y de la escalera, y la Castellana de asfalto. */
function crearPlaza(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'plaza';
  const t = E.trinchera;
  const h = HUECO_ESCALERA;
  const L = 520;
  const Y = 0.02;
  const B = 6;
  const piezas = [
    losa(-L, L, -L, t.z0, Y, B),
    losa(-L, t.x0, t.z0, t.z1, Y, B),
    losa(t.x1, L, t.z0, t.z1, Y, B),
    losa(-L, h.x0, t.z1, h.z1, Y, B),
    losa(h.x1, L, t.z1, h.z1, Y, B),
    losa(-L, L, h.z1, L + 200, Y, B),
  ];
  const granito = crearTexturaRoca({ oscuro: '#b9b4ab', claro: '#e4e0d8', semilla: 63, relieve: 1 });
  const plaza = new THREE.Mesh(juntar(piezas), materialRoca(granito, 1, 1));
  plaza.receiveShadow = true;
  // La Castellana: de la glorieta del obelisco hacia el norte, entre las torres.
  const desde = OBELISCO.z + OBELISCO.radioFuente + 10;
  const asfalto = new THREE.Mesh(losa(-26, 26, desde, L + 200, Y + 0.01, 4), encima(new THREE.MeshStandardMaterial({ color: 0x4a4c50, roughness: 0.95 })));
  asfalto.receiveShadow = true;
  // Las rayas de los carriles (discontinuas) y la mediana.
  const rayas: THREE.BufferGeometry[] = [caja(-1.6, 1.6, Y, Y + 0.18, desde + 4, L + 200)];
  for (const x of [-17.5, -8.8, 8.8, 17.5]) for (let z = desde + 6; z < L + 200; z += 12) rayas.push(losa(x - 0.15, x + 0.15, z, z + 6, Y + 0.02, 1));
  const marcas = new THREE.Mesh(juntar(rayas), encima(new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.7 }), 2));
  grupo.add(plaza, asfalto, marcas);
  return grupo;
}

/** Árboles a los dos lados de la Castellana: troncos y copas redondas (dos mallas). */
function crearArboles(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'arboles';
  const azar = crearAzar(7301);
  const troncos: THREE.BufferGeometry[] = [];
  const copas: THREE.BufferGeometry[] = [];
  const desde = OBELISCO.z + OBELISCO.radioFuente + 16;
  for (const x of [-32, 32]) {
    for (let z = desde; z < 520; z += 11) {
      // Donde están las torres, no (sus pies llegan hasta la acera).
      if (Math.abs(z) < TORRES.fondo / 2 + 6) continue;
      const alto = entre(azar, 4, 6);
      const r = entre(azar, 2.2, 3);
      troncos.push(new THREE.CylinderGeometry(0.18, 0.25, alto, 6).translate(x, alto / 2, z));
      copas.push(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.85, 1).translate(x + entre(azar, -0.4, 0.4), alto + r * 0.6, z));
    }
  }
  const tronco = new THREE.Mesh(juntar(troncos), new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.9 }));
  const copa = new THREE.Mesh(juntar(copas), new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.9, flatShading: true }));
  for (const m of [tronco, copa]) m.castShadow = m.receiveShadow = true;
  grupo.add(tronco, copa);
  return grupo;
}

/* ---------- La estación en trinchera ---------- */

function crearTrinchera(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'trinchera';
  const t = E.trinchera;
  const h = HUECO_ESCALERA;
  const G = 0.6; // el grueso de los muros
  // Los muros de hormigón, por fuera de la zanja (el de la escalera, con su hueco) y los de la escalera.
  const muros = [
    caja(t.x0 - G, t.x1 + G, FONDO, 0, t.z0 - G, t.z0),
    caja(t.x0 - G, h.x0, FONDO, 0, t.z1, t.z1 + G),
    caja(h.x1, t.x1 + G, FONDO, 0, t.z1, t.z1 + G),
    caja(h.x0 - G, h.x0, FONDO, 0, t.z1, h.z1),
    caja(h.x1, h.x1 + G, FONDO, 0, t.z1, h.z1),
  ];
  // Las bocas del túnel, en las dos puntas: el muro con el hueco por donde pasa el tren.
  const boca = { z0: E.zVia - 3.2, z1: E.zVia + 2.4, alto: FONDO + 6.2 };
  const negro: THREE.BufferGeometry[] = [];
  for (const [x0, x1, fondo] of [
    [t.x0 - G, t.x0, t.x0 - 6],
    [t.x1, t.x1 + G, t.x1 + 6],
  ] as const) {
    muros.push(caja(x0, x1, FONDO, 0, t.z0, boca.z0), caja(x0, x1, FONDO, 0, boca.z1, t.z1), caja(x0, x1, boca.alto, 0, boca.z0, boca.z1));
    // El túnel por dentro: oscuro (paredes, techo y el fondo).
    const a = Math.min(x0, fondo);
    const b = Math.max(x1, fondo);
    negro.push(caja(a, b, FONDO - 0.01, FONDO, boca.z0, boca.z1), caja(a, b, boca.alto, boca.alto + 0.3, boca.z0, boca.z1));
    negro.push(caja(fondo - 0.2, fondo + 0.2, FONDO, boca.alto, boca.z0, boca.z1));
  }
  const hormigon = new THREE.Mesh(juntar(muros), HORMIGON());
  hormigon.receiveShadow = hormigon.castShadow = true;
  // La viga sobre cada boca, algo más clara.
  const vigas = new THREE.Mesh(
    juntar([caja(t.x0 - G - 0.3, t.x0 + 0.3, boca.alto - 0.8, boca.alto, boca.z0 - 0.5, boca.z1 + 0.5), caja(t.x1 - 0.3, t.x1 + G + 0.3, boca.alto - 0.8, boca.alto, boca.z0 - 0.5, boca.z1 + 0.5)]),
    new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.7 }),
  );
  const tunel = new THREE.Mesh(juntar(negro), new THREE.MeshBasicMaterial({ color: 0x0b0c0e }));

  // El fondo (balasto), la vía y el andén.
  const balasto = new THREE.Mesh(caja(t.x0, t.x1, FONDO - 0.2, FONDO + 0.12, t.z0, E.anden.z0), new THREE.MeshStandardMaterial({ color: 0x6f6a63, roughness: 1 }));
  balasto.receiveShadow = true;
  const traviesas: THREE.BufferGeometry[] = [];
  for (let x = t.x0 - 6; x < t.x1 + 6; x += 1.2) traviesas.push(caja(x, x + 0.3, FONDO + 0.12, FONDO + 0.24, E.zVia - 1.3, E.zVia + 1.3));
  const madera = new THREE.Mesh(juntar(traviesas), new THREE.MeshStandardMaterial({ color: 0x5a4636, roughness: 0.9 }));
  const railes = new THREE.Mesh(
    juntar([caja(t.x0 - 6, t.x1 + 6, FONDO + 0.24, FONDO + 0.4, E.zVia - 0.79, E.zVia - 0.65), caja(t.x0 - 6, t.x1 + 6, FONDO + 0.24, FONDO + 0.4, E.zVia + 0.65, E.zVia + 0.79)]),
    new THREE.MeshStandardMaterial({ color: 0xaab0b6, roughness: 0.3, metalness: 0.8 }),
  );
  for (const m of [madera, railes]) m.receiveShadow = true;
  const a = E.anden;
  const anden = new THREE.Mesh(caja(a.x0, a.x1, FONDO, ANDEN, a.z0, a.z1), materialRoca(crearTexturaRoca({ oscuro: '#c4bfb5', claro: '#e2ddd3', semilla: 64, relieve: 1 }), 30, 2));
  anden.receiveShadow = anden.castShadow = true;
  const raya = new THREE.Mesh(caja(a.x0, a.x1, ANDEN, ANDEN + 0.02, a.z0 + 0.4, a.z0 + 0.75), new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.6 }));

  // El rótulo de la estación, en el muro del andén (a los dos lados de la escalera) mirando a la vía.
  const letrero = new THREE.MeshBasicMaterial({ map: rotulo('MADRID · PUERTA DE EUROPA', '#9b1c1c', 1600, 160) });
  const rotulos = [-38, 38].map((x) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(22, 2.2), letrero);
    r.position.set(x, ANDEN + 4.2, t.z1 - 0.03);
    r.rotation.y = Math.PI;
    return r;
  });
  grupo.add(hormigon, vigas, tunel, balasto, madera, railes, anden, raya, ...rotulos);
  return grupo;
}

/** La escalera (peldaños macizos), su marquesina de cristal y las barandillas de toda la trinchera. */
function crearEscalera(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'escalera';
  const h = HUECO_ESCALERA;
  const peldanos: THREE.BufferGeometry[] = [];
  for (let n = 1; n <= ESCALERA.peldanos; n++) {
    const z0 = ESCALERA.z0 + (n - 1) * ESCALERA.huella;
    peldanos.push(caja(h.x0, h.x1, FONDO, ANDEN + n * ALTO_PELDANO, z0, z0 + ESCALERA.huella));
  }
  const piedra = new THREE.Mesh(juntar(peldanos), materialRoca(crearTexturaRoca({ oscuro: '#cfc9be', claro: '#efebe3', semilla: 65, relieve: 1 }), 4, 1));
  piedra.receiveShadow = piedra.castShadow = true;
  // Una tira oscura en el borde de cada peldaño: se ven de un vistazo.
  const bordes: THREE.BufferGeometry[] = [];
  for (let n = 1; n < ESCALERA.peldanos; n++) {
    const z = ESCALERA.z0 + (n - 1) * ESCALERA.huella;
    bordes.push(caja(h.x0, h.x1, ANDEN + n * ALTO_PELDANO, ANDEN + n * ALTO_PELDANO + 0.01, z, z + 0.08));
  }
  const tiras = new THREE.Mesh(juntar(bordes), encima(new THREE.MeshStandardMaterial({ color: 0x55504a, roughness: 0.8 })));

  // Las barandillas: un pasamanos y postes cada 2 m, siguiendo los rectángulos de reglas/madrid.ts.
  const metal: THREE.BufferGeometry[] = [];
  for (const r of BARANDILLAS) {
    const largo = Math.max(r.x1 - r.x0, r.z1 - r.z0);
    const aLoLargoX = r.x1 - r.x0 > r.z1 - r.z0;
    const cx = (r.x0 + r.x1) / 2;
    const cz = (r.z0 + r.z1) / 2;
    metal.push(caja(r.x0, r.x1, ALTO_BARANDILLA - 0.06, ALTO_BARANDILLA, r.z0, r.z1), caja(r.x0, r.x1, 0.5, 0.54, r.z0, r.z1));
    for (let s = 0; s <= largo; s += 2) {
      const x = aLoLargoX ? r.x0 + s : cx;
      const z = aLoLargoX ? cz : r.z0 + s;
      metal.push(caja(x - 0.04, x + 0.04, 0, ALTO_BARANDILLA, z - 0.04, z + 0.04));
    }
  }
  // La marquesina de la salida: cuatro postes y un tejado de cristal sobre el final de la escalera.
  const M = { x0: h.x0 - 0.4, x1: h.x1 + 0.4, z0: h.z1 - 9, z1: h.z1 + 1.5, alto: 3.8 };
  for (const x of [M.x0, M.x1]) for (const z of [M.z0, M.z1]) metal.push(caja(x - 0.09, x + 0.09, 0, M.alto, z - 0.09, z + 0.09));
  // El marco del tejado (cuatro vigas y dos travesaños): el cristal va encima.
  const V = 0.12;
  metal.push(caja(M.x0 - V, M.x1 + V, M.alto - 0.18, M.alto, M.z0 - V, M.z0 + V), caja(M.x0 - V, M.x1 + V, M.alto - 0.18, M.alto, M.z1 - V, M.z1 + V));
  metal.push(caja(M.x0 - V, M.x0 + V, M.alto - 0.18, M.alto, M.z0, M.z1), caja(M.x1 - V, M.x1 + V, M.alto - 0.18, M.alto, M.z0, M.z1));
  for (const z of [M.z0 + (M.z1 - M.z0) / 3, M.z0 + (2 * (M.z1 - M.z0)) / 3]) metal.push(caja(M.x0, M.x1, M.alto - 0.12, M.alto, z - 0.06, z + 0.06));
  const barandillas = new THREE.Mesh(juntar(metal), new THREE.MeshStandardMaterial({ color: 0x3b4450, roughness: 0.4, metalness: 0.6 }));
  barandillas.castShadow = true;
  const cristal = new THREE.Mesh(
    caja(M.x0, M.x1, M.alto, M.alto + 0.06, M.z0, M.z1),
    new THREE.MeshStandardMaterial({ color: 0x9fc6d8, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.45, depthWrite: false }),
  );
  grupo.add(piedra, tiras, barandillas, cristal);
  return grupo;
}

/* ---------- La Puerta de Europa ---------- */

/** El cristal de las torres: paños azulados con reflejos y la perfilería clara (una baldosa = `columnas` × `filas` paños). */
function texturaFachada(conVista = false): THREE.CanvasTexture {
  const tam = 256;
  const columnas = 4;
  const filas = 4;
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = tam;
  const ctx = lienzo.getContext('2d')!;
  const azar = crearAzar(8807);
  const w = tam / columnas;
  const hh = tam / filas;
  for (let i = 0; i < columnas; i++) {
    for (let j = 0; j < filas; j++) {
      // Cada paño con su reflejo (unos más claros que otros: el cielo en el cristal).
      const g = ctx.createLinearGradient(i * w, j * hh, (i + 1) * w, (j + 1) * hh);
      const claro = 0.35 + azar() * 0.4;
      // Con vista (la cara sur, decisión 052): el paño, medio transparente, para ver las oficinas detrás.
      const alfa = conVista ? 0.12 + claro * 0.22 : 1;
      g.addColorStop(0, `rgba(${Math.round(70 + 90 * claro)}, ${Math.round(105 + 90 * claro)}, ${Math.round(135 + 80 * claro)}, ${alfa})`);
      g.addColorStop(1, conVista ? 'rgba(53, 80, 107, 0.2)' : '#35506b');
      ctx.fillStyle = g;
      ctx.fillRect(i * w, j * hh, w, hh);
    }
  }
  // La perfilería: montantes finos y el canto de cada forjado más grueso.
  ctx.fillStyle = '#dfe4e8';
  for (let i = 0; i <= columnas; i++) ctx.fillRect(i * w - 2, 0, 4, tam);
  for (let j = 0; j <= filas; j++) ctx.fillRect(0, j * hh - 5, tam, 10);
  const t = new THREE.CanvasTexture(lienzo);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Lo que mide una baldosa de la fachada (m): 4 paños de 3 m de ancho por 4 plantas de 3,6 m. */
const BALDOSA = { ancho: 12, alto: 14.4 } as const;

/**
 * Un prisma de la torre `lado`, entre las alturas y0 e y1 y con la planta
 * agrandada `margen` m por cada lado: una caja inclinada (cada punto, movido
 * hacia la otra torre lo que le toca por su altura). Coordenadas de textura en
 * metros, para que los paños midan lo mismo en todas las caras.
 */
function prismaTorre(lado: LadoTorre, y0: number, y1: number, margen = 0, conTextura = false): THREE.BufferGeometry {
  const interior = lado * (TORRES.separacion / 2);
  const [a, b] = lado < 0 ? [interior - TORRES.ancho, interior] : [interior, interior + TORRES.ancho];
  const g = caja(a - margen, b + margen, y0, y1, -TORRES.fondo / 2 - margen, TORRES.fondo / 2 + margen);
  const p = g.attributes.position!;
  const n = g.attributes.normal!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    if (conTextura) {
      // A lo largo de la cara: z en las de los lados (normal en x), x en las de delante y detrás.
      const u = Math.abs(n.getX(i)) > 0.5 ? z : x;
      uv.setXY(i, u / BALDOSA.ancho, y / BALDOSA.alto);
    }
    p.setX(i, x - lado * DESPLOME * y);
  }
  g.computeVertexNormals();
  return g;
}

/** Las dos torres: el cristal, la estructura clara (pilares de las esquinas, bandas y la corona) y las azoteas. */
function crearTorres(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'puerta-de-europa';
  const H = TORRES.alto;
  const cristal: THREE.BufferGeometry[] = [];
  const estructura: THREE.BufferGeometry[] = [];
  const azoteas: THREE.BufferGeometry[] = [];
  for (const lado of [-1, 1] as const) {
    cristal.push(prismaTorre(lado, 0, H, 0, true));
    // Las bandas claras cada 8 plantas, el zócalo de abajo y la corona de arriba (algo más anchos).
    for (let y = 28.8; y < H - 10; y += 28.8) estructura.push(prismaTorre(lado, y - 0.7, y + 0.7, 0.25));
    estructura.push(prismaTorre(lado, 0, 6, 0.4), prismaTorre(lado, H - 7, H, 0.45));
    // Los pilares de las esquinas, siguiendo la inclinación.
    const interior = lado * (TORRES.separacion / 2);
    const [a, b] = lado < 0 ? [interior - TORRES.ancho, interior] : [interior, interior + TORRES.ancho];
    for (const x of [a, b]) {
      for (const z of [-TORRES.fondo / 2, TORRES.fondo / 2]) {
        const pilar = caja(x - 0.9, x + 0.9, 0, H, z - 0.9, z + 0.9);
        const p = pilar.attributes.position!;
        for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - lado * DESPLOME * p.getY(i));
        pilar.computeVertexNormals();
        estructura.push(pilar);
      }
    }
    // La azotea: una losa gris algo por debajo de la corona.
    const arriba = -lado * DESPLOME * H;
    azoteas.push(caja(a + arriba + 0.5, b + arriba - 0.5, H - 1.2, H + 0.05, -TORRES.fondo / 2 + 0.5, TORRES.fondo / 2 - 0.5));
  }
  // La cara sur de las dos torres (la que mira a la plaza y se sube), de cristal que deja ver
  // las oficinas (decisión 052); las demás, opacas como antes.
  const { opaco, sur } = separarCaraSur(juntar(cristal));
  const vidrio = new THREE.Mesh(opaco, new THREE.MeshStandardMaterial({ map: texturaFachada(), roughness: 0.2, metalness: 0.35 }));
  vidrio.castShadow = vidrio.receiveShadow = true;
  const conVista = new THREE.Mesh(sur, new THREE.MeshStandardMaterial({ map: texturaFachada(true), roughness: 0.12, metalness: 0.3, transparent: true, depthWrite: false }));
  conVista.name = 'cristal-sur';
  conVista.renderOrder = 1;
  const claro = new THREE.Mesh(juntar(estructura), new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.45, metalness: 0.3 }));
  claro.castShadow = claro.receiveShadow = true;
  const losas = new THREE.Mesh(juntar(azoteas), new THREE.MeshStandardMaterial({ color: 0x9a9da2, roughness: 0.9 }));
  losas.receiveShadow = true;
  grupo.add(vidrio, conVista, claro, losas, crearHelipuerto());
  return grupo;
}

/** Separa los triángulos que miran al sur (−z) de los demás (la geometría, sin índices). */
function separarCaraSur(g: THREE.BufferGeometry): { opaco: THREE.BufferGeometry; sur: THREE.BufferGeometry } {
  const n = g.attributes.normal!;
  const partes = { opaco: [] as number[], sur: [] as number[] };
  for (let v = 0; v < n.count; v += 3) (n.getZ(v) < -0.9 ? partes.sur : partes.opaco).push(v);
  const copiar = (vertices: number[]) => {
    const r = new THREE.BufferGeometry();
    for (const nombre of Object.keys(g.attributes)) {
      const a = g.attributes[nombre]!;
      const datos = new Float32Array(vertices.length * 3 * a.itemSize);
      vertices.forEach((v, k) => {
        for (let j = 0; j < 3; j++) for (let c = 0; c < a.itemSize; c++) datos[(k * 3 + j) * a.itemSize + c] = a.getComponent(v + j, c);
      });
      r.setAttribute(nombre, new THREE.BufferAttribute(datos, a.itemSize));
    }
    return r;
  };
  return { opaco: copiar(partes.opaco), sur: copiar(partes.sur) };
}

/** El helipuerto de la torre de la derecha: un círculo con la H. */
function crearHelipuerto(): THREE.Mesh {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 256;
  const ctx = lienzo.getContext('2d')!;
  ctx.fillStyle = '#3d4247';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#f2c200';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 100, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 150px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', 128, 136);
  const t = new THREE.CanvasTexture(lienzo);
  t.colorSpace = THREE.SRGBColorSpace;
  const interior = TORRES.separacion / 2;
  const x = interior + TORRES.ancho / 2 - DESPLOME * TORRES.alto;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), encima(new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })));
  m.position.set(x, TORRES.alto + 0.07, 0);
  return m;
}

/* ---------- El obelisco y su fuente ---------- */

/**
 * Una aguja dorada retorcida que se afila hacia arriba, en el medio de una
 * fuente redonda: de sección en estrella (aristas y surcos alternos), y al
 * girar las aristas hacen la espiral.
 */
function crearObelisco(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'obelisco';
  grupo.position.set(OBELISCO.x, 0, OBELISCO.z);
  const PUNTAS = 8;
  const g = new THREE.CylinderGeometry(1, 1, 1, PUNTAS * 2, 120, false).translate(0, 0.5, 0);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i);
    const x0 = p.getX(i);
    const z0 = p.getZ(i);
    const r0 = Math.hypot(x0, z0);
    if (r0 < 1e-6) {
      p.setXYZ(i, 0, 2 + t * OBELISCO.alto, 0);
      continue;
    }
    // Un vértice sí y otro no, más adentro: la estrella.
    const angulo = Math.atan2(z0, x0);
    const arista = Math.round((angulo / (2 * Math.PI)) * PUNTAS * 2) % 2 === 0;
    const r = OBELISCO.radioPie * (1 - 0.9 * t ** 0.85) * (arista ? 1 : 0.6);
    const a = angulo + t * Math.PI * 2.2;
    p.setXYZ(i, Math.cos(a) * r, 2 + t * OBELISCO.alto, Math.sin(a) * r);
  }
  g.computeVertexNormals();
  const oro = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xe2b448, roughness: 0.3, metalness: 0.55, emissive: 0x2a1a00 }));
  oro.castShadow = true;
  // El pedestal, el pilón (un anillo de piedra) y el agua.
  const R = OBELISCO.radioFuente;
  const piedra = new THREE.MeshStandardMaterial({ color: 0xd9d3c7, roughness: 0.7 });
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(OBELISCO.radioPie + 1, OBELISCO.radioPie + 1.6, 2, 24).translate(0, 1, 0), piedra);
  const borde = new THREE.Mesh(new THREE.TorusGeometry(R - 0.4, 0.5, 8, 64).rotateX(Math.PI / 2).translate(0, 0.6, 0), piedra);
  const agua = new THREE.Mesh(new THREE.CircleGeometry(R - 0.4, 48).rotateX(-Math.PI / 2).translate(0, 0.45, 0), new THREE.MeshStandardMaterial({ color: 0x3fa6c4, roughness: 0.12, metalness: 0.3 }));
  for (const m of [pie, borde]) m.castShadow = m.receiveShadow = true;
  agua.receiveShadow = true;
  // Los chorros de la fuente: conos blancos alrededor del pie.
  const chorros: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    chorros.push(new THREE.ConeGeometry(0.35, 3.2, 6).translate(Math.cos(a) * (R * 0.62), 2, Math.sin(a) * (R * 0.62)));
  }
  const espuma = new THREE.Mesh(juntar(chorros), new THREE.MeshStandardMaterial({ color: 0xf2f8fb, roughness: 0.4, transparent: true, opacity: 0.75 }));
  grupo.add(oro, pie, borde, agua, espuma);
  return grupo;
}

/* ---------- El oso y el madroño ---------- */

/**
 * La estatua: el oso de pie, con las patas delanteras en el tronco del
 * madroño, en bronce sobre un pedestal de piedra con su placa. Hecha con
 * esferas y cilindros (mira hacia la salida de la escalera, al sur).
 */
function crearOso(): THREE.Group {
  const grupo = new THREE.Group();
  grupo.name = 'oso-y-madrono';
  grupo.position.set(OSO.x, 0, OSO.z);
  const P = OSO.altoPedestal;
  const L = OSO.lado;
  const piedra = new THREE.MeshStandardMaterial({ color: 0xcfc8ba, roughness: 0.75 });
  const pedestal = new THREE.Mesh(juntar([caja(-L / 2, L / 2, 0, P - 0.25, -L / 2, L / 2), caja(-L / 2 - 0.2, L / 2 + 0.2, P - 0.25, P, -L / 2 - 0.2, L / 2 + 0.2), caja(-L / 2 - 0.2, L / 2 + 0.2, 0, 0.3, -L / 2 - 0.2, L / 2 + 0.2)]), piedra);
  pedestal.castShadow = pedestal.receiveShadow = true;
  // La placa, en la cara que mira a la escalera (−z).
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.5), new THREE.MeshBasicMaterial({ map: rotulo('EL OSO Y EL MADROÑO', '#5a4632', 1024, 150) }));
  placa.position.set(0, P * 0.55, -L / 2 - 0.01);
  placa.rotation.y = Math.PI;

  // Medidas de la estatua (el oso de pie mide unos 3 m). El tronco, delante del oso hacia +x; el oso mira a +x y algo a −z.
  const S = 1.5;
  const bronce: THREE.BufferGeometry[] = [];
  const esfera = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z);
  const cilindro = (r0: number, r1: number, desde: THREE.Vector3, hasta: THREE.Vector3) => {
    const largo = desde.distanceTo(hasta);
    const g = new THREE.CylinderGeometry(r1, r0, largo, 10).translate(0, largo / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), hasta.clone().sub(desde).normalize()));
    return g.translate(desde.x, desde.y, desde.z);
  };
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x * S, P + y * S, z * S);
  // Patas de atrás, cuerpo (inclinado hacia el árbol), cabeza con hocico y orejas, y las patas de delante en el tronco.
  bronce.push(cilindro(0.2 * S, 0.17 * S, v(-0.5, 0, -0.18), v(-0.42, 0.62, -0.16)), cilindro(0.2 * S, 0.17 * S, v(-0.5, 0, 0.18), v(-0.42, 0.62, 0.16)));
  bronce.push(esfera(0.22 * S, -0.48 * S, P + 0.08 * S, -0.18 * S, 1.3, 0.5, 1), esfera(0.22 * S, -0.48 * S, P + 0.08 * S, 0.18 * S, 1.3, 0.5, 1));
  const cuerpo = new THREE.SphereGeometry(0.42 * S, 16, 12).scale(1, 1.55, 0.95).rotateZ(-0.32).translate(-0.28 * S, P + 1.05 * S, 0);
  bronce.push(cuerpo);
  bronce.push(esfera(0.3 * S, 0.02 * S, P + 1.78 * S, 0, 1.05, 0.95, 0.95), esfera(0.13 * S, 0.3 * S, P + 1.72 * S, 0, 1.4, 0.8, 0.85));
  bronce.push(esfera(0.09 * S, -0.06 * S, P + 2.02 * S, -0.17 * S), esfera(0.09 * S, -0.06 * S, P + 2.02 * S, 0.17 * S));
  bronce.push(cilindro(0.13 * S, 0.11 * S, v(-0.12, 1.42, -0.2), v(0.42, 1.55, -0.12)), cilindro(0.13 * S, 0.11 * S, v(-0.12, 1.42, 0.2), v(0.42, 1.3, 0.1)));
  // El madroño: el tronco algo torcido y la copa (bolas), con sus frutos rojos.
  const madera: THREE.BufferGeometry[] = [cilindro(0.13 * S, 0.1 * S, v(0.58, 0, 0), v(0.52, 1.2, 0)), cilindro(0.1 * S, 0.08 * S, v(0.52, 1.2, 0), v(0.62, 2.3, 0))];
  const copa: THREE.BufferGeometry[] = [];
  const frutos: THREE.BufferGeometry[] = [];
  const azar = crearAzar(1919);
  const bolas = [
    [0.62, 2.55, 0, 0.62],
    [0.25, 2.35, 0.35, 0.45],
    [1, 2.4, -0.25, 0.48],
    [0.75, 2.2, 0.45, 0.42],
    [0.4, 2.45, -0.45, 0.45],
  ] as const;
  for (const [x, y, z, r] of bolas) {
    copa.push(new THREE.IcosahedronGeometry(r * S, 1).translate(x * S, P + y * S, z * S));
    for (let i = 0; i < 6; i++) {
      const a = azar() * Math.PI * 2;
      const b = (azar() - 0.3) * Math.PI * 0.8;
      frutos.push(esfera(0.06 * S, (x + Math.cos(a) * Math.cos(b) * r) * S, P + (y + Math.sin(b) * r) * S, (z + Math.sin(a) * Math.cos(b) * r) * S));
    }
  }
  const metalBronce = new THREE.MeshStandardMaterial({ color: 0x7a5634, roughness: 0.45, metalness: 0.5 });
  const oso = new THREE.Mesh(juntar([...bronce, ...madera]), metalBronce);
  const hojas = new THREE.Mesh(juntar(copa), new THREE.MeshStandardMaterial({ color: 0x5d6b35, roughness: 0.6, metalness: 0.3, flatShading: true }));
  const rojos = new THREE.Mesh(juntar(frutos), new THREE.MeshStandardMaterial({ color: 0xc23a22, roughness: 0.5 }));
  for (const m of [oso, hojas, rojos]) m.castShadow = true;
  // La estatua, de lado para quien sube por la escalera: el madroño a la izquierda y el oso de perfil.
  const estatua = new THREE.Group();
  estatua.add(oso, hojas, rojos);
  estatua.rotation.y = Math.PI;
  grupo.add(pedestal, placa, estatua);
  return grupo;
}

/* ---------- Alrededor ---------- */

/** Unos rascacielos lejos, al norte (siluetas en la bruma). */
function crearRascacielos(): THREE.Mesh {
  const piezas: THREE.BufferGeometry[] = [];
  const torres = [
    { x: -150, z: 660, ancho: 34, alto: 236 },
    { x: -60, z: 700, ancho: 30, alto: 250 },
    { x: 40, z: 690, ancho: 36, alto: 224 },
    { x: 140, z: 650, ancho: 32, alto: 242 },
  ];
  torres.forEach((t, i) => {
    piezas.push(caja(t.x - t.ancho / 2, t.x + t.ancho / 2, 0, t.alto, t.z - t.ancho / 2, t.z + t.ancho / 2));
    // Cada una con su remate distinto: un marco, una aguja, escalonada o lisa.
    if (i === 0) piezas.push(caja(t.x - t.ancho / 2, t.x + t.ancho / 2, t.alto, t.alto + 14, t.z - 2, t.z + 2));
    if (i === 1) piezas.push(new THREE.CylinderGeometry(0.6, 1.2, 40, 6).translate(t.x, t.alto + 20, t.z));
    if (i === 2) piezas.push(caja(t.x - t.ancho / 3, t.x + t.ancho / 3, t.alto, t.alto + 12, t.z - t.ancho / 3, t.z + t.ancho / 3));
  });
  const m = new THREE.Mesh(juntar(piezas), new THREE.MeshStandardMaterial({ map: texturaFachada(), color: 0xc8d4de, roughness: 0.3, metalness: 0.3 }));
  m.name = 'rascacielos';
  return m;
}

/** Lo que se juega (y la Castellana): ahí no van bloques de pisos. */
function libreParaBloques(x: number, z: number): boolean {
  if (x > -300 && x < 300 && z > -300 && z < 200) return false;
  if (Math.abs(x) < 60 && z > 0) return false; // la Castellana, hacia el norte
  if (z > 560) return false; // los rascacielos
  return !ocupadoPorVistasMadrid(x, z); // la Castellana hacia el sur, los monumentos y el Retiro (decisión 064)
}

/* ---------- Todo junto ---------- */

export interface EscenarioMadrid {
  grupo: THREE.Group;
  /** En cada fotograma: el cielo va con la cámara y el Portal se arremolina (`t`, s). */
  /** `portal`: cómo va la apertura del Portal (sin él, cerrado). */
  actualizar(camara: THREE.Vector3, t: number, portal?: FaseApertura): void;
}

export function crearMadrid(puerta: Puerta): EscenarioMadrid {
  const grupo = new THREE.Group();
  grupo.name = 'madrid';
  grupo.position.set(CENTRO_MADRID.x, SUELO_MADRID, CENTRO_MADRID.z);
  const cielo = crearCielo(0x2f7fd8, 0xe9eef2);
  const ciudad = crearCiudad({
    semilla: 5501,
    cuantos: 760,
    colores: [0xb5653f, 0xe8dcc6, 0xc98a5e, 0xf1ece2, 0xa7553a, 0xd8c7a6],
    plantas: [5, 14],
    extension: 1250,
    libre: libreParaBloques,
  });
  const subida = crearSubidaPuerta(puerta);
  const oficinas = crearOficinas();
  grupo.add(cielo, crearPlaza(), crearArboles(), crearTrinchera(), crearEscalera(), crearTorres(), oficinas.grupo, subida.grupo, crearObelisco(), crearOso(), crearRascacielos(), ciudad, crearVistasMadrid());
  return {
    grupo,
    actualizar(camara, t, portal = faseApertura(-1)) {
      if (!grupo.visible) return;
      cielo.position.set(camara.x - grupo.position.x, camara.y - grupo.position.y, camara.z - grupo.position.z);
      subida.animar(t, portal);
      oficinas.animar(t);
    },
  };
}

