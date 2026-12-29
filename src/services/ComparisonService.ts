import type { Car, Powertrain, Variant } from '@/types';
import { carRepository, type ICarRepository } from '@/repositories/CarRepository';
import {
  formatRange, getFullModelName, getMaxPrice, getMinPrice, getVariantById, hasTransmissionGroup,
  metricRange, resolvePowertrain, type NumberRange,
} from '@/utils/carHelpers';
import { formatPrice, formatPriceRange, NOT_AVAILABLE, textOrNA, withUnit } from '@/utils/format';

export interface ComparisonEntry {
  car: Car;
  /** Selected variant, when the car has verified variant records. */
  variant: Variant | null;
  /** Engine + gearbox picked directly or via the variant. Null: figures are shown as ranges. */
  powertrain: Powertrain | null;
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
  /** Why no cost could be worked out. */
  reason: string | null;
}

type Better = 'higher' | 'lower' | 'none';

/** One table cell. `value` is set only when the figure is exact for this car (safe to rank). */
interface Metric {
  display: string;
  value: number | null;
}

const MISSING: Metric = { display: NOT_AVAILABLE, value: null };

function metricRow(category: string, label: string, metrics: Metric[], better: Better): ComparisonRow {
  const values = metrics.map(m => m.display);
  const known = metrics.map((m, i) => ({ v: m.value, i })).filter((x): x is { v: number; i: number } => x.v !== null);
  let bestIndex = -1;
  if (better !== 'none' && known.length >= 2 && new Set(known.map(k => k.v)).size > 1) {
    bestIndex = known.reduce((a, b) => (better === 'higher' ? (b.v > a.v ? b : a) : (b.v < a.v ? b : a))).i;
  }
  return {
    category, label, values, bestIndex,
    hasDifference: new Set(values).size > 1,
    allMissing: metrics.every(m => m.display === NOT_AVAILABLE),
  };
}

/** Row for model-level numbers that are always exact (price, seats, dimensions). */
function numericRow(category: string, label: string, raw: (number | null)[], display: (v: number | null) => string, better: Better): ComparisonRow {
  return metricRow(category, label, raw.map(v => ({ display: display(v), value: v })), better);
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

const entryPowertrains = (e: ComparisonEntry): Powertrain[] => (e.powertrain ? [e.powertrain] : e.car.powertrains);

/**
 * A metric across an entry's engine options. With one engine chosen (or all engines agreeing)
 * the figure is exact. Otherwise it is shown as a range with no ranking value, and marked
 * when some engines have no data, so a partial range is never mistaken for the whole model.
 */
function powertrainMetric(
  e: ComparisonEntry,
  pick: (p: Powertrain) => number | null,
  render: (r: NumberRange) => string,
  filter: (p: Powertrain) => boolean = () => true,
): Metric {
  const list = entryPowertrains(e).filter(filter);
  const range = metricRange(list, pick);
  if (!range) return MISSING;
  const complete = list.every(p => pick(p) !== null);
  const partial = !complete && list.length > 1;
  return {
    display: render(range) + (partial ? ' (some engines)' : ''),
    value: complete && range.min === range.max ? range.min : null,
  };
}

const isLiquid = (p: Powertrain) => p.mileageUnit === 'km/l';
const isCng = (p: Powertrain) => p.mileageUnit === 'km/kg';

function enginesText(e: ComparisonEntry): string | null {
  if (e.powertrain) return e.powertrain.label;
  const labels = e.car.powertrains.map(p => p.label);
  if (labels.length === 0) return null;
  return labels.length <= 3 ? labels.join('; ') : `${labels.length} engine and gearbox options`;
}

function configurationText(e: ComparisonEntry): string | null {
  const unique = [...new Set(entryPowertrains(e).map(p => p.configuration).filter((c): c is string => c !== null))];
  return unique.length ? unique.join(' / ') : null;
}

export class ComparisonServiceImpl {
  constructor(private readonly repo: ICarRepository = carRepository) {}

  /** Build a comparison for 2–4 car ids. Unknown ids throw. */
  compareCars(
    carIds: string[],
    variantIds: Record<string, string | undefined> = {},
    powertrainIds: Record<string, string | undefined> = {},
  ): StructuredComparison {
    const entries: ComparisonEntry[] = carIds.map(id => {
      const car = this.repo.getCarById(id);
      if (!car) throw new Error(`Car not found: ${id}`);
      const variant = getVariantById(car, variantIds[id]) ?? null;
      return { car, variant, powertrain: resolvePowertrain(car, powertrainIds[id], variant) };
    });
    const rows = this.buildRows(entries);
    return {
      entries,
      rows,
      summary: this.generateComparisonSummary(entries),
      limitations: [...this.buildLimitations(rows), ...this.bootMethodNote(entries, rows)],
    };
  }

  getSpecificationDifferences(comparison: StructuredComparison): ComparisonRow[] {
    return comparison.rows.filter(r => r.hasDifference && !r.allMissing);
  }

  /**
   * Monthly petrol/diesel cost from the user's distance and fuel price. Needs one engine
   * (chosen, or the only one listed) with verified mileage; says why when it can't.
   */
  estimateFuelCost(entries: ComparisonEntry[], kmPerMonth: number, pricePerLitre: number): FuelCostEstimate[] {
    return entries.map(({ car, powertrain }) => {
      const none = (reason: string): FuelCostEstimate => ({ carId: car.id, monthlyCost: null, basis: null, reason });
      if (kmPerMonth <= 0 || pricePerLitre <= 0) return none('Enter distance and fuel price');
      const pt = powertrain ?? (car.powertrains.length === 1 ? car.powertrains[0] : null);
      if (!pt) return none(car.powertrains.length > 1 ? 'Choose an engine and gearbox' : 'Mileage not available');
      if (pt.fuel === 'Electric') return none('Electric cars are not supported yet');
      if (isCng(pt)) return none('CNG needs a price per kg, which is not supported yet');
      const kmpl = pt.realWorldMileage ?? pt.claimedMileage;
      if (kmpl === null) return none('Mileage not available');
      return {
        carId: car.id,
        monthlyCost: Math.round((kmPerMonth / kmpl) * pricePerLitre),
        basis: pt.realWorldMileage !== null ? 'real-world' : 'claimed',
        reason: null,
      };
    });
  }

  private buildRows(entries: ComparisonEntry[]): ComparisonRow[] {
    const c = entries.map(e => e.car);
    const hasVariants = entries.some(e => e.variant !== null);
    const mm = (v: number | null) => withUnit(v, 'mm');
    const metrics = (pick: (p: Powertrain) => number | null, render: (r: NumberRange) => string, filter?: (p: Powertrain) => boolean) =>
      entries.map(e => powertrainMetric(e, pick, render, filter));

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
      textRow('Engine', 'Engine & gearbox', entries.map(enginesText)),
      metricRow('Engine', 'Displacement', metrics(p => p.displacementCc, r => formatRange(r, 'cc')), 'none'),
      textRow('Engine', 'Configuration', entries.map(configurationText)),
      // Brochures publish kW and/or PS (never bhp); each unit gets its own row, with no conversion.
      metricRow('Engine', 'Max power (kW)', metrics(p => p.maxPowerKw, r => formatRange(r, 'kW')), 'higher'),
      metricRow('Engine', 'Max power (PS)', metrics(p => p.maxPowerPs, r => formatRange(r, 'PS')), 'higher'),
      metricRow('Engine', 'Max torque', metrics(p => p.maxTorqueNm, r => formatRange(r, 'Nm')), 'higher'),

      metricRow('Efficiency', 'Claimed mileage', metrics(p => p.claimedMileage, r => `${formatRange(r, 'km/l')} (claimed)`, isLiquid), 'higher'),
      metricRow('Efficiency', 'Claimed mileage (CNG)', metrics(p => p.claimedMileage, r => `${formatRange(r, 'km/kg')} (claimed)`, isCng), 'higher'),
      metricRow('Efficiency', 'Real-world mileage', metrics(p => p.realWorldMileage, r => `~${formatRange(r, 'km/l')} (real-world)`, isLiquid), 'higher'),
      metricRow('Efficiency', 'Real-world mileage (CNG)', metrics(p => p.realWorldMileage, r => `~${formatRange(r, 'km/kg')} (real-world)`, isCng), 'higher'),
      metricRow('Efficiency', 'Battery capacity', metrics(p => p.batteryKwh, r => formatRange(r, 'kWh')), 'higher'),
      metricRow('Efficiency', 'Claimed range', metrics(p => p.claimedRangeKm, r => formatRange(r, 'km')), 'higher'),

      numericRow('Dimensions', 'Length', c.map(car => car.specs.dimensions.lengthMm), mm, 'none'),
      numericRow('Dimensions', 'Width', c.map(car => car.specs.dimensions.widthMm), mm, 'none'),
      numericRow('Dimensions', 'Height', c.map(car => car.specs.dimensions.heightMm), mm, 'none'),
      numericRow('Dimensions', 'Wheelbase', c.map(car => car.specs.dimensions.wheelbaseMm), mm, 'higher'),
      numericRow('Dimensions', 'Ground clearance', c.map(car => car.specs.dimensions.groundClearanceMm), mm, 'higher'),

      // Capacity differs by fuel (CNG tanks use boot space), so it follows the chosen engine.
      metricRow('Capacity', 'Boot space', metrics(p => p.bootSpaceLitres, r => formatRange(r, 'L')), 'higher'),
      metricRow('Capacity', 'Fuel tank', metrics(p => p.fuelTankLitres, r => formatRange(r, 'L')), 'none'),
      metricRow('Capacity', 'CNG tank (water capacity)', metrics(p => p.cngTankWaterLitres, r => formatRange(r, 'L')), 'none'),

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

  /** Factual statements derived only from exact verified figures. No invented conclusions. */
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
    // Engine figures only count once an engine is chosen (or all of a car's engines agree).
    const exact = (pick: (p: Powertrain) => number | null, filter?: (p: Powertrain) => boolean) =>
      (e: ComparisonEntry) => powertrainMetric(e, pick, () => '', filter).value;

    leader(entryPrice, 'lower', (e, v) => `${name(e)} has the lowest verified ex-showroom price at ${formatPrice(v)}.`);
    leader(exact(p => p.claimedMileage, isLiquid), 'higher', (e, v) => `${name(e)} has the highest claimed mileage at ${v} km/l.`);
    leader(exact(p => p.claimedMileage, isCng), 'higher', (e, v) => `${name(e)} has the highest claimed CNG mileage at ${v} km/kg.`);
    leader(exact(p => p.claimedRangeKm), 'higher', (e, v) => `${name(e)} has the longest claimed range at ${v} km.`);
    leader(exact(p => p.maxPowerKw), 'higher', (e, v) => `${name(e)} makes the most power at ${v} kW.`);
    leader(exact(p => p.bootSpaceLitres), 'higher', (e, v) => `${name(e)} has the largest boot at ${v} litres.`);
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

  /** Boot space is measured by different standards (VDA, ISO V215, ...); warn when they are mixed. */
  private bootMethodNote(entries: ComparisonEntry[], rows: ComparisonRow[]): string[] {
    const boot = rows.find(r => r.label === 'Boot space');
    const methods = [...new Set(entries.map(e => e.car.specs.bootSpaceMethod).filter((m): m is string => m !== null))];
    if (!boot || boot.allMissing || methods.length < 2) return [];
    return [`Boot space is measured by different methods (${methods.join(', ')}), so these figures are not directly comparable.`];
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
