/**
 * Constants the visitor-facing "coming soon" page needs, kept apart from `constants/index.ts`
 * so the entry bundle every visitor downloads contains nothing that describes the product
 * (routes, labels, taglines). Only add values here that the gate itself needs.
 */

/** Brand name (domain carloverz.in). The wordmark renders BRAND_PARTS with the second part in the accent colour. */
export const APP_NAME = 'CarLoverz';
export const BRAND_PARTS = ['Car', 'Loverz'] as const;

/**
 * Build-time switch. When true, visitors see the "coming soon" page unless they
 * open the site once with ?show=true (remembered on that device; ?show=false clears it).
 * Fail-safe: every production build shows the gate unless VITE_COMING_SOON is exactly "false",
 * so a hosting setup that forgets the variable cannot expose the site. Off for local dev and tests.
 */
export const COMING_SOON = import.meta.env.PROD && import.meta.env.VITE_COMING_SOON !== 'false';
export const PREVIEW_PARAM = 'show';
// Keeps the old "carvista_" prefix so existing preview access survives the rename.
export const PREVIEW_STORAGE_KEY = 'carvista_preview';
