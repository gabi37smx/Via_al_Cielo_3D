/*
 * Los BANDERINES de los puntos de control de la carrera (decisión 048): uno
 * en el saliente de cada punto de control (cada 55 m). Apagado (gris) hasta
 * que lo pasas; entonces se enciende (verde): si caes, vuelves ahí. Solo se
 * ven en la carrera y los de la etapa en curso. Dónde van lo dice
 * reglas/pantallas.ts; esto solo dibuja.
 */
import * as THREE from 'three';
import { alturasDeControl, apoyoDeControl, type Pantalla } from '../reglas/pantallas.ts';

const MASTIL = 1.9;

export interface Banderines {
  grupo: THREE.Group;
  /** Enseña los de la pantalla `indice` (−1: ninguno) y enciende los que ya se han pasado. */
  actualizar(indice: number, alturaMaxima: number): void;
}

export function crearBanderines(pantallas: Pantalla[]): Banderines {
  const grupo = new THREE.Group();
  grupo.name = 'puntos-de-control';
  const palo = new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.4, metalness: 0.5 });
  const apagado = new THREE.MeshStandardMaterial({ color: 0x8a9099, roughness: 0.7, side: THREE.DoubleSide });
  const encendido = new THREE.MeshStandardMaterial({ color: 0x38d16a, emissive: 0x1d8c3f, emissiveIntensity: 0.9, roughness: 0.5, side: THREE.DoubleSide });
  const geoPalo = new THREE.CylinderGeometry(0.035, 0.045, MASTIL, 6).translate(0, MASTIL / 2, 0);
  // La tela: un triángulo que sale del mástil.
  const geoTela = new THREE.BufferGeometry();
  geoTela.setAttribute('position', new THREE.Float32BufferAttribute([0, MASTIL, 0, 0, MASTIL - 0.5, 0, 0.75, MASTIL - 0.25, 0], 3));
  geoTela.computeVertexNormals();

  const porPantalla = pantallas.map((p) => {
    const g = new THREE.Group();
    g.visible = false;
    const telas = alturasDeControl(p).flatMap((h) => {
      const a = apoyoDeControl(p, h);
      if (!a) return [];
      const banderin = new THREE.Group();
      banderin.position.set(a.x, a.y, a.z);
      const tela = new THREE.Mesh(geoTela, apagado);
      banderin.add(new THREE.Mesh(geoPalo, palo), tela);
      g.add(banderin);
      return [{ altura: h, tela }];
    });
    grupo.add(g);
    return { g, telas };
  });

  return {
    grupo,
    actualizar(indice, alturaMaxima) {
      porPantalla.forEach((p, i) => {
        p.g.visible = i === indice;
        if (i !== indice) return;
        for (const t of p.telas) t.tela.material = alturaMaxima >= t.altura - 1e-6 ? encendido : apagado;
      });
    },
  };
}
