/*
 * Los iconos del juego (decisión 120): pasa public/iconos/icono.svg a PNG en
 * los tamaños que piden la app instalable (192 y 512, y el «maskable», con
 * margen, que Android recorta en círculo) y el .exe de Windows (256).
 *
 *   npm run iconos
 *
 * Se vuelve a pasar solo si se cambia el SVG; los PNG se suben a git.
 */
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const svg = await readFile(`${raiz}public/iconos/icono.svg`, 'utf8');
const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

/** [archivo, lado en px, margen (parte del lado) alrededor del dibujo] */
const SALIDAS = [
  ['public/iconos/icono-192.png', 192, 0],
  ['public/iconos/icono-512.png', 512, 0],
  // «maskable»: el sistema puede recortar hasta un círculo del 80 %; con un 10 % de margen no se pierde nada.
  ['public/iconos/icono-maskable-512.png', 512, 0.1],
  ['public/iconos/apple-touch-icon.png', 180, 0],
  ['escritorio/icono.png', 256, 0],
];

const navegador = await chromium.launch();
const pagina = await navegador.newPage();
for (const [archivo, lado, margen] of SALIDAS) {
  await pagina.setViewportSize({ width: lado, height: lado });
  const hueco = Math.round(lado * margen);
  await pagina.setContent(
    `<body style="margin:0;background:#0d1117"><img src="${dataUrl}" style="display:block;width:${lado - 2 * hueco}px;height:${lado - 2 * hueco}px;margin:${hueco}px"></body>`,
  );
  await pagina.waitForFunction(() => document.images[0]?.complete);
  await pagina.screenshot({ path: `${raiz}${archivo}`, omitBackground: false });
  console.log(`✔ ${archivo} (${lado} px)`);
}
await navegador.close();
