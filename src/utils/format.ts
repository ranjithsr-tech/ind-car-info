export const NOT_AVAILABLE = 'Not Available';
export const PRICE_NOT_VERIFIED = 'Price not verified';

/** INR in lakh/crore notation. null → "Price not verified" (never ₹0). */
export function formatPrice(amount: number | null): string {
  if (amount === null) return PRICE_NOT_VERIFIED;
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} Lakh`;
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatPriceRange(min: number | null, max: number | null): string {
  if (min === null && max === null) return PRICE_NOT_VERIFIED;
  if (min === null) return `Up to ${formatPrice(max)}`;
  if (max === null || max === min) return `${formatPrice(min)} onwards`;
  return `${formatPrice(min)} – ${formatPrice(max)}`;
}

/** Generic "value + unit" with Not Available for null. */
export function withUnit(value: number | null, unit: string): string {
  if (value === null) return NOT_AVAILABLE;
  return `${value.toLocaleString('en-IN')} ${unit}`;
}

export function formatMileage(kmpl: number | null, kind: 'claimed' | 'real-world'): string {
  if (kmpl === null) return NOT_AVAILABLE;
  return kind === 'claimed' ? `${kmpl} km/l (claimed)` : `~${kmpl} km/l (real-world)`;
}

/** Power as published: "88.2 kW (120 PS)", "88.2 kW" or "120 PS". Null when neither is known. No bhp conversion. */
export function formatPower(kw: number | null, ps: number | null): string | null {
  if (kw !== null && ps !== null) return `${kw} kW (${ps} PS)`;
  if (kw !== null) return `${kw} kW`;
  if (ps !== null) return `${ps} PS`;
  return null;
}

export function textOrNA(v: string | null | undefined): string {
  return v && v.trim() ? v : NOT_AVAILABLE;
}

export function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function pluralise(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : plural ?? singular + 's'}`;
}

export function truncate(s: string, max: number): string {
  return s.length <= max ? s : s.slice(0, max - 1) + '…';
}
