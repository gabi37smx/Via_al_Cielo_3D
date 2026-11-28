/*
 * El PARACAÍDAS que se ve (decisión 046): plegado, una mochila a la espalda;
 * abierto, una vela de cajones naranjas y blancos en arco, con sus cuerdas
 * hasta los hombros. Al abrirse se despliega en medio segundo. Cuándo está
 * puesto o abierto lo dice control.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Paracaidas } from '../jugador/control.ts';

/** Medidas de la vela (m): de punta a punta, de delante atrás, y a qué altura sobre los pies va. */
const VELA = { envergadura: 8.4, cuerda: 2.8, grosor: 0.4, altura: 6.6, cajones: 9 } as const;
/** Lo que tarda en desplegarse (s). */
const DESPLIEGUE = 0.55;
/** Dónde se atan las cuerdas: los hombros (m sobre los pies). */
const HOMBROS = 1.25;

export interface VistaParacaidas {
  /** La vela y sus cuerdas: va en la escena, se coloca cada fotograma. */
  vela: THREE.Group;
  /** La mochila: va DENTRO del personaje (en su espalda). */
  mochila: THREE.Mesh;
  /** Coloca la vela sobre los pies en (x, y, z) mirando a `orientacion`, según el estado. */
  actualizar(estado: Paracaidas, x: number, y: number, z: number, orientacion: number, dt: number): void;
}

export function crearParacaidas(): VistaParacaidas {
  const vela = new THREE.Group();
  vela.name = 'paracaidas';
  vela.visible = false;

  // Los cajones, en un arco (más bajo en las puntas), alternando naranja y blanco.
  const radio = VELA.envergadura * 0.75;
  const abertura = VELA.envergadura / radio;
  const ancho = VELA.envergadura / VELA.cajones;
  const cajones: THREE.BufferGeometry[] = [];
  const anclajes: THREE.Vector3[] = [];
  const naranja = new THREE.Color(0xf07a00);
  const blanco = new THREE.Color(0xfaf7f0);
  const rojo = new THREE.Color(0xc8102e);
  for (let i = 0; i < VELA.cajones; i++) {
    const a = (i / (VELA.cajones - 1) - 0.5) * abertura;
    const g = new THREE.BoxGeometry(ancho * 1.02, VELA.grosor, VELA.cuerda).toNonIndexed();
    // El borde de ataque (delante, +z) algo más grueso: parece un ala.
    const p = g.attributes.position!;
    for (let k = 0; k < p.count; k++) if (p.getZ(k) > 0 && p.getY(k) > 0) p.setY(k, p.getY(k) + 0.12);
    g.rotateZ(-a);
    const cx = Math.sin(a) * radio;
    const cy = Math.cos(a) * radio - radio + VELA.altura;
    g.translate(cx, cy, 0);
    const color = i === 0 || i === VELA.cajones - 1 ? rojo : i % 2 === 0 ? naranja : blanco;
    const colores = new Float32Array(p.count * 3);
    for (let k = 0; k < p.count; k++) color.toArray(colores, k * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colores, 3));
    cajones.push(g);
    // Por debajo de cada cajón, una cuerda delante y otra detrás.
    const bajo = new THREE.Vector3(cx + Math.sin(a) * -VELA.grosor / 2, cy - Math.cos(a) * VELA.grosor / 2, 0);
    anclajes.push(bajo.clone().setZ(VELA.cuerda * 0.35), bajo.clone().setZ(-VELA.cuerda * 0.35));
  }
  const tela = new THREE.Mesh(mergeGeometries(cajones), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }));
  tela.castShadow = true;
  const puntos: number[] = [];
  for (const a of anclajes) {
    const lado = Math.sign(a.x) * 0.22;
    puntos.push(a.x, a.y, a.z, lado, HOMBROS, 0);
  }
  const lineas = new THREE.BufferGeometry();
  lineas.setAttribute('position', new THREE.Float32BufferAttribute(puntos, 3));
  const cuerdas = new THREE.LineSegments(lineas, new THREE.LineBasicMaterial({ color: 0x4a4a4a, transparent: true, opacity: 0.8 }));
  // La vela, algo inclinada hacia delante (como cuando planea).
  const cuerpoVela = new THREE.Group();
  cuerpoVela.add(tela, cuerdas);
  cuerpoVela.rotation.x = 0.12;
  vela.add(cuerpoVela);

  // La mochila del paracaídas plegado: a la espalda (el personaje mira a +z).
  const mochila = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.22), new THREE.MeshStandardMaterial({ color: 0xf07a00, roughness: 0.75 }));
  mochila.position.set(0, 0.64, -0.34);
  mochila.castShadow = true;
  mochila.visible = false;

  let abierto = 0;
  return {
    vela,
    mochila,
    actualizar(estado, x, y, z, orientacion, dt) {
      mochila.visible = estado === 'puesto';
      abierto = estado === 'abierto' ? Math.min(abierto + dt / DESPLIEGUE, 1) : 0;
      vela.visible = abierto > 0;
      if (!vela.visible) return;
      // Se despliega de la espalda hacia arriba y a lo ancho (con un pequeño rebote).
      const s = 1 - (1 - abierto) ** 3;
      const rebote = abierto < 1 ? 1 + Math.sin(abierto * Math.PI) * 0.06 : 1;
      cuerpoVela.scale.set(s * rebote, Math.max(s, 0.15), Math.max(s, 0.3));
      vela.position.set(x, y, z);
      vela.rotation.y = orientacion;
    },
  };
}
