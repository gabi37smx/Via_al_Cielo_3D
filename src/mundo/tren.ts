/*
 * El TREN a Madrid (decisiones 046 y 047): cuatro coches blancos con una
 * franja naranja y las ventanas oscuras, con morro en las dos puntas. Diseño
 * propio (no es ningún tren real). Es UN tren: espera en Valencia, viaja en
 * la escena (modos/tren.ts) y se queda parado en Madrid; por eso va suelto
 * en la escena y se coloca donde toque.
 *
 * Se dibuja con el centro en el origen, a lo largo de X, con el suelo de la
 * vía en y = 0. Las puertas de cada coche, en el lado del andén (+z), se
 * abren hacia los lados.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TREN } from '../reglas/valencia.ts';

function juntar(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry {
  return mergeGeometries(piezas.map((g) => (g.index ? g.toNonIndexed() : g)));
}

/** Una caja por sus esquinas (x0..x1, y0..y1, z0..z1). */
function caja(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/** Cuánto se abre cada hoja de las puertas (m) y lo que mide la puerta entera. */
const APERTURA = 0.62;
const PUERTA = { ancho: 1.3, alto: 2.6, suelo: 0.75 } as const;

export interface VistaTren {
  grupo: THREE.Group;
  /** Pone el tren con el centro en (x, y, z) del mundo, mirando a lo largo de X. */
  colocar(x: number, y: number, z: number): void;
  /** Las puertas: 0 cerradas, 1 abiertas. */
  puertas(abiertas: number): void;
}

export function crearTren(): VistaTren {
  const grupo = new THREE.Group();
  grupo.name = 'tren';
  const ancho = TREN.ancho;
  const alto = TREN.alto;
  const z0 = -ancho / 2;
  const z1 = ancho / 2;
  const N = 4;
  const hueco = 1.2;
  const largo = (TREN.largo - hueco * (N - 1)) / N;
  const blanco: THREE.BufferGeometry[] = [];
  const naranja: THREE.BufferGeometry[] = [];
  const oscuro: THREE.BufferGeometry[] = [];
  const hojaIzq: THREE.BufferGeometry[] = [];
  const hojaDer: THREE.BufferGeometry[] = [];
  const BAJO = 0.55; // la falda: tapa las ruedas
  for (let i = 0; i < N; i++) {
    const x0 = -TREN.largo / 2 + i * (largo + hueco);
    const x1 = x0 + largo;
    // Los coches de las puntas se estrechan hacia el morro (lo que falta, lo pone el morro).
    const morroIzq = i === 0 ? 6 : 0;
    const morroDer = i === N - 1 ? 6 : 0;
    blanco.push(caja(x0 + morroIzq, x1 - morroDer, BAJO, alto, z0, z1));
    naranja.push(caja(x0 + morroIzq - 0.01, x1 - morroDer + 0.01, 0.9, 1.35, z0 - 0.02, z1 + 0.02));
    const puerta = x0 + largo / 2 + (morroIzq - morroDer) / 2;
    // Las ventanas: una banda oscura a cada lado, con pilares blancos (se ven como ventanas); no sobre la puerta.
    for (let x = x0 + morroIzq + 1.2; x < x1 - morroDer - 1.6; x += 2.2) {
      if (Math.abs(x + 0.85 - puerta) < PUERTA.ancho) continue;
      oscuro.push(caja(x, x + 1.7, 2.1, 3.15, z0 - 0.03, z1 + 0.03));
    }
    // El hueco de la puerta (oscuro) y sus dos hojas, del lado del andén.
    oscuro.push(caja(puerta - PUERTA.ancho / 2, puerta + PUERTA.ancho / 2, PUERTA.suelo, PUERTA.suelo + PUERTA.alto, z0 - 0.025, z1 + 0.025));
    hojaIzq.push(caja(puerta - PUERTA.ancho / 2, puerta, PUERTA.suelo, PUERTA.suelo + PUERTA.alto, z1 + 0.03, z1 + 0.07));
    hojaDer.push(caja(puerta, puerta + PUERTA.ancho / 2, PUERTA.suelo, PUERTA.suelo + PUERTA.alto, z1 + 0.03, z1 + 0.07));
    // El fuelle entre coches.
    if (i < N - 1) oscuro.push(caja(x1, x1 + hueco, 0.8, alto - 0.4, -ancho * 0.4, ancho * 0.4));
    // El morro: una caja que se estrecha y baja hacia la punta.
    for (const [lado, desde, hasta] of [
      [-1, x0, x0 + morroIzq],
      [1, x1 - morroDer, x1],
    ] as const) {
      if (hasta - desde <= 0) continue;
      const g = new THREE.BoxGeometry(hasta - desde, alto - BAJO, ancho, 8, 1, 1);
      const p = g.attributes.position!;
      for (let k = 0; k < p.count; k++) {
        // u: 0 donde empieza el morro, 1 en la punta.
        const u = lado > 0 ? (p.getX(k) + (hasta - desde) / 2) / (hasta - desde) : 1 - (p.getX(k) + (hasta - desde) / 2) / (hasta - desde);
        const arriba = p.getY(k) > 0;
        const curva = u * u;
        if (arriba) p.setY(k, p.getY(k) - curva * (alto - BAJO) * 0.62);
        p.setZ(k, p.getZ(k) * (1 - curva * 0.35));
      }
      g.computeVertexNormals();
      g.translate((desde + hasta) / 2, BAJO + (alto - BAJO) / 2, 0);
      blanco.push(g);
      // El parabrisas: una franja oscura inclinada, sobre el morro.
      const cristal = new THREE.BoxGeometry(2.2, 0.08, ancho * 0.8);
      cristal.rotateZ(lado * -0.5);
      cristal.translate(lado > 0 ? desde + 1.7 : hasta - 1.7, alto - 0.75, 0);
      oscuro.push(cristal);
    }
  }
  const pintar = (piezas: THREE.BufferGeometry[], m: THREE.Material) => {
    const malla = new THREE.Mesh(juntar(piezas), m);
    malla.castShadow = malla.receiveShadow = true;
    grupo.add(malla);
    return malla;
  };
  pintar(blanco, new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.35, metalness: 0.2 }));
  pintar(naranja, new THREE.MeshStandardMaterial({ color: 0xf07a00, roughness: 0.45 }));
  pintar(oscuro, new THREE.MeshStandardMaterial({ color: 0x1d2633, roughness: 0.15, metalness: 0.4 }));
  const gris = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.3, metalness: 0.5 });
  const izq = pintar(hojaIzq, gris);
  const der = pintar(hojaDer, gris);

  return {
    grupo,
    colocar(x, y, z) {
      grupo.position.set(x, y, z);
    },
    puertas(abiertas) {
      const a = Math.min(Math.max(abiertas, 0), 1) * APERTURA;
      izq.position.x = -a;
      der.position.x = a;
    },
  };
}
