import type { Car, Variant } from '@/types';
import { carRepository, type ICarRepository } from '@/repositories/CarRepository';
import { getMinPrice, getMaxPrice, getFullModelName, hasTransmissionGroup, getVariantById } from '@/utils/carHelpers';
import { formatPrice, formatPriceRange, withUnit, formatMileage, textOrNA, NOT_AVAILABLE } from '@/utils/format';

export interface ComparisonEntry {
  car: Car;
  /** Selected variant, when the car has verified variant records. */
  variant: Variant | null;
}

export interface ComparisonRow {
  category: string;
  label: string;
  values: string[];
  /** Index of the best value, or -1 when there is no meaningful winner. */
  bestIndex: number;
  hasDifference: boolean;
  /** True when no selected car has verified data for this row. */
  allMissing: boolean;
}

export interface StructuredComparison {
  entries: ComparisonEntry[];
  rows: ComparisonRow[];
  summary: string[];
  limitations: string[];
}

export interface FuelCostEstimate {
  carId: string;
  monthlyCost: number | null;
  /** Which mileage figure was used. */
  basis: 'real-world' | 'claimed' | null;
}

type Better = 'higher' | 'lower' | 'none';

function numericRow(
  category: string,
  label: string,
  raw: (number | null)[],
  display: (v: number | null) => string,
  better: Better,
): ComparisonRow {
  const values = raw.map(display);
  const known = raw.map((v, i) => ({ v, i })).filter((x): x is { v: number; i: number } => x.v !== null);
  const distinct = new Set(known.map(k => k.v));
  let bestIndex = -1;
  if (better !== 'none' && known.length >= 2 && distinct.size > 1) {
    bestIndex = known.reduce((a, b) => (better === 'higher' ? (b.v > a.v ? b : a) : (b.v < a.v ? b : a))).i;
  }
  return {
    category, label, values, bestIndex,
    hasDifference: new Set(values).size > 1,
    allMissing: known.length === 0,
  };
}

function textRow(category: string, label: string, raw: (string | null)[]): ComparisonRow {
  const values = raw.map(textOrNA);
  return {
    category, label, values, bestIndex: -1,
    hasDifference: new Set(values).size > 1,
    allMissing: raw.every(v => v === null || v.trim() === ''),
  };
}

const listOrNull = (l: string[]) => (l.length ? l.join(', ') : null);

/** Effective price for an entry: selected variant price if verified, otherwise the model's starting price. */
function entryPrice(e: ComparisonEntry): number | null {
  return e.variant?.exShowroomPrice ?? getMinPrice(e.car);
}

export class ComparisonServiceImpl {
  constructor(private readonly repo: ICarRepository = carRepository) {}

  /** Build a comparison for 2–4 car ids. Unknown ids throw. */
  compareCars(carIds: string[], variantIds: Record<string, string | undefined> = {}): StructuredComparison {
    const entries: ComparisonEntry[] = carIds.map(id => {
      const car = this.repo.getCarById(id);
      if (!car) throw new Error(`Car not found: ${id}`);
      return { car, variant: getVariantById(car, variantIds[id]) ?? null };
    });
    const rows = this.buildRows(entries);
    return {
      entries,
      rows,
      summary: this.generateComparisonSummary(entries),
      limitations: this.buildLimitations(rows),
    };
  }

  getSpecificationDifferences(comparison: StructuredComparison): ComparisonRow[] {
    return comparison.rows.filter(r => r.hasDifference && !r.allMissing);
  }

  /** Fuel cost per month from user-supplied distance and fuel price. Null when mileage is unverified. */
  estimateFuelCost(entries: ComparisonEntry[], kmPerMonth: number, pricePerLitre: number): FuelCostEstimate[] {
    return entries.map(({ car }) => {
      const real = car.specs.realWorldMileageKmpl;
      const claimed = car.specs.claimedMileageKmpl;
      const kmpl = real ?? claimed;
      if (kmpl === null || kmPerMonth <= 0 || pricePerLitre <= 0 || !car.fuelTypes.some(f => f !== 'Electric')) {
        return { carId: car.id, monthlyCost: null, basis: null };
      }
      return { carId: car.id, monthlyCost: Math.round((kmPerMonth / kmpl) * pricePerLitre), basis: real !== null ? 'real-world' : 'claimed' };
    });
  }

  private buildRows(entries: ComparisonEntry[]): ComparisonRow[] {
    const c = entries.map(e => e.car);
    const hasVariants = entries.some(e => e.variant !== null);
    const mm = (v: number | null) => withUnit(v, 'mm');
    const rows: ComparisonRow[] = [
      numericRow('Price', 'Ex-showroom price', entries.map(entryPrice), formatPrice, 'lower'),
      textRow('Price', 'Ex-showroom range', c.map(car => {
        const min = getMinPrice(car); const max = getMaxPrice(car);
        return min === null && max === null ? null : formatPriceRange(min, max);
      })),

      textRow('Overview', 'Body type', c.map(car => car.segmentLabel)),
      numericRow('Overview', 'Seating capacity', c.map(car => car.seatingCapacity), v => withUnit(v, 'seats'), 'none'),
      textRow('Overview', 'Fuel options', c.map(car => listOrNull(car.fuelTypes))),
      textRow('Overview', 'Transmissions', c.map(car => listOrNull(car.transmissions))),
    ];

    if (hasVariants) {
      rows.push(
        textRow('Selected variant', 'Variant', entries.map(e => e.variant?.name ?? null)),
        textRow('Selected variant', 'Fuel', entries.map(e => e.variant?.fuel ?? null)),
        textRow('Selected variant', 'Transmission', entries.map(e => e.variant?.transmission ?? null)),
      );
    }

    rows.push(
      numericRow('Engine', 'Displacement', c.map(car => car.specs.engine.displacementCc), v => withUnit(v, 'cc'), 'none'),
      textRow('Engine', 'Configuration', c.map(car => car.specs.engine.configuration)),
      numericRow('Engine', 'Max power', c.map(car => car.specs.engine.maxPowerBhp), v => withUnit(v, 'bhp'), 'higher'),
      numericRow('Engine', 'Max torque', c.map(car => car.specs.engine.maxTorqueNm), v => withUnit(v, 'Nm'), 'higher'),

      numericRow('Efficiency', 'Claimed mileage', c.map(car => car.specs.claimedMileageKmpl), v => formatMileage(v, 'claimed'), 'higher'),
      numericRow('Efficiency', 'Real-world mileage', c.map(car => car.specs.realWorldMileageKmpl), v => formatMileage(v, 'real-world'), 'higher'),
      numericRow('Efficiency', 'Battery capacity', c.map(car => car.specs.battery.capacityKwh), v => withUnit(v, 'kWh'), 'higher'),
      numericRow('Efficiency', 'Claimed range', c.map(car => car.specs.battery.claimedRangeKm), v => withUnit(v, 'km'), 'higher'),

      numericRow('Dimensions', 'Length', c.map(car => car.specs.dimensions.lengthMm), mm, 'none'),
      numericRow('Dimensions', 'Width', c.map(car => car.specs.dimensions.widthMm), mm, 'none'),
      numericRow('Dimensions', 'Height', c.map(car => car.specs.dimensions.heightMm), mm, 'none'),
      numericRow('Dimensions', 'Wheelbase', c.map(car => car.specs.dimensions.wheelbaseMm), mm, 'higher'),
      numericRow('Dimensions', 'Ground clearance', c.map(car => car.specs.dimensions.groundClearanceMm), mm, 'higher'),
      numericRow('Dimensions', 'Boot space', c.map(car => car.specs.bootSpaceLitres), v => withUnit(v, 'L'), 'higher'),
      numericRow('Dimensions', 'Fuel tank', c.map(car => car.specs.fuelTankLitres), v => withUnit(v, 'L'), 'none'),

      numericRow('Safety', 'Airbags', c.map(car => car.safety?.airbags ?? null), v => withUnit(v, 'airbags'), 'higher'),
      textRow('Safety', 'Crash test (adult)', c.map(car => {
        const n = car.safety?.ncap;
        return n && n.adultRating !== null ? `${n.adultRating}/5 — ${n.agency}${n.protocol ? ` (${n.protocol})` : ''}` : null;
      })),
      textRow('Safety', 'Safety features', c.map(car => listOrNull(car.features?.safety ?? []))),

      textRow('Features', 'Infotainment', c.map(car => listOrNull(car.features?.infotainment ?? []))),
      textRow('Features', 'Comfort & convenience', c.map(car => listOrNull(car.features?.comfort ?? []))),
      textRow('Features', 'Interior', c.map(car => listOrNull(car.features?.interior ?? []))),
      textRow('Features', 'Exterior', c.map(car => listOrNull(car.features?.exterior ?? []))),
    );
    return rows;
  }

  /** Factual statements derived only from verified fields. No invented conclusions. */
  generateComparisonSummary(entries: ComparisonEntry[]): string[] {
    const out: string[] = [];
    const name = (e: ComparisonEntry) => getFullModelName(e.car);

    const leader = (
      pick: (e: ComparisonEntry) => number | null,
      better: 'higher' | 'lower',
      sentence: (e: ComparisonEntry, v: number) => string,
    ) => {
      const known = entries.map(e => ({ e, v: pick(e) })).filter((x): x is { e: ComparisonEntry; v: number } => x.v !== null);
      if (known.length < 2 || new Set(known.map(k => k.v)).size < 2) return;
      const best = known.reduce((a, b) => (better === 'higher' ? (b.v > a.v ? b : a) : (b.v < a.v ? b : a)));
      out.push(sentence(best.e, best.v));
    };

    leader(entryPrice, 'lower', (e, v) => `${name(e)} has the lowest verified ex-showroom price at ${formatPrice(v)}.`);
    leader(e => e.car.specs.claimedMileageKmpl, 'higher', (e, v) => `${name(e)} has the highest claimed mileage at ${v} km/l.`);
    leader(e => e.car.specs.battery.claimedRangeKm, 'higher', (e, v) => `${name(e)} has the longest claimed range at ${v} km.`);
    leader(e => e.car.specs.engine.maxPowerBhp, 'higher', (e, v) => `${name(e)} makes the most power at ${v} bhp.`);
    leader(e => e.car.specs.bootSpaceLitres, 'higher', (e, v) => `${name(e)} has the largest boot at ${v} litres.`);
    leader(e => e.car.specs.dimensions.groundClearanceMm, 'higher', (e, v) => `${name(e)} has the most ground clearance at ${v} mm.`);

    // Seating (verified catalogue field)
    const seats = entries.filter(e => e.car.seatingCapacity !== null);
    if (seats.length >= 2 && new Set(seats.map(e => e.car.seatingCapacity)).size > 1) {
      out.push(`Seating differs: ${seats.map(e => `${name(e)} seats ${e.car.seatingCapacity}`).join(', ')}.`);
    }

    // Fuel options unique to one car
    const allFuels = new Set(entries.flatMap(e => e.car.fuelTypes));
    for (const fuel of allFuels) {
      const offering = entries.filter(e => e.car.fuelTypes.includes(fuel));
      if (offering.length === 1) out.push(`Only ${name(offering[0])} offers a ${fuel} option among the selected cars.`);
    }

    // Automatic availability
    const noAuto = entries.filter(e => e.car.transmissions.length > 0 && !hasTransmissionGroup(e.car, 'Automatic'));
    if (noAuto.length > 0 && noAuto.length < entries.length) {
      out.push(`${noAuto.map(name).join(' and ')} ${noAuto.length === 1 ? 'is' : 'are'} listed with manual transmissions only.`);
    } else if (noAuto.length === 0 && entries.every(e => e.car.transmissions.length > 0)) {
      out.push('All selected cars are listed with at least one automatic transmission option.');
    }

    return out;
  }

  private buildLimitations(rows: ComparisonRow[]): string[] {
    const missingByCategory = new Map<string, number>();
    const totalByCategory = new Map<string, number>();
    for (const r of rows) {
      totalByCategory.set(r.category, (totalByCategory.get(r.category) ?? 0) + 1);
      if (r.allMissing) missingByCategory.set(r.category, (missingByCategory.get(r.category) ?? 0) + 1);
    }
    const fullyMissing = [...totalByCategory.keys()].filter(k => missingByCategory.get(k) === totalByCategory.get(k));
    if (fullyMissing.length === 0) return [];
    return [`No verified ${fullyMissing.join(', ').toLowerCase()} data yet for the selected cars. These rows show ${NOT_AVAILABLE}.`];
  }
}

export const comparisonService = new ComparisonServiceImpl();
