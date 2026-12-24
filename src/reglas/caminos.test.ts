import { describe, expect, it } from 'vitest';
import { cabeAnimal, rectaLibre } from './caminos.ts';
import { RATAS, entornoNuevaYork, generarRatas } from './ratas.ts';
import { CUERPO_GATO, entornoRoma, generarGatos } from './gatos.ts';
import { CUERPO_CAMELLO, entornoElCairo, generarCamellos } from './camellos.ts';
import { CUERPO_CANGURO, entornoSidney, generarCanguros } from './canguros.ts';
import { generarOpera } from './sidney.ts';
import { generarKoutoubia } from './marrakech.ts';
import { MONOS, entornoMarrakech, generarMonos } from './monos.ts';
import { generarHuayna } from './machuPicchu.ts';
import { LLAMAS, entornoMachuPicchu, generarLlamas } from './llamas.ts';
import { generarSanBasilio } from './rusia.ts';
import { ZORROS, entornoRusia, generarZorros } from './zorros.ts';
import { generarEmpire, TAXIS_NUEVA_YORK } from './nuevaYork.ts';
import { generarColiseo, VESPAS_ROMA } from './roma.ts';
import { generarPiramide, PALMERAS_EL_CAIRO } from './elCairo.ts';
import { SUELO_NUEVA_YORK } from './nuevaYorkMarco.ts';
import { SUELO_ROMA } from './romaMarco.ts';
import { SUELO_EL_CAIRO } from './elCairoMarco.ts';

describe('por dónde pueden ir los animales que andan (decisión 086)', () => {
  it('en un taxi, una Vespa o una palmera no caben; en la calle libre, sí', () => {
    const ny = entornoNuevaYork(generarEmpire(1));
    const [tx, tz] = TAXIS_NUEVA_YORK[0]!;
    expect(cabeAnimal(ny, tx, tz, SUELO_NUEVA_YORK, RATAS.cuerpo)).toBe(false);
    expect(cabeAnimal(ny, tx, tz - 12, SUELO_NUEVA_YORK, RATAS.cuerpo)).toBe(true);
    const [vx, vz] = VESPAS_ROMA[0]!;
    expect(cabeAnimal(entornoRoma(generarColiseo(1)), vx, vz, SUELO_ROMA, CUERPO_GATO)).toBe(false);
    const [px, pz] = PALMERAS_EL_CAIRO[0]!;
    expect(cabeAnimal(entornoElCairo(generarPiramide(1)), px + 0.6, pz, SUELO_EL_CAIRO, CUERPO_CAMELLO)).toBe(false);
  });

  for (const semilla of [1, 2, 3, 4, 5]) {
    it(`semilla ${semilla}: las ratas, los gatos, los camellos, los canguros, los monos, las llamas y los zorros van y vienen sin cruzar nada`, () => {
      const empire = generarEmpire(semilla);
      const coliseo = generarColiseo(semilla);
      const piramide = generarPiramide(semilla);
      const ny = entornoNuevaYork(empire);
      const roma = entornoRoma(coliseo);
      const cairo = entornoElCairo(piramide);
      // Sus rectas están en el marco de su ciudad: se comprueban con el suelo y los límites de esa ciudad.
      for (const r of generarRatas(semilla, empire)) expect(rectaLibre(ny, r.desde, r.hasta, r.y, RATAS.cuerpo), `rata ${r.id}`).toBe(true);
      for (const g of generarGatos(semilla, coliseo)) expect(rectaLibre(roma, g.desde, g.hasta, g.y, CUERPO_GATO), `gato ${g.id}`).toBe(true);
      for (const c of generarCamellos(semilla, piramide)) expect(rectaLibre(cairo, c.desde, c.hasta, c.y, CUERPO_CAMELLO), `camello ${c.id}`).toBe(true);
      const opera = generarOpera(semilla);
      const sidney = entornoSidney(opera);
      for (const c of generarCanguros(semilla, opera)) expect(rectaLibre(sidney, c.desde, c.hasta, c.y, CUERPO_CANGURO), `canguro ${c.id}`).toBe(true);
      const koutoubia = generarKoutoubia(semilla);
      const marrakech = entornoMarrakech(koutoubia);
      for (const c of generarMonos(semilla, koutoubia)) expect(rectaLibre(marrakech, c.desde, c.hasta, c.y, MONOS.cuerpo), `mono ${c.id}`).toBe(true);
      const huayna = generarHuayna(semilla);
      const machuPicchu = entornoMachuPicchu(huayna);
      for (const c of generarLlamas(semilla, huayna)) expect(rectaLibre(machuPicchu, c.desde, c.hasta, c.y, LLAMAS.cuerpo), `llama ${c.id}`).toBe(true);
      const sanBasilio = generarSanBasilio(semilla);
      const rusia = entornoRusia(sanBasilio);
      for (const c of generarZorros(semilla, sanBasilio)) expect(rectaLibre(rusia, c.desde, c.hasta, c.y, ZORROS.cuerpo), `zorro ${c.id}`).toBe(true);
      expect(generarRatas(semilla, empire).length).toBe(16);
    });
  }
});
