import { describe, expect, it } from 'vitest';
import { crearMundo } from './mundo.ts';
import { crearPantallas } from './pantallas.ts';
import { esconditesCiudad, recorrerAndando, sueloLibre } from './sello.ts';
import { VENDEDORES, aLaVenta, chocaPuesto, comprarComida, vendedorDe, type Vendedor } from './vendedores.ts';
import type { Limite } from './ladera.ts';
import { crearEscalador, pasoEscalador } from '../jugador/control.ts';
import { CONFIG } from '../config.ts';

/** Un punto delante del vendedor (a `m` m de él, hacia donde mira) y a un lado (`lado` m). */
function delante(v: Vendedor, m: number, lado = 0) {
  const s = Math.sin(v.orientacion);
  const c = Math.cos(v.orientacion);
  return { x: v.x + s * m + c * lado, z: v.z + c * m - s * lado };
}

describe('los vendedores de La Expedición (decisión 114)', () => {
  const m = crearMundo(1);
  const pantallas = crearPantallas(m);

  it('hay uno en cada ciudad (de Valencia a México), cada uno con su comida; en la montaña, ninguno', () => {
    expect([0, 1, 2].map((i) => vendedorDe(i, 0))).toEqual([null, null, null]);
    const comidas = pantallas.slice(3).map((p) => vendedorDe(p.indice, p.base)!.comida);
    expect(comidas).toEqual(['horchata', 'calamares', 'crepe', 'fishchips', 'perrito', 'pizza', 'falafel', 'dango', 'acai', 'meatpie', 'tajin', 'picarones', 'blinis', 'gyros', 'baozi', 'samosa', 'cochinita']);
  });

  // Lenta (busca andando en cada ciudad: ~20 s sola); con todas las pruebas a la vez, el ordenador cargado pasaba de 60 s.
  it('su puesto está en sitio libre, se llega andando delante del mostrador y no tapa ningún escondite', { timeout: 240_000 }, () => {
    for (const p of pantallas.slice(3)) {
      const v = vendedorDe(p.indice, p.base)!;
      // Libre: en todo el sitio del puesto se podría estar de pie (no se mete en ningún edificio).
      for (const f of [-0.4, 0.4, 1.2]) for (const l of [-1, 0, 1]) {
        const q = delante(v, f, l);
        expect(sueloLibre(q.x, q.z, p.base, m.suelo, m.limite), `${p.nombre}: libre en (${f}, ${l})`).not.toBeNull();
      }
      // Delante del mostrador se llega andando desde la salida (con el puesto chocando).
      const conPuesto: Limite = (q, y, a) => chocaPuesto(v, q, y) ?? m.limite(q, y, a);
      const salida = p.salida(0);
      const frente = delante(v, VENDEDORES.puesto.delante + 0.8);
      const alcance = Math.hypot(frente.x - salida.x, frente.z - salida.z) + 20;
      expect(recorrerAndando(salida, p.base, m.suelo, conPuesto, alcance, 1).llega(frente.x, frente.z), `${p.nombre}: se llega al mostrador`).toBe(true);
      expect(aLaVenta(v, frente.x, p.base, frente.z), `${p.nombre}: desde ahí se compra`).toBe(true);
      // Lejos de los escondites de las piezas.
      for (const e of esconditesCiudad(p.indice)) expect(Math.hypot(e.x - v.x, e.z - v.z), `${p.nombre}: lejos de ${e.pista}`).toBeGreaterThan(5);
    }
  });

  it('el puesto choca (por delante, por detrás y por los lados) y empuja hacia fuera; por encima del toldo, no', () => {
    const v: Vendedor = { pantalla: 3, comida: 'horchata', x: 0, y: 0, z: 0, orientacion: 0 };
    expect(chocaPuesto(v, { x: 0, z: VENDEDORES.puesto.delante + 0.2 }, 0.5)).toEqual({ nx: 0, nz: 1 });
    expect(chocaPuesto(v, { x: 0, z: VENDEDORES.puesto.atras - 0.2 }, 0.5)).toEqual({ nx: 0, nz: -1 });
    expect(chocaPuesto(v, { x: 1.2, z: 0.5 }, 0.5)!.nx).toBeCloseTo(1);
    expect(chocaPuesto(v, { x: 0, z: 3 }, 0.5)).toBeNull();
    expect(chocaPuesto(v, { x: 0, z: 0.5 }, VENDEDORES.toldo + 0.1)).toBeNull();
    // Girado: mirando a +x, su frente es +x.
    const g: Vendedor = { ...v, orientacion: Math.PI / 2 };
    const n = chocaPuesto(g, { x: VENDEDORES.puesto.delante + 0.2, z: 0 }, 0.5)!;
    expect(n.nx).toBeCloseTo(1);
    expect(n.nz).toBeCloseTo(0);
  });

  it('andando (y saltando) contra el puesto no se atraviesa, venga de donde venga (Gabi: «el puesto se atraviesa»)', () => {
    const v: Vendedor = { pantalla: 7, comida: 'perrito', x: 10, y: 0, z: -5, orientacion: 0.7 };
    const P = VENDEDORES.puesto;
    const r = CONFIG.escalador.radio;
    const sueloLlano = Object.assign(() => 0, {});
    const conPuesto: Limite = (q, y) => chocaPuesto(v, q, y);
    for (let i = 0; i < 16; i++) {
      // Desde un punto a 4 m alrededor del puesto, andando hacia él (con la cámara girada `a` se anda hacia −sen a, −cos a) y saltando a ratos.
      const a = (i / 16) * Math.PI * 2;
      const e = crearEscalador(v.x + Math.sin(a) * 4, 0, v.z + 0.4 + Math.cos(a) * 4);
      e.enSuelo = true;
      for (let k = 0; k < 60 * 3; k++) {
        pasoEscalador(e, { moverX: 0, moverY: 1, saltar: k % 50 === 0, giroCamara: a, correrSolo: true }, sueloLlano, 1 / 60, conPuesto);
        const dx = e.x - v.x;
        const dz = e.z - v.z;
        const s = Math.sin(v.orientacion);
        const c = Math.cos(v.orientacion);
        const lado = dx * c - dz * s;
        const frente = dx * s + dz * c;
        // Lo que le separa del rectángulo del puesto: el cuerpo (un círculo) no se mete en él más de 5 cm.
        const fuera = Math.hypot(Math.max(Math.abs(lado) - P.ancho / 2, 0), Math.max(P.atras - frente, frente - P.delante, 0));
        const dentro = fuera < r - 0.05;
        expect(dentro && e.y < VENDEDORES.toldo, `desde ${i}, paso ${k}: dentro del puesto (${lado.toFixed(2)}, ${frente.toFixed(2)})`).toBe(false);
      }
    }
  });

  it('comprar: con monedas y sin la vida llena, da vida; si faltan monedas o vas lleno, no gasta', () => {
    expect(comprarComida(25, 50, 100)).toEqual({ resultado: 'comido', monedas: 25 - VENDEDORES.precio, vida: 50 + VENDEDORES.vida });
    expect(comprarComida(25, 90, 100).vida).toBe(100);
    expect(comprarComida(VENDEDORES.precio - 1, 50, 100)).toEqual({ resultado: 'faltan', monedas: VENDEDORES.precio - 1, vida: 50 });
    expect(comprarComida(25, 100, 100)).toEqual({ resultado: 'lleno', monedas: 25, vida: 100 });
  });
});
