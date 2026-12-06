/*
 * Los CUERVOS de The Shard que se ven (decisión 065): pájaros negros con
 * brillo azulado, el pico gris oscuro y fuerte, la cola en abanico y las
 * alas largas, que aletean despacio y se RECOGEN al lanzarse en picado (y
 * el cuerpo se inclina hacia abajo). Rehechos en la decisión 112 (Gabi: «no
 * están muy bien pintados»): el cuerpo en gota, la cabeza con ojos, el pico
 * fuerte, la cola en abanico y las alas en dos trozos (el brazo y la mano,
 * con cinco plumas abiertas como dedos), que se doblan por la muñeca al
 * aletear. Todos con instancias: 7 llamadas de dibujo. Dónde está cada uno
 * sale de reglas/cuervos.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import { posicionCuervo, type Cuervo } from '../reglas/cuervos.ts';
import { claveAve, desvioHuida, rumboHuida, type Espantadas } from '../reglas/espanto.ts';

/** Triángulos en el plano x-z (y = 0), de una lista de puntos [x, z] de tres en tres. */
function plano(puntos: readonly (readonly [number, number])[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(puntos.flatMap(([x, z]) => [x, 0, z]), 3));
  g.computeVertexNormals();
  return g;
}

/** El BRAZO del ala: ancho, del hombro (x = 0) a la muñeca (x = 0,36), con el borde de atrás algo festoneado. */
function geometriaBrazo(): THREE.BufferGeometry {
  const borde: [number, number][] = [
    [0, 0.13],
    [0.36, 0.1],
    [0.36, -0.16],
    [0.27, -0.21],
    [0.18, -0.18],
    [0.09, -0.22],
    [0, -0.16],
  ];
  const t: [number, number][] = [];
  for (let i = 1; i < borde.length - 1; i++) t.push(borde[0]!, borde[i]!, borde[i + 1]!);
  return plano(t);
}

/** La MANO del ala: desde la muñeca, la cubierta y cinco plumas largas abiertas como dedos (como los cuervos de verdad). */
function geometriaMano(): THREE.BufferGeometry {
  const t: [number, number][] = [
    [0, 0.1],
    [0.16, 0.08],
    [0, -0.16],
    [0.16, 0.08],
    [0.14, -0.12],
    [0, -0.16],
  ];
  for (let i = 0; i < 5; i++) {
    const a = 0.12 - i * 0.16; // de la punta del ala (hacia fuera) a la de atrás (hacia −z)
    const largo = 0.4 - i * 0.045;
    const raizZ = 0.07 - i * 0.05;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const ancho = 0.048;
    const r: [number, number] = [0.1, raizZ];
    const p: [number, number] = [r[0] + dx * largo, r[1] + dz * largo];
    const n: [number, number] = [-dz, dx];
    const r1: [number, number] = [r[0] + n[0] * ancho, r[1] + n[1] * ancho];
    const r2: [number, number] = [r[0] - n[0] * ancho, r[1] - n[1] * ancho];
    const p1: [number, number] = [p[0] + n[0] * ancho * 0.55, p[1] + n[1] * ancho * 0.55];
    const p2: [number, number] = [p[0] - n[0] * ancho * 0.55, p[1] - n[1] * ancho * 0.55];
    t.push(r1, p1, p2, r1, p2, r2);
  }
  return plano(t);
}

/** La cola: un abanico redondeado hacia atrás (−z), desde la rabadilla. */
function geometriaCola(): THREE.BufferGeometry {
  const t: [number, number][] = [];
  const pasos = 6;
  for (let i = 0; i < pasos; i++) {
    const a0 = -0.42 + (0.84 * i) / pasos;
    const a1 = -0.42 + (0.84 * (i + 1)) / pasos;
    t.push([0, 0], [Math.sin(a0) * 0.36, -Math.cos(a0) * 0.36], [Math.sin(a1) * 0.36, -Math.cos(a1) * 0.36]);
  }
  return plano(t);
}

export function crearCuervos(cuervos: Cuervo[]) {
  const n = cuervos.length;
  // Negro con brillo azulado y morado (como las plumas de verdad al sol).
  const negro = new THREE.MeshStandardMaterial({ color: 0x1b1e28, roughness: 0.35, metalness: 0.35, emissive: 0x070a16, side: THREE.DoubleSide });
  const pico = new THREE.MeshStandardMaterial({ color: 0x2c2e33, roughness: 0.45 });
  const ojo = new THREE.MeshStandardMaterial({ color: 0x9aa3b5, roughness: 0.15, metalness: 0.2, emissive: 0x2a2f3a });
  // El cuerpo, en gota (más grueso el pecho y afinándose hacia la cola).
  const cuerpos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 12, 9).scale(0.85, 0.82, 1.7).translate(0, 0, 0.02), negro, n);
  const cabezas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 10, 8).scale(0.92, 0.95, 1.12), negro, n);
  // El pico, fuerte: alto en la base y algo aplastado de lado.
  const picos = new THREE.InstancedMesh(new THREE.ConeGeometry(0.055, 0.22, 6).scale(0.8, 1, 1.25).rotateX(Math.PI / 2), pico, n);
  const ojos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 5), ojo, n * 2);
  const colas = new THREE.InstancedMesh(geometriaCola(), negro, n);
  const brazos = new THREE.InstancedMesh(geometriaBrazo(), negro, n * 2);
  const manos = new THREE.InstancedMesh(geometriaMano(), negro, n * 2);
  const partes = [cuerpos, cabezas, picos, ojos, colas, brazos, manos];
  for (const m of partes) {
    m.frustumCulled = false; // se mueven: la caja calculada al crearlos no sirve
    m.castShadow = true;
  }
  ojos.castShadow = false;
  const grupo = new THREE.Group();
  grupo.name = 'cuervos';
  grupo.add(...partes);

  const base = new THREE.Matrix4();
  const hombro = new THREE.Matrix4();
  const muneca = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const tmp2 = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const cabeceo = new THREE.Quaternion();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const ejeX = new THREE.Vector3(1, 0, 0);
  const pos = new THREE.Vector3();
  // Más grandes que uno de verdad: a 8 m de la cámara se ven venir.
  const tamano = new THREE.Vector3(1.8, 1.8, 1.8);
  const espejo = new THREE.Matrix4().makeScale(-1, 1, 1);
  const cabeza = new THREE.Matrix4().makeTranslation(0, 0.1, 0.33);
  const morro = new THREE.Matrix4().makeTranslation(0, 0.085, 0.5);
  const ojoI = new THREE.Matrix4().makeTranslation(-0.085, 0.14, 0.38);
  const ojoD = new THREE.Matrix4().makeTranslation(0.085, 0.14, 0.38);
  const cola = new THREE.Matrix4().makeTranslation(0, 0.03, -0.3);

  return {
    grupo,
    /** `espantadas`: los que huyen del lobo (decisión 118). */
    actualizar(tiempo: number, espantadas?: Espantadas) {
      cuervos.forEach((c, i) => {
        const p = { ...posicionCuervo(c, tiempo) };
        const clave = claveAve('cuervo', i);
        const huye = desvioHuida(espantadas, clave, tiempo);
        if (huye) {
          p.x += huye.x;
          p.y += huye.y;
          p.z += huye.z;
        }
        // Mira hacia donde vuela (de lado; huyendo, hacia donde huye) y, en el picado, con el pico hacia abajo (luego remonta).
        giro.setFromAxisAngle(ejeY, rumboHuida(espantadas, clave, tiempo) ?? (p.sentido > 0 ? Math.PI / 2 : -Math.PI / 2));
        const s = Math.sin(tiempo * 0.9 + c.fase * 7);
        cabeceo.setFromAxisAngle(ejeX, 0.55 * p.picado * (s > 0 ? 1 : 0.6));
        giro.multiply(cabeceo);
        base.compose(pos.set(p.x, p.y, p.z), giro, tamano);
        cuerpos.setMatrixAt(i, base);
        cabezas.setMatrixAt(i, tmp.multiplyMatrices(base, cabeza));
        picos.setMatrixAt(i, tmp.multiplyMatrices(base, morro));
        ojos.setMatrixAt(i * 2, tmp.multiplyMatrices(base, ojoI));
        ojos.setMatrixAt(i * 2 + 1, tmp.multiplyMatrices(base, ojoD));
        // La cola se abre algo más al frenar arriba y se cierra en el picado.
        colas.setMatrixAt(i, tmp.multiplyMatrices(base, cola).multiply(tmp2.makeScale(1.15 - 0.4 * p.picado, 1, 1)));
        // Aletea despacio, a golpes largos: el brazo sube y baja desde el hombro y la mano le sigue con retraso
        // (se dobla por la muñeca). En el picado, las alas recogidas hacia atrás y pegadas al cuerpo.
        const golpe = tiempo * 7 + c.fase * 20;
        const aBrazo = (1 - p.picado) * (0.12 + Math.sin(golpe) * 0.6) + p.picado * 0.3;
        const aMano = (1 - p.picado) * (Math.sin(golpe - 0.9) * 0.45) + p.picado * 0.15;
        hombro.makeRotationZ(aBrazo).multiply(tmp.makeRotationY(-0.7 * p.picado)).setPosition(0.13, 0.05, 0.04);
        muneca.multiplyMatrices(hombro, tmp.makeTranslation(0.36, 0, 0)).multiply(tmp2.makeRotationZ(aMano)).multiply(tmp.makeRotationY(-0.5 * p.picado));
        for (let k = 0; k < 2; k++) {
          const lado = k === 0 ? base : tmp2.multiplyMatrices(base, espejo).clone();
          brazos.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(lado, hombro));
          manos.setMatrixAt(i * 2 + k, tmp.multiplyMatrices(lado, muneca));
        }
      });
      for (const m of partes) m.instanceMatrix.needsUpdate = true;
    },
  };
}
