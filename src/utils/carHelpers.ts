import type { Car, Powertrain, TransmissionGroup, TransmissionType, Variant } from '@/types';
import { NOT_AVAILABLE } from '@/utils/format';

function variantPrices(car: Car): number[] {
  return car.variants.map(v => v.exShowroomPrice).filter((p): p is number => p !== null);
}

/** Lowest verified ex-showroom price: model-level range first, then variant prices. */
export function getMinPrice(car: Car): number | null {
  if (car.price.exShowroomMin !== null) return car.price.exShowroomMin;
  const p = variantPrices(car);
  return p.length ? Math.min(...p) : null;
}

export function getMaxPrice(car: Car): number | null {
  if (car.price.exShowroomMax !== null) return car.price.exShowroomMax;
  const p = variantPrices(car);
  return p.length ? Math.max(...p) : null;
}

export function getVariantById(car: Car, variantId: string | undefined): Variant | undefined {
  return variantId ? car.variants.find(v => v.id === variantId) : undefined;
}

export function getFullModelName(car: Pick<Car, 'brandName' | 'model'>): string {
  return `${car.brandName} ${car.model}`;
}

export function transmissionGroup(t: TransmissionType): TransmissionGroup {
  return t === 'Manual' || t === 'iMT' ? 'Manual' : 'Automatic';
}

export function hasTransmissionGroup(car: Car, group: TransmissionGroup): boolean {
  return car.transmissions.some(t => transmissionGroup(t) === group);
}

export function isElectric(car: Car): boolean {
  return car.fuelTypes.includes('Electric');
}

/** True if the car has at least one non-electric (ICE or hybrid) powertrain. */
export function hasIce(car: Car): boolean {
  return car.fuelTypes.some(f => f !== 'Electric');
}

/** True when an engine option has at least one verified figure (not just a fuel and gearbox). */
export function hasPowertrainFigures(p: Powertrain): boolean {
  return [p.displacementCc, p.maxPowerKw, p.maxPowerPs, p.maxTorqueNm, p.claimedMileage, p.realWorldMileage,
    p.claimedRangeKm, p.batteryKwh, p.acCharging, p.dcCharging, p.bootSpaceLitres, p.fuelTankLitres, p.cngTankWaterLitres]
    .some(v => v !== null);
}

/** Smallest and largest boot space across the car's engines (it differs by fuel). */
export function bootSpaceRange(car: Car): NumberRange | null {
  return metricRange(car.powertrains, p => p.bootSpaceLitres);
}

export function getCarUrl(car: Pick<Car, 'brandSlug' | 'slug'>): string {
  return `/cars/${car.brandSlug}/${car.slug}`;
}

export function getBrandUrl(brandSlug: string): string {
  return `/brands/${brandSlug}`;
}

export function getCompareUrl(carIds: string[]): string {
  return `/compare?cars=${carIds.map(encodeURIComponent).join(',')}`;
}

/** Full shareable URL for an in-app path, including the deploy base path (e.g. GitHub Pages sub-path). */
export function absoluteAppUrl(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${window.location.origin}${base}${path}`;
}

// ─── Powertrains (engine + gearbox options) ───────────────────────────────────

export interface NumberRange {
  min: number;
  max: number;
}

/** Smallest and largest known value of a metric across powertrains; null when none is known. */
export function metricRange(list: Powertrain[], pick: (p: Powertrain) => number | null): NumberRange | null {
  const values = list.map(pick).filter((v): v is number => v !== null);
  return values.length ? { min: Math.min(...values), max: Math.max(...values) } : null;
}

/** "81 bhp" or "81–118 bhp"; "Not Available" for null. */
export function formatRange(range: NumberRange | null, unit: string): string {
  if (!range) return NOT_AVAILABLE;
  return range.min === range.max ? `${range.min} ${unit}` : `${range.min}–${range.max} ${unit}`;
}

/**
 * The powertrain a visitor has picked: an explicit choice wins, then the one linked to the
 * selected variant. Null means "no single engine chosen", so figures are shown as ranges.
 */
export function resolvePowertrain(car: Car, powertrainId?: string | null, variant?: Variant | null): Powertrain | null {
  const id = powertrainId ?? variant?.powertrainId ?? null;
  return id ? car.powertrains.find(p => p.id === id) ?? null : null;
}

export interface ClaimedEfficiency {
  text: string;
  kind: 'mileage' | 'range';
}

/**
 * Claimed efficiency across the car's powertrains (or just the selected one): petrol/diesel
 * mileage first, then CNG mileage, then EV range. Null when nothing is verified.
 * Claimed figures only; real-world figures are always shown separately.
 */
export function claimedEfficiency(car: Car, selected: Powertrain | null = null): ClaimedEfficiency | null {
  const list = selected ? [selected] : car.powertrains;
  const kmpl = metricRange(list.filter(p => p.mileageUnit === 'km/l'), p => p.claimedMileage);
  if (kmpl) return { text: formatRange(kmpl, 'km/l'), kind: 'mileage' };
  const kmkg = metricRange(list.filter(p => p.mileageUnit === 'km/kg'), p => p.claimedMileage);
  if (kmkg) return { text: formatRange(kmkg, 'km/kg'), kind: 'mileage' };
  const range = metricRange(list, p => p.claimedRangeKm);
  return range ? { text: formatRange(range, 'km'), kind: 'range' } : null;
}

/** "Manual & Auto" / "Automatic" / "Manual", or null when no transmission is listed. */
export function gearboxLabel(car: Car): string | null {
  const m = hasTransmissionGroup(car, 'Manual');
  const a = hasTransmissionGroup(car, 'Automatic');
  if (m && a) return 'Manual & Auto';
  if (a) return 'Automatic';
  if (m) return 'Manual';
  return null;
}

/** Claimed mileage or range, falling back to the fuel list when nothing is verified. */
export function efficiencyLabel(car: Car, selected: Powertrain | null = null): string | null {
  const e = claimedEfficiency(car, selected);
  if (e) return e.kind === 'range' ? `${e.text} range` : e.text;
  return car.fuelTypes.length ? car.fuelTypes.join(' / ') : null;
}

/** Two-letter monogram, e.g. "Maruti Suzuki" → "MS", "Kia" → "KI". */
export function monogram(name: string): string {
  const words = name.replace(/[^A-Za-z\s-]/g, '').split(/[\s-]+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}
