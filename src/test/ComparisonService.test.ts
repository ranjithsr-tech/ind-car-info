import { describe, it, expect } from 'vitest';
import { ComparisonServiceImpl, comparisonService } from '@/services/ComparisonService';
import { NOT_AVAILABLE } from '@/utils/format';
import { buildFixture } from './fixtures';

const { repo } = buildFixture();
const svc = new ComparisonServiceImpl(repo);
const row = (c: ReturnType<typeof svc.compareCars>, label: string) => c.rows.find(r => r.label === label)!;

describe('ComparisonService', () => {
  it('throws for unknown car ids', () => {
    expect(() => svc.compareCars(['alpha-city', 'nope'])).toThrow('Car not found');
  });

  it('highlights the best value only when at least two cars have data', () => {
    const c = svc.compareCars(['alpha-city', 'alpha-cruiser', 'beta-volt']);
    expect(row(c, 'Ex-showroom price').bestIndex).toBe(0);          // cheaper
    expect(row(c, 'Max power (kW)').bestIndex).toBe(1);                  // more power
    expect(row(c, 'Claimed range').bestIndex).toBe(-1);             // only one car has range
  });

  it('shows Not Available for missing values and flags all-missing rows', () => {
    const c = svc.compareCars(['alpha-city', 'beta-volt']);
    expect(row(c, 'Max power (kW)').values).toEqual(['80 kW', NOT_AVAILABLE]);
    expect(row(c, 'Wheelbase').allMissing).toBe(true);
    expect(row(c, 'Wheelbase').values).toEqual([NOT_AVAILABLE, NOT_AVAILABLE]);
  });

  it('uses the selected variant price when provided', () => {
    const c = svc.compareCars(['alpha-city', 'alpha-cruiser'], { 'alpha-cruiser': 'cruiser-top' });
    expect(row(c, 'Ex-showroom price').values[1]).toBe('₹22.00 Lakh');
    expect(row(c, 'Variant').values).toEqual([NOT_AVAILABLE, 'Top']);
  });

  it('summary states only facts present in the data', () => {
    const s = svc.compareCars(['alpha-city', 'alpha-cruiser']).summary;
    expect(s).toContain('Alpha Motors CITY has the lowest verified ex-showroom price at ₹6.00 Lakh.');
    expect(s.some(x => x.includes('highest claimed mileage at 22 km/l'))).toBe(true);
    expect(s.some(x => x.startsWith('Seating differs'))).toBe(true);
    expect(s.some(x => x.includes('Only Alpha Motors CITY offers a CNG option'))).toBe(true);
  });

  it('produces no price claim when prices are unverified', () => {
    const real = comparisonService.compareCars(['hyundai-creta', 'kia-seltos']);
    expect(real.summary.some(x => x.includes('price'))).toBe(false);
    expect(real.limitations.length).toBe(1);
    expect(real.limitations[0]).toMatch(/engine/);
  });

  it('getSpecificationDifferences excludes rows with no data', () => {
    const c = svc.compareCars(['alpha-city', 'beta-volt']);
    const diffs = svc.getSpecificationDifferences(c);
    expect(diffs.every(r => r.hasDifference && !r.allMissing)).toBe(true);
    expect(diffs.map(r => r.label)).toContain('Fuel options');
  });

  it('fuel cost estimate needs verified mileage and user inputs', () => {
    const { entries } = svc.compareCars(['alpha-city', 'beta-volt']);
    const [city, volt] = svc.estimateFuelCost(entries, 1100, 100);
    expect(city).toEqual({ carId: 'alpha-city', monthlyCost: 5000, basis: 'claimed', reason: null });
    expect(volt.monthlyCost).toBeNull();
    expect(volt.reason).toMatch(/electric/i);
    expect(svc.estimateFuelCost(entries, 1000, 0)[0].monthlyCost).toBeNull();
  });
});
