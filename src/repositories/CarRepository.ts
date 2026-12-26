/**
 * CarRepository — the only gateway to car data for hooks, services and pages.
 * Backed by static JSON in V1; swap `dataset` for an API adapter later.
 */
import type { BodyType, Car, CarFilters, FuelType, SortOption } from '@/types';
import { dataset } from './dataset';
import { getMinPrice, hasTransmissionGroup } from '@/utils/carHelpers';

export interface ICarRepository {
  getAllCars(): Car[];
  getCarById(id: string): Car | undefined;
  getCarsByIds(ids: string[]): Car[];
  getCarBySlug(brandSlug: string, modelSlug: string): Car | undefined;
  getCarsByBrand(brandId: string): Car[];
  getCarsByBodyType(bodyType: BodyType): Car[];
  getCarsByFuelType(fuelType: FuelType): Car[];
  /** Only cars with a verified price inside the range. */
  getCarsByBudget(minPrice: number, maxPrice: number | null): Car[];
  searchCars(query: string): Car[];
  filterCars(filters: CarFilters): Car[];
  sortCars(cars: Car[], sort: SortOption): Car[];
  getSimilarCars(carId: string, limit?: number): Car[];
}

function haystack(car: Car): string {
  return [car.brandName, car.brandId, car.model, car.bodyType, car.segmentLabel, ...car.fuelTypes]
    .join(' ')
    .toLowerCase();
}

function matchesQuery(car: Car, query: string): boolean {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const h = haystack(car);
  return tokens.every(t => h.includes(t));
}

const byName = (a: Car, b: Car) =>
  `${a.brandName} ${a.model}`.localeCompare(`${b.brandName} ${b.model}`);

/** Price comparator that always puts unverified (null) prices last. */
function byPrice(dir: 1 | -1) {
  return (a: Car, b: Car) => {
    const pa = getMinPrice(a);
    const pb = getMinPrice(b);
    if (pa === null && pb === null) return byName(a, b);
    if (pa === null) return 1;
    if (pb === null) return -1;
    return (pa - pb) * dir || byName(a, b);
  };
}

export class StaticCarRepository implements ICarRepository {
  private readonly byId: Map<string, Car>;

  constructor(private readonly cars: Car[]) {
    this.byId = new Map(cars.map(c => [c.id, c]));
  }

  getAllCars(): Car[] {
    return this.cars;
  }

  getCarById(id: string): Car | undefined {
    return this.byId.get(id);
  }

  getCarsByIds(ids: string[]): Car[] {
    return ids.map(id => this.byId.get(id)).filter((c): c is Car => c !== undefined);
  }

  getCarBySlug(brandSlug: string, modelSlug: string): Car | undefined {
    return this.cars.find(c => c.brandSlug === brandSlug && c.slug === modelSlug);
  }

  getCarsByBrand(brandId: string): Car[] {
    return this.cars.filter(c => c.brandId === brandId);
  }

  getCarsByBodyType(bodyType: BodyType): Car[] {
    return this.cars.filter(c => c.bodyType === bodyType);
  }

  getCarsByFuelType(fuelType: FuelType): Car[] {
    return this.cars.filter(c => c.fuelTypes.includes(fuelType));
  }

  getCarsByBudget(minPrice: number, maxPrice: number | null): Car[] {
    return this.cars.filter(c => {
      const p = getMinPrice(c);
      return p !== null && p >= minPrice && (maxPrice === null || p <= maxPrice);
    });
  }

  searchCars(query: string): Car[] {
    return this.cars.filter(c => matchesQuery(c, query));
  }

  filterCars(f: CarFilters): Car[] {
    const priceActive = f.minPrice !== null || f.maxPrice !== null;
    return this.cars.filter(car => {
      if (f.brands.length && !f.brands.includes(car.brandId)) return false;
      if (f.bodyTypes.length && !f.bodyTypes.includes(car.bodyType)) return false;
      if (f.fuelTypes.length && !f.fuelTypes.some(ft => car.fuelTypes.includes(ft))) return false;
      if (f.transmissions.length && !f.transmissions.some(t => car.transmissions.includes(t))) return false;
      if (f.transmissionGroups.length && !f.transmissionGroups.some(g => hasTransmissionGroup(car, g))) return false;
      if (f.minSeats !== null && (car.seatingCapacity === null || car.seatingCapacity < f.minSeats)) return false;
      if (priceActive) {
        // A price filter can only match cars whose price is verified.
        const p = getMinPrice(car);
        if (p === null) return false;
        if (f.minPrice !== null && p < f.minPrice) return false;
        if (f.maxPrice !== null && p > f.maxPrice) return false;
      }
      return matchesQuery(car, f.searchQuery);
    });
  }

  sortCars(list: Car[], sort: SortOption): Car[] {
    const sorted = [...list];
    switch (sort) {
      case 'price-asc': return sorted.sort(byPrice(1));
      case 'price-desc': return sorted.sort(byPrice(-1));
      case 'name-desc': return sorted.sort((a, b) => byName(b, a));
      case 'seats-desc': return sorted.sort((a, b) => (b.seatingCapacity ?? 0) - (a.seatingCapacity ?? 0) || byName(a, b));
      case 'name-asc':
      default: return sorted.sort(byName);
    }
  }

  /**
   * Similar cars from verified catalogue fields only:
   * same body category, then same segment label, seating and shared fuel types.
   */
  getSimilarCars(carId: string, limit = 4): Car[] {
    const car = this.byId.get(carId);
    if (!car) return [];
    const scored = this.cars
      .filter(c => c.id !== car.id && c.bodyType === car.bodyType)
      .map(c => {
        let score = 0;
        if (c.segmentLabel === car.segmentLabel) score += 2;
        if (c.seatingCapacity !== null && c.seatingCapacity === car.seatingCapacity) score += 1;
        score += c.fuelTypes.filter(f => car.fuelTypes.includes(f)).length * 0.5;
        return { c, score };
      });
    return scored
      .sort((a, b) => b.score - a.score || byName(a.c, b.c))
      .slice(0, limit)
      .map(x => x.c);
  }
}

export const carRepository: ICarRepository = new StaticCarRepository(dataset.cars);
