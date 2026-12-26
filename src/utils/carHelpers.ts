import type { Car, TransmissionGroup, TransmissionType, Variant } from '@/types';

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

/** Counts how many key spec fields hold verified values; used to show data completeness. */
export function countVerifiedSpecs(car: Car): { filled: number; total: number } {
  const s = car.specs;
  const values = [
    getMinPrice(car), s.engine.displacementCc, s.engine.maxPowerBhp, s.engine.maxTorqueNm,
    s.dimensions.lengthMm, s.dimensions.widthMm, s.dimensions.heightMm, s.dimensions.wheelbaseMm,
    s.dimensions.groundClearanceMm, s.bootSpaceLitres, isElectric(car) ? s.battery.claimedRangeKm : s.claimedMileageKmpl,
  ];
  return { filled: values.filter(v => v !== null).length, total: values.length };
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

/** Claimed range (EV) or claimed mileage, falling back to the fuel list. */
export function efficiencyLabel(car: Car): string | null {
  if (isElectric(car) && car.specs.battery.claimedRangeKm !== null) return ` km range`;
  if (car.specs.claimedMileageKmpl !== null) return ` km/l`;
  return car.fuelTypes.length ? car.fuelTypes.join(' / ') : null;
}

/** Two-letter monogram, e.g. "Maruti Suzuki" ? "MS", "Kia" ? "KI". */
export function monogram(name: string): string {
  const words = name.replace(/[^A-Za-z\s-]/g, '').split(/[\s-]+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}
