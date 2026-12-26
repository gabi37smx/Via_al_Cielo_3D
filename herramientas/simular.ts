/*
 * Simula subidas con el cerebro del ordenador y enseña una tabla.
 *
 *   npm run simular                    20 torres de la cueva (tramo 1) con sus murciélagos
 *   npm run simular -- 50 20           50 torres con 20 murciélagos
 *   npm run simular -- 20 - 2          20 torres de la grieta (tramo 2) con sus murciélagos
 *   npm run simular -- 20 - 3          20 laderas de la montaña (tramo 3) con sus águilas y el viento
 *   npm run simular -- 20 30 3         la ladera con 30 águilas
 *   npm run simular -- 20 - 4          20 subidas del Palau de les Arts (tramo 4, Valencia, con sus 16 rat penats)
 *   npm run simular -- 20 - 5          20 subidas de la Puerta de Europa (tramo 5, Madrid: sin animales)
 *   npm run simular -- 20 - 6          20 subidas de la Torre Eiffel (tramo 6, París)
 *   npm run simular -- 20 - 7          20 subidas de The Shard (tramo 7, Londres, con sus 9 cuervos)
 *   npm run simular -- 20 - 8          20 subidas del Empire State (tramo 8, Nueva York, con sus ratas; `-- 20 0 8`: sin ellas)
 *   npm run simular -- 20 - 9          20 subidas del Coliseo y su andamio (tramo 9, Roma, con sus gatos; `-- 20 0 9`: sin ellos)
 *   npm run simular -- 20 - 10         20 subidas de la Gran Pirámide (tramo 10, El Cairo, con sus camellos; `-- 20 0 10`: sin ellos)
 *
 * Node 24 ejecuta TypeScript directamente (quita los tipos al cargar).
 */
import { murcielagosDelTramo } from '../src/reglas/partida.ts';
import { AIRE } from '../src/reglas/aire.ts';
import { INDICE_LADERA } from '../src/reglas/ladera.ts';
import { ESCENARIOS } from '../src/reglas/torre.ts';
import { INDICE_PALAU } from '../src/reglas/palau.ts';
import { RAT_PENAT } from '../src/reglas/ratpenat.ts';
import { INDICE_PUERTA } from '../src/reglas/puerta.ts';
import { INDICE_PARIS } from '../src/reglas/eiffel.ts';
import { GALLOS } from '../src/reglas/gallos.ts';
import { INDICE_LONDRES } from '../src/reglas/londres.ts';
import { CUERVOS } from '../src/reglas/cuervos.ts';
import { INDICE_NUEVA_YORK } from '../src/reglas/nuevaYork.ts';
import { RATAS } from '../src/reglas/ratas.ts';
import { INDICE_ROMA, DESCANSOS_ROMA } from '../src/reglas/roma.ts';
import { GATOS } from '../src/reglas/gatos.ts';
import { INDICE_EL_CAIRO, TERRAZAS as TERRAZAS_EL_CAIRO } from '../src/reglas/elCairo.ts';
import { CAMELLOS } from '../src/reglas/camellos.ts';
import { INDICE_TOKIO } from '../src/reglas/tokio.ts';
import { GRULLAS } from '../src/reglas/grullas.ts';
import { INDICE_RIO } from '../src/reglas/rio.ts';
import { TUCANES } from '../src/reglas/tucanes.ts';
import { INDICE_SIDNEY, MIRADORES_SIDNEY } from '../src/reglas/sidney.ts';
import { CANGUROS } from '../src/reglas/canguros.ts';
import { BALCONES_MARRAKECH, INDICE_MARRAKECH } from '../src/reglas/marrakech.ts';
import { MONOS } from '../src/reglas/monos.ts';
import { ANDENES_MACHU_PICCHU, INDICE_MACHU_PICCHU } from '../src/reglas/machuPicchu.ts';
import { LLAMAS } from '../src/reglas/llamas.ts';
import { GALERIAS_RUSIA, INDICE_RUSIA } from '../src/reglas/rusia.ts';
import { ZORROS } from '../src/reglas/zorros.ts';
import { CUANTAS_REPISAS, INDICE_GRECIA } from '../src/reglas/grecia.ts';
import { ADARVES_CHINA, INDICE_CHINA } from '../src/reglas/china.ts';
import { INDICE_INDIA, generarHawa } from '../src/reglas/india.ts';
import { INDICE_MEXICO, TERRAZAS_MEXICO } from '../src/reglas/mexico.ts';
import { JAGUARES } from '../src/reglas/jaguares.ts';
import { PANDAS } from '../src/reglas/pandas.ts';
import { simularSubida } from '../src/bots/simulacion.ts';

const torres = Number(process.argv[2]) || 20;
const tramo = Math.min(Math.max((Number(process.argv[4]) || 1) - 1, 0), ESCENARIOS.length - 1);
const argMurcielagos = process.argv[3];
// En la ladera, el número es de águilas (allí no hay murciélagos).
const enLadera = tramo === INDICE_LADERA;
const porDefecto = tramo === INDICE_MEXICO ? JAGUARES.enLaExplanada + TERRAZAS_MEXICO.length : tramo === INDICE_INDIA ? generarHawa(1).repisas.length : tramo === INDICE_CHINA ? PANDAS.enElPueblo + ADARVES_CHINA.length : tramo === INDICE_GRECIA ? CUANTAS_REPISAS : tramo === INDICE_RUSIA ? ZORROS.enLaPlaza + GALERIAS_RUSIA.length : tramo === INDICE_MACHU_PICCHU ? LLAMAS.enElCamino + LLAMAS.enLaPlaza + ANDENES_MACHU_PICCHU.length : tramo === INDICE_MARRAKECH ? MONOS.enLaPlaza + BALCONES_MARRAKECH.length : tramo === INDICE_SIDNEY ? CANGUROS.enElMuelle + MIRADORES_SIDNEY.length : enLadera ? AIRE.aguilas : tramo === INDICE_PALAU ? RAT_PENAT.cantidad : tramo === INDICE_PARIS ? GALLOS.cantidad : tramo === INDICE_LONDRES ? CUERVOS.cantidad : tramo === INDICE_NUEVA_YORK ? RATAS.enLaAvenida + 5 * RATAS.porTerraza : tramo === INDICE_ROMA ? GATOS.enLaPlaza + DESCANSOS_ROMA.length : tramo === INDICE_EL_CAIRO ? CAMELLOS.enElDesierto + TERRAZAS_EL_CAIRO.length : tramo === INDICE_TOKIO ? GRULLAS.cantidad : tramo === INDICE_RIO ? TUCANES.grupos : murcielagosDelTramo(tramo);
const murcielagos = argMurcielagos === undefined || argMurcielagos === '-' ? porDefecto : Number(argMurcielagos);

const inicio = performance.now();
const resultados = Array.from({ length: torres }, (_, i) => simularSubida(i + 1, { tramo, murcielagos }));
const ms = performance.now() - inicio;

const media = (f: (r: (typeof resultados)[number]) => number) =>
  resultados.reduce((s, r) => s + f(r), 0) / resultados.length;

console.table(
  resultados.map((r) => ({
    semilla: r.semilla,
    llega: r.llego ? 'sí' : r.murio ? 'muere' : 'no',
    segundos: Math.round(r.segundos),
    saltos: r.saltos,
    dobles: r.doblesSaltos,
    agarres: r.agarres,
    tropiezos: r.tropiezos,
    golpes: r.golpes,
    fragmentos: r.fragmentos,
    vida: r.vida,
    ...(tramo >= INDICE_EL_CAIRO && { bloques: r.bloques, alcanzado: r.alcanzado ? 'sí' : '' }),
  })),
);
const peligro =
  tramo === INDICE_PUERTA
    ? 'sin animales (los osos solo persiguen a quien juega)'
    : tramo === INDICE_PARIS
      ? `con ${murcielagos} gallos voladores`
    : tramo === INDICE_LONDRES
      ? `con ${murcielagos} cuervos`
    : tramo === INDICE_NUEVA_YORK
      ? murcielagos === 0 ? 'sin ratas' : `con ${murcielagos} ratas`
    : tramo === INDICE_MEXICO
      ? murcielagos === 0 ? 'sin jaguares' : 'con sus jaguares, el viento, los bloques y el alebrije'
    : tramo === INDICE_INDIA
      ? murcielagos === 0 ? 'sin pavos reales' : 'con sus pavos reales, el viento, los bloques y la cobra'
    : tramo === INDICE_CHINA
      ? murcielagos === 0 ? 'sin pandas' : 'con sus pandas'
    : tramo === INDICE_GRECIA
      ? murcielagos === 0 ? 'sin búhos' : 'con sus búhos'
    : tramo === INDICE_RUSIA
      ? murcielagos === 0 ? 'sin zorros' : `con ${murcielagos} zorros`
    : tramo === INDICE_MACHU_PICCHU
      ? murcielagos === 0 ? 'sin llamas' : `con ${murcielagos} llamas`
    : tramo === INDICE_MARRAKECH
      ? murcielagos === 0 ? 'sin monos' : `con ${murcielagos} monos`
    : tramo === INDICE_SIDNEY
      ? murcielagos === 0 ? 'sin canguros' : `con ${murcielagos} canguros`
    : tramo === INDICE_RIO
      ? `con ${murcielagos} grupitos de tucanes`
    : tramo === INDICE_TOKIO
      ? `con ${murcielagos} grullas`
    : tramo === INDICE_EL_CAIRO
      ? murcielagos === 0 ? 'sin camellos' : `con ${murcielagos} camellos`
    : tramo === INDICE_ROMA
      ? murcielagos === 0 ? 'sin gatos' : `con ${murcielagos} gatos`
    : tramo === INDICE_PALAU
      ? `con ${murcielagos} rat penats`
      : `con ${murcielagos} ${enLadera ? 'águilas y viento' : 'murciélagos'}`;
console.log(`Tramo ${tramo + 1} (${ESCENARIOS[tramo]}): ${torres} subidas ${peligro}, simuladas en ${Math.round(ms)} ms`);
console.log(`Llegan arriba: ${resultados.filter((r) => r.llego).length}/${torres} · mueren: ${resultados.filter((r) => r.murio).length}`);
console.log(`Media: ${media((r) => r.segundos).toFixed(0)} s, ${media((r) => r.golpes).toFixed(1)} golpes, vida final ${media((r) => r.vida).toFixed(0)}, ${media((r) => r.tropiezos).toFixed(1)} tropiezos, ${media((r) => r.agarres).toFixed(1)} agarres`);
// Desde El Cairo (decisión 141): los bloques que se caen y el animal grande.
if (tramo >= INDICE_EL_CAIRO && murcielagos !== 0) console.log(`Bloques caídos: ${media((r) => r.bloques).toFixed(1)} por subida · alcanzados por el animal grande: ${resultados.filter((r) => r.alcanzado).length}/${torres}`);
