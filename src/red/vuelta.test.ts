import { describe, expect, it } from 'vitest';
import { VUELTA_VALE, idParaVolver, leerVuelta, sitioParaVolver, vueltaVigente, type Vuelta } from './vuelta.ts';

const AHORA = 1_765_000_000_000;
const ana: Vuelta = { codigo: 'ABCD', id: 'id-ana', nombre: 'Ana', hora: AHORA - 60_000 };

describe('volver tras recargar la página (decisión 122)', () => {
  it('lee lo que se guardó, con su sitio', () => {
    const v = { ...ana, sitio: { ronda: 1, etapa: 3, x: 1.5, y: 700, z: -2 } };
    expect(leerVuelta(JSON.stringify(v))).toEqual(v);
  });

  it('en una sala de La Expedición, también el capítulo (decisión 135)', () => {
    expect(leerVuelta(JSON.stringify({ ...ana, capitulo: 0 }))?.capitulo).toBe(0);
    expect(leerVuelta(JSON.stringify({ ...ana, capitulo: 'tres' }))).toEqual(ana);
  });

  it('tira lo que no tiene buena pinta', () => {
    expect(leerVuelta(null)).toBeNull();
    expect(leerVuelta('no es json')).toBeNull();
    expect(leerVuelta('42')).toBeNull();
    expect(leerVuelta(JSON.stringify({ ...ana, codigo: 'abcd' }))).toBeNull();
    expect(leerVuelta(JSON.stringify({ ...ana, id: '' }))).toBeNull();
    expect(leerVuelta(JSON.stringify({ ...ana, hora: 'ayer' }))).toBeNull();
    expect(leerVuelta(JSON.stringify({ ...ana, nombre: 'Un nombre larguísimo' }))).toBeNull();
    // Un sitio roto no tira lo demás: se vuelve a la sala, a la salida de la etapa.
    expect(leerVuelta(JSON.stringify({ ...ana, sitio: { ronda: 1, etapa: 'dos', x: 0, y: 0, z: 0 } }))).toEqual(ana);
  });

  it('caduca a los 10 minutos (y no vale una hora del futuro)', () => {
    expect(vueltaVigente(ana, AHORA)).toBe(true);
    expect(vueltaVigente({ ...ana, hora: AHORA - VUELTA_VALE }, AHORA)).toBe(false);
    expect(vueltaVigente({ ...ana, hora: AHORA + 5_000 }, AHORA)).toBe(false);
    expect(vueltaVigente(null, AHORA)).toBe(false);
  });

  it('se vuelve con el mismo id solo a la misma sala', () => {
    expect(idParaVolver('ABCD', ana, null, AHORA)).toBe('id-ana');
    expect(idParaVolver('WXYZ', ana, null, AHORA)).toBeNull();
    expect(idParaVolver('ABCD', null, null, AHORA)).toBeNull();
  });

  it('manda lo de la pestaña; si no, lo del navegador (quien cerró y volvió)', () => {
    const otraPestana: Vuelta = { ...ana, id: 'id-pestana' };
    expect(idParaVolver('ABCD', otraPestana, ana, AHORA)).toBe('id-pestana');
    expect(idParaVolver('ABCD', null, ana, AHORA)).toBe('id-ana');
    // La de la pestaña es de otra sala: vale la del navegador.
    expect(idParaVolver('ABCD', { ...otraPestana, codigo: 'WXYZ' }, ana, AHORA)).toBe('id-ana');
    // Caducada la del navegador: uno nuevo.
    expect(idParaVolver('ABCD', null, { ...ana, hora: AHORA - VUELTA_VALE - 1 }, AHORA)).toBeNull();
  });

  it('vuelve a su sitio solo en la misma etapa de la misma carrera', () => {
    const v = { ...ana, sitio: { ronda: 2, etapa: 4, x: 1, y: 900, z: 3 } };
    expect(sitioParaVolver(v, 2, 4)).toEqual(v.sitio);
    expect(sitioParaVolver(v, 2, 5)).toBeNull(); // la etapa ya es otra: a su salida
    expect(sitioParaVolver(v, 3, 4)).toBeNull(); // otra carrera
    expect(sitioParaVolver(ana, 2, 4)).toBeNull(); // no jugaba
    expect(sitioParaVolver(null, 2, 4)).toBeNull();
  });
});
