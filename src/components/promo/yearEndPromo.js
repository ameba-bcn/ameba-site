// Campanya de fi d'any 2026: −15 % en tot el merch fins al 31/12/2026.
// Els banners (Home i Botiga) desapareixen sols a partir d'aquest instant
// (mitjanit de Barcelona), sense haver de fer cap deploy.
export const YEAR_END_PROMO_END = new Date("2027-01-01T00:00:00+01:00");

export function isYearEndPromoActive(now = new Date()) {
  return now < YEAR_END_PROMO_END;
}
