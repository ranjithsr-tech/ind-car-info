import { describe, it, expect, beforeEach } from 'vitest';
import { formatPrice, formatPriceRange, formatMileage, formatPower, withUnit, textOrNA, NOT_AVAILABLE, PRICE_NOT_VERIFIED } from '@/utils/format';
import { parseFilterParams, serializeFilterParams } from '@/utils/filterParams';
import { DEFAULT_FILTERS } from '@/hooks/useCarFilters';
import { createIdStore } from '@/hooks/persistentIdStore';

describe('missing data formatting', () => {
  it('never renders null as zero', () => {
    expect(formatPrice(null)).toBe(PRICE_NOT_VERIFIED);
    expect(formatPriceRange(null, null)).toBe(PRICE_NOT_VERIFIED);
    expect(withUnit(null, 'mm')).toBe(NOT_AVAILABLE);
    expect(formatMileage(null, 'claimed')).toBe(NOT_AVAILABLE);
    expect(textOrNA('  ')).toBe(NOT_AVAILABLE);
  });

  it('formats INR in lakh and crore', () => {
    expect(formatPrice(649000)).toBe('₹6.49 Lakh');
    expect(formatPrice(12500000)).toBe('₹1.25 Cr');
    expect(formatPriceRange(600000, 900000)).toBe('₹6.00 Lakh – ₹9.00 Lakh');
    expect(formatPriceRange(600000, null)).toBe('₹6.00 Lakh onwards');
  });

  it('labels claimed vs real-world mileage', () => {
    expect(formatMileage(20, 'claimed')).toBe('20 km/l (claimed)');
    expect(formatMileage(15, 'real-world')).toBe('~15 km/l (real-world)');
  });
});

describe('filter URL params', () => {
  it('round-trips filters and sort', () => {
    const f = { ...DEFAULT_FILTERS, searchQuery: 'nexon', brands: ['tata'], bodyTypes: ['SUV' as const], transmissionGroups: ['Automatic' as const], minSeats: 7, maxPrice: 1500000 };
    const p = serializeFilterParams(f, 'price-asc');
    expect(p.toString()).toBe('q=nexon&brand=tata&bodyType=SUV&gearbox=Automatic&seats=7&maxPrice=1500000&sort=price-asc');
    expect(parseFilterParams(p, ['tata'])).toEqual({ filters: f, sort: 'price-asc' });
  });

  it('ignores unknown or malformed values', () => {
    const { filters, sort } = parseFilterParams(new URLSearchParams('bodyType=Boat,SUV&brand=ghost&seats=-2&sort=bogus'), ['tata']);
    expect(filters.bodyTypes).toEqual(['SUV']);
    expect(filters.brands).toEqual([]);
    expect(filters.minSeats).toBeNull();
    expect(sort).toBe('name-asc');
  });
});

describe('persistent id store', () => {
  beforeEach(() => localStorage.clear());

  it('drops stored ids that no longer exist and enforces the limit', () => {
    localStorage.setItem('k', JSON.stringify(['old-id', 'a', 'b', 'a', 42]));
    const store = createIdStore('k', id => id !== 'old-id', 1);
    expect(store.get()).toEqual(['a']);
  });

  it('notifies subscribers and persists', () => {
    const store = createIdStore('k2', () => true);
    let calls = 0;
    store.subscribe(() => calls++);
    store.set(['x']);
    expect(calls).toBe(1);
    expect(JSON.parse(localStorage.getItem('k2')!)).toEqual(['x']);
  });

  it('survives corrupt storage', () => {
    localStorage.setItem('k3', '{not json');
    expect(createIdStore('k3', () => true).get()).toEqual([]);
  });
});

describe('power formatting', () => {
  it('shows kW and PS as published and never converts', () => {
    expect(formatPower(88.2, 120)).toBe('88.2 kW (120 PS)');
    expect(formatPower(88.2, null)).toBe('88.2 kW');
    expect(formatPower(null, 120)).toBe('120 PS');
    expect(formatPower(null, null)).toBeNull();
  });
});
