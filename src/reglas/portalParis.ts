/*
 * El PORTAL DE LLEGADA de París (decisión 055): el mismo que el de la azotea
 * de Madrid (reglas/puerta.ts), puesto en el Campo de Marte y GIRADO media
 * vuelta, de cara a la torre: se sale del anillo por la pasarela y se baja
 * por la rampa hacia la torre (+z). LÓGICA PURA.
 *
 * Como el suelo de París (1100 m) está a la altura de la azotea de Madrid,
 * basta con pasar las coordenadas de París al marco del Portal de Madrid
 * (girando 180° alrededor del centro del anillo) y usar sus mismas reglas:
 * la rampa, la pasarela, las barandillas y las zapatas.
 */
import type { Limite } from './ladera.ts';
import { PORTAL_PARIS, SUELO_PARIS, aLocalParis, aMundoParis, alturaSueloParis, enParis, limiteParis } from './paris.ts';
import { CIMA_PUERTA, PORTAL, RAMPA, alturaRampaPortal, barandillaPortal } from './puerta.ts';

if (CIMA_PUERTA !== SUELO_PARIS) throw new Error('El suelo de París tiene que estar a la altura de la azotea de Madrid');

/** De París (marco local) al marco del Portal de Madrid: media vuelta alrededor del anillo. */
export function aMarcoDelPortal(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL.x - (x - PORTAL_PARIS.x), z: PORTAL.z - (z - PORTAL_PARIS.z) };
}

/** Y de vuelta (la media vuelta es su propia inversa). */
export function deMarcoDelPortal(x: number, z: number): { x: number; z: number } {
  return { x: PORTAL_PARIS.x - (x - PORTAL.x), z: PORTAL_PARIS.z - (z - PORTAL.z) };
}

/** Lo alto de la rampa o la pasarela del Portal de París en (x, z) (marco de París), sin pasar de `techo`. */
export function alturaSueloPortalParis(x: number, z: number, techo: number): number {
  const m = aMarcoDelPortal(x, z);
  const h = alturaRampaPortal(m.x, m.z);
  return h <= techo ? h : -Infinity;
}

/** Las barandillas y las zapatas del Portal de París (marco de París). Devuelve hacia dónde queda lo que choca, o null. */
export function limitePortalParis(p: { x: number; z: number }, y: number): { nx: number; nz: number } | null {
  const m = aMarcoDelPortal(p.x, p.z);
  const choque = barandillaPortal(m, y);
  if (!choque) return null;
  const vuelta = deMarcoDelPortal(m.x, m.z);
  p.x = vuelta.x;
  p.z = vuelta.z;
  // La media vuelta también gira hacia dónde queda.
  return { nx: -choque.nx, nz: -choque.nz };
}

/**
 * Dónde se aparece al llegar: al pie de la rampa del Portal, en el Campo de
 * Marte, mirando a la torre (+z: orientación 0), con el Portal a la espalda.
 * (En lo alto de la rampa, la cámara, 7 m por detrás, quedaba detrás del
 * anillo y se veía el Portal por detrás). Marco de París.
 */
export function llegadaPortalParis(): { x: number; y: number; z: number; orientacion: number } {
  // En el marco de Madrid la rampa queda al sur del anillo: su pie, 1,5 m más allá.
  const p = deMarcoDelPortal(PORTAL.x, RAMPA.z0 - 1.5);
  return { x: p.x, y: SUELO_PARIS, z: p.z, orientacion: 0 };
}

/* ---------- París con su Portal (en el mundo) ---------- */

/** El suelo de París con el Portal de llegada: el Campo de Marte, la rampa y la pasarela. */
export function alturaSueloParisConPortal(x: number, z: number, techo: number): number {
  if (!enParis(x, z)) return -Infinity;
  const l = aLocalParis(x, z);
  return Math.max(alturaSueloParis(x, z, techo), alturaSueloPortalParis(l.x, l.z, techo));
}

/** El límite de París con las barandillas y las zapatas del Portal. */
export const limiteParisConPortal: Limite = (p, y) => {
  const choque = limiteParis(p, y);
  const l = aLocalParis(p.x, p.z);
  const delPortal = limitePortalParis(l, y);
  if (!delPortal) return choque;
  const vuelta = aMundoParis(l.x, l.z);
  p.x = vuelta.x;
  p.z = vuelta.z;
  return delPortal;
};
