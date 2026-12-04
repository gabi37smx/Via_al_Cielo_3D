import { describe, expect, it } from 'vitest';
import { crearEscalador, pasoEscalador, type Escalador, type Ordenes } from '../jugador/control.ts';
import { PASO } from '../nucleo/bucle.ts';
import { CUERVOS, cuervoCerca, generarCuervos, posicionCuervo } from './cuervos.ts';
import { CIMA_PARIS } from './eiffel.ts';
import {
  BALCONES,
  CRISTAL_SHARD,
  CABINAS_LONDRES,
  CIMA_LONDRES,
  FAROLAS_LONDRES,
  MIRADOR,
  PORTAL_NUEVA_YORK,
  SHARD,
  SOBRE_EL_MIRADOR,
  SUELO_LONDRES,
  alturaRampaNuevaYork,
  alturaSueloLondres,
  alturaSueloLondresLocal,
  aLocalLondres,
  aMundoLondres,
  caraShard,
  generarFragmentosShard,
  generarShard,
  limiteLondres,
  limiteLondresLocal,
  llegadaPortalLondres,
  medioAnchoShard,
  zCaraSalienteShard,
} from './londres.ts';
import { lugarEn } from './madrid.ts';
import { crearMundo } from './mundo.ts';
import { ALTURA_PASARELA, CIMA_PUERTA, PORTAL } from './puerta.ts';

const SEMILLAS = [1, 7, 42, 777, 2026];
const paradas = [SUELO_LONDRES, ...BALCONES.map((b) => b.y), CIMA_LONDRES];

describe('Londres y la subida de The Shard (decisión 065)', () => {
  it('Londres empieza donde acaba París (1110 m) y es otro sitio del mundo', () => {
    expect(SUELO_LONDRES).toBe(CIMA_PARIS);
    expect(CIMA_LONDRES - SUELO_LONDRES).toBe(150);
    const w = aMundoLondres(0, 0);
    expect(lugarEn(w.x, w.z)).toBe('londres');
  });

  it('va de la plaza (1110 m) al mirador (1260 m) en tres trozos, con saltos que se pueden dar', () => {
    for (const semilla of SEMILLAS) {
      const t = generarShard(semilla);
      expect(t.base).toBe(SUELO_LONDRES);
      expect(t.rellano).toBe(CIMA_LONDRES);
      expect(t.salientes.length).toBeGreaterThan(38);
      for (let k = 0; k < 3; k++) {
        const deEste = t.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
        expect(deEste.length, `trozo ${k}`).toBeGreaterThan(8);
        let antes = paradas[k]!;
        for (const s of deEste) {
          expect(s.y - antes).toBeGreaterThan(0.9);
          expect(s.y - antes).toBeLessThanOrEqual(4.2 + 1e-9);
          antes = s.y;
        }
        const hueco = paradas[k + 1]! - antes;
        expect(hueco, `trozo ${k}`).toBeGreaterThanOrEqual(2.5 - 1e-9);
        expect(hueco, `trozo ${k}`).toBeLessThanOrEqual(3.4 + 1e-9); // bajo una parada gruesa, algo más (decisión 088)
      }
    }
  });

  it('la torre se estrecha al subir y los salientes salen de su cara sur, por el medio', () => {
    expect(medioAnchoShard(0)).toBe(SHARD.base);
    expect(medioAnchoShard(SHARD.mirador)).toBeCloseTo(10, 1);
    const t = generarShard(7);
    for (const s of t.salientes) {
      const c = caraShard(s.y);
      expect(s.u).toBeGreaterThan(c.x0);
      expect(s.u).toBeLessThan(c.x1);
      expect(zCaraSalienteShard(s)).toBeCloseTo(c.z, 9);
      expect(s.fondo).toBeGreaterThan(1);
    }
  });

  it('se pisan los salientes, los balcones y el mirador; desde abajo se atraviesan', () => {
    const t = generarShard(7);
    const s = t.salientes[10]!;
    expect(alturaSueloLondresLocal(t, s.u, zCaraSalienteShard(s) - s.fondo / 2, s.y + 0.01)).toBeCloseTo(s.y, 9);
    for (const b of BALCONES) {
      const c = caraShard(b.y);
      expect(alturaSueloLondresLocal(t, 0, c.z - 1, b.y + 0.01)).toBe(b.y);
      expect(alturaSueloLondresLocal(t, 0, c.z - 1, b.y - 0.5)).toBeLessThan(b.y);
    }
    const c = caraShard(CIMA_LONDRES);
    expect(alturaSueloLondresLocal(t, -4, c.z - SOBRE_EL_MIRADOR / 2, CIMA_LONDRES + 0.01)).toBe(CIMA_LONDRES);
  });

  it('desde el último saliente de cada trozo se sube a su balcón de un salto (y al mirador, arriba)', () => {
    const m = crearMundo(1);
    for (let k = 0; k < 3; k++) {
      const deEste = m.shard.salientes.filter((s) => s.y > paradas[k]! && s.y < paradas[k + 1]!);
      const s = deEste[deEste.length - 1]!;
      const w = aMundoLondres(s.u, zCaraSalienteShard(s) - s.fondo + 0.4);
      const esc: Escalador = crearEscalador(w.x, s.y, w.z);
      esc.enSuelo = true;
      const o: Ordenes = { moverX: 0, moverY: 1, saltar: false, giroCamara: Math.PI };
      pasoEscalador(esc, { ...o, saltar: true }, m.suelo, PASO, limiteLondres);
      let doble = false;
      for (let i = 0; i < 300 && !(esc.enSuelo && esc.y >= paradas[k + 1]! - 1e-6); i++) {
        const saltar = !doble && esc.vy < 0;
        if (saltar) doble = true;
        pasoEscalador(esc, { ...o, saltar }, m.suelo, PASO, limiteLondres);
      }
      expect(esc.y, `trozo ${k}`).toBeGreaterThanOrEqual(paradas[k + 1]! - 1e-6);
    }
  });

  it('la pirámide no se atraviesa (tampoco la aguja de encima del mirador); el mirador tiene pretil menos por la cara', () => {
    expect(limiteLondresLocal({ x: 0, z: 0 }, SUELO_LONDRES + 20)).not.toBeNull();
    expect(limiteLondresLocal({ x: 0, z: 0 }, CIMA_LONDRES + 20)).not.toBeNull();
    // En la franja del mirador de delante de la cara, se está bien.
    expect(limiteLondresLocal({ x: -4, z: caraShard(CIMA_LONDRES).z - SOBRE_EL_MIRADOR / 2 }, CIMA_LONDRES)).toBeNull();
    // Por detrás del mirador, el pretil.
    expect(limiteLondresLocal({ x: 15, z: MIRADOR.z1 + 0.3 }, CIMA_LONDRES)).not.toBeNull();
  });

  it('en el mirador, el Portal hacia Nueva York: el de Madrid 300 m más alto, con su rampa dentro y fuera de la aguja', () => {
    const pie = PORTAL_NUEVA_YORK.z - PORTAL.grueso / 2 - PORTAL.rampa.largo + 0.1;
    expect(alturaRampaNuevaYork(PORTAL_NUEVA_YORK.x, pie)).toBeCloseTo(CIMA_LONDRES, 1);
    expect(alturaRampaNuevaYork(PORTAL_NUEVA_YORK.x, PORTAL_NUEVA_YORK.z)).toBeCloseTo(ALTURA_PASARELA + CIMA_LONDRES - CIMA_PUERTA, 9);
    expect(pie).toBeGreaterThan(MIRADOR.z0);
    expect(PORTAL_NUEVA_YORK.x + PORTAL.radio + PORTAL.aro).toBeLessThan(MIRADOR.x1);
    // El anillo, por fuera de la aguja.
    expect(PORTAL_NUEVA_YORK.x - PORTAL.radio - PORTAL.aro).toBeGreaterThan(medioAnchoShard(SHARD.mirador));
  });

  it('se llega por el Portal de la plaza, de pie y mirando a la torre, sin chocar con nada', () => {
    const l = llegadaPortalLondres();
    expect(l.y).toBe(SUELO_LONDRES);
    expect(l.z).toBeLessThan(caraShard(SUELO_LONDRES).z - 40);
    const m = crearMundo(1);
    const w = aMundoLondres(l.x, l.z);
    expect(m.suelo(w.x, w.z, l.y + 0.05)).toBeCloseTo(SUELO_LONDRES, 6);
    const p = { ...w };
    expect(m.limite(p, l.y)).toBeNull();
  });

  it('los tres fragmentos (60-62) flotan sobre salientes, uno por tercio', () => {
    const t = generarShard(7);
    const f = generarFragmentosShard(7, t, 3);
    expect(f.map((x) => x.id)).toEqual([60, 61, 62]);
    for (let i = 0; i < 3; i++) {
      expect(f[i]!.y).toBeGreaterThan(SUELO_LONDRES + (150 * i) / 3);
      expect(f[i]!.y).toBeLessThan(SUELO_LONDRES + (150 * (i + 1)) / 3 + 2);
    }
  });
});

describe('los cuervos de The Shard (decisión 065)', () => {
  it('son 9 (decisión 099), quitan 10 y están repartidos por la torre, lejos de los balcones', () => {
    const c = generarCuervos(7, generarShard(7));
    expect(c.length).toBe(CUERVOS.cantidad);
    expect(CUERVOS.danio).toBe(10);
    for (const x of c) {
      expect(x.y).toBeGreaterThan(SUELO_LONDRES + 10);
      expect(x.y).toBeLessThan(CIMA_LONDRES);
      for (const b of BALCONES) expect(x.y < b.y - 1 || x.y >= b.y + 5).toBe(true);
    }
  });

  it('vuelan por delante de la cara y, en el medio de cada pasada, se lanzan en picado (más abajo y más cerca)', () => {
    const [c] = generarCuervos(1, generarShard(1));
    let masBajo = Infinity;
    let masAlto = -Infinity;
    for (let t = 0; t < 30; t += 0.05) {
      const p = posicionCuervo(c!, t);
      const l = aLocalLondres(p.x, p.z);
      expect(l.z).toBeLessThan(caraShard(p.y).z); // por delante de la cara, nunca dentro
      masBajo = Math.min(masBajo, p.y);
      masAlto = Math.max(masAlto, p.y);
      if (p.picado > 0.95) expect(Math.abs(l.x - c!.u)).toBeLessThan(c!.R * 0.25); // lo más hondo, en el medio: sobre su peldaño (decisión 099)
    }
    expect(masAlto - masBajo).toBeGreaterThan(1.9);
  });

  it('se les oye de cerca; la misma semilla, los mismos', () => {
    const t = generarShard(42);
    const c = generarCuervos(42, t);
    expect(generarCuervos(42, t)).toEqual(c);
    const p = posicionCuervo(c[3]!, 12);
    expect(cuervoCerca(c, 12, p.x + 1, p.y, p.z, 6)).toBe(true);
    expect(cuervoCerca(c, 12, p.x + 200, p.y, p.z, 6)).toBe(false);
  });
});

describe('lo de la plaza choca (decisión 083)', () => {
  const t = generarShard(1);
  const suelo = (x: number, z: number, techo: number) => alturaSueloLondres(t, x, z, techo);
  function andar(x: number, z: number, giroCamara: number, pasos: number, saltoEn = -1, pararEn = Infinity) {
    const p = aMundoLondres(x, z);
    const e = crearEscalador(p.x, SUELO_LONDRES, p.z);
    for (let i = 0; i < pasos; i++) pasoEscalador(e, { moverX: 0, moverY: i < pararEn ? 1 : 0, saltar: i === saltoEn, giroCamara }, suelo, PASO, limiteLondres);
    const l = aLocalLondres(e.x, e.z);
    return { ...l, y: e.y - SUELO_LONDRES, enSuelo: e.enSuelo };
  }
  const NORTE = Math.PI;
  const ESTE = -Math.PI / 2;

  it('una cabina roja no se atraviesa', () => {
    const [x, z] = CABINAS_LONDRES[0]!;
    const fin = andar(x, z - 5, NORTE, 120);
    expect(fin.z).toBeLessThan(z - 0.6);
    expect(fin.z).toBeGreaterThan(z - 1.3);
  });

  it('pero de un salto se sube encima (y se queda de pie en el techo)', () => {
    const [x, z] = CABINAS_LONDRES[0]!;
    const p = aMundoLondres(x, z - 2);
    const e = crearEscalador(p.x, SUELO_LONDRES, p.z);
    for (let i = 0; i < 150; i++) pasoEscalador(e, { moverX: 0, moverY: i < 24 ? 1 : 0, saltar: i === 1, giroCamara: NORTE }, suelo, PASO, limiteLondres);
    expect(e.enSuelo).toBe(true);
    expect(e.y - SUELO_LONDRES).toBeCloseTo(2.75);
  });

  it('las farolas tampoco', () => {
    const [x, z] = FAROLAS_LONDRES[2]!;
    const fin = andar(x - 4, z, ESTE, 120);
    expect(fin.x).toBeLessThan(x);
  });
});

describe('el cristal de The Shard va donde se pisa (decisión 100)', () => {
  it('llega más arriba del mirador pero no pasa de la punta: así, dibujado en línea recta, coincide con la cara', () => {
    expect(CRISTAL_SHARD).toBeGreaterThan(SHARD.mirador + 10);
    expect(CRISTAL_SHARD).toBeLessThan(SHARD.punta);
    // El cristal es una pirámide recta de 0 a CRISTAL_SHARD: a cada altura de la subida, su cara está donde la de las reglas.
    const abajo = medioAnchoShard(0);
    const arriba = medioAnchoShard(CRISTAL_SHARD);
    for (let h = 0; h <= SHARD.mirador; h += 5) {
      const dibujado = abajo + ((arriba - abajo) * h) / CRISTAL_SHARD;
      expect(Math.abs(dibujado - medioAnchoShard(h))).toBeLessThan(0.01);
    }
  });
});
