import { describe, expect, it } from 'vitest';
import { DE_FABRICA, LIMITES, leerAjustes } from './ajustes.ts';

describe('los ajustes (decisión 076)', () => {
  it('sin nada guardado, los de fábrica (todo al máximo, sensibilidad normal, fps a la vista)', () => {
    expect(leerAjustes(null)).toEqual(DE_FABRICA);
    expect(DE_FABRICA).toEqual({ musica: 1, efectos: 1, sensibilidad: 1, invertirY: false, mostrarFps: true, lobo: true, temblor: true, caidaLenta: true, calidad: 'auto' });
  });

  it('lee lo guardado', () => {
    expect(leerAjustes(JSON.stringify({ musica: 0.3, efectos: 0, sensibilidad: 1.5, invertirY: true, mostrarFps: false, temblor: false, caidaLenta: false, calidad: 'baja' }))).toEqual({
      musica: 0.3,
      efectos: 0,
      sensibilidad: 1.5,
      invertirY: true,
      mostrarFps: false,
      lobo: true,
      temblor: false,
      caidaLenta: false,
      calidad: 'baja',
    });
  });

  it('la calidad gráfica (decisión 106): solo auto, baja, media o alta; otra cosa, auto', () => {
    for (const c of ['auto', 'baja', 'media', 'alta']) expect(leerAjustes(JSON.stringify({ calidad: c })).calidad).toBe(c);
    expect(leerAjustes(JSON.stringify({ calidad: 'ultra' })).calidad).toBe('auto');
    expect(leerAjustes(JSON.stringify({ calidad: 2 })).calidad).toBe('auto');
  });

  it('lo que se sale de sus límites, al límite', () => {
    const a = leerAjustes(JSON.stringify({ musica: 7, efectos: -1, sensibilidad: 99 }));
    expect(a.musica).toBe(1);
    expect(a.efectos).toBe(0);
    expect(a.sensibilidad).toBe(LIMITES.sensibilidad[1]);
    expect(leerAjustes(JSON.stringify({ sensibilidad: 0.01 })).sensibilidad).toBe(LIMITES.sensibilidad[0]);
  });

  it('si está estropeado o es de otra versión, lo que no valga, de fábrica (y lo que sí, se queda)', () => {
    expect(leerAjustes('{esto no es JSON')).toEqual(DE_FABRICA);
    expect(leerAjustes('[1, 2]')).toEqual(DE_FABRICA);
    expect(leerAjustes('"hola"')).toEqual(DE_FABRICA);
    const mezcla = leerAjustes(JSON.stringify({ musica: 'mucho', efectos: 0.5, invertirY: 'sí', otraCosa: 3 }));
    expect(mezcla).toEqual({ ...DE_FABRICA, efectos: 0.5 });
  });
});
