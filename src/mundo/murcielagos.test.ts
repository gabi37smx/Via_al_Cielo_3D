import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ALA, HOMBRO, TAMANO, geometriaBrazo, geometriaCuerpo, geometriaMano, matricesAla, posturaAla } from './murcielagos.ts';

const caja = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  return g.boundingBox!;
};

describe('el murciélago (decisión 098)', () => {
  it('es fino: el cuerpo mide menos de 25 cm de ancho (antes, una bola de 54 cm)', () => {
    const c = caja(geometriaCuerpo());
    expect((c.max.x - c.min.x) * TAMANO).toBeLessThan(0.25);
    // Y es más largo que ancho.
    expect(c.max.z - c.min.z).toBeGreaterThan(2 * (c.max.x - c.min.x));
  });

  it('tiene orejas: lo más alto del cuerpo son ellas, por encima de la cabeza', () => {
    const c = caja(geometriaCuerpo());
    // La cabeza llega a unos 8 cm sobre el centro; las orejas, más arriba.
    expect(c.max.y).toBeGreaterThan(0.15);
  });

  it('las alas abiertas miden unos 2,2 m de punta a punta (como antes: se ven venir)', () => {
    const brazo = new THREE.Matrix4();
    const mano = new THREE.Matrix4();
    // Con el brazo plano (postura 0) y la mano sin doblar.
    const fase = Math.asin(-0.15 / 0.75);
    matricesAla(new THREE.Matrix4().makeScale(TAMANO, TAMANO, TAMANO), fase, 1, brazo, mano);
    const punta = ALA.dedo3.clone().applyMatrix4(new THREE.Matrix4().makeScale(TAMANO, TAMANO, TAMANO).multiply(new THREE.Matrix4().makeTranslation(HOMBRO.x, HOMBRO.y, HOMBRO.z)));
    expect(punta.x * 2).toBeGreaterThan(1.9);
    expect(punta.x * 2).toBeLessThan(2.5);
    // La geometría de la mano llega hasta esa punta.
    expect(caja(geometriaMano()).max.x).toBeCloseTo(ALA.dedo3.x, 2);
  });

  it('al aletear, la mano no se despega del brazo ni el ala del cuerpo', () => {
    const base = new THREE.Matrix4().compose(new THREE.Vector3(3, 50, -2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.7), new THREE.Vector3(TAMANO, TAMANO, TAMANO));
    const brazo = new THREE.Matrix4();
    const mano = new THREE.Matrix4();
    const enCuerpo = (p: THREE.Vector3, lado: number) => new THREE.Vector3(lado * (HOMBRO.x + p.x), HOMBRO.y + p.y, HOMBRO.z + p.z).applyMatrix4(base);
    for (const lado of [1, -1] as const) {
      for (let fase = 0; fase < Math.PI * 2; fase += 0.3) {
        matricesAla(base, fase, lado, brazo, mano);
        // La muñeca y el último dedo son la bisagra: brazo y mano los llevan al mismo sitio.
        for (const p of [ALA.muneca, ALA.dedo5]) {
          expect(p.clone().applyMatrix4(brazo).distanceTo(p.clone().applyMatrix4(mano))).toBeLessThan(1e-6);
        }
        // El hombro y el tobillo no se mueven del costado.
        for (const p of [ALA.hombro, ALA.tobillo]) {
          expect(p.clone().applyMatrix4(brazo).distanceTo(enCuerpo(p, lado))).toBeLessThan(1e-6);
        }
      }
    }
  });

  it('el ala izquierda y la derecha van en espejo', () => {
    const base = new THREE.Matrix4();
    const bi = new THREE.Matrix4();
    const mi = new THREE.Matrix4();
    const bd = new THREE.Matrix4();
    const md = new THREE.Matrix4();
    matricesAla(base, 1.1, 1, bi, mi);
    matricesAla(base, 1.1, -1, bd, md);
    const i = ALA.dedo3.clone().applyMatrix4(mi);
    const d = ALA.dedo3.clone().applyMatrix4(md);
    expect(d.x).toBeCloseTo(-i.x);
    expect(d.y).toBeCloseTo(i.y);
    expect(d.z).toBeCloseTo(i.z);
  });

  it('la mano va con retraso: al subir el ala, la punta se queda abajo; al bajar, se abre', () => {
    const brazo = new THREE.Matrix4();
    const mano = new THREE.Matrix4();
    const alturaPunta = (fase: number) => {
      matricesAla(new THREE.Matrix4(), fase, 1, brazo, mano);
      // Lo que baja la punta respecto a donde estaría con la mano estirada.
      return ALA.dedo3.clone().applyMatrix4(mano).y - ALA.dedo3.clone().applyMatrix4(brazo).y;
    };
    expect(posturaAla(0).mano).toBeGreaterThan(0); // subiendo (el seno crece)
    expect(alturaPunta(0)).toBeLessThan(-0.05);
    expect(alturaPunta(Math.PI)).toBeGreaterThan(0.05); // bajando
  });

  it('la membrana y los huesos llevan colores distintos (los huesos, más oscuros)', () => {
    for (const g of [geometriaBrazo(), geometriaMano()]) {
      const color = g.attributes.color!;
      const luces = new Set<number>();
      for (let i = 0; i < color.count; i++) luces.add(Math.round((color.getX(i) + color.getY(i) + color.getZ(i)) * 1000));
      expect(luces.size).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('el murciélago de lejos (niveles de detalle, decisión 106)', () => {
  const triangulos = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position!.count) / 3;

  it('tiene muchos menos triángulos que el de cerca (menos de la mitad)', () => {
    const cerca = triangulos(geometriaCuerpo()) + 2 * (triangulos(geometriaBrazo()) + triangulos(geometriaMano()));
    const lejos = triangulos(geometriaCuerpo('lejos')) + 2 * (triangulos(geometriaBrazo('lejos')) + triangulos(geometriaMano('lejos')));
    expect(lejos).toBeLessThan(cerca / 2);
  });

  it('mide lo mismo: de lejos no cambia de tamaño al pasar de un nivel a otro', () => {
    for (const [a, b] of [
      [geometriaCuerpo(), geometriaCuerpo('lejos')],
      [geometriaBrazo(), geometriaBrazo('lejos')],
      [geometriaMano(), geometriaMano('lejos')],
    ] as const) {
      const ca = caja(a);
      const cb = caja(b);
      // El ancho de las alas, igual; el cuerpo, sin la cola ni la nariz, algo más corto, pero no más grande.
      expect(cb.max.x).toBeCloseTo(ca.max.x, 1);
      expect(cb.max.y).toBeLessThanOrEqual(ca.max.y + 1e-6);
    }
  });
});
