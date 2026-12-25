/*
 * Los BÚHOS de Grecia que se ven (decisión 150): el mochuelo de Atenea, gris
 * pardo moteado, redondo, con el disco de la cara claro, los ojos amarillos
 * enormes y las cejas blancas. Posados en su repisa, miran a un lado y a otro;
 * el que se va a lanzar GIRA LA CABEZA del todo, con los ojos encendidos y un
 * halo amarillo detrás; en el picado, con las alas medio cerradas; y vuelve
 * aleteando. Con instancias: 4 llamadas para todos y el halo. Qué hace cada
 * uno sale de reglas/buhos.ts.
 */
import * as THREE from 'three';
import { BUHOS, enElArco, type Buho, type Picado } from '../reglas/buhos.ts';
import { fundir, mate } from './formas.ts';

const TAMANO = 1.25;

export function crearBuhos(buhos: readonly Buho[]) {
  const n = buhos.length;
  const de = (color: number, ...piezas: THREE.BufferGeometry[]) => piezas.map((g) => new THREE.Mesh(g, mate(color)));
  const bola = (r: number, x: number, y: number, z: number, ex = 1, ey = 1, ez = 1) => new THREE.SphereGeometry(r, r < 0.06 ? 6 : 10, r < 0.06 ? 4 : 7).scale(ex, ey, ez).translate(x, y, z);
  const pardo = 0x8a7458;
  const crema = 0xf0e4cc;
  // El cuerpo (los pies en y = 0, mirando a +z): el pecho claro con sus pintas, la cola y las patas.
  const cuerpo = fundir([
    ...de(pardo, bola(0.2, 0, 0.27, 0, 0.95, 1.25, 0.9), new THREE.BoxGeometry(0.2, 0.05, 0.26).rotateX(0.75).translate(0, 0.08, -0.2)),
    ...de(crema, bola(0.165, 0, 0.25, 0.07, 0.9, 1.2, 0.85)),
    ...de(0x6a5440, ...[[-0.07, 0.3], [0.07, 0.3], [0, 0.22], [-0.09, 0.18], [0.09, 0.18], [0, 0.36]].map(([x, y]) => bola(0.022, x!, y!, 0.2 - Math.abs(x!) * 0.35, 0.7, 1.4, 0.6))),
    ...de(0xd8a040, bola(0.045, -0.08, 0.02, 0.08, 1, 0.5, 1.6), bola(0.045, 0.08, 0.02, 0.08, 1, 0.5, 1.6)),
  ]);
  // La cabeza (gira en el cuello, en su origen): el disco de la cara, las cejas, los penachos y el pico.
  const cabeza = fundir([
    ...de(pardo, bola(0.17, 0, 0.1, 0, 1.12, 0.92, 0.95), ...[-1, 1].map((s) => new THREE.ConeGeometry(0.04, 0.12, 5).rotateZ(-s * 0.45).translate(s * 0.13, 0.25, 0.02))),
    ...de(crema, bola(0.1, -0.075, 0.1, 0.095, 1, 1.05, 0.65), bola(0.1, 0.075, 0.1, 0.095, 1, 1.05, 0.65)),
    ...de(0xffffff, ...[-1, 1].map((s) => new THREE.BoxGeometry(0.12, 0.024, 0.04).rotateZ(s * 0.35).translate(s * 0.075, 0.2, 0.145))),
    ...de(0x3a3026, new THREE.ConeGeometry(0.026, 0.08, 5).rotateX(Math.PI * 0.8).translate(0, 0.05, 0.18)),
  ]);
  const ojo = fundir([...de(0xffc81e, ...[-1, 1].map((s) => bola(0.052, s * 0.076, 0.11, 0.142, 1, 1, 0.5))), ...de(0x14100c, ...[-1, 1].map((s) => bola(0.027, s * 0.076, 0.11, 0.165, 1, 1, 0.5)))]);
  // Un ala (hacia +x): ancha y redonda, con las plumas de la punta sueltas.
  const plano = (puntos: readonly (readonly [number, number])[], y: number) => {
    const pos: number[] = [];
    for (let i = 1; i + 1 < puntos.length; i++) for (const p of [puntos[0]!, puntos[i]!, puntos[i + 1]!]) pos.push(p[0], y, p[1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };
  const ala = fundir([
    ...de(pardo, plano([[0, 0.14], [0.3, 0.2], [0.58, 0.14], [0.72, 0], [0.66, -0.14], [0.5, -0.22], [0.25, -0.24], [0, -0.16]], 0)),
    ...de(crema, plano([[0.1, 0.05], [0.42, 0.08], [0.6, -0.02], [0.45, -0.1], [0.1, -0.08]], -0.006)),
    ...de(0x5a4836, plano([[0.28, -0.2], [0.5, -0.17], [0.68, -0.08], [0.72, -0.02], [0.62, 0.02], [0.4, -0.12]], 0.006)),
  ]);
  (ala.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  const cuerpos = new THREE.InstancedMesh(cuerpo.geometry, cuerpo.material, n);
  const cabezas = new THREE.InstancedMesh(cabeza.geometry, cabeza.material, n);
  const ojos = new THREE.InstancedMesh(ojo.geometry, new THREE.MeshBasicMaterial({ vertexColors: true }), n);
  const alas = new THREE.InstancedMesh(ala.geometry, ala.material, n * 2);
  const partes = [cuerpos, cabezas, ojos, alas];
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = m !== ojos;
  }
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,236,130,0.95)');
  g.addColorStop(0.45, 'rgba(255,206,50,0.45)');
  g.addColorStop(1, 'rgba(255,190,30,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  halo.visible = false;
  const grupo = new THREE.Group();
  grupo.name = 'buhos';
  grupo.add(...partes, halo);

  const base = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const espejo = new THREE.Matrix4().makeScale(-1, 1, 1);
  const giro = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3();
  const tam = new THREE.Vector3(TAMANO, TAMANO, TAMANO);

  return {
    grupo,
    /** `picado`: el búho que se lanza (y por dónde va); `presa`: a quien mira. */
    actualizar(tiempo: number, picado: Picado, presa: { x: number; y: number; z: number }) {
      halo.visible = picado.fase === 'avisa' || picado.fase === 'pica';
      buhos.forEach((b, i) => {
        const suyo = picado.buho === b.id;
        const vuela = suyo && (picado.fase === 'pica' || picado.fase === 'vuelve');
        // Posado, mira hacia fuera (−z), un poco hacia la subida.
        let rumbo = Math.PI - b.lado * 0.35 * -1;
        let cabeceo = 0;
        pos.set(b.x, b.y, b.z);
        // La cabeza: de un lado a otro, a tirones (como los de verdad); a quien tiene cerca, no le quita ojo.
        const miraA = Math.atan2(presa.x - b.x, presa.z - b.z);
        const cerca = Math.hypot(presa.x - b.x, presa.y - b.y, presa.z - b.z) < BUHOS.vista + 3;
        const paso = Math.floor(tiempo * 0.45 + i * 1.7);
        let cuello = cerca ? miraA - rumbo : [0, 0.9, -0.5, 1.4, 0.3, -1.2][((paso * 7 + i) % 6 + 6) % 6]!;
        let abre = 0;
        if (vuela) {
          const sentido = picado.fase === 'pica' ? 1 : -1;
          const q2 = Math.min(Math.max(picado.q + 0.04 * sentido, 0), 1);
          const p2 = enElArco(picado.a, picado.b, picado.c, q2);
          const [dx, dy, dz] = [p2.x - picado.x, p2.y - picado.y, p2.z - picado.z];
          const llano = Math.hypot(dx, dz);
          if (llano + Math.abs(dy) > 1e-4) {
            rumbo = Math.atan2(dx, dz);
            cabeceo = 1.1 - Math.atan2(dy, Math.max(llano, 0.05)); // tumbado hacia delante, a lo largo de su vuelo
          }
          pos.set(picado.x, picado.y - BUHOS.alto, picado.z);
          cuello = 0;
          abre = 1;
        } else if (suyo && picado.fase === 'avisa') {
          // El aviso: la vuelta entera a la cabeza, encogido, y al final te clava los ojos.
          const u = Math.min(picado.t / BUHOS.aviso, 1);
          cuello = miraA - rumbo + Math.PI * 2 * (1 - (1 - u) ** 2);
          abre = 0.35 * u;
        }
        base.compose(pos, giro.setFromEuler(euler.set(cabeceo, rumbo, 0)), tam);
        cuerpos.setMatrixAt(i, base);
        local.makeRotationFromEuler(euler.set(-cabeceo * 0.8, cuello, 0)).setPosition(0, 0.47, 0.02);
        tmp.multiplyMatrices(base, local);
        cabezas.setMatrixAt(i, tmp);
        ojos.setMatrixAt(i, tmp);
        // Las alas: plegadas a los lados; en el picado, medio abiertas; al volver, aleteando.
        const aleteo = vuela && picado.fase === 'vuelve' ? Math.sin(tiempo * 11) * 0.7 + 0.1 : 0.25;
        for (const s of [1, -1]) {
          if (vuela) local.makeRotationFromEuler(euler.set(Math.PI / 2 - 1.1 + 1.1, picado.fase === 'pica' ? 0.55 : 0.1, aleteo));
          else local.makeRotationFromEuler(euler.set(Math.PI / 2, 0, 0)), local.premultiply(tmp.makeRotationZ(-1.45 + abre * 2.6));
          local.scale(pos.set(vuela ? 1 : 0.55, 1, 1)).setPosition(0.13, 0.34, -0.02);
          tmp.copy(base);
          if (s < 0) tmp.multiply(espejo);
          alas.setMatrixAt(i * 2 + (s < 0 ? 1 : 0), tmp.multiply(local));
        }
        if (suyo && halo.visible) {
          const p = vuela ? picado : { x: b.x, y: b.y + 0.4, z: b.z };
          halo.position.set(p.x, p.y, p.z + (vuela ? 0 : 0.1));
          halo.scale.setScalar((vuela ? 1.5 : 1.7) + Math.sin(tiempo * 14) * 0.2);
        }
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
    },
  };
}
