import { describe, it, expect } from 'vitest';
import { RecommendationServiceImpl, recommendationService, humanise } from '@/services/RecommendationService';
import { getMinPrice } from '@/utils/carHelpers';
import { buildFixture } from './fixtures';

const { repo, catalogue } = buildFixture();
const svc = new RecommendationServiceImpl(repo, catalogue);

describe('budget recommendations', () => {
  it('returns only cars with verified prices within budget, cheapest first', () => {
    const r = svc.getBestCarsByBudget(2500000);
    expect(r.map(x => x.car.id)).toEqual(['alpha-city', 'alpha-cruiser']);
    r.forEach(x => expect(getMinPrice(x.car)!).toBeLessThanOrEqual(2500000));
  });

  it('explains each pick with factual reasons', () => {
    const [city] = svc.getBestCarsByBudget(1000000);
    expect(city.reasons[0]).toBe('Starts at ₹6.00 Lakh, ₹4.00 Lakh under your budget');
    expect(city.reasons).toContain('Seats 5');
    expect(city.reasons).toContain('22 km/l claimed');
  });

  it('supports an open-ended "above" budget', () => {
    expect(svc.getBestCarsByBudget(null, 1000000).map(x => x.car.id)).toEqual(['alpha-cruiser']);
  });

  it('returns nothing below the cheapest verified price', () => {
    expect(svc.getBestCarsByBudget(100000)).toEqual([]);
  });

  it('offers editorial shortlists whose budget fits', () => {
    expect(svc.getBudgetShortlists(1000000).map(g => g.id)).toEqual(['budget-family-under-8l']);
    expect(svc.getBudgetShortlists(500000)).toEqual([]);
  });

  it('budget matches on the real dataset only include priced models', () => {
    expect(recommendationService.getBestCarsByBudget(2500000).length).toBe(24);
    expect(recommendationService.getBestCarsByBudget(340000)).toEqual([]);
  });
});

describe('family and use-case recommendations', () => {
  it('7-seater list contains only cars with 7+ seats from data filters', () => {
    const g = svc.getFamilyCategory('seven-seater');
    expect(g.cars.filter(c => !c.curated).every(c => (c.car.seatingCapacity ?? 0) >= 7)).toBe(true);
  });

  it('budget family list puts the curated shortlist first and keeps the source note', () => {
    const g = svc.getFamilyCategory('budget-family');
    expect(g.cars[0]).toMatchObject({ curated: true });
    expect(g.cars[0].car.id).toBe('alpha-city');
    expect(g.note).toBe('Rank later.');
    expect(g.criteria).toContain('rear seat space');
  });

  it('family SUV list only includes SUVs with 5+ seats', () => {
    const g = recommendationService.getFamilyCategory('family-suv');
    expect(g.cars.length).toBeGreaterThan(0);
    expect(g.cars.every(r => r.car.bodyType === 'SUV' && (r.car.seatingCapacity ?? 0) >= 5)).toBe(true);
  });

  it('never assigns a score', () => {
    const groups = [svc.getFamilyCategory('family-of-4'), svc.getFamilyCategory('family-of-5'), svc.getBestElectricCars()];
    groups.flatMap(g => g.cars).forEach(r => expect(r).not.toHaveProperty('score'));
  });

  it('electric list = curated EVs + every electric car, without duplicates', () => {
    const ids = recommendationService.getBestElectricCars().cars.map(r => r.car.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(22);
  });

  it('city and highway lists come from the dataset collections', () => {
    expect(recommendationService.getBestCityCars().cars.map(r => r.car.id)).toContain('maruti-suzuki-wagon-r');
    expect(recommendationService.getBestHighwayCars().cars.map(r => r.car.id)).toContain('hyundai-creta');
  });

  it('humanises camelCase criteria', () => {
    expect(humanise('bootSpaceWithAllRowsUp')).toBe('boot space with all rows up');
  });
});
