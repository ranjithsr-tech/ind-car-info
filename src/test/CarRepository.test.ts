import { describe, it, expect } from 'vitest';
import { carRepository } from '@/repositories/CarRepository';
import { brandRepository } from '@/repositories/BrandRepository';
import { dataset } from '@/repositories/dataset';
import { DEFAULT_FILTERS } from '@/hooks/useCarFilters';
import { getMinPrice } from '@/utils/carHelpers';
import { buildFixture } from './fixtures';

/** Models with entered prices and on-sale status (real dataset facts; update deliberately). */
const PRICED = [
  'maruti-suzuki-alto-k10', 'maruti-suzuki-baleno', 'maruti-suzuki-brezza', 'maruti-suzuki-celerio', 'maruti-suzuki-dzire',
  'maruti-suzuki-e-vitara', 'maruti-suzuki-ertiga', 'maruti-suzuki-fronx', 'maruti-suzuki-grand-vitara', 'maruti-suzuki-invicto',
  'maruti-suzuki-jimny', 'maruti-suzuki-s-presso', 'maruti-suzuki-swift', 'maruti-suzuki-victoris', 'maruti-suzuki-wagon-r',
  'maruti-suzuki-xl6', 'tata-altroz', 'tata-curvv', 'tata-curvv-ev', 'tata-harrier', 'tata-nexon', 'tata-nexon-ev',
  'tata-punch', 'tata-punch-ev', 'tata-safari', 'tata-sierra', 'tata-tiago', 'tata-tiago-ev',
];

describe('real dataset integration', () => {
  it('loads every car and brand from the JSON files', () => {
    expect(carRepository.getAllCars()).toHaveLength(104);
    expect(brandRepository.getAllBrands()).toHaveLength(18);
    expect(dataset.rejectedCarIds).toEqual([]);
  });

  it('has unique ids and unique brand/model slugs', () => {
    const cars = carRepository.getAllCars();
    expect(new Set(cars.map(c => c.id)).size).toBe(cars.length);
    expect(new Set(cars.map(c => `${c.brandSlug}/${c.slug}`)).size).toBe(cars.length);
  });

  it('marks only the data-entered models as on sale; the rest stay unverified', () => {
    expect(carRepository.getAllCars().filter(c => c.saleStatus === 'on-sale').map(c => c.id).sort()).toEqual(PRICED);
    expect(carRepository.getAllCars().filter(c => !PRICED.includes(c.id)).every(c => c.saleStatus === 'unverified')).toBe(true);
  });

  it('only data-entered models have prices; every other model stays null', () => {
    expect(carRepository.getAllCars().filter(c => getMinPrice(c) !== null).map(c => c.id).sort()).toEqual(PRICED);
    expect(getMinPrice(carRepository.getCarById('maruti-suzuki-s-presso')!)).toBe(349900);
    expect(getMinPrice(carRepository.getCarById('tata-nexon')!)).toBe(744990);
  });

  it('exposes the five models that have variant records', () => {
    const withVariants = carRepository.getAllCars().filter(c => c.variants.length > 0).map(c => c.id).sort();
    expect(withVariants).toEqual([...PRICED, 'hyundai-creta', 'mahindra-xuv-3xo', 'toyota-urban-cruiser-hyryder'].sort());
  });

  it('finds a car by brand and model slug', () => {
    const nexon = carRepository.getCarBySlug('tata', 'nexon');
    expect(nexon?.model).toBe('Nexon');
    expect(nexon?.variants.map(v => v.name)).toContain('Smart');
  });

  it('getCarsByBrand / BodyType / FuelType return only matches', () => {
    expect(carRepository.getCarsByBrand('hyundai').every(c => c.brandId === 'hyundai')).toBe(true);
    expect(carRepository.getCarsByBodyType('MUV').every(c => c.bodyType === 'MUV')).toBe(true);
    const evs = carRepository.getCarsByFuelType('Electric');
    expect(evs.length).toBe(22); // Tiago petrol/CNG no longer mislabelled as electric (Tiago EV is its own model)
    expect(evs.every(c => c.fuelTypes.includes('Electric'))).toBe(true);
  });

  it('budget queries return only priced models', () => {
    expect(carRepository.getCarsByBudget(0, 10000000).map(c => c.id).sort()).toEqual(PRICED);
    expect(carRepository.getCarsByBudget(0, 340000)).toEqual([]);
  });
});

describe('search', () => {
  it('matches model names case-insensitively', () => {
    expect(carRepository.searchCars('CRETA').map(c => c.id)).toContain('hyundai-creta');
  });

  it('requires every word to match (brand + body type)', () => {
    const r = carRepository.searchCars('tata suv');
    expect(r.length).toBeGreaterThan(0);
    expect(r.every(c => c.brandId === 'tata' && c.bodyType === 'SUV')).toBe(true);
  });

  it('empty query returns all cars, nonsense returns none', () => {
    expect(carRepository.searchCars('  ')).toHaveLength(104);
    expect(carRepository.searchCars('zzqqxx')).toEqual([]);
  });
});

describe('filtering', () => {
  const { repo } = buildFixture();
  const f = DEFAULT_FILTERS;

  it('no filters returns everything', () => {
    expect(repo.filterCars(f)).toHaveLength(3);
  });

  it('filters by brand, body type and fuel', () => {
    expect(repo.filterCars({ ...f, brands: ['beta'] }).map(c => c.id)).toEqual(['beta-volt']);
    expect(repo.filterCars({ ...f, bodyTypes: ['SUV'] }).map(c => c.id).sort()).toEqual(['alpha-cruiser', 'beta-volt']);
    expect(repo.filterCars({ ...f, fuelTypes: ['CNG'] }).map(c => c.id)).toEqual(['alpha-city']);
  });

  it('filters by manual vs automatic group (AMT counts as automatic)', () => {
    expect(repo.filterCars({ ...f, transmissionGroups: ['Manual'] }).map(c => c.id)).toEqual(['alpha-city']);
    expect(repo.filterCars({ ...f, transmissionGroups: ['Automatic'] })).toHaveLength(3);
  });

  it('filters by minimum seats', () => {
    expect(repo.filterCars({ ...f, minSeats: 7 }).map(c => c.id)).toEqual(['alpha-cruiser']);
  });

  it('price filter only matches verified prices', () => {
    const r = repo.filterCars({ ...f, maxPrice: 1000000 });
    expect(r.map(c => c.id)).toEqual(['alpha-city']);
    // volt has no price and must be excluded whenever a price filter is set
    expect(repo.filterCars({ ...f, minPrice: 1 }).map(c => c.id)).not.toContain('beta-volt');
  });

  it('combines filters with AND', () => {
    expect(repo.filterCars({ ...f, bodyTypes: ['SUV'], fuelTypes: ['Electric'] }).map(c => c.id)).toEqual(['beta-volt']);
  });
});

describe('sorting', () => {
  const { repo } = buildFixture();
  const all = repo.getAllCars();

  it('price ascending/descending puts unpriced cars last', () => {
    expect(repo.sortCars(all, 'price-asc').map(c => c.id)).toEqual(['alpha-city', 'alpha-cruiser', 'beta-volt']);
    expect(repo.sortCars(all, 'price-desc').map(c => c.id)).toEqual(['alpha-cruiser', 'alpha-city', 'beta-volt']);
  });

  it('name sorts and seat sort, without mutating input', () => {
    const copy = [...all];
    expect(repo.sortCars(all, 'name-desc')[0].id).toBe('beta-volt');
    expect(repo.sortCars(all, 'seats-desc')[0].id).toBe('alpha-cruiser');
    expect(all).toEqual(copy);
  });
});

describe('similar cars', () => {
  it('returns cars of the same body type, never the car itself', () => {
    const similar = carRepository.getSimilarCars('hyundai-creta');
    expect(similar.length).toBe(4);
    expect(similar.every(c => c.bodyType === 'SUV' && c.id !== 'hyundai-creta')).toBe(true);
  });

  it('returns [] for unknown ids', () => {
    expect(carRepository.getSimilarCars('nope')).toEqual([]);
  });
});
