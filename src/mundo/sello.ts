/*
 * La pieza del Sello del Cielo que se ve (decisión 110): un trozo de un disco
 * de piedra clara con el borde dorado y una runa azul que brilla, que gira y
 * flota, con un halo que solo se ve de cerca (decisión 111). Solo DIBUJA: dónde está y
 * cuándo se coge lo decide reglas/sello.ts.
 */
import * as THREE from 'three';
import { CONFIG } from '../config.ts';
import type { Pieza } from '../reglas/sello.ts';

/** El trozo: un arco del anillo del Sello (rad), sus radios y su grosor (m). */
const ANGULO = 1.3;
const FUERA = 0.62;
const DENTRO = 0.3;
const GROSOR = 0.14;

/** Un trozo de anillo plano (en el plano xy), centrado en el origen. */
function formaTrozo(): THREE.Shape {
  const f = new THREE.Shape();
  const a0 = Math.PI / 2 - ANGULO / 2;
  const a1 = Math.PI / 2 + ANGULO / 2;
  f.absarc(0, 0, FUERA, a0, a1, false);
  f.absarc(0, 0, DENTRO, a1, a0, true);
  f.closePath();
  return f;
}

export function crearPiezaSello() {
  const grupo = new THREE.Group();
  grupo.name = 'pieza-sello';
  grupo.visible = false;
  const giro = new THREE.Group();
  grupo.add(giro);

  const oro = new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 0.55, roughness: 0.35, emissive: 0x7a5200, emissiveIntensity: 0.7 });
  const runa = new THREE.MeshBasicMaterial({ color: 0x6fe3ff });
  // El trozo de anillo, de pie (como una moneda), con el centro de su arco en el origen.
  const geo = new THREE.ExtrudeGeometry(formaTrozo(), { depth: GROSOR, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, curveSegments: 10 });
  geo.translate(0, -(FUERA + DENTRO) / 2, -GROSOR / 2);
  const trozo = new THREE.Mesh(geo, oro);
  // Las runas: un rombo azul a cada lado.
  const forma = new THREE.Shape();
  forma.moveTo(0, 0.11);
  forma.lineTo(0.07, 0);
  forma.lineTo(0, -0.11);
  forma.lineTo(-0.07, 0);
  forma.closePath();
  const geoRuna = new THREE.ShapeGeometry(forma);
  for (const lado of [1, -1]) {
    const r = new THREE.Mesh(geoRuna, runa);
    r.position.set(0, 0, lado * (GROSOR / 2 + 0.025));
    if (lado < 0) r.rotation.y = Math.PI;
    giro.add(r);
  }
  giro.add(trozo);
  giro.scale.setScalar(1.3);
  trozo.castShadow = true;
  // El halo: una esfera azul muy transparente que late.
  const materialHalo = new THREE.MeshBasicMaterial({ color: 0x6fe3ff, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending });
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 16, 12),
    materialHalo,
  );
  grupo.add(halo);

  let base = new THREE.Vector3();

  return {
    grupo,
    /** Pone la pieza del capítulo (o la quita, con null). */
    colocar(p: Pieza | null) {
      grupo.visible = p !== null;
      if (p) base = new THREE.Vector3(p.x, p.y, p.z);
    },
    /** `distancia`: del escalador a la pieza (m). El halo solo se ve de cerca (decisión 111: que no se vea de lejos). */
    animar(tiempo: number, distancia: number) {
      if (!grupo.visible) return;
      const { haloCerca, haloLejos } = CONFIG.expedicion;
      const cerca = Math.min(Math.max((haloLejos - distancia) / (haloLejos - haloCerca), 0), 1);
      halo.visible = cerca > 0;
      materialHalo.opacity = 0.18 * cerca;
      grupo.position.set(base.x, base.y + Math.sin(tiempo * 1.8) * 0.12, base.z);
      giro.rotation.y = tiempo * 1.4;
      const latido = 1 + Math.sin(tiempo * 3) * 0.12;
      halo.scale.setScalar(latido);
    },
  };
}
