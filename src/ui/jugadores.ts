/*
 * Lista de la sala (abajo a la izquierda): código, quién está, quién es el
 * anfitrión (★) y a qué altura va cada uno, del más alto al más bajo.
 * Si se te corta la conexión, una línea roja lo dice; y a quien se le ha
 * cortado a él, un 📡 junto a su nombre (decisión 119).
 * Quien ha entrado con la etapa en marcha y la mira lleva un 👁 y no cuenta
 * en el «n/8»: cuenta a los que corren, personas y del ordenador (decisión 124).
 */
import type { Miembro } from '../red/protocolo.ts';
import { MAX_JUGADORES } from '../red/protocolo.ts';
import { COLORES_JUGADOR } from '../mundo/rivales.ts';
import { t } from '../idiomas/idioma.ts';

export function crearListaJugadores(raiz: HTMLElement, codigo: string) {
  raiz.hidden = false;
  let ultimo = '';

  return {
    actualizar(
      miembros: Miembro[],
      yo: string,
      anfitrion: string | undefined,
      alturas: Map<string, number>,
      conectada = true,
      sinSenal: ReadonlySet<string> = new Set(),
      miraEtapa: ReadonlySet<string> = new Set(),
      /** Los que ya están preparados para salir (La Expedición en grupo, decisión 135). */
      listos: ReadonlySet<string> = new Set(),
    ) {
      const filas = miembros
        .map((m, i) => ({ m, color: COLORES_JUGADOR[i % COLORES_JUGADOR.length]!, altura: alturas.get(m.id) ?? 0 }))
        .sort((a, b) => b.altura - a.altura);
      const clave = codigo + filas.map((f) => `${f.m.id}${Math.floor(f.altura)}${sinSenal.has(f.m.id) ? '!' : ''}${miraEtapa.has(f.m.id) ? '👁' : ''}${listos.has(f.m.id) ? '✔' : ''}`).join('|') + anfitrion + conectada;
      if (clave === ultimo) return;
      ultimo = clave;

      raiz.replaceChildren();
      const titulo = document.createElement('div');
      titulo.className = 'sala-titulo';
      const corren = miembros.filter((m) => !miraEtapa.has(m.id)).length;
      titulo.textContent = t('sala', { codigo, n: corren, max: MAX_JUGADORES });
      raiz.append(titulo);
      if (!conectada) {
        const aviso = document.createElement('div');
        aviso.className = 'sala-sin-conexion';
        aviso.textContent = t('salaSinConexion');
        raiz.append(aviso);
      }
      for (const f of filas) {
        const fila = document.createElement('div');
        fila.className = 'sala-fila';
        const nombre = document.createElement('span');
        nombre.style.color = f.color;
        // textContent: un nombre como «<img onerror=…>» se ve como texto, no se ejecuta.
        nombre.textContent = `${f.m.id === anfitrion ? '★ ' : ''}${f.m.nombre}${f.m.id === yo ? t('tu') : ''}${sinSenal.has(f.m.id) ? ' 📡' : ''}${miraEtapa.has(f.m.id) ? ' 👁' : ''}${listos.has(f.m.id) ? ' ✔' : ''}`;
        if (listos.has(f.m.id)) fila.title = t('grupoListo');
        if (miraEtapa.has(f.m.id)) {
          fila.classList.add('mira-etapa');
          fila.title = t('miraEtapa');
        }
        if (sinSenal.has(f.m.id)) {
          fila.classList.add('sin-senal');
          fila.title = t('sinSenal');
        }
        const altura = document.createElement('b');
        altura.textContent = `${Math.floor(f.altura)} m`;
        fila.append(nombre, altura);
        raiz.append(fila);
      }
    },
  };
}
