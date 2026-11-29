/*
 * Las OFICINAS de la Puerta de Europa que se ven tras el cristal de la cara
 * sur de las dos torres (decisión 052; Gabi: «gente trabajando en las
 * oficinas, tras el cristal»). Una franja de 7 m de fondo detrás del
 * cristal, planta por planta: el suelo, las luces del techo, la pared del
 * fondo (de colores) y, en cada planta, mesas con su pantalla encendida,
 * oficinistas sentados de espaldas al cristal mirando la pantalla, alguna
 * maceta y, en algunas, alguien que va y viene por el pasillo.
 *
 * Para que no pese: todo con INSTANCIAS (una malla por pieza para las dos
 * torres) y geometrías juntadas: unas 12 llamadas de dibujo en total. Solo
 * se ve: no se pisa ni choca. Dónde va cada cosa sale de reglas/oficinas.ts.
 * Va dentro del grupo de Madrid (marco de Madrid, y = 0 la plaza).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DESPLOME, TORRES, type LadoTorre } from '../reglas/madrid.ts';
import {
  ALTO_PLANTA,
  COLORES_PARED,
  COLORES_ROPA,
  FILA,
  FONDO_OFICINAS,
  PRIMERA_PLANTA,
  ULTIMA_PLANTA,
  Z_CRISTAL,
  generarOficinas,
  posicionCaminante,
  type Caminante,
  type PlantaOficina,
} from '../reglas/oficinas.ts';

/** La semilla de las oficinas: siempre las mismas (es decoración, no cambia con la partida). */
const SEMILLA_OFICINAS = 6601;

const ROPA = [0x2f4f7f, 0xd8d8d8, 0x7a2e2e, 0x3c6e47, 0x22252a, 0xc9a66b, 0x5b3f78, 0x9fb7d0];
const PELO = [0x1c1410, 0x3b2516, 0x6b4428, 0xc9a25a, 0x8a8a8a, 0x5a1f12];
const PARED = [0xe6e0d4, 0xd2dbe0, 0xe8d9c4, 0xc9d6c3, 0xdcd0de];
const PANTALLA = [0x9fd4ff, 0xe8f4ff, 0xb8f0d0, 0xffe9b0];

function juntar(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry {
  return mergeGeometries(piezas.map((g) => (g.index ? g.toNonIndexed() : g)));
}

/** Una caja por sus esquinas (x0..x1, y0..y1, z0..z1). */
function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/** Inclina una geometría como la torre `lado` (cada punto, movido hacia la otra torre lo que le toca por su altura). */
function inclinar(g: THREE.BufferGeometry, lado: LadoTorre): THREE.BufferGeometry {
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - lado * DESPLOME * p.getY(i));
  g.computeVertexNormals();
  return g;
}

/** Pinta toda una geometría de un color (atributo `color`, para juntar piezas de colores en una malla). */
function pintar(g: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  const n = g.attributes.position!.count;
  const colores = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colores.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  return g;
}

/** Las partes fijas de una torre: los forjados, la pared del fondo (un color por planta), los lados y las luces del techo. */
function crearFranja(lado: LadoTorre, plantas: PlantaOficina[]): { obra: THREE.BufferGeometry[]; luces: THREE.BufferGeometry[] } {
  const interior = lado * (TORRES.separacion / 2);
  // En el marco sin inclinar: de pilar a pilar (los de las esquinas miden 1,8 m).
  const [a, b] = lado < 0 ? [interior - TORRES.ancho + 0.9, interior - 0.9] : [interior + 0.9, interior + TORRES.ancho - 0.9];
  const z0 = Z_CRISTAL + 0.06;
  const z1 = Z_CRISTAL + FONDO_OFICINAS;
  const obra: THREE.BufferGeometry[] = [];
  const luces: THREE.BufferGeometry[] = [];
  const techo = ULTIMA_PLANTA + ALTO_PLANTA;
  // Los forjados (suelo de una planta = techo de la de abajo), con el de abajo del todo y el de arriba.
  for (let y = PRIMERA_PLANTA; y <= techo + 1e-6; y += ALTO_PLANTA) obra.push(pintar(caja(a, b, y - 0.15, y + 0.05, z0, z1), 0x8f8b84));
  obra.push(pintar(caja(a, b, 6, PRIMERA_PLANTA - 0.15, z1 - 0.1, z1), 0x55595e));
  obra.push(pintar(caja(a, b, techo + 0.05, TORRES.alto - 7, z1 - 0.1, z1), 0x55595e));
  for (const p of plantas) {
    // La pared del fondo, de su color; y las dos líneas de luces del techo.
    obra.push(pintar(caja(a, b, p.y + 0.05, p.y + ALTO_PLANTA - 0.15, z1 - 0.1, z1), PARED[p.pared % COLORES_PARED]!));
    for (const z of [Z_CRISTAL + 1.5, Z_CRISTAL + 4.7]) luces.push(caja(a + 2, b - 2, p.y + ALTO_PLANTA - 0.2, p.y + ALTO_PLANTA - 0.15, z - 0.12, z + 0.12));
  }
  // Los lados de la franja (si no, mirando de lado se vería el hueco de la torre).
  for (const x of [a, b]) obra.push(pintar(caja(x - 0.05, x + 0.05, 6, TORRES.alto - 7, z0, z1), 0xb9bcbf));
  return { obra: obra.map((g) => inclinar(g, lado)), luces: luces.map((g) => inclinar(g, lado)) };
}

/** Una persona sentada (de espaldas a −z, mirando a +z): el tronco, los brazos hacia el teclado y las piernas hacia la mesa. Sin la cabeza. */
function cuerpoSentado(): THREE.BufferGeometry {
  return juntar([
    caja(-0.22, 0.22, 0.5, 1.07, -0.12, 0.12),
    caja(-0.2, 0.2, 0.42, 0.58, 0.05, 0.5),
    // Los brazos, hacia el teclado (de lejos basta con eso).
    caja(-0.31, -0.21, 0.72, 0.98, -0.06, 0.42),
    caja(0.21, 0.31, 0.72, 0.98, -0.06, 0.42),
  ]);
}

/** Una silla de oficina: la pata, el asiento y el respaldo (bajo: se ven los hombros por encima). */
function silla(): THREE.BufferGeometry {
  return juntar([
    caja(-0.04, 0.04, 0, 0.42, -0.04, 0.04),
    caja(-0.25, 0.25, 0.42, 0.5, -0.22, 0.25),
    caja(-0.24, 0.24, 0.5, 0.88, -0.27, -0.2),
  ]);
}

/** Una persona de pie, sin la cabeza: las piernas y el tronco. */
function cuerpoDePie(): THREE.BufferGeometry {
  return juntar([caja(-0.18, -0.03, 0, 0.85, -0.1, 0.1), caja(0.03, 0.18, 0, 0.85, -0.1, 0.1), caja(-0.22, 0.22, 0.85, 1.5, -0.13, 0.13)]);
}

/** Una mesa: el tablero y dos patas de panel. */
function mesa(): THREE.BufferGeometry {
  return juntar([caja(-0.8, 0.8, 0.7, 0.75, -0.4, 0.4), caja(-0.78, -0.72, 0, 0.7, -0.38, 0.38), caja(0.72, 0.78, 0, 0.7, -0.38, 0.38)]);
}

function colocar(m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, giro = 0, color?: number) {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  o.rotation.y = giro;
  o.updateMatrix();
  m.setMatrixAt(i, o.matrix);
  if (color !== undefined) m.setColorAt(i, new THREE.Color(color));
}

function instancias(geometria: THREE.BufferGeometry, material: THREE.Material, cuantas: number, nombre: string): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(geometria, material, Math.max(cuantas, 1));
  m.count = cuantas;
  m.name = nombre;
  return m;
}

export function crearOficinas(): { grupo: THREE.Group; animar(t: number): void } {
  const grupo = new THREE.Group();
  grupo.name = 'oficinas';
  const plantas = generarOficinas(SEMILLA_OFICINAS);

  // Lo fijo de las dos torres, en dos mallas: la obra (con sus colores) y las luces.
  const obra: THREE.BufferGeometry[] = [];
  const luces: THREE.BufferGeometry[] = [];
  for (const lado of [-1, 1] as const) {
    const f = crearFranja(lado, plantas.filter((p) => p.lado === lado));
    obra.push(...f.obra);
    luces.push(...f.luces);
  }
  // Algo de brillo propio: dentro hay luz (el sol no entra igual por la sombra de la torre).
  const mallaObra = new THREE.Mesh(juntar(obra), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: 0x2a2826 }));
  const mallaLuces = new THREE.Mesh(juntar(luces), new THREE.MeshBasicMaterial({ color: 0xfff6e2 }));

  // Las piezas que se repiten: mesas, pantallas, oficinistas (cuerpo y cabeza), macetas.
  const puestos = plantas.flatMap((p) => p.puestos.map((s) => ({ p, s })));
  const sentados = puestos.filter(({ s }) => s.persona !== null);
  const macetas = plantas.flatMap((p) => p.macetas.map((x) => ({ p, x })));
  const caminantes = plantas.filter((p) => p.caminante).map((p) => ({ p, c: p.caminante as Caminante }));

  const material = (color: number, emissive = 0x000000) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, emissive });
  const mesas = instancias(mesa(), material(0xd9d2c3, 0x201e1a), puestos.length, 'mesas');
  const pantallas = instancias(caja(-0.32, 0.32, 0.8, 1.2, -0.03, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff }), puestos.length, 'pantallas');
  const cuerpos = instancias(cuerpoSentado(), material(0xffffff, 0x151515), sentados.length, 'oficinistas');
  const sillas = instancias(silla(), material(0x2b2e33), sentados.length, 'sillas');
  const cabezas = instancias(caja(-0.11, 0.11, 0, 0.24, -0.11, 0.11), material(0xffffff, 0x151515), sentados.length + caminantes.length, 'cabezas');
  const andando = instancias(cuerpoDePie(), material(0xffffff, 0x151515), caminantes.length, 'caminantes');
  const tiestos = instancias(new THREE.CylinderGeometry(0.22, 0.17, 0.45, 8).translate(0, 0.22, 0), material(0x8a5a3c), macetas.length, 'tiestos');
  const hojas = instancias(new THREE.IcosahedronGeometry(0.45, 0).translate(0, 0.95, 0), material(0x3f7a3a, 0x0b1a0a), macetas.length, 'hojas');

  puestos.forEach(({ p, s }, i) => {
    colocar(mesas, i, s.x, p.y, Z_CRISTAL + FILA.mesa);
    colocar(pantallas, i, s.x, p.y, Z_CRISTAL + FILA.pantalla, 0, PANTALLA[i % PANTALLA.length]!);
  });
  sentados.forEach(({ p, s }, i) => {
    colocar(cuerpos, i, s.x, p.y, Z_CRISTAL + FILA.persona, 0, ROPA[s.persona! % COLORES_ROPA]!);
    colocar(sillas, i, s.x, p.y, Z_CRISTAL + FILA.persona);
    colocar(cabezas, i, s.x, p.y + 1.07, Z_CRISTAL + FILA.persona, 0, PELO[i % PELO.length]!);
  });
  macetas.forEach(({ p, x }, i) => {
    colocar(tiestos, i, x, p.y, Z_CRISTAL + FONDO_OFICINAS - 0.6);
    colocar(hojas, i, x, p.y, Z_CRISTAL + FONDO_OFICINAS - 0.6);
  });
  caminantes.forEach(({ c }, i) => {
    andando.setColorAt(i, new THREE.Color(ROPA[c.ropa % COLORES_ROPA]!));
    cabezas.setColorAt(sentados.length + i, new THREE.Color(PELO[(i + 3) % PELO.length]!));
  });

  // Quien camina: va y vuelve por el pasillo, con un saltito al andar.
  const ponerCaminantes = (t: number) => {
    caminantes.forEach(({ p, c }, i) => {
      const { x, sentido } = posicionCaminante(c, t);
      const bote = Math.abs(Math.sin((t + c.fase) * 7)) * 0.05;
      const giro = sentido > 0 ? Math.PI / 2 : -Math.PI / 2;
      colocar(andando, i, x, p.y + bote, Z_CRISTAL + FILA.pasillo, giro);
      colocar(cabezas, sentados.length + i, x, p.y + 1.52 + bote, Z_CRISTAL + FILA.pasillo, giro);
    });
    andando.instanceMatrix.needsUpdate = true;
    cabezas.instanceMatrix.needsUpdate = true;
  };
  ponerCaminantes(0);

  const piezas = [mesas, pantallas, cuerpos, sillas, cabezas, andando, tiestos, hojas];
  for (const m of piezas) {
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    // Los que caminan se mueven por toda su planta: la esfera, la de toda la franja (no se recalcula cada fotograma).
    m.computeBoundingSphere();
  }
  andando.boundingSphere = cabezas.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, TORRES.alto / 2, Z_CRISTAL), TORRES.separacion / 2 + TORRES.ancho + TORRES.alto);
  grupo.add(mallaObra, mallaLuces, ...piezas);
  return { grupo, animar: ponerCaminantes };
}
