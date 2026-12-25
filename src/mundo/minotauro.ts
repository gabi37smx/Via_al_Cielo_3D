/*
 * El MINOTAURO de Grecia (decisión 150), el animal grande de su pantalla:
 * cuerpo de hombre enorme, cabeza de toro con los cuernos blancos y el aro en
 * el morro, pelo por los hombros y las piernas, pezuñas, el faldón de cuero con
 * su cinturón de bronce y el hacha doble de Creta (la «labrys») en la mano.
 * Trepa detrás de ti a brincos, como el tigre: se agacha y salta con los
 * brazos por delante, y echa vapor por la nariz. Uno solo: dónde va y cómo
 * salta lo dice mundo/animalGrande.ts.
 */
import * as THREE from 'three';
import { fundir, mate } from './formas.ts';
import type { SitioTigre } from './tigre.ts';

const PIEL = 0x8a5434;
const PELO = 0x3e2618;
const CUERNO = 0xf0e6cc;
const BRONCE = 0xc8923a;
const CUERO = 0x7a2f22;

export function crearMinotauro(sitio: SitioTigre) {
  const de = (color: number, ...piezas: THREE.BufferGeometry[]) => piezas.map((g) => new THREE.Mesh(g, mate(color)));
  const bola = (r: number, x: number, y: number, z: number, ex = 1, ey = 1, ez = 1) => new THREE.SphereGeometry(r, 12, 9).scale(ex, ey, ez).translate(x, y, z);
  const tubo = (r0: number, r1: number, largo: number) => new THREE.CylinderGeometry(r0, r1, largo, 10).translate(0, -largo / 2, 0);
  const lisa = (mallas: THREE.Mesh[]) => {
    const m = fundir(mallas);
    m.castShadow = true;
    return m;
  };
  const grupo = new THREE.Group();
  grupo.name = 'minotauro';
  const cuerpo = new THREE.Group();
  grupo.add(cuerpo);
  // El tronco (la cadera en y = 0): el vientre, el pecho, los hombros con su melena, el faldón y el cinturón.
  const tronco = new THREE.Group();
  tronco.position.y = 0.95;
  tronco.add(
    lisa([
      ...de(PIEL, bola(0.3, 0, 0.18, 0, 1, 1.1, 0.8), bola(0.42, 0, 0.62, 0.02, 1.1, 0.95, 0.78), bola(0.17, -0.18, 0.66, 0.27, 1.15, 0.9, 0.6), bola(0.17, 0.18, 0.66, 0.27, 1.15, 0.9, 0.6), ...[0.12, 0.3].flatMap((y) => [-1, 1].map((s) => bola(0.09, s * 0.09, y, 0.23, 1, 0.8, 0.5))), bola(0.2, -0.48, 0.82, 0), bola(0.2, 0.48, 0.82, 0)),
      ...de(PELO, bola(0.36, 0, 0.92, -0.12, 1.2, 0.8, 0.85), bola(0.22, 0, 0.62, -0.28, 1.3, 1.5, 0.6)),
      ...de(CUERO, new THREE.CylinderGeometry(0.3, 0.4, 0.42, 12, 1).translate(0, -0.18, 0)),
      ...de(BRONCE, new THREE.CylinderGeometry(0.315, 0.315, 0.1, 14).translate(0, 0.04, 0), bola(0.1, 0, 0.04, 0.29, 1, 1, 0.4)),
    ]),
  );
  // La cabeza de toro: el testuz con su flequillo, el morro claro, las orejas, los cuernos hacia delante y el aro.
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 1.08, 0.16);
  const cuerno = (s: number) => {
    const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.17, 0.2, 0), new THREE.Vector3(s * 0.42, 0.26, 0), new THREE.Vector3(s * 0.56, 0.44, 0.1), new THREE.Vector3(s * 0.52, 0.66, 0.2)]);
    const g = new THREE.TubeGeometry(curva, 10, 0.075, 8);
    // Se afina hacia la punta.
    const p = g.attributes.position!;
    const centro = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const u = Math.floor(i / 9) / 10;
      curva.getPointAt(Math.min(u, 1), centro);
      const k = 1 - 0.88 * u;
      p.setXYZ(i, centro.x + (p.getX(i) - centro.x) * k, centro.y + (p.getY(i) - centro.y) * k, centro.z + (p.getZ(i) - centro.z) * k);
    }
    g.computeVertexNormals();
    return g;
  };
  cabeza.add(
    lisa([
      ...de(PELO, bola(0.25, 0, 0.12, 0.02, 1, 1, 1.05), bola(0.12, 0, 0.3, 0.12, 1.3, 0.8, 1), ...[-1, 1].map((s) => bola(0.1, s * 0.3, 0.1, -0.02, 1.4, 0.55, 0.5))),
      ...de(PIEL, bola(0.17, 0, 0, 0.24, 0.95, 0.85, 1.25)),
      ...de(0xc89a78, bola(0.145, 0, -0.05, 0.4, 1.15, 0.8, 0.7)),
      ...de(0x2a1810, bola(0.03, -0.07, -0.03, 0.5), bola(0.03, 0.07, -0.03, 0.5)),
      ...de(CUERNO, cuerno(-1), cuerno(1)),
      ...de(BRONCE, new THREE.TorusGeometry(0.065, 0.014, 6, 14).translate(0, -0.12, 0.5)),
    ]),
  );
  const ojos = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3a1e }));
  const ojo2 = ojos.clone();
  ojos.position.set(-0.13, 0.13, 0.23);
  ojo2.position.set(0.13, 0.13, 0.23);
  cabeza.add(ojos, ojo2);
  tronco.add(cabeza);
  // Los brazos (giran en el hombro, con el codo doblado); en la mano derecha, el hacha doble.
  const brazos = [-1, 1].map((s) => {
    const hombro = new THREE.Group();
    hombro.position.set(s * 0.52, 0.8, 0);
    const codo = new THREE.Group();
    codo.position.y = -0.46;
    codo.rotation.x = -0.7;
    hombro.add(lisa([...de(PIEL, tubo(0.15, 0.12, 0.48), bola(0.16, 0, -0.18, 0.02))]), codo);
    codo.add(lisa([...de(PIEL, tubo(0.125, 0.085, 0.44), bola(0.115, 0, -0.5, 0)), ...de(BRONCE, new THREE.CylinderGeometry(0.115, 0.1, 0.16, 10).translate(0, -0.33, 0))]));
    if (s > 0) {
      const filo = (l: number) => {
        const f = new THREE.Shape();
        f.moveTo(0, -0.07);
        f.quadraticCurveTo(l * 0.2, -0.12, l * 0.36, -0.3);
        f.quadraticCurveTo(l * 0.52, 0, l * 0.36, 0.3);
        f.quadraticCurveTo(l * 0.2, 0.12, 0, 0.07);
        return new THREE.ExtrudeGeometry(f, { depth: 0.04, bevelEnabled: false }).translate(0, 0.78, -0.02);
      };
      const hacha = lisa([...de(0x5a3a22, new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8).translate(0, 0.25, 0)), ...de(0xd8b060, filo(1), filo(-1).scale(1, 1, 1))]);
      hacha.traverse((o) => ((o as THREE.Mesh).material && (((o as THREE.Mesh).material as THREE.Material).side = THREE.DoubleSide)));
      hacha.position.set(0, -0.5, 0.05);
      hacha.rotation.x = 1.5;
      codo.add(hacha);
    }
    return hombro;
  });
  tronco.add(...brazos);
  // Las piernas: peludas, con la pantorrilla hacia atrás y la pezuña.
  const piernas = [-1, 1].map((s) => {
    const cadera = new THREE.Group();
    cadera.position.set(s * 0.2, 0.95, 0);
    const rodilla = new THREE.Group();
    rodilla.position.y = -0.44;
    cadera.add(lisa([...de(PELO, tubo(0.19, 0.13, 0.48))]), rodilla);
    rodilla.add(lisa([...de(PELO, tubo(0.13, 0.08, 0.42), bola(0.1, 0, -0.38, 0)), ...de(0x201612, new THREE.CylinderGeometry(0.085, 0.13, 0.13, 8).translate(0, -0.46, 0.03))]));
    return { cadera, rodilla };
  });
  const cola = lisa([...de(PELO, new THREE.CylinderGeometry(0.03, 0.02, 0.7, 6).translate(0, -0.35, 0), bola(0.07, 0, -0.74, 0, 1, 1.6, 1))]);
  cola.position.set(0, 1, -0.3);
  // El vapor de la nariz: dos nubecitas que salen y se deshacen.
  const vapor = new THREE.Group();
  const nube = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
  for (const s of [-1, 1]) {
    const v = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), nube);
    v.userData.lado = s;
    vapor.add(v);
  }
  cabeza.add(vapor);
  cuerpo.add(tronco, ...piernas.map((p) => p.cadera), cola);

  return {
    grupo,
    actualizar(tiempo: number) {
      grupo.position.set(sitio.x, sitio.y, sitio.z);
      grupo.rotation.y = sitio.rumbo;
      grupo.scale.setScalar(sitio.tamano);
      const aire = sitio.salta >= 0;
      const q = aire ? sitio.salta : 0;
      const estira = aire ? 1 - Math.abs(q - 0.5) * 2 : 0;
      // En el aire: estirado, el hacha en alto; en el suelo, agachado como para embestir, rascando con la pezuña.
      cuerpo.position.y = aire ? 0 : -0.16 + Math.sin(tiempo * 5) * 0.015;
      tronco.rotation.x = aire ? 0.35 - 0.35 * estira : 0.55;
      cabeza.rotation.x = aire ? -0.1 : 0.1 + Math.sin(tiempo * 3) * 0.12;
      brazos.forEach((b, k) => {
        b.rotation.x = aire ? -0.6 - 1.7 * estira : -0.25 + Math.sin(tiempo * 4 + k * 2) * 0.12;
        b.rotation.z = (k ? 1 : -1) * (0.25 + 0.2 * estira);
      });
      piernas.forEach((p, k) => {
        p.cadera.rotation.x = aire ? (k ? 0.5 : -0.9) * (0.4 + 0.6 * estira) : -0.75 + (k ? Math.max(Math.sin(tiempo * 6), 0) * 0.35 : 0);
        p.rodilla.rotation.x = aire ? 0.9 - 0.4 * estira : 1.05;
      });
      cola.rotation.set(0.5 + Math.sin(tiempo * 2.6) * 0.2, 0, Math.sin(tiempo * 3.4) * 0.45);
      const s = (tiempo * 1.4) % 1;
      nube.opacity = 0.55 * (1 - s);
      for (const v of vapor.children) {
        v.position.set((v.userData.lado as number) * (0.09 + 0.18 * s), -0.03 + 0.12 * s, 0.52 + 0.4 * s);
        v.scale.setScalar(0.5 + 1.4 * s);
      }
    },
  };
}
