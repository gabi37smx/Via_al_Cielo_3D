/*
 * EL LOBO PROBADOR (decisión 092): sube las 10 pantallas con el cerebro de los
 * rivales, luego PASEA un rato por el suelo de cada una (corriendo y
 * saltando contra lo que haya, como quien explora), y JUEGA A LO LOCO desde cada saliente (decisión 126: teclas al
 * azar, como una persona: saltos a medias, colgarse, soltarse, el doble salto tarde) y apunta lo que falla
 * (atravesar un bloque, atascos, quedarse dentro de algo, hundirse, empujones, caídas y la cámara metida en algo). Escribe el informe en
 * informes/lobo.md y, si se pide, saca capturas de lo más grave.
 *
 *   npm run lobo                       3 semillas en cada una de las 10 pantallas
 *   npm run lobo -- 5                  5 semillas
 *   npm run lobo -- 3 8                solo la pantalla 8 (Nueva York)
 *   npm run lobo -- 3 - --capturas 4   y captura las 4 incidencias más graves
 *   npm run lobo -- 3 - --capturas 4 --solo camara   las 4 primeras de un tipo (caida, atravesado, atasco, hundido, dentro, empujon, camara)
 *   npm run lobo -- 3 - --loco 6       6 partidas a lo loco desde cada saliente (por defecto, 3; 0: sin ellas)
 *
 * Sin IA ni gasto: es la misma física y el mismo cerebro que `npm run simular`.
 * Node 24 ejecuta TypeScript directamente (quita los tipos al cargar).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { PARTIDA_A_LO_LOCO, jugarALoLoco, pasearPantalla, simularSubida } from '../src/bots/simulacion.ts';
import { camaraDelJuego, crearVigilante, ORDEN_INCIDENCIAS, type Incidencia, type TipoIncidencia, type Vigilante } from '../src/bots/lobo.ts';
import { crearMundo } from '../src/reglas/mundo.ts';
import { lugarEn } from '../src/reglas/madrid.ts';
import { ESCENARIOS } from '../src/reglas/torre.ts';

const args = process.argv.slice(2);
const conCapturas = args.indexOf('--capturas');
const capturas = conCapturas >= 0 ? Number(args[conCapturas + 1]) || 3 : 0;
const conSolo = args.indexOf('--solo');
const solo = conSolo >= 0 ? args[conSolo + 1] : undefined;
const conLoco = args.indexOf('--loco');
const loco = conLoco >= 0 ? Math.max(Number(args[conLoco + 1]) || 0, 0) : 3;
const primeraOpcion = [conCapturas, conSolo, conLoco].filter((i) => i >= 0).sort((a, b) => a - b)[0];
const posicionales = primeraOpcion === undefined ? args : args.slice(0, primeraOpcion);
const semillas = Number(posicionales[0]) || 3;
const una = Number(posicionales[1]);
const pantallas = una >= 1 && una <= ESCENARIOS.length ? [una - 1] : ESCENARIOS.map((_, i) => i);

const NOMBRE: Record<TipoIncidencia, string> = {
  caida: 'atraviesa el suelo',
  atravesado: 'atravesado: el centro del cuerpo, dentro de un bloque',
  atasco: 'atascado (25 s sin subir)',
  hundido: 'de pie, hundido en lo que pisa',
  dentro: 'dentro de algo que choca',
  empujon: 'empujón (se mueve de golpe)',
  camara: 'la cámara, dentro de algo',
};

interface Hallazgo extends Incidencia {
  pantalla: number;
  semilla: number;
  /** Paseando (no subiendo). */
  paseo?: boolean;
  /** Jugando a lo loco (decisión 126). */
  loco?: boolean;
}

/** Lo que pasea el lobo por cada pantalla y semilla (s). */
const PASEO = 90;

const inicio = performance.now();
const filas: { pantalla: string; llegan: string; segundos: number; subiendo: string; paseando: string; aLoLoco: string; camara: string }[] = [];
let partidasLocas = 0;
const hallazgos: Hallazgo[] = [];
for (const p of pantallas) {
  let llegan = 0;
  let segundos = 0;
  let pasos = 0;
  let pasosCamara = 0;
  const cuenta = new Map<TipoIncidencia, number>();
  const cuentaPaseo = new Map<TipoIncidencia, number>();
  const cuentaLoco = new Map<TipoIncidencia, number>();
  let partidasAqui = 0;
  for (let semilla = 1; semilla <= semillas; semilla++) {
    const ladera = crearMundo(semilla).ladera;
    let vigilante: Vigilante | null = null;
    const r = simularSubida(semilla, {
      tramo: p,
      traza: (e, t, sitio) => {
        vigilante ??= crearVigilante({ ...sitio, ladera });
        vigilante.mirar(e, t);
      },
    });
    if (r.llego) llegan++;
    segundos += r.segundos;
    if (!r.llego && !r.murio) hallazgos.push({ tipo: 'atasco', x: NaN, y: NaN, z: NaN, t: r.segundos, veces: 1, pantalla: p, semilla });
    const v = vigilante as Vigilante | null;
    if (!v) continue;
    pasos += v.pasos;
    pasosCamara += v.pasosCamaraDentro;
    for (const i of v.incidencias()) {
      hallazgos.push({ ...i, pantalla: p, semilla });
      cuenta.set(i.tipo, (cuenta.get(i.tipo) ?? 0) + 1);
    }
    // Y el paseo, por el suelo.
    let paseante: Vigilante | null = null;
    pasearPantalla(semilla, p, PASEO, (e, t, sitio) => {
      paseante ??= crearVigilante({ ...sitio, ladera, sinAtascos: true });
      paseante.mirar(e, t);
    });
    const w = paseante as Vigilante | null;
    if (!w) continue;
    pasos += w.pasos;
    pasosCamara += w.pasosCamaraDentro;
    for (const i of w.incidencias()) {
      hallazgos.push({ ...i, pantalla: p, semilla, paseo: true });
      cuentaPaseo.set(i.tipo, (cuentaPaseo.get(i.tipo) ?? 0) + 1);
    }
    // Y a lo loco, desde cada saliente (cada partida, con su vigilante: empieza en otro sitio).
    if (loco === 0) continue;
    let enCurso = -1;
    let loquito: Vigilante | null = null;
    const recoger = () => {
      for (const i of loquito?.incidencias() ?? []) {
        hallazgos.push({ ...i, pantalla: p, semilla, loco: true });
        cuentaLoco.set(i.tipo, (cuentaLoco.get(i.tipo) ?? 0) + 1);
      }
    };
    partidasAqui += jugarALoLoco(semilla, p, loco, (e, t, sitio, partida) => {
      if (partida !== enCurso) {
        recoger();
        enCurso = partida;
        loquito = crearVigilante({ ...sitio, ladera, sinAtascos: true });
      }
      loquito!.mirar(e, t);
    });
    recoger();
  }
  partidasLocas += partidasAqui;
  const resumen = (c: Map<TipoIncidencia, number>) => ORDEN_INCIDENCIAS.filter((t) => c.has(t)).map((t) => `${t} ${c.get(t)}`).join(', ') || '—';
  filas.push({
    pantalla: `${p + 1} · ${ESCENARIOS[p]}`,
    llegan: `${llegan}/${semillas}`,
    segundos: Math.round(segundos / semillas),
    subiendo: resumen(cuenta),
    paseando: resumen(cuentaPaseo),
    aLoLoco: loco === 0 ? 'no' : `${partidasAqui} partidas: ${resumen(cuentaLoco)}`,
    camara: pasos ? `${((100 * pasosCamara) / pasos).toFixed(1)} %` : '—',
  });
}
const ms = performance.now() - inicio;

console.table(filas);
console.log(`El lobo ha subido ${pantallas.length * semillas} veces, paseado ${PASEO} s otras tantas y jugado ${partidasLocas} partidas a lo loco de ${PARTIDA_A_LO_LOCO} s, en ${Math.round(ms / 1000)} s.`);

/* ---------- El informe ---------- */

const f = (n: number) => n.toFixed(2);
/** Cómo verlo en el juego (con `npm run dev` o la captura): la pantalla y adónde ir. */
function comoVerlo(h: Hallazgo): { ruta: string; js: string } {
  const lugar = lugarEn(h.x, h.z);
  const ruta = `?semilla=${h.semilla}` + (lugar === 'montana' ? '' : `&${lugar}=1`);
  // La cámara, donde la pondría el juego (o donde estaba, si lo raro es ella).
  const c = h.camara ?? camaraDelJuego(crearMundo(h.semilla).ladera, h.x, h.y, h.z);
  const camara = `; juego.colocarCamara(${f(c.giro)}, ${f(c.inclinacion)})`;
  return { ruta, js: `juego.teletransportar(${f(h.x)}, ${f(h.y + 0.05)}, ${f(h.z)})${camara}` };
}

const graves = hallazgos.filter((h) => Number.isFinite(h.x)).sort((a, b) => ORDEN_INCIDENCIAS.indexOf(a.tipo) - ORDEN_INCIDENCIAS.indexOf(b.tipo) || b.veces - a.veces);
mkdirSync('informes/capturas', { recursive: true });
const capturadas = new Map<Hallazgo, string>();
for (const [k, h] of graves.filter((g) => !solo || g.tipo === solo).slice(0, capturas).entries()) {
  const { ruta, js } = comoVerlo(h);
  const salida = `informes/capturas/lobo-${k + 1}-${h.tipo}.png`;
  console.log(`Capturando ${k + 1}/${Math.min(capturas, graves.length)}: ${NOMBRE[h.tipo]} (pantalla ${h.pantalla + 1})…`);
  const r = spawnSync('node', ['herramientas/captura.mjs', '--ruta', ruta, '--js', js, '--espera', '2500', '--salida', salida], { stdio: 'ignore', shell: false });
  if (r.status === 0) capturadas.set(h, salida);
}

const lineas: string[] = [];
lineas.push('# Informe del lobo probador', '');
lineas.push(`Hecho el ${new Date().toLocaleString('es-ES')} · ${semillas} semilla(s) por pantalla · ${Math.round(ms / 1000)} s (decisión 092).`, '');
lineas.push(`Sube con el cerebro de los rivales, luego pasea ${PASEO} s por el suelo (corriendo y saltando contra lo que haya) y juega a lo loco ${loco} partidas de ${PARTIDA_A_LO_LOCO} s desde cada saliente (teclas al azar, como una persona; decisión 126). Las incidencias cuentan sitios distintos.`, '');
lineas.push('| Pantalla | Llegan | Tiempo medio | Subiendo | Paseando | A lo loco | Cámara dentro (de los pasos) |', '|---|---|---|---|---|---|---|');
for (const r of filas) lineas.push(`| ${r.pantalla} | ${r.llegan} | ${r.segundos} s | ${r.subiendo} | ${r.paseando} | ${r.aLoLoco} | ${r.camara} |`);
lineas.push('', '## Lo que ha encontrado', '');
const sinLlegar = hallazgos.filter((h) => !Number.isFinite(h.x));
for (const h of sinLlegar) lineas.push(`- **Pantalla ${h.pantalla + 1}, semilla ${h.semilla}: no llega arriba** (se corta a los ${Math.round(h.t)} s).`);
if (graves.length === 0 && sinLlegar.length === 0) lineas.push('Nada: todo bien. 🐺');
for (const tipo of ORDEN_INCIDENCIAS) {
  const de = graves.filter((h) => h.tipo === tipo);
  if (de.length === 0) continue;
  lineas.push(`### ${NOMBRE[tipo]} (${de.length})`, '');
  for (const h of de.slice(0, 15)) {
    const { ruta, js } = comoVerlo(h);
    const foto = capturadas.get(h);
    lineas.push(`- Pantalla ${h.pantalla + 1} (${ESCENARIOS[h.pantalla]}), semilla ${h.semilla}, ${h.loco ? 'a lo loco' : h.paseo ? 'paseando' : 'subiendo'}, a los ${Math.round(h.t)} s, ${h.veces} paso(s): en (${f(h.x)}, ${f(h.y)}, ${f(h.z)}). Verlo: \`${ruta}\` y \`${js}\`` + (foto ? ` · captura: \`${foto}\`` : ''));
  }
  if (de.length > 15) lineas.push(`- … y ${de.length - 15} más.`);
  lineas.push('');
}
writeFileSync('informes/lobo.md', lineas.join('\n'), 'utf8');
console.log('Informe: informes/lobo.md' + (capturadas.size ? ` (con ${capturadas.size} capturas en informes/capturas/)` : ''));
