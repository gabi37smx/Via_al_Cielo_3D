/*
 * El ASCENSOR DE PRUEBA de la Torre Eiffel que se ve (decisión 095): una torre
 * de celosía del mismo hierro que la Eiffel (cuatro columnas, travesaños y
 * cruces cada 6 m), la caseta de las máquinas arriba, la cabina de cristal con
 * su marco y sus puertas de dos hojas (abajo al sur, arriba al norte) que se
 * abren hacia los lados, y la pasarela con barandilla hasta la segunda
 * plataforma. Va dentro del grupo de París (marco de París, y = 0 el suelo).
 * Lo que hace sale de reglas/ascensor.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ALTO_TORRE_ASCENSOR, ASCENSOR, COLUMNAS_ASCENSOR, PASARELA_ASCENSOR, alturaCabina, puertasAscensor, type Ascensor } from '../reglas/ascensor.ts';
import { SUELO_PARIS } from '../reglas/paris.ts';

const HIERRO = 0x7a4f33;

function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/** Una barra de `a` a `b` (para las cruces de la celosía). */
function barra(a: THREE.Vector3, b: THREE.Vector3, grueso: number): THREE.BufferGeometry {
  const largo = a.distanceTo(b);
  const g = new THREE.BoxGeometry(grueso, largo, grueso);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return g.applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

export interface AscensorVista {
  grupo: THREE.Group;
  pintar(a: Ascensor): void;
}

export function crearAscensorVista(): AscensorVista {
  const grupo = new THREE.Group();
  grupo.name = 'ascensor';
  const A = ASCENSOR;
  const alto = ALTO_TORRE_ASCENSOR - SUELO_PARIS;
  const arriba = A.arriba - SUELO_PARIS;

  // La torre de celosía: las cuatro columnas, y cada 6 m un anillo de travesaños y una cruz en las caras este y oeste.
  const hierro: THREE.BufferGeometry[] = COLUMNAS_ASCENSOR.map((c) => caja(c.x0, c.x1, 0, alto, c.z0, c.z1));
  const cx = (c: (typeof COLUMNAS_ASCENSOR)[number]) => (c.x0 + c.x1) / 2;
  const cz = (c: (typeof COLUMNAS_ASCENSOR)[number]) => (c.z0 + c.z1) / 2;
  const [so, no, se, ne] = COLUMNAS_ASCENSOR as unknown as [(typeof COLUMNAS_ASCENSOR)[number], (typeof COLUMNAS_ASCENSOR)[number], (typeof COLUMNAS_ASCENSOR)[number], (typeof COLUMNAS_ASCENSOR)[number]];
  for (let y = 6; y < alto; y += 6) {
    for (const [p, q] of [[so, se], [no, ne], [so, no], [se, ne]] as const) hierro.push(barra(new THREE.Vector3(cx(p), y, cz(p)), new THREE.Vector3(cx(q), y, cz(q)), 0.14));
    // Las cruces, solo en los lados (este y oeste): por el sur y el norte pasa la gente.
    for (const [p, q] of [[so, no], [se, ne]] as const) {
      hierro.push(barra(new THREE.Vector3(cx(p), y - 6, cz(p)), new THREE.Vector3(cx(q), y, cz(q)), 0.09));
      hierro.push(barra(new THREE.Vector3(cx(q), y - 6, cz(q)), new THREE.Vector3(cx(p), y, cz(p)), 0.09));
    }
  }
  // La caseta de las máquinas, arriba del todo.
  const f = A.fuera;
  hierro.push(caja(f.x0 - 0.4, f.x1 + 0.4, alto - 0.3, alto + 1.6, f.z0 - 0.4, f.z1 + 0.4));
  // La pasarela: el suelo, la barandilla (pasamanos y barrotes) y sus vigas.
  const P = PASARELA_ASCENSOR.rect;
  hierro.push(caja(P.x0, P.x1, arriba - 0.3, arriba, P.z0, P.z1));
  for (const x of [P.x0, P.x1]) {
    hierro.push(caja(x - 0.04, x + 0.04, arriba + PASARELA_ASCENSOR.barandilla - 0.06, arriba + PASARELA_ASCENSOR.barandilla, P.z0, P.z1 - 0.4));
    for (let z = P.z0 + 0.5; z < P.z1 - 0.4; z += 1.2) hierro.push(caja(x - 0.03, x + 0.03, arriba, arriba + PASARELA_ASCENSOR.barandilla, z - 0.03, z + 0.03));
    hierro.push(barra(new THREE.Vector3(x, arriba - 0.3, P.z0), new THREE.Vector3(x, arriba - 2.5, P.z0 + 2.5), 0.12));
  }
  const materialHierro = new THREE.MeshStandardMaterial({ color: HIERRO, roughness: 0.65, metalness: 0.35 });
  const torre = new THREE.Mesh(mergeGeometries(hierro.map((g) => g.toNonIndexed())), materialHierro);
  torre.castShadow = true;
  torre.receiveShadow = true;
  grupo.add(torre);

  // La cabina: el suelo y el techo, los cuatro postes del marco, los cristales de los lados y las puertas.
  const cabina = new THREE.Group();
  grupo.add(cabina);
  const d = A.dentro;
  const w = A.pared;
  const marco = [
    caja(f.x0, f.x1, -0.15, 0, f.z0, f.z1),
    caja(f.x0, f.x1, A.alto, A.alto + 0.15, f.z0, f.z1),
    ...[f.x0, d.x1].flatMap((x) => [f.z0, d.z1].map((z) => caja(x, x + w, 0, A.alto, z, z + w))),
    // Los zócalos de los lados y el pasamanos de dentro.
    caja(f.x0, d.x0, 0, 0.25, d.z0, d.z1),
    caja(d.x1, f.x1, 0, 0.25, d.z0, d.z1),
    caja(d.x0 + 0.02, d.x0 + 0.08, 0.95, 1.0, d.z0 + 0.2, d.z1 - 0.2),
    caja(d.x1 - 0.08, d.x1 - 0.02, 0.95, 1.0, d.z0 + 0.2, d.z1 - 0.2),
  ];
  const materialMarco = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.4, metalness: 0.6 });
  const mallaMarco = new THREE.Mesh(mergeGeometries(marco.map((g) => g.toNonIndexed())), materialMarco);
  mallaMarco.castShadow = true;
  cabina.add(mallaMarco);
  const cristal = new THREE.MeshStandardMaterial({ color: 0xbfe3f2, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const lados = new THREE.Mesh(mergeGeometries([caja(f.x0 + 0.05, f.x0 + 0.12, 0.25, A.alto, d.z0, d.z1), caja(f.x1 - 0.12, f.x1 - 0.05, 0.25, A.alto, d.z0, d.z1)]), cristal);
  cabina.add(lados);
  // Las puertas: dos hojas de cristal con marco por puerta, que se apartan hacia los lados.
  const hojaGeo = mergeGeometries([caja(-A.medio / 2, A.medio / 2, 0, A.alto, -0.03, 0.03)]);
  const hojas: { malla: THREE.Mesh; lado: number; parada: 0 | 1 }[] = [];
  for (const parada of [0, 1] as const) {
    const z = parada === 0 ? d.z0 - w / 2 : d.z1 + w / 2;
    for (const lado of [-1, 1]) {
      const malla = new THREE.Mesh(hojaGeo, cristal);
      malla.position.set(A.x + (lado * A.medio) / 2, 0, z);
      cabina.add(malla);
      hojas.push({ malla, lado, parada });
    }
  }
  // Una luz cálida en el techo de la cabina (un panel que brilla).
  const luz = new THREE.Mesh(caja(A.x - 0.5, A.x + 0.5, A.alto - 0.03, A.alto, A.z - 0.5, A.z + 0.5), new THREE.MeshBasicMaterial({ color: 0xfff1c4 }));
  cabina.add(luz);

  return {
    grupo,
    pintar(a) {
      cabina.position.y = alturaCabina(a) - SUELO_PARIS;
      const abiertas = puertasAscensor(a);
      for (const h of hojas) {
        const abre = h.parada === a.parada && a.fase !== 'moviendo' ? abiertas : 0;
        h.malla.position.x = A.x + h.lado * (A.medio / 2 + abre * (A.medio / 2 - 0.05));
      }
    },
  };
}
