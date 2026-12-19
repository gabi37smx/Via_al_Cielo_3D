/*
 * El HUESO del lobo (decisión 137): la caña, con sus dos cabezas a cada lado y
 * un buen trozo de carne en medio. Lo tienen en el mostrador del vendedor
 * (mundo/vendedores.ts) y, cuando se lo compras, en la boca del lobo.
 */
import * as THREE from 'three';

/** Tumbado a lo largo de x, con el centro en el origen; mide unos 0,34 m. */
export function crearHueso(): THREE.Group {
  const g = new THREE.Group();
  const blanco = new THREE.MeshStandardMaterial({ color: 0xf3ead6, roughness: 0.6 });
  const carne = new THREE.MeshStandardMaterial({ color: 0xa8402c, roughness: 0.55 });
  const poner = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, 0);
    m.castShadow = true;
    g.add(m);
  };
  poner(new THREE.CylinderGeometry(0.02, 0.02, 0.28, 8).rotateZ(Math.PI / 2), blanco, 0, 0);
  for (const x of [-0.145, 0.145]) for (const y of [-0.022, 0.022]) poner(new THREE.SphereGeometry(0.03, 8, 6), blanco, x, y);
  poner(new THREE.SphereGeometry(0.06, 10, 7).scale(1.35, 0.9, 0.9), carne, 0, 0);
  return g;
}
