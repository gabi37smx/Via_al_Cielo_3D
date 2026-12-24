/*
 * El TIGRE SIBERIANO gigante de Rusia (decisión 146), el animal grande de su
 * pantalla: naranja claro con rayas negras, la barriga, el morro y las
 * mejillas blancas, las orejas redondas con su mancha blanca detrás y la cola
 * larga y anillada. Trepa detrás de ti a saltos, como el canguro y el mono
 * gigantes: se agazapa y se estira en el aire, las patas de delante por
 * delante. Uno solo: dónde va y cómo salta lo dice mundo/animalGrande.ts.
 */
import * as THREE from 'three';
import { lienzo } from './formas.ts';

/** Dónde está el tigre (en el mundo), hacia dónde mira y cómo va su salto (−1: en el suelo; 0-1, en el aire). */
export interface SitioTigre {
  x: number;
  y: number;
  z: number;
  rumbo: number;
  salta: number;
  tamano: number;
}

/**
 * El pelaje: naranja, con rayas negras que dan la vuelta al cuerpo (en la
 * cápsula, la x del lienzo va alrededor y la y, a lo largo), dobles, que se
 * afinan y no llegan a cerrarse (la barriga blanca es otra pieza).
 */
function texturaRayas(): THREE.CanvasTexture {
  return lienzo(256, 256, (ctx) => {
    ctx.fillStyle = '#e8842e';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#1a1410';
    for (let i = 0; i < 11; i++) {
      const y = 14 + i * 22;
      for (const [x0, x1] of [[10, 118], [138, 246]] as const) {
        ctx.beginPath();
        ctx.moveTo(x0, y + 3);
        for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, y + Math.sin(x * 0.07 + i) * 4 - 3 * Math.sin(((x - x0) / (x1 - x0)) * Math.PI));
        for (let x = x1; x >= x0; x -= 6) ctx.lineTo(x, y + Math.sin(x * 0.07 + i) * 4 + 3 * Math.sin(((x - x0) / (x1 - x0)) * Math.PI));
        ctx.fill();
      }
    }
  });
}

export function crearTigre(sitio: SitioTigre) {
  const rayas = new THREE.MeshStandardMaterial({ map: texturaRayas(), roughness: 0.9 });
  const naranja = new THREE.MeshStandardMaterial({ color: 0xe6812e, roughness: 0.9 });
  const blanco = new THREE.MeshStandardMaterial({ color: 0xf8f2ea, roughness: 0.95 });
  const negro = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.7 });
  const verde = new THREE.MeshStandardMaterial({ color: 0xd8e04a, emissive: 0x4a5010, roughness: 0.4 });
  const grupo = new THREE.Group();
  grupo.name = 'tigre-gigante';
  const cuerpo = new THREE.Group();
  grupo.add(cuerpo);
  // El tronco (la textura da la vuelta alrededor: las rayas, de arriba abajo por los lados).
  const tronco = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.9, 6, 14).rotateX(Math.PI / 2), rayas);
  tronco.position.y = 0.72;
  const barriga = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8).scale(0.26, 0.16, 0.62), new THREE.MeshStandardMaterial({ color: 0xf8f2ea, roughness: 0.95 }));
  barriga.position.y = 0.52;
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 0.92, 0.78);
  const craneo = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10).scale(1, 0.9, 1), rayas);
  const morro = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8).scale(1.1, 0.8, 1), blanco);
  morro.position.set(0, -0.08, 0.2);
  const nariz = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(1.2, 0.8, 1), new THREE.MeshStandardMaterial({ color: 0xc86a6a, roughness: 0.6 }));
  nariz.position.set(0, -0.03, 0.34);
  const mejillas = [-1, 1].map((s) => {
    const q = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6).scale(1, 0.8, 0.7), blanco);
    q.position.set(s * 0.17, -0.1, 0.08);
    return q;
  });
  const orejas = [-1, 1].flatMap((s) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6).scale(1, 1, 0.45), naranja);
    o.position.set(s * 0.17, 0.2, -0.04);
    const mancha = new THREE.Mesh(new THREE.CircleGeometry(0.04, 10), blanco);
    mancha.position.set(s * 0.17, 0.2, -0.085);
    mancha.rotation.y = Math.PI;
    return [o, mancha];
  });
  const ojos = [-1, 1].map((s) => {
    const q = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), verde);
    q.position.set(s * 0.1, 0.06, 0.22);
    return q;
  });
  cabeza.add(craneo, morro, nariz, ...mejillas, ...orejas, ...ojos);
  // Las patas: gruesas, con la pata blanca; cada una gira en su hombro o su cadera.
  const patas = ([[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.42], [0.2, -0.42]] as const).map(([x, z]) => {
    const g = new THREE.Group();
    g.position.set(x, 0.72, z);
    const pierna = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.66, 8).translate(0, -0.33, 0), rayas);
    const pie = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6).scale(1, 0.6, 1.3).translate(0, -0.68, 0.04), blanco);
    g.add(pierna, pie);
    return g;
  });
  // La cola: larga, en tres tramos, con los anillos negros y la punta negra.
  const cola = new THREE.Group();
  cola.position.set(0, 0.85, -0.78);
  let tramo: THREE.Object3D = cola;
  const tramos: THREE.Group[] = [];
  for (let k = 0; k < 3; k++) {
    const t = new THREE.Group();
    const trozo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.32, 8).rotateX(Math.PI / 2).translate(0, 0, -0.16), naranja);
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.018, 6, 12), negro);
    anillo.position.z = -0.24;
    t.add(trozo, anillo);
    if (k === 2) {
      const punta = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), negro);
      punta.position.z = -0.32;
      t.add(punta);
    }
    tramo.add(t);
    if (k > 0) t.position.z = -0.32;
    tramos.push(t);
    tramo = t;
  }
  cuerpo.add(tronco, barriga, cabeza, ...patas, cola);
  grupo.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });

  return {
    grupo,
    actualizar(tiempo: number) {
      grupo.position.set(sitio.x, sitio.y, sitio.z);
      grupo.rotation.y = sitio.rumbo;
      grupo.scale.setScalar(sitio.tamano);
      const aire = sitio.salta >= 0;
      const q = aire ? sitio.salta : 0;
      // En el aire: estirado y cabeceando con el arco; en el suelo, agazapado, la cabeza baja y la cola que se mueve.
      cuerpo.rotation.x = aire ? (q - 0.5) * 0.6 : 0;
      cuerpo.position.y = aire ? 0.05 : -0.12 + Math.sin(tiempo * 4) * 0.02;
      cabeza.rotation.x = aire ? -0.15 : 0.18;
      const estira = aire ? 1 - Math.abs(q - 0.5) * 2 : 0;
      patas.forEach((g, k) => {
        const delante = k < 2;
        g.rotation.x = aire ? (delante ? -1 : 1) * (0.5 + 0.7 * estira) : (delante ? 0.25 : -0.35) + Math.sin(tiempo * 5 + k) * 0.06;
      });
      tramos.forEach((t, k) => {
        t.rotation.x = 0.35 + Math.sin(tiempo * 2.4 - k * 0.8) * 0.25 * (aire ? 0.4 : 1);
        t.rotation.y = Math.sin(tiempo * 1.7 - k) * 0.3;
      });
    },
  };
}
