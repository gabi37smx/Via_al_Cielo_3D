import { describe, expect, it } from 'vitest';
import { crearViajePortal } from './viajePortal.ts';

/** Una pantalla de mentira que apunta si se ve y el fundido. */
function pantallaDePrueba() {
  return {
    visible: false,
    fundido: 0,
    mostrar(si: boolean) {
      this.visible = si;
    },
    blanco(cuanto: number) {
      this.fundido = cuanto;
    },
  };
}

describe('el viaje por un Portal', () => {
  it('va de «madrid» a «viajando» (con sus bandas) y, al acabar la escena, a «paris» (sin ellas)', () => {
    const pantalla = pantallaDePrueba();
    const v = crearViajePortal({ pantalla, sonar: () => {} });
    v.empezar();
    expect(v.estado).toBe('viajando');
    expect(pantalla.visible).toBe(true);
    let cambios = 0;
    for (let i = 0; i < 60 * 20 && v.viajando(); i++) if (v.paso(1 / 60).cambio) cambios++;
    expect(v.estado).toBe('paris');
    expect(cambios).toBe(1);
    expect(pantalla.visible).toBe(false);
  });

  it('en la carrera, al empezar la etapa siguiente con la escena a medias, se acaba y quita sus bandas', () => {
    const pantalla = pantallaDePrueba();
    const v = crearViajePortal({ pantalla, sonar: () => {} });
    v.empezar();
    v.paso(1);
    expect(pantalla.visible).toBe(true);
    v.yaEnParis();
    expect(v.estado).toBe('paris');
    expect(pantalla.visible).toBe(false);
    expect(pantalla.fundido).toBe(0);
  });
});
