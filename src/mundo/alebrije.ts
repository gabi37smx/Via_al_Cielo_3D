/*
 * El ALEBRIJE gigante de México, su animal grande (decisión 153): una criatura
 * soñada, como las de cartón pintado de la artesanía mexicana, hecha de varios
 * animales. De diseño propio: cuerpo de felino magenta con flores y puntos,
 * cabeza de coyote con cuernos de borrego enroscados, alas de mariposa
 * turquesa y naranja, patas a rayas con garras, y cola de lagarto que acaba en
 * una borla de fuego. Vuela aleteando despacio, con el cuello y la cola vivos.
 * Mira a +z; dónde está lo dice `matriz` (mundo/animalGrande.ts). Solo dibuja.
 */
import * as THREE from 'three';
import { crearAzar } from '../reglas/azar.ts';
import { fundir, lienzo, mate } from './formas.ts';
import { juntarConUv } from './muros.ts';

const AMARILLO = 0xffc81e;
const TURQUESA = 0x18c0b8;
const NARANJA = 0xff7a1a;
const LIMA = 0xa8e02a;

const bola = (rx: number, ry: number, rz: number, x = 0, y = 0, z = 0, n = 16) => new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(rx, ry, rz).translate(x, y, z);
const de = (color: number, ...g: THREE.BufferGeometry[]) => g.map((x) => new THREE.Mesh(x, mate(color)));

/** La piel pintada a mano: el fondo de un color, con flores, puntos en hilera y zigzags. */
function piel(fondo: string, tonos: readonly string[], semilla: number): THREE.CanvasTexture {
  return lienzo(256, 256, (ctx) => {
    const azar = crearAzar(semilla);
    ctx.fillStyle = fondo;
    ctx.fillRect(0, 0, 256, 256);
    ctx.lineWidth = 6;
    for (const [k, y] of [[0, 28], [1, 156]] as const) {
      ctx.strokeStyle = tonos[k]!;
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, y + (x % 32 ? 12 : -12));
      ctx.stroke();
      ctx.fillStyle = tonos[k + 2]!;
      for (let x = 8; x < 256; x += 16) {
        ctx.beginPath();
        ctx.arc(x, y + 26, 4, 0, 7);
        ctx.fill();
      }
    }
    for (let i = 0; i < 8; i++) {
      const [x, y] = [32 + (i % 4) * 64, i < 4 ? 92 : 220];
      const c = tonos[Math.floor(azar() * tonos.length)]!;
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(k * 1.047) * 13, y + Math.sin(k * 1.047) * 13, 10, 6, k * 1.047, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = '#fff6d0';
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, 7);
      ctx.fill();
    }
  });
}

/** El ala (la textura): del turquesa del hombro al naranja del borde, con los nervios negros, lunares y un gran ojo. */
const ala = () =>
  lienzo(
    512,
    512,
    (ctx) => {
      const g = ctx.createRadialGradient(0, 300, 30, 0, 300, 520);
      for (const [q, c] of [[0, '#7a2ad0'], [0.3, '#18b8c0'], [0.6, '#2ad06a'], [0.78, '#ffd01e'], [1, '#ff5a1a']] as const) g.addColorStop(q, c);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = '#2a1040';
      ctx.lineWidth = 9;
      for (const [x, y] of [[480, 20], [512, 150], [500, 290], [400, 420], [250, 500]] as const) {
        ctx.beginPath();
        ctx.moveTo(0, 300);
        ctx.quadraticCurveTo(x * 0.5, y * 0.55 + 110, x, y);
        ctx.stroke();
      }
      for (const [x, y, r] of [[370, 130, 46], [330, 330, 38], [190, 420, 26]] as const)
        for (const [q, c] of [[1, '#2a1040'], [0.8, '#ff2a7a'], [0.55, '#fff0a0'], [0.3, '#1a4ad0']] as const) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(x, y, r * q, 0, 7);
          ctx.fill();
        }
      ctx.fillStyle = '#fffbe0';
      for (let i = 0; i < 16; i++) {
        const a = -0.75 + i * 0.1;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 455, 300 + Math.sin(a) * 400, 9, 0, 7);
        ctx.fill();
      }
    },
    false,
  );

/** La forma del ala derecha (+x), plana: dos lóbulos con el borde en ondas. En metros; el hombro, en el origen. */
function geoAla(): THREE.BufferGeometry {
  const f = new THREE.Shape();
  f.moveTo(0, 0.22);
  f.bezierCurveTo(0.7, 0.75, 1.5, 1.25, 2.35, 1.2);
  f.quadraticCurveTo(2.2, 0.95, 2.42, 0.68);
  f.quadraticCurveTo(2.12, 0.5, 2.2, 0.18);
  f.quadraticCurveTo(1.85, 0.1, 1.72, -0.16);
  f.quadraticCurveTo(1.8, -0.5, 1.45, -0.78);
  f.quadraticCurveTo(1.2, -0.72, 1.05, -1.02);
  f.quadraticCurveTo(0.55, -0.95, 0, -0.3);
  const g = new THREE.ShapeGeometry(f, 10);
  const uv = g.attributes.uv!;
  const p = g.attributes.position!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 2.45, 0.41 + (p.getY(i) / 2.45) * 0.95);
  // Tumbada: lo de arriba, hacia delante (+z).
  return g.rotateX(Math.PI / 2);
}

export function crearAlebrije(matriz: THREE.Matrix4) {
  const grupo = new THREE.Group();
  grupo.name = 'alebrije';
  grupo.matrixAutoUpdate = false;
  const pinta = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.18 });
  const magenta = pinta(piel('#d81e78', ['#ffd21e', '#1ec8c0', '#ff8a1a', '#a8f02a'], 2011));
  const morado = pinta(piel('#6a2ac0', ['#ff4a9a', '#ffd21e', '#3ae0d0', '#ff8a1a'], 2012));
  const verde = pinta(piel('#12a090', ['#ffe04a', '#ff4a8a', '#ff8a1a', '#f8f8e0'], 2013));
  const color = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0x2a1408 });
  const malla = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const q = new THREE.Mesh(g, m);
    q.castShadow = true;
    q.frustumCulled = false; // va donde diga `matriz`
    return q;
  };

  // El cuerpo: el pecho ancho, la cintura y la grupa; y una cresta de púas por el lomo.
  grupo.add(
    malla(juntarConUv([bola(0.42, 0.42, 0.5, 0, 0, 0.32), new THREE.CapsuleGeometry(0.33, 0.6, 6, 16).rotateX(Math.PI / 2), bola(0.36, 0.37, 0.42, 0, -0.02, -0.48)]), magenta),
    malla(
      fundir([
        ...de(AMARILLO, bola(0.3, 0.26, 0.62, 0, -0.2, 0.05)),
        ...[0, 1, 2, 3, 4, 5].flatMap((k) => de(k % 2 ? LIMA : NARANJA, new THREE.ConeGeometry(0.09, 0.3, 6).rotateX(-0.45).translate(0, 0.45 - Math.abs(k - 1.5) * 0.02, 0.5 - k * 0.25))),
      ]).geometry,
      color,
    ),
  );

  // El cuello y la cabeza de coyote: hocico largo, orejas en punta, colmillos, y los cuernos enroscados.
  const cuello = new THREE.Group();
  cuello.position.set(0, 0.2, 0.62);
  cuello.add(malla(new THREE.CylinderGeometry(0.2, 0.32, 0.62, 14).translate(0, 0.28, 0).rotateX(0.75), morado));
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 0.46, 0.46);
  const cuerno = (s: number) => {
    const puntos = Array.from({ length: 22 }, (_, i) => {
      const q = i / 21;
      const a = 1.9 + q * 6.6;
      const r = 0.42 * (1 - q * 0.62);
      return new THREE.Vector3(s * (0.17 + q * 0.42), 0.34 + Math.sin(a) * r - 0.12, -0.3 + Math.cos(a) * r * -1);
    });
    const curva = new THREE.CatmullRomCurve3(puntos);
    // Trozos que se afinan, de dos colores: los anillos del cuerno.
    return Array.from({ length: 15 }, (_, k) => {
      const [p, q] = [curva.getPointAt(k / 15), curva.getPointAt((k + 1) / 15)];
      const largo = p.distanceTo(q) + 0.03;
      const r = 0.105 * (1 - k / 17);
      const g = new THREE.CylinderGeometry(r * 0.86, r, largo, 8).translate(0, largo / 2 - 0.015, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize())).translate(p.x, p.y, p.z);
      return new THREE.Mesh(g, mate(k % 2 ? AMARILLO : 0xf4f0e0));
    });
  };
  cabeza.add(
    malla(juntarConUv([bola(0.29, 0.27, 0.3), new THREE.CylinderGeometry(0.11, 0.2, 0.5, 12).rotateX(Math.PI / 2).translate(0, -0.05, 0.42)]), verde),
    malla(
      fundir([
        ...de(NARANJA, bola(0.1, 0.07, 0.08, 0, -0.01, 0.68, 10), ...[-1, 1].map((s) => new THREE.ConeGeometry(0.1, 0.36, 5).scale(1, 1, 0.5).rotateZ(-s * 0.35).translate(s * 0.22, 0.32, 0))),
        ...de(0x8a1030, new THREE.CylinderGeometry(0.08, 0.13, 0.4, 10).rotateX(Math.PI / 2 + 0.22).translate(0, -0.2, 0.4)),
        ...de(0xff3a6a, bola(0.05, 0.02, 0.24, 0, -0.17, 0.62, 8)),
        ...de(0xffffff, ...[-1, 1].flatMap((s) => [new THREE.ConeGeometry(0.026, 0.13, 6).rotateX(Math.PI).translate(s * 0.075, -0.17, 0.6), new THREE.ConeGeometry(0.02, 0.09, 6).rotateX(Math.PI).translate(s * 0.1, -0.17, 0.45)]), ...[-1, 1].map((s) => bola(0.085, 0.085, 0.05, s * 0.17, 0.1, 0.22, 12))),
        ...de(0xff2a1a, ...[-1, 1].map((s) => bola(0.055, 0.055, 0.03, s * 0.18, 0.1, 0.262, 10))),
        ...de(0x100818, ...[-1, 1].map((s) => bola(0.026, 0.032, 0.016, s * 0.183, 0.1, 0.288, 8))),
        ...cuerno(-1),
        ...cuerno(1),
      ]).geometry,
      color,
    ),
  );
  cuello.add(cabeza);

  // Las alas: dos hojas por lado (la mitad de la textura ya lleva los nervios); aletean desde el hombro.
  const pintaAla = new THREE.MeshStandardMaterial({ map: ala(), roughness: 0.6, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.22 });
  pintaAla.emissiveMap = pintaAla.map;
  const alas = [1, -1].map((s) => {
    const g = geoAla();
    const q = new THREE.Group();
    const hoja = malla(g, pintaAla);
    hoja.scale.x = s;
    q.position.set(s * 0.28, 0.26, 0.12);
    q.add(hoja);
    return { q, s };
  });

  // Las patas: colgando, a rayas, con su garra; las de delante, hacia delante.
  const patas = ([[-0.27, 0.5], [0.27, 0.5], [-0.25, -0.55], [0.25, -0.55]] as const).map(([x, z]) => {
    const q = new THREE.Group();
    q.position.set(x, -0.2, z);
    q.add(
      malla(
        fundir([
          ...[0, 1, 2, 3, 4].flatMap((k) => de(k % 2 ? 0x2a4ad0 : AMARILLO, new THREE.CylinderGeometry(0.13 - k * 0.013, 0.117 - k * 0.013, 0.13, 10).translate(0, -0.06 - k * 0.125, k * 0.02))),
          ...de(NARANJA, bola(0.11, 0.07, 0.15, 0, -0.68, 0.14, 10)),
          ...de(0xfffbe8, ...[-1, 0, 1].map((k) => new THREE.ConeGeometry(0.026, 0.14, 5).rotateX(Math.PI / 2 + 0.5).translate(k * 0.065, -0.72, 0.29))),
        ]).geometry,
        color,
      ),
    );
    return q;
  });

  // La cola de lagarto: trozos encadenados que se afinan, y la borla de fuego.
  const cola: THREE.Group[] = [];
  let padre: THREE.Object3D = grupo;
  for (let k = 0; k < 7; k++) {
    const q = new THREE.Group();
    q.position.set(0, k ? 0 : 0.02, k ? -0.3 : -0.78);
    q.add(malla(new THREE.CylinderGeometry(0.2 - k * 0.024, 0.176 - k * 0.024, 0.34, 10).rotateX(-Math.PI / 2).translate(0, 0, -0.15), k % 2 ? magenta : morado));
    if (k === 6) q.add(malla(fundir([...de(NARANJA, bola(0.14, 0.14, 0.2, 0, 0, -0.42, 8)), ...[0, 1, 2, 3, 4, 5].flatMap((j) => de(j % 2 ? AMARILLO : 0xff3a2a, new THREE.ConeGeometry(0.08, 0.42, 5).rotateX(-Math.PI / 2 + Math.sin(j * 1.05) * 0.5).rotateY(Math.cos(j * 1.05) * 0.5).translate(0, 0, -0.6))), ...de(TURQUESA, bola(0.06, 0.06, 0.06, 0, 0, -0.32, 8))]).geometry, color));
    padre.add(q);
    padre = q;
    cola.push(q);
  }
  grupo.add(cuello, ...alas.map((a) => a.q), ...patas);

  return {
    grupo,
    actualizar(tiempo: number) {
      grupo.matrix.copy(matriz);
      grupo.matrixWorldNeedsUpdate = true;
      const t = tiempo * 5.2;
      // El aletazo: baja deprisa y sube despacio; la punta va algo retrasada (el ala se tuerce).
      const bate = Math.sin(t + Math.sin(t) * 0.35);
      for (const { q, s } of alas) q.rotation.set(Math.cos(t) * 0.22, 0, s * (0.28 + bate * 0.62));
      cuello.rotation.set(-0.1 + Math.sin(t - 0.6) * 0.07, Math.sin(tiempo * 1.3) * 0.16, 0);
      cabeza.rotation.set(0.25 - Math.sin(t - 0.9) * 0.08, Math.sin(tiempo * 1.3 - 0.5) * 0.18, Math.sin(tiempo * 0.9) * 0.08);
      cola.forEach((q, k) => q.rotation.set(-0.1 + Math.sin(tiempo * 2.6 - k * 0.6) * 0.16 + k * 0.03, Math.sin(tiempo * 2 - k * 0.7) * 0.22, 0));
      patas.forEach((q, k) => q.rotation.set((k < 2 ? -0.7 : 0.75) + Math.sin(tiempo * 3 + k * 1.4) * 0.16, 0, 0));
    },
  };
}
