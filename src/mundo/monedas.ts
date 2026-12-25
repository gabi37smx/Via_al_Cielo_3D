/*
 * Las monedas que se ven (decisión 109): discos dorados con un canto más
 * oscuro que giran y flotan. Solo DIBUJA: dónde están y cuándo se cogen lo
 * decide reglas/monedas.ts.
 *
 * Las ~200 de la torre son UN InstancedMesh, sin sombra, y solo se dibujan
 * las de la ciudad en la que se está (decisión 149): las cogidas y las de las
 * demás ciudades, a kilómetros, ni se mandan.
 */
import * as THREE from 'three';
import type { Moneda } from '../reglas/monedas.ts';

/** El tamaño de la moneda (m). */
const RADIO = 0.28;
const GROSOR = 0.06;
/** Cuánto suben y bajan flotando (m). */
const VAIVEN = 0.1;
/** Más lejos que esto (m, en x) son las de otra ciudad: hay 6 km de una a otra. */
const DE_AQUI = 3000;

/** El dibujo de la cara: un aro y una estrella en relieve, sobre dorado. */
function texturaCara(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2b81f';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#a86f00';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(32, 32, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 16 : 7;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function crearMonedas(monedas: readonly Moneda[]) {
  const cara = texturaCara();
  const materialCara = new THREE.MeshStandardMaterial({ map: cara, emissiveMap: cara, emissive: 0xffffff, emissiveIntensity: 0.35, metalness: 0.6, roughness: 0.35 });
  const materialCanto = new THREE.MeshStandardMaterial({ color: 0xc98a0c, emissive: 0x6a4300, metalness: 0.7, roughness: 0.4 });
  // De pie (el canto hacia los lados): el cilindro se tumba sobre x.
  const geometria = new THREE.CylinderGeometry(RADIO, RADIO, GROSOR, 20);
  geometria.rotateX(Math.PI / 2);
  // CylinderGeometry: grupo 0 el canto, 1 y 2 las tapas.
  const malla = new THREE.InstancedMesh(geometria, [materialCanto, materialCara, materialCara], Math.max(monedas.length, 1));
  malla.name = 'monedas';
  malla.count = monedas.length;
  malla.frustumCulled = false; // repartidas por toda la torre: la caja de la primera no vale
  const todas = new Set(monedas.map((m) => m.id));
  const ocultas = new Set<number>();
  const m4 = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const eje = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const escala = new THREE.Vector3(1, 1, 1);

  const grupo = new THREE.Group();
  grupo.name = 'monedas';
  grupo.add(malla);

  /** `x`: dónde está la cámara, para dibujar solo las de esa ciudad. */
  function animar(tiempo: number, x: number) {
    let n = 0;
    for (const m of monedas) {
      if (Math.abs(m.x - x) > DE_AQUI || ocultas.has(m.id)) continue;
      giro.setFromAxisAngle(eje, tiempo * 2.4 + m.id * 0.7);
      pos.set(m.x, m.y + Math.sin(tiempo * 2 + m.id) * VAIVEN, m.z);
      malla.setMatrixAt(n++, m4.compose(pos, giro, escala));
    }
    malla.count = n;
    malla.instanceMatrix.needsUpdate = true;
  }
  animar(0, 0);

  return {
    grupo,
    animar,
    ocultar(id: number) {
      if (todas.has(id)) ocultas.add(id);
    },
    mostrarTodas() {
      ocultas.clear();
    },
  };
}
