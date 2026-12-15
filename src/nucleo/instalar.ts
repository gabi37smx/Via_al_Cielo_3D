/*
 * La app instalable (decisión 120): pone en marcha el trabajador (`sw.js`,
 * hecho con src/nucleo/trabajador.ts) y guarda el aviso «se puede instalar»
 * del navegador para que el menú enseñe «📲 Instalar» solo cuando se pueda.
 *
 * - Solo en el juego publicado (con `npm run dev`, el trabajador estorbaría
 *   a la recarga de Vite) y servido por http(s): en el .exe de Windows el
 *   juego ya va dentro del programa y no hace falta.
 * - El botón lo da Chrome o Edge (en el ordenador y en Android) cuando la
 *   página cumple lo suyo: manifiesto con iconos, trabajador y https (o
 *   localhost). En el iPhone no existe: allí es «Añadir a pantalla de inicio».
 */

/** El aviso de Chrome y Edge (aún sin tipos en TypeScript). */
interface AvisoInstalar extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface Instalacion {
  /** ¿El navegador deja instalarlo ahora? */
  disponible(): boolean;
  /** Abre el cuadro del navegador para instalarlo. */
  instalar(): Promise<void>;
  /** Avisa cuando cambia `disponible()`. */
  alCambiar(aviso: () => void): void;
}

export function prepararInstalacion(): Instalacion {
  let aviso: AvisoInstalar | null = null;
  const avisos: (() => void)[] = [];
  const avisar = () => avisos.forEach((a) => a());

  const servidaPorLaWeb = location.protocol === 'https:' || location.protocol === 'http:';
  if (import.meta.env.PROD && servidaPorLaWeb && 'serviceWorker' in navigator) {
    // Tras cargar: lo primero es el juego, no guardar archivos.
    const registrar = () => void navigator.serviceWorker.register('./sw.js').catch(() => {});
    if (document.readyState === 'complete') registrar();
    else addEventListener('load', registrar, { once: true });
  }

  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // sin el aviso del navegador: lo pide el botón del menú
    aviso = e as AvisoInstalar;
    avisar();
  });
  addEventListener('appinstalled', () => {
    aviso = null;
    avisar();
  });

  return {
    disponible: () => aviso !== null,
    async instalar() {
      if (!aviso) return;
      const a = aviso;
      await a.prompt();
      const { outcome } = await a.userChoice;
      // El aviso solo sirve una vez; si dice que no, el navegador manda otro más adelante.
      if (outcome === 'accepted' || aviso === a) aviso = null;
      avisar();
    },
    alCambiar: (a) => void avisos.push(a),
  };
}
