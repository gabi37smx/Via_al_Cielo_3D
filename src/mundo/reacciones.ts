/*
 * Las REACCIONES de la carrera (decisión 048): un emoji que sale encima de
 * la cabeza de quien lo manda, sube un poco y se desvanece. Lo ven todos (el
 * mensaje va por la red; ver modos/carrera.ts). Solo dibuja.
 */
import * as THREE from 'three';

/** Las reacciones que se pueden mandar, con las teclas 1 a 4. */
export const REACCIONES = ['👏', '😂', '😱', '🔥'] as const;

/** Lo que dura un bocadillo (s), desde dónde sale y cuánto sube (m sobre los pies). */
const DURA = 2.2;
const DESDE = 2.7;
const SUBE = 0.8;

function texturaEmoji(emoji: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.font = '96px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 64, 70);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface Bocadillos {
  /** Saca el emoji `cual` encima de `quien` (su raíz: el bocadillo va con él). */
  mostrar(quien: THREE.Object3D, cual: number): void;
  /** Cada fotograma: suben y se desvanecen; al acabar, se quitan. */
  actualizar(dt: number): void;
}

export function crearBocadillos(): Bocadillos {
  const texturas = REACCIONES.map(texturaEmoji);
  const vivos: { sprite: THREE.Sprite; edad: number }[] = [];
  return {
    mostrar(quien, cual) {
      const textura = texturas[cual];
      if (!textura) return;
      // Uno cada vez por persona: el nuevo quita al anterior.
      for (const v of vivos) if (v.sprite.parent === quien) v.edad = DURA;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false, depthTest: false }));
      sprite.scale.set(0.9, 0.9, 1);
      sprite.position.y = DESDE;
      sprite.renderOrder = 10;
      quien.add(sprite);
      vivos.push({ sprite, edad: 0 });
    },
    actualizar(dt) {
      for (let i = vivos.length - 1; i >= 0; i--) {
        const v = vivos[i]!;
        v.edad += dt;
        const t = Math.min(v.edad / DURA, 1);
        v.sprite.position.y = DESDE + SUBE * (1 - (1 - t) ** 2);
        v.sprite.material.opacity = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
        if (t >= 1) {
          v.sprite.removeFromParent();
          v.sprite.material.dispose();
          vivos.splice(i, 1);
        }
      }
    },
  };
}
