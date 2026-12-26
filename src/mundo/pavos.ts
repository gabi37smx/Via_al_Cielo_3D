/*
 * Los PAVOS REALES de la India que se ven (decisión 152): el cuerpo azul
 * tornasolado, el cuello largo con su corona de plumitas y la cola larga
 * recogida, que cuelga por un lado de la repisa. El que se va a lanzar se
 * vuelve hacia ti y ABRE LA COLA en abanico, con todos sus ojos (el aviso);
 * vuela con ella medio abierta, batiendo las alas, y se vuelve a su repisa.
 * Con instancias: 4 llamadas para todos y el halo. Qué hace cada uno sale de
 * reglas/pavos.ts (el vuelo, de reglas/buhos.ts).
 */
import * as THREE from 'three';
import { enElArco, type Picado } from '../reglas/buhos.ts';
import { PAVOS, type Pavo } from '../reglas/pavos.ts';
import { barra, fundir, mate } from './formas.ts';

const TAMANO = 1.2;
const AZUL = 0x1848c8;
const VERDE = 0x1f8a5a;

const de = (color: number, ...piezas: THREE.BufferGeometry[]) => piezas.map((g) => new THREE.Mesh(g, mate(color)));
const bola = (r: number, x: number, y: number, z: number, ex = 1, ey = 1, ez = 1) => new THREE.SphereGeometry(r, r < 0.06 ? 6 : 10, r < 0.06 ? 4 : 7).scale(ex, ey, ez).translate(x, y, z);
/** Una pluma con su ojo, hacia +y desde el origen, de `largo` m y plana en z. */
function pluma(largo: number, ancho: number): THREE.Mesh[] {
  const ovalo = (r: number, y: number, z: number, alto = 1.35) => [new THREE.CircleGeometry(r, 9).scale(1, alto, 1).translate(0, y, z), new THREE.CircleGeometry(r, 9).scale(1, alto, 1).rotateY(Math.PI).translate(0, y, -z)];
  return [
    ...de(VERDE, new THREE.ConeGeometry(ancho * 0.62, largo, 4).scale(1, 1, 0.08).rotateX(Math.PI).translate(0, largo / 2, 0)),
    ...de(0x6ab83a, ...ovalo(ancho * 0.62, largo - ancho * 0.6, 0.012)),
    ...de(0xd8a02c, ...ovalo(ancho * 0.44, largo - ancho * 0.6, 0.018)),
    ...de(0x22c0d0, ...ovalo(ancho * 0.3, largo - ancho * 0.6, 0.024)),
    ...de(0x141c70, ...ovalo(ancho * 0.17, largo - ancho * 0.66, 0.03)),
  ];
}
const mover = (m: THREE.Mesh[], f: (g: THREE.BufferGeometry) => void) => (m.forEach((x) => f(x.geometry)), m);

export function crearPavos(pavos: readonly Pavo[]) {
  const n = pavos.length;
  // El cuerpo (los pies en y = 0, mirando a +z).
  const cuerpo = fundir([
    ...de(AZUL, bola(0.2, 0, 0.42, 0, 0.9, 0.9, 1.35), barra([0, 0.48, 0.16], [0, 0.78, 0.27], 0.085), bola(0.1, 0, 0.6, 0.2, 0.95, 1.5, 0.95), bola(0.085, 0, 0.86, 0.29, 0.95, 1, 1.15)),
    ...de(VERDE, bola(0.17, 0, 0.47, -0.16, 0.95, 0.8, 1.1)),
    ...de(0xffffff, ...[-1, 1].flatMap((s) => [bola(0.03, s * 0.068, 0.895, 0.31, 0.5, 0.45, 1.4), bola(0.026, s * 0.068, 0.84, 0.31, 0.5, 0.45, 1.2)])),
    ...de(0x101014, ...[-1, 1].map((s) => bola(0.019, s * 0.075, 0.87, 0.325))),
    ...de(0x8a8478, new THREE.ConeGeometry(0.028, 0.12, 5).rotateX(Math.PI / 2 + 0.2).translate(0, 0.85, 0.43), ...[-1, 1].flatMap((s) => [barra([s * 0.08, 0.28, 0.02], [s * 0.08, 0.02, 0.04], 0.018), barra([s * 0.08, 0.02, 0.04], [s * 0.08, 0.015, 0.13], 0.016)])),
    // La corona: palitos con su bolita turquesa.
    ...[-2, -1, 0, 1, 2].flatMap((k) => [...de(0x2a3a5a, barra([0, 0.92, 0.27], [k * 0.035, 1.05, 0.24], 0.006)), ...de(0x22c0d0, bola(0.021, k * 0.037, 1.065, 0.238))]),
  ]);
  // La cola recogida: un manojo de plumas largas hacia atrás, que cae.
  const recogida = fundir([-3, -2, -1, 0, 1, 2, 3].flatMap((k) => mover(pluma(1.35 - Math.abs(k) * 0.09, 0.17), (g) => g.rotateX(-Math.PI / 2 - 0.62).rotateY(k * 0.055).translate(0, 0.46 + Math.abs(k) * -0.008, -0.2))));
  // El abanico: dos filas de plumas, en pie detrás del cuerpo.
  const abanico = fundir([
    ...Array.from({ length: 17 }, (_, k) => mover(pluma(1.32, 0.23), (g) => g.rotateZ((k - 8) * 0.2).translate(0, 0.42, -0.2))).flat(),
    ...Array.from({ length: 12 }, (_, k) => mover(pluma(0.92, 0.19), (g) => g.rotateZ((k - 5.5) * 0.25).translate(0, 0.42, -0.15))).flat(),
  ]);
  // Un ala (hacia +x): canela con la punta oscura.
  const plano = (p: readonly (readonly [number, number])[], y: number) => {
    const v: number[] = [];
    for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0]!, p[i]!, p[i + 1]!]) v.push(q[0], y, q[1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  };
  const ala = fundir([...de(0xc07a3c, plano([[0, 0.16], [0.35, 0.22], [0.66, 0.1], [0.78, -0.08], [0.5, -0.22], [0, -0.18]], 0)), ...de(0x1a5a80, plano([[0, 0.14], [0.3, 0.17], [0.3, -0.02], [0, -0.06]], 0.008)), ...de(0x3a2a20, plano([[0.5, -0.2], [0.72, -0.04], [0.82, -0.1], [0.62, -0.28]], 0.008))]);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide });
  const cuerpos = new THREE.InstancedMesh(cuerpo.geometry, material, n);
  const recogidas = new THREE.InstancedMesh(recogida.geometry, material, n);
  // Solo abre la cola uno a la vez.
  const abierta = new THREE.Mesh(abanico.geometry, material);
  const alas = new THREE.InstancedMesh(ala.geometry, material, n * 2);
  const partes = [cuerpos, recogidas, alas];
  for (const m of [...partes, abierta]) {
    m.frustumCulled = false; // se mueven
    m.castShadow = true;
  }
  abierta.matrixAutoUpdate = false;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,236,130,0.8)');
  g.addColorStop(0.5, 'rgba(255,206,50,0.35)');
  g.addColorStop(1, 'rgba(255,190,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  halo.visible = false;
  const grupo = new THREE.Group();
  grupo.name = 'pavos';
  grupo.add(...partes, abierta, halo);

  const base = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const nada = new THREE.Matrix4().makeScale(0, 0, 0);
  const espejo = new THREE.Matrix4().makeScale(-1, 1, 1);
  const giro = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3();
  const tam = new THREE.Vector3(TAMANO, TAMANO, TAMANO);

  return {
    grupo,
    /** `picado`: el pavo que se lanza (y por dónde va); `presa`: a quien mira. */
    actualizar(tiempo: number, picado: Picado, presa: { x: number; y: number; z: number }) {
      halo.visible = picado.fase === 'avisa' || picado.fase === 'pica';
      abierta.visible = false;
      pavos.forEach((b, i) => {
        const suyo = picado.buho === b.id;
        const vuela = suyo && (picado.fase === 'pica' || picado.fase === 'vuelve');
        // Posado, de lado: mira hacia la subida y la cola le cuelga por fuera. Picotea y se yergue.
        const posado = (-b.lado * Math.PI) / 2 - b.lado * 0.25;
        let rumbo = posado;
        let cabeceo = Math.max(Math.sin(tiempo * 0.7 + i * 2.1) - 0.75, 0) * 1.1;
        let abre = 0;
        pos.set(b.x, b.y, b.z);
        if (vuela) {
          const sentido = picado.fase === 'pica' ? 1 : -1;
          const p2 = enElArco(picado.a, picado.b, picado.c, Math.min(Math.max(picado.q + 0.04 * sentido, 0), 1));
          const [dx, dz] = [p2.x - picado.x, p2.z - picado.z];
          if (Math.hypot(dx, dz) > 1e-4) rumbo = Math.atan2(dx, dz);
          cabeceo = 0.25;
          pos.set(picado.x, picado.y - PAVOS.alto, picado.z);
          abre = picado.fase === 'pica' ? 0.8 : 0;
        } else if (suyo && picado.fase === 'avisa') {
          // El aviso: se vuelve hacia ti y abre la cola de golpe, temblando.
          const u = Math.min(picado.t / (PAVOS.aviso * 0.45), 1);
          let d = Math.atan2(presa.x - b.x, presa.z - b.z) - posado;
          d = ((((d + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
          rumbo = posado + d * u;
          cabeceo = -0.08;
          abre = u * (1 + Math.sin(tiempo * 30) * 0.03);
        }
        base.compose(pos, giro.setFromEuler(euler.set(cabeceo, rumbo, 0)), tam);
        cuerpos.setMatrixAt(i, base);
        recogidas.setMatrixAt(i, abre > 0.05 ? nada : base);
        if (abre > 0.05) {
          abierta.visible = true;
          // Se abre como un abanico: de un manojo hacia arriba a la rueda entera.
          abierta.matrix.multiplyMatrices(base, local.makeScale(0.15 + 0.85 * abre, 0.35 + 0.65 * abre, 1));
        }
        const aleteo = vuela ? Math.sin(tiempo * 15) * 0.8 + 0.15 : 0;
        for (const s of [1, -1]) {
          if (vuela) local.makeRotationZ(aleteo);
          else local.makeRotationFromEuler(euler.set(Math.PI / 2, 0, 0)).premultiply(tmp.makeRotationZ(-1.5)).premultiply(tmp.makeRotationX(-1.35)).scale(pos.set(0.6, 1, 1));
          local.setPosition(vuela ? 0.12 : 0.175, vuela ? 0.5 : 0.5, vuela ? 0 : 0.02);
          tmp.copy(base);
          if (s < 0) tmp.multiply(espejo);
          alas.setMatrixAt(i * 2 + (s < 0 ? 1 : 0), tmp.multiply(local));
        }
        if (suyo && halo.visible) {
          const p = vuela ? picado : { x: b.x, y: b.y + 0.7, z: b.z };
          halo.position.set(p.x, p.y, p.z + 0.35);
          halo.scale.setScalar(3 + Math.sin(tiempo * 14) * 0.25);
        }
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
    },
  };
}
