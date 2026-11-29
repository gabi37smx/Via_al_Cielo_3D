/*
 * Las ESTRELLAS DE CIMA de la carrera (decisión 048): tres estrellas doradas
 * flotando sobre la meta de cada pantalla, girando y subiendo y bajando un
 * poco. Al cogerlas desaparecen (solo para quien las coge: cada uno tiene
 * las suyas). Solo se ven en la carrera, las de la etapa en curso. Dónde
 * están lo dice reglas/pantallas.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import type { Pantalla } from '../reglas/pantallas.ts';

/** Una estrella de 5 puntas, con algo de grosor (m). */
function geometriaEstrella(): THREE.BufferGeometry {
  const forma = new THREE.Shape();
  const PUNTAS = 5;
  for (let i = 0; i < PUNTAS * 2; i++) {
    const r = i % 2 === 0 ? 0.55 : 0.24;
    const a = (i / (PUNTAS * 2)) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) forma.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  forma.closePath();
  const g = new THREE.ExtrudeGeometry(forma, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1 });
  g.center();
  return g;
}

export interface EstrellasDeCima {
  grupo: THREE.Group;
  /** Enseña las de la pantalla `indice` (−1: ninguna), menos las ya cogidas; `t` (s) para que giren. */
  actualizar(indice: number, cogidas: ReadonlySet<number>, t: number): void;
}

export function crearEstrellasDeCima(pantallas: Pantalla[]): EstrellasDeCima {
  const grupo = new THREE.Group();
  grupo.name = 'estrellas-de-cima';
  const geometria = geometriaEstrella();
  const material = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb300, emissiveIntensity: 0.8, roughness: 0.3, metalness: 0.4 });
  const porPantalla = pantallas.map((p) =>
    p.estrellas.map((s) => {
      const m = new THREE.Mesh(geometria, material);
      m.position.set(s.x, s.y, s.z);
      m.visible = false;
      grupo.add(m);
      return { malla: m, y: s.y };
    }),
  );
  return {
    grupo,
    actualizar(indice, cogidas, t) {
      porPantalla.forEach((estrellas, i) =>
        estrellas.forEach((e, cual) => {
          e.malla.visible = i === indice && !cogidas.has(cual);
          if (!e.malla.visible) return;
          e.malla.rotation.y = t * 2 + cual;
          e.malla.position.y = e.y + Math.sin(t * 2.5 + cual) * 0.12;
        }),
      );
    },
  };
}
