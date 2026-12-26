/**
 * Recommendations built only from verified data and curated collections.
 *
 * Methodology (shown to users):
 *  - Budget: cars whose verified ex-showroom starting price is within budget, cheapest first.
 *  - Family / city / highway / electric: transparent filters on verified catalogue fields
 *    (seating, body type, fuel), plus editorial shortlists from recommendations.json.
 *  - Ordering: verified crash rating, then airbag count, then boot space; cars missing
 *    that data follow alphabetically. No synthetic scores are computed.
 */
import type { BodyType, Car, RecommendationCollection } from '@/types';
import { carRepository, type ICarRepository } from '@/repositories/CarRepository';
import { catalogueRepository, type ICatalogueRepository } from '@/repositories/CatalogueRepository';
import { getMinPrice, getFullModelName, hasTransmissionGroup } from '@/utils/carHelpers';
import { formatPrice } from '@/utils/format';

export interface RecommendedCar {
  car: Car;
  reasons: string[];
  /** True when the car comes from an editorial shortlist rather than a data filter. */
  curated: boolean;
}

export interface RecommendationGroup {
  id: string;
  title: string;
  criteria: string;
  ordering: string;
  cars: RecommendedCar[];
  note: string | null;
}

export type FamilyCategoryId = 'family-of-4' | 'family-of-5' | 'seven-seater' | 'budget-family' | 'family-suv';

export const ORDERING_TEXT = 'Ordered by verified crash-test rating, then airbags, then boot space. Cars without that data are listed alphabetically.';
const BUDGET_FAMILY_MAX = 800000;

/** "rearSeatSpace" → "rear seat space" */
export function humanise(key: string): string {
  return key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
}

/** Short factual statements from verified fields only. */
export function factualReasons(car: Car): string[] {
  const r: string[] = [];
  if (car.seatingCapacity !== null) r.push(`Seats ${car.seatingCapacity}`);
  if (car.fuelTypes.length) r.push(`Fuel: ${car.fuelTypes.join(', ')}`);
  if (hasTransmissionGroup(car, 'Automatic')) r.push('Automatic option listed');
  const n = car.safety?.ncap;
  if (n && n.adultRating !== null) r.push(`${n.adultRating}/5 adult rating (${n.agency})`);
  if (car.safety?.airbags) r.push(`${car.safety.airbags} airbags`);
  if (car.specs.bootSpaceLitres !== null) r.push(`${car.specs.bootSpaceLitres} L boot`);
  if (car.specs.claimedMileageKmpl !== null) r.push(`${car.specs.claimedMileageKmpl} km/l claimed`);
  if (car.specs.battery.claimedRangeKm !== null) r.push(`${car.specs.battery.claimedRangeKm} km claimed range`);
  return r;
}

const nullsLastDesc = (a: number | null, b: number | null) =>
  a === null && b === null ? 0 : a === null ? 1 : b === null ? -1 : b - a;

/** Deterministic ordering from verified fields only. */
export function orderByVerifiedPracticality(cars: Car[]): Car[] {
  return [...cars].sort((a, b) =>
    nullsLastDesc(a.safety?.ncap?.adultRating ?? null, b.safety?.ncap?.adultRating ?? null) ||
    nullsLastDesc(a.safety?.airbags ?? null, b.safety?.airbags ?? null) ||
    nullsLastDesc(a.specs.bootSpaceLitres, b.specs.bootSpaceLitres) ||
    getFullModelName(a).localeCompare(getFullModelName(b)),
  );
}

const seatsAtLeast = (n: number) => (c: Car) => c.seatingCapacity !== null && c.seatingCapacity >= n;
const body = (...types: BodyType[]) => (c: Car) => types.includes(c.bodyType);

export class RecommendationServiceImpl {
  constructor(
    private readonly cars: ICarRepository = carRepository,
    private readonly catalogue: ICatalogueRepository = catalogueRepository,
  ) {}

  /** Cars with a verified starting price within [min, max], cheapest first. */
  getBestCarsByBudget(maxBudget: number | null, minBudget = 0): RecommendedCar[] {
    const list = this.cars.sortCars(this.cars.getCarsByBudget(minBudget, maxBudget), 'price-asc');
    return list.map(car => {
      const price = getMinPrice(car)!;
      const head = maxBudget !== null && maxBudget > price
        ? `Starts at ${formatPrice(price)}, ${formatPrice(maxBudget - price)} under your budget`
        : `Starts at ${formatPrice(price)}`;
      return { car, curated: false, reasons: [head, ...factualReasons(car)] };
    });
  }

  /** Editorial shortlists whose stated budget fits within the user's budget. */
  getBudgetShortlists(maxBudget: number | null): RecommendationGroup[] {
    return this.catalogue
      .getRecommendationCollections()
      .filter(c => c.budgetMax !== null && (maxBudget === null || c.budgetMax <= maxBudget))
      .map(c => this.collectionGroup(c.id, c.title));
  }

  getFamilyCategory(id: FamilyCategoryId): RecommendationGroup {
    const all = this.cars.getAllCars();
    switch (id) {
      case 'family-of-4':
        return {
          id, title: 'Best cars for a family of four',
          criteria: 'Hatchbacks and sedans with at least 4 seats — compact, easier to park and usually cheaper to run.',
          ordering: ORDERING_TEXT, note: null,
          cars: this.fromFilter(all.filter(c => seatsAtLeast(4)(c) && body('Hatchback', 'Sedan')(c))),
        };
      case 'family-of-5':
        return {
          id, title: 'Best cars for a family of five',
          criteria: 'Sedans, SUVs and MUVs with at least 5 seats — wider bodies for three adults in the rear.',
          ordering: ORDERING_TEXT, note: null,
          cars: this.fromFilter(all.filter(c => seatsAtLeast(5)(c) && body('Sedan', 'SUV', 'MUV')(c))),
        };
      case 'seven-seater': {
        const g = this.collectionGroup('family-7-seater', 'Best 7-seater cars', all.filter(seatsAtLeast(7)));
        return { ...g, id, title: 'Best 7-seater cars', criteria: `${g.criteria} Also includes every catalogue model with 7 or more seats.` };
      }
      case 'budget-family': {
        const verified = all.filter(c => seatsAtLeast(5)(c) && (getMinPrice(c) ?? Infinity) <= BUDGET_FAMILY_MAX);
        const g = this.collectionGroup('budget-family-under-8l', 'Budget family cars', verified);
        return { ...g, id, title: 'Best budget family cars' };
      }
      case 'family-suv':
      default:
        return {
          id: 'family-suv', title: 'Best family SUVs',
          criteria: 'SUVs with at least 5 seats.',
          ordering: ORDERING_TEXT, note: null,
          cars: this.fromFilter(all.filter(c => seatsAtLeast(5)(c) && body('SUV')(c))),
        };
    }
  }

  getFamilyFriendlyCars(): RecommendedCar[] {
    return this.getFamilyCategory('family-of-5').cars;
  }

  getBestCityCars(): RecommendationGroup {
    return this.collectionGroup('city-commute-cng', 'Best city cars');
  }

  getBestHighwayCars(): RecommendationGroup {
    return this.collectionGroup('highway-travel', 'Best highway cars');
  }

  /** Curated EV shortlist first, then every catalogue car listed with an electric powertrain. */
  getBestElectricCars(): RecommendationGroup {
    const g = this.collectionGroup('electric-city', 'Best electric cars', this.cars.getCarsByFuelType('Electric'));
    return { ...g, title: 'Electric cars', criteria: `${g.criteria} Also includes every catalogue model listed with an electric powertrain.` };
  }

  // ── helpers ────────────────────────────────────────────────────────────────

  private fromCollection(col: RecommendationCollection | undefined): RecommendedCar[] {
    if (!col) return [];
    return this.cars.getCarsByIds(col.carIds).map(car => ({
      car,
      curated: true,
      reasons: [`In the editorial shortlist “${col.title}”`, ...factualReasons(car)],
    }));
  }

  private fromFilter(list: Car[]): RecommendedCar[] {
    return orderByVerifiedPracticality(list).map(car => ({ car, curated: false, reasons: factualReasons(car) }));
  }

  /** Curated shortlist first, then extra filtered cars not already included. */
  private collectionGroup(id: string, fallbackTitle: string, extra: Car[] = []): RecommendationGroup {
    const col = this.catalogue.getRecommendationCollection(id);
    const curated = this.fromCollection(col);
    const seen = new Set(curated.map(r => r.car.id));
    return {
      id,
      title: col?.title ?? fallbackTitle,
      criteria: col?.criteria.length ? `Editorial criteria: ${col.criteria.map(humanise).join(', ')}.` : 'Editorial shortlist.',
      ordering: 'Shortlist order as published; not a ranking.',
      cars: [...curated, ...this.fromFilter(extra).filter(r => !seen.has(r.car.id))],
      note: col?.note ?? null,
    };
  }
}

export const recommendationService = new RecommendationServiceImpl();
