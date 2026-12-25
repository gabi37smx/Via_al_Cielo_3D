/*
 * Los cofres que se ven (decisión 142): de madera con herrajes, abiertos y
 * llenos de monedas, con un resplandor dorado que se ve de lejos. Al cogerlos
 * se quedan vacíos y sin luz. Solo DIBUJA: dónde están y cuándo se cogen lo
 * dice reglas/cofres.ts.
 *
 * Todos los de la torre son tres llamadas de dibujo: los cofres, los montones
 * de monedas (los cogidos, sin él) y los resplandores; y solo se dibujan los de
 * la ciudad en la que se está (decisión 149). Nada sobresale de
 * lo que choca (cajasDeCofre, decisión 126).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COFRE } from '../reglas/adornosCueva.ts';
import type { CofreDeMonedas } from '../reglas/cofres.ts';

const { largo: L, fondo: F, alto: A, tapa: T } = COFRE;
/** Lo grueso de las tablas (m) y dónde está el centro de la caja (la tapa va detrás). */
const TABLA = 0.07;
const ZC = T.fondo / 2;

function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return pintar(g, color);
}

function pintar(g: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return g;
}

/** De una ciudad a la siguiente hay 6 km (en x): los que están a más de la mitad son de otra. */
const ENTRE_CIUDADES = 6000;
const DE_AQUI = ENTRE_CIUDADES / 2;

const MADERA = 0x8a5730;
const OSCURA = 0x4a2c16;
const HIERRO = 0xd9a520;

/** El cofre abierto: cuatro tablas, el fondo y la tapa levantada; en su marco, con el frente hacia +z. */
function formaCofre(): THREE.BufferGeometry {
  const z0 = ZC - F / 2;
  const z1 = ZC + F / 2;
  const x = L / 2;
  const tz = -(F + T.fondo) / 2;
  const piezas = [
    caja(-x, x, 0, A - 0.04, z1 - TABLA, z1 - 0.01, MADERA),
    caja(-x, x, 0, A - 0.04, z0, z0 + TABLA, MADERA),
    caja(-x, -x + TABLA, 0, A - 0.04, z0 + TABLA, z1 - TABLA, MADERA),
    caja(x - TABLA, x, 0, A - 0.04, z0 + TABLA, z1 - TABLA, MADERA),
    caja(-x + TABLA, x - TABLA, 0, 0.08, z0 + TABLA, z1 - TABLA, OSCURA),
    // La tapa, abierta hacia atrás: su marco y, más hondo y oscuro, por dentro.
    caja(-x, x, A - 0.02, T.alto, tz, tz + 0.08, MADERA),
    caja(-x + TABLA, x - TABLA, A + 0.03, T.alto - TABLA, tz + 0.08, tz + 0.09, OSCURA),
    caja(-x, x, T.alto - TABLA, T.alto, tz + 0.08, tz + T.fondo, MADERA),
    caja(-x, -x + TABLA, A, T.alto - TABLA, tz + 0.08, tz + T.fondo, MADERA),
    caja(x - TABLA, x, A, T.alto - TABLA, tz + 0.08, tz + T.fondo, MADERA),
    // Los herrajes: el canto, dos flejes y la cerradura.
    caja(-x, x, A - 0.06, A, z1 - TABLA, z1, HIERRO),
    caja(-x, -x + TABLA, A - 0.06, A, z0, z1 - TABLA, HIERRO),
    caja(x - TABLA, x, A - 0.06, A, z0, z1 - TABLA, HIERRO),
    ...[-0.3, 0.3].map((u) => caja(u - 0.04, u + 0.04, 0, A - 0.06, z1 - 0.012, z1, HIERRO)),
    caja(-0.08, 0.08, A - 0.24, A - 0.06, z1 - 0.012, z1, HIERRO),
  ];
  return mergeGeometries(piezas);
}

/** El montón de monedas: una loma dentro de la caja y unas cuantas monedas encima, de canto y tumbadas. */
function formaMonton(): THREE.BufferGeometry {
  const loma = new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(L / 2 - TABLA, 0.17, F / 2 - TABLA).translate(0, A - 0.2, ZC);
  const llano = new THREE.BoxGeometry(L - TABLA * 2, 0.06, F - TABLA * 2).translate(0, A - 0.2, ZC);
  const piezas = [pintar(loma, 0xe0a018), pintar(llano, 0xb87c0c)];
  // Colocadas en espiral (siempre igual), siguiendo la loma.
  for (let i = 0; i < 26; i++) {
    const r = Math.sqrt((i + 0.5) / 26) * 0.86;
    const a = i * 2.4;
    const u = Math.cos(a) * r;
    const v = Math.sin(a) * r;
    const m = new THREE.CylinderGeometry(0.075, 0.075, 0.02, 10);
    m.rotateX(Math.sin(i * 5.1) * 0.7).rotateZ(Math.cos(i * 3.7) * 0.7);
    m.translate(u * (L / 2 - TABLA - 0.05), A - 0.2 + 0.17 * Math.sqrt(1 - r * r), ZC + v * (F / 2 - TABLA - 0.05));
    piezas.push(pintar(m, i % 3 === 0 ? 0xffe27a : 0xf2b81f));
  }
  return mergeGeometries(piezas);
}

function texturaBrillo(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,214,90,0.95)');
  g.addColorStop(0.35, 'rgba(255,190,50,0.45)');
  g.addColorStop(1, 'rgba(255,170,20,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function crearCofres(cofres: readonly CofreDeMonedas[]) {
  const grupo = new THREE.Group();
  grupo.name = 'cofres';
  const n = cofres.length;
  const maderas = new THREE.InstancedMesh(formaCofre(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, emissive: 0x1c1208 }), Math.max(n, 1));
  const oro = new THREE.InstancedMesh(formaMonton(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.35, emissive: 0x7a4e00 }), Math.max(n, 1));
  maderas.castShadow = maderas.receiveShadow = true;
  const puntos = new THREE.BufferGeometry();
  puntos.setAttribute('position', new THREE.Float32BufferAttribute(cofres.flatMap((c) => [c.x, c.y + 0.75, c.z]), 3));
  const pintaBrillo = new THREE.PointsMaterial({ map: texturaBrillo(), size: 5.5, transparent: true, depthWrite: false });
  const brillos = new THREE.Points(puntos, pintaBrillo);
  for (const m of [maderas, oro, brillos]) {
    m.frustumCulled = false; // repartidos por toda la torre
    grupo.add(m);
  }

  const matrices = cofres.map((c) => new THREE.Matrix4().makeRotationY(c.giro).setPosition(c.x, c.y, c.z));
  const altura = puntos.getAttribute('position') as THREE.BufferAttribute;

  /** Los que están en `cogidos`, vacíos y sin luz. */
  let vacios: ReadonlySet<number> = new Set();
  let aqui = 0;
  function pintar(cogidos: ReadonlySet<number>) {
    vacios = cogidos;
    maderas.count = oro.count = 0;
    cofres.forEach((c, i) => {
      const vacio = cogidos.has(c.id);
      altura.setY(i, vacio ? -1e5 : c.y + 0.75);
      if (Math.abs(c.x - aqui) > DE_AQUI) return;
      maderas.setMatrixAt(maderas.count++, matrices[i]!);
      if (!vacio) oro.setMatrixAt(oro.count++, matrices[i]!);
    });
    maderas.instanceMatrix.needsUpdate = true;
    oro.instanceMatrix.needsUpdate = true;
    altura.needsUpdate = true;
  }
  pintar(new Set());

  return {
    grupo,
    pintar,
    /** `x`: dónde está la cámara; al cambiar de ciudad, se dibujan los de la nueva. */
    animar(tiempo: number, x: number) {
      if (Math.abs(x - aqui) > DE_AQUI) {
        aqui = Math.round(x / ENTRE_CIUDADES) * ENTRE_CIUDADES;
        pintar(vacios);
      }
      pintaBrillo.opacity = 0.75 + 0.2 * Math.sin(tiempo * 2.6);
    },
  };
}
