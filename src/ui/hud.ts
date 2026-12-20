/*
 * Marcador (HUD): HTML encima del lienzo. Vida, altura, récord, fragmentos y
 * tramo; avisos que aparecen y se van; destello rojo al recibir un golpe.
 * Solo toca el DOM cuando cambia algo.
 */
import { REGLAS } from '../reglas/partida.ts';
import { t } from '../idiomas/idioma.ts';

export interface DatosHud {
  vida: number;
  altura: number;
  record: number;
  fragmentos: number;
  tramo: string;
  /** Las monedas de la cartera (decisión 109). */
  monedas: number;
  /** En La Expedición, las piezas del Sello («3/10», decisión 110); fuera de ella, no se enseña. */
  sello?: string;
  /** En La Expedición, con la cuerda puesta (decisión 143): las veces que le quedan, de cuántas. */
  cuerda?: { quedan: number; de: number };
  /** Y con los piolets: la fuerza (0-1), si está cansado (hasta llenarla no se trepa) y si está trepando. */
  piolets?: { fuerza: number; cansado: boolean; trepando: boolean };
}

export function crearHud(raiz: HTMLElement) {
  raiz.innerHTML = `
    <div class="hud-vida"><span>${t('vida')}</span><div class="barra"><div class="relleno"></div></div><b class="valor"></b></div>
    <div class="hud-linea"><span>${t('altura')}</span><b class="altura"></b></div>
    <div class="hud-linea"><span>${t('record')}</span><b class="record"></b></div>
    <div class="hud-linea"><span>${t('fragmentos')}</span><b class="fragmentos"></b></div>
    <div class="hud-linea"><span>${t('monedas')}</span><b class="monedas"></b></div>
    <div class="hud-linea hud-sello" hidden><span>${t('sello')}</span><b class="sello"></b></div>
    <div class="hud-linea hud-cuerda" hidden><span>🪢 ${t('parteCuerda')}</span><b class="cuerda"></b></div>
    <div class="hud-linea hud-piolets" hidden><span>⛏️ ${t('partePiolets')}</span><div class="barra"><div class="relleno"></div></div></div>
    <div class="hud-tramo"></div>`;
  const $ = <T extends HTMLElement>(sel: string) => raiz.querySelector<T>(sel)!;
  const relleno = $('.hud-vida .relleno');
  const valor = $('.valor');
  const altura = $('.altura');
  const record = $('.record');
  const fragmentos = $('.fragmentos');
  const tramo = $('.hud-tramo');
  const monedas = $('.monedas');
  const lineaSello = $('.hud-sello');
  const sello = $('.sello');
  const lineaCuerda = $('.hud-cuerda');
  const cuerda = $('.cuerda');
  const lineaPiolets = $('.hud-piolets');
  const fuerza = $('.hud-piolets .relleno');
  const avisos = document.querySelector<HTMLElement>('#avisos')!;
  const destello = document.querySelector<HTMLElement>('#destello')!;
  let ultimo = '';
  // El animal grande que te persigue (decisión 141): viene por detrás de la cámara, así que se dice a cuánto está.
  const perseguidor = document.createElement('div');
  perseguidor.id = 'perseguidor';
  perseguidor.hidden = true;
  avisos.before(perseguidor);

  return {
    actualizar(d: DatosHud) {
      const clave = `${d.vida}|${Math.floor(d.altura)}|${Math.floor(d.record)}|${d.fragmentos}|${d.tramo}|${d.monedas}|${d.sello ?? ''}|${d.cuerda?.quedan ?? ''}|${d.piolets ? `${Math.round(d.piolets.fuerza * 100)}${d.piolets.cansado}${d.piolets.trepando}` : ''}`;
      if (clave === ultimo) return;
      ultimo = clave;
      relleno.style.width = `${d.vida}%`;
      relleno.dataset.nivel = d.vida > 60 ? 'alta' : d.vida > 30 ? 'media' : 'baja';
      valor.textContent = `${d.vida} %`;
      altura.textContent = `${Math.floor(d.altura)} m`;
      record.textContent = `${Math.floor(d.record)} m`;
      const n = REGLAS.fragmentosPorTramo;
      fragmentos.textContent = '◆'.repeat(d.fragmentos) + '◇'.repeat(Math.max(n - d.fragmentos, 0));
      tramo.textContent = d.tramo;
      monedas.textContent = `🪙 ${d.monedas}`;
      lineaSello.hidden = d.sello === undefined;
      sello.textContent = `✦ ${d.sello ?? ''}`;
      lineaCuerda.hidden = !d.cuerda;
      if (d.cuerda) cuerda.textContent = '●'.repeat(d.cuerda.quedan) + '○'.repeat(Math.max(d.cuerda.de - d.cuerda.quedan, 0));
      lineaPiolets.hidden = !d.piolets;
      if (d.piolets) {
        fuerza.style.width = `${d.piolets.fuerza * 100}%`;
        lineaPiolets.classList.toggle('cansado', d.piolets.cansado);
        lineaPiolets.classList.toggle('trepando', d.piolets.trepando);
      }
    },
    /** Aviso en el centro que sube y desaparece (`largo`: el doble de tiempo, para lo que hay que leer). */
    avisar(texto: string, tipo: 'bueno' | 'malo' | 'info' = 'info', largo = false) {
      const el = document.createElement('div');
      el.className = `aviso aviso-${tipo}${largo ? ' aviso-largo' : ''}`;
      el.textContent = texto;
      avisos.append(el);
      el.addEventListener('animationend', () => el.remove());
    },
    /** A cuánto está el animal grande que te persigue (null: ninguno); `cerca`, en rojo y latiendo. */
    perseguidor(texto: string | null, cerca = false) {
      perseguidor.hidden = texto === null;
      if (texto !== null && perseguidor.textContent !== texto) perseguidor.textContent = texto;
      perseguidor.classList.toggle('cerca', cerca);
    },
    destello() {
      destello.classList.remove('activo');
      void destello.offsetWidth; // reinicia la animación CSS
      destello.classList.add('activo');
    },
  };
}
