import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { RawCar, RawPowertrain } from '@/types/raw';
import { buildDataset } from '@/repositories/dataset';
import { StaticCarRepository } from '@/repositories/CarRepository';
import { mapCar, mapBrand, buildPowertrainLabel } from '@/repositories/mappers';
import { ComparisonServiceImpl } from '@/services/ComparisonService';
import { claimedEfficiency, efficiencyLabel, formatRange, metricRange, resolvePowertrain } from '@/utils/carHelpers';
import PowertrainTable from '@/components/car/PowertrainTable';
import { NOT_AVAILABLE } from '@/utils/format';
import { rawBrands, rawCar } from './fixtures';

const brandMap = new Map(rawBrands.map(b => [b.id, mapBrand(b)]));

const petrolMT: RawPowertrain = { id: 'p-mt', fuel: 'petrol', transmission: 'manual', displacementCc: 1197, maxPowerKw: 82, maxPowerPs: 111.5, maxTorque: 115, claimedMileage: 20, realWorldMileage: 15 };
const petrolAT: RawPowertrain = { id: 'p-at', fuel: 'petrol', transmission: 'automatic', displacementCc: 1197, maxPowerKw: 82, maxTorque: 115, claimedMileage: 18 };
const diesel: RawPowertrain = { id: 'p-d', fuel: 'diesel', transmission: 'manual', displacementCc: 1498, maxPowerKw: 116, maxTorque: 250, claimedMileage: 24 };
const cng: RawPowertrain = { id: 'p-cng', fuel: 'cng', transmission: 'manual', displacementCc: 1197, maxPowerKw: 76, claimedMileage: 26 };

function build(cars: RawCar[]) {
  const ds = buildDataset({
    brands: rawBrands, cars, upcoming: [], comparisons: [], recommendations: [], sources: [],
    manifest: { datasetName: 'x', schemaVersion: '1', generatedOn: '2026-01-01', importantDisclaimer: '' },
  });
  return { ds, svc: new ComparisonServiceImpl(new StaticCarRepository(ds.cars)) };
}

const multi = rawCar('multi', 'alpha', {
  fuelTypes: ['petrol', 'diesel'], transmissionTypes: ['manual', 'automatic'],
  powertrains: [petrolMT, petrolAT, diesel],
  variants: [
    { id: 'v-base', name: 'Base', fuel: 'petrol', transmission: 'manual', priceExShowroomINR: null, powertrainId: 'p-mt' },
    { id: 'v-top', name: 'Top', fuel: 'diesel', transmission: 'manual', priceExShowroomINR: null, powertrainId: 'p-d' },
    { id: 'v-odd', name: 'Odd', fuel: 'petrol', transmission: 'manual', priceExShowroomINR: null, powertrainId: 'not-a-powertrain' },
  ],
} as Partial<RawCar>);
const single = rawCar('single', 'beta', { fuelTypes: ['petrol'], powertrains: [{ id: 's1', fuel: 'petrol', transmission: 'manual', maxPowerKw: 90, claimedMileage: 21 }] } as Partial<RawCar>);
const twin = rawCar('twin', 'beta', { fuelTypes: ['petrol'], powertrains: [{ id: 't1', fuel: 'petrol', transmission: 'manual', maxPowerKw: 70 }, { id: 't2', fuel: 'petrol', transmission: 'manual', maxPowerKw: 70 }] } as Partial<RawCar>);

describe('powertrain mapping', () => {
  it('maps engine options with labels and a CNG-specific mileage unit', () => {
    const car = mapCar(rawCar('x', 'alpha', { powertrains: [petrolMT, cng] } as Partial<RawCar>), brandMap)!;
    expect(car.powertrains.map(p => p.label)).toEqual(['1.2L Petrol · Manual', '1.2L CNG · Manual']);
    expect(car.powertrains.map(p => p.mileageUnit)).toEqual(['km/l', 'km/kg']);
    expect(car.powertrains[0]).toMatchObject({ maxPowerKw: 82, maxPowerPs: 111.5, maxTorqueNm: 115, claimedMileage: 20, realWorldMileage: 15 });
    expect(car.powertrains[1].maxTorqueNm).toBeNull();
  });

  it('builds labels for EVs and falls back to a supplied name', () => {
    expect(buildPowertrainLabel({ name: null, fuel: 'Electric', transmission: 'Automatic', displacementCc: null, batteryKwh: 45 })).toBe('45 kWh Electric · Automatic');
    expect(buildPowertrainLabel({ name: '1.5 Turbo', fuel: 'Petrol', transmission: 'DCT', displacementCc: 1482, batteryKwh: null })).toBe('1.5 Turbo');
    expect(buildPowertrainLabel({ name: null, fuel: 'Petrol', transmission: 'Manual', displacementCc: 998, batteryKwh: null })).toBe('1.0L Petrol · Manual');
  });

  it('treats zero or negative figures as missing and drops duplicate or id-less entries', () => {
    const car = mapCar(rawCar('x', 'alpha', {
      powertrains: [{ id: 'a', fuel: 'petrol', transmission: 'manual', maxPowerKw: 0, claimedMileage: -4 }, { id: 'a', fuel: 'diesel', transmission: 'manual', maxPowerKw: 99 }, { id: '', fuel: 'petrol', transmission: null }],
    } as Partial<RawCar>), brandMap)!;
    expect(car.powertrains).toHaveLength(1);
    expect(car.powertrains[0]).toMatchObject({ id: 'a', maxPowerKw: null, claimedMileage: null, fuel: 'Petrol' });
  });

  it('links variants to engines and drops links to unknown engines', () => {
    const car = mapCar(multi, brandMap)!;
    expect(car.variants.map(v => v.powertrainId)).toEqual(['p-mt', 'p-d', null]);
  });

  it('ignores the older model-level engine fields, because they do not say which unit or engine they mean', () => {
    const car = mapCar(rawCar('x', 'alpha', { fuelTypes: ['petrol'], specifications: { claimedMileage: 22, engine: { maxPower: 80, maxTorque: 120 } } } as Partial<RawCar>), brandMap)!;
    expect(car.powertrains).toEqual([]);
  });

  it('keeps kW and PS as published, with no bhp field and no conversion', () => {
    const car = mapCar(rawCar('x', 'alpha', { powertrains: [{ id: 'k', fuel: 'petrol', transmission: 'manual', maxPowerKw: 61 }, { id: 'p', fuel: 'petrol', transmission: 'manual', maxPowerPs: 120 }] } as Partial<RawCar>), brandMap)!;
    expect(car.powertrains[0]).toMatchObject({ maxPowerKw: 61, maxPowerPs: null });
    expect(car.powertrains[1]).toMatchObject({ maxPowerKw: null, maxPowerPs: 120 });
    expect(car.powertrains[0]).not.toHaveProperty('maxPowerBhp');
  });

  it('gives boot space and tanks per engine, falling back to the model-level value', () => {
    const car = mapCar(rawCar('bt', 'alpha', {
      specifications: { bootSpaceLitres: 300, fuelTankLitres: 37, bootSpaceMethod: 'VDA' },
      powertrains: [
        { id: 'a', fuel: 'petrol', transmission: 'manual', maxPowerKw: 60 },
        { id: 'b', fuel: 'cng', transmission: 'manual', maxPowerKw: 50, bootSpaceLitres: 200, cngTankWaterLitres: 55 },
      ],
    } as Partial<RawCar>), brandMap)!;
    expect(car.powertrains[0]).toMatchObject({ bootSpaceLitres: 300, fuelTankLitres: 37, cngTankWaterLitres: null });
    expect(car.powertrains[1]).toMatchObject({ bootSpaceLitres: 200, fuelTankLitres: 37, cngTankWaterLitres: 55 });
    expect(car.specs.bootSpaceMethod).toBe('VDA');
  });
});
describe('powertrain helpers', () => {
  const car = mapCar(multi, brandMap)!;

  it('shows ranges across engines and exact values for a chosen engine', () => {
    expect(formatRange(metricRange(car.powertrains, p => p.maxPowerKw), 'kW')).toBe('82–116 kW');
    expect(formatRange(metricRange([car.powertrains[0]], p => p.maxPowerKw), 'kW')).toBe('82 kW');
    expect(formatRange(null, 'kW')).toBe(NOT_AVAILABLE);
  });

  it('claimed efficiency reflects the selection and never mixes litres with kilograms', () => {
    expect(claimedEfficiency(car)?.text).toBe('18–24 km/l');
    expect(claimedEfficiency(car, car.powertrains[2])?.text).toBe('24 km/l');
    const withCng = mapCar(rawCar('c', 'alpha', { powertrains: [petrolMT, cng] } as Partial<RawCar>), brandMap)!;
    expect(claimedEfficiency(withCng)?.text).toBe('20 km/l');
    expect(claimedEfficiency(mapCar(rawCar('d', 'alpha', { powertrains: [cng] } as Partial<RawCar>), brandMap)!)?.text).toBe('26 km/kg');
  });

  it('falls back to the fuel list, and shows range for EVs', () => {
    expect(efficiencyLabel(mapCar(rawCar('e', 'alpha', { fuelTypes: ['petrol', 'cng'] }), brandMap)!)).toBe('Petrol / CNG');
    const ev = mapCar(rawCar('ev', 'beta', { fuelTypes: ['electric'], powertrains: [{ id: 'e1', fuel: 'electric', transmission: 'automatic', batteryKwh: 40, claimedRangeKm: 430 }] } as Partial<RawCar>), brandMap)!;
    expect(efficiencyLabel(ev)).toBe('430 km range');
  });

  it('resolves an explicit engine before the variant engine', () => {
    expect(resolvePowertrain(car, null, car.variants[1])?.id).toBe('p-d');
    expect(resolvePowertrain(car, 'p-at', car.variants[1])?.id).toBe('p-at');
    expect(resolvePowertrain(car, null, car.variants[2])).toBeNull();
  });
});

describe('comparison with several engines', () => {
  const { svc } = build([multi, single, twin]);
  const row = (c: ReturnType<typeof svc.compareCars>, label: string) => c.rows.find(r => r.label === label)!;

  it('shows a range and does not rank it when no engine is chosen', () => {
    const c = svc.compareCars(['alpha-multi', 'beta-single']);
    expect(row(c, 'Max power (kW)').values).toEqual(['82–116 kW', '90 kW']);
    expect(row(c, 'Max power (kW)').bestIndex).toBe(-1);
    expect(c.summary.some(s => s.includes('most power'))).toBe(false);
  });

  it('ranks exact figures once an engine or a variant fixes the choice', () => {
    const viaEngine = svc.compareCars(['alpha-multi', 'beta-single'], {}, { 'alpha-multi': 'p-d' });
    expect(row(viaEngine, 'Max power (kW)').values).toEqual(['116 kW', '90 kW']);
    expect(row(viaEngine, 'Max power (kW)').bestIndex).toBe(0);
    const viaVariant = svc.compareCars(['alpha-multi', 'beta-single'], { 'alpha-multi': 'v-base' });
    expect(viaVariant.entries[0].powertrain?.id).toBe('p-mt');
    expect(row(viaVariant, 'Max power (kW)').bestIndex).toBe(1);
    expect(viaVariant.summary).toContain('Beta Cars SINGLE makes the most power at 90 kW.');
  });

  it('treats engines that agree as exact', () => {
    const c = svc.compareCars(['beta-twin', 'beta-single']);
    expect(row(c, 'Max power (kW)').values).toEqual(['70 kW', '90 kW']);
    expect(row(c, 'Max power (kW)').bestIndex).toBe(1);
  });

  it('marks ranges built from only some engines', () => {
    const c = svc.compareCars(['alpha-multi', 'beta-single']);
    expect(row(c, 'Real-world mileage').values[0]).toBe('~15 km/l (real-world) (some engines)');
  });

  it('keeps CNG mileage in its own row with its own unit', () => {
    const { svc: s2 } = build([rawCar('g', 'alpha', { powertrains: [petrolMT, cng] } as Partial<RawCar>), single]);
    const c = s2.compareCars(['alpha-g', 'beta-single']);
    expect(row(c, 'Claimed mileage').values[0]).toBe('20 km/l (claimed)');
    expect(row(c, 'Claimed mileage (CNG)').values).toEqual(['26 km/kg (claimed)', NOT_AVAILABLE]);
    expect(row(c, 'Claimed mileage (CNG)').bestIndex).toBe(-1);
  });

  it('lists engine options', () => {
    const c = svc.compareCars(['alpha-multi', 'beta-single'], {}, { 'alpha-multi': 'p-at' });
    expect(row(c, 'Engine & gearbox').values).toEqual(['1.2L Petrol · Automatic', 'Petrol · Manual']);
    const open = svc.compareCars(['alpha-multi', 'beta-single']);
    expect(row(open, 'Engine & gearbox').values[0]).toBe('1.2L Petrol · Manual; 1.2L Petrol · Automatic; 1.5L Diesel · Manual');
  });
});

describe('fuel cost with several engines', () => {
  const { svc } = build([multi, single, rawCar('gas', 'alpha', { powertrains: [cng] } as Partial<RawCar>)]);

  it('asks for an engine when several are listed, then uses real-world over claimed mileage', () => {
    const open = svc.compareCars(['alpha-multi', 'beta-single']);
    expect(svc.estimateFuelCost(open.entries, 1500, 100)[0]).toMatchObject({ monthlyCost: null, reason: 'Choose an engine and gearbox' });
    const chosen = svc.compareCars(['alpha-multi', 'beta-single'], {}, { 'alpha-multi': 'p-mt' });
    expect(svc.estimateFuelCost(chosen.entries, 1500, 100)[0]).toMatchObject({ monthlyCost: 10000, basis: 'real-world' });
    expect(svc.estimateFuelCost(chosen.entries, 1050, 100)[1]).toMatchObject({ monthlyCost: 5000, basis: 'claimed' });
  });

  it('declines CNG, because a per-litre price does not apply', () => {
    const c = svc.compareCars(['alpha-gas', 'beta-single']);
    expect(svc.estimateFuelCost(c.entries, 1000, 100)[0]).toMatchObject({ monthlyCost: null });
    expect(svc.estimateFuelCost(c.entries, 1000, 100)[0].reason).toMatch(/CNG/);
  });
});

describe('PowertrainTable', () => {
  const car = mapCar(multi, brandMap)!;

  it('shows only columns that have data and highlights the selected engine', () => {
    render(<PowertrainTable powertrains={car.powertrains} selectedId="p-d" />);
    const table = screen.getByRole('table');
    const headers = within(table).getAllByRole('columnheader').map(h => h.textContent);
    expect(headers).toEqual(['Engine & gearbox', 'Power', 'Torque', 'Claimed mileage', 'Real-world mileage']);
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(within(table).getByRole('row', { name: /1\.5L Diesel/ })).toHaveAttribute('aria-current', 'true');
    expect(within(table).getAllByText(NOT_AVAILABLE).length).toBeGreaterThan(0);
  });

  it('renders nothing when no engine has a verified figure', () => {
    const bare = mapCar(rawCar('bare', 'alpha', { powertrains: [{ id: 'b', fuel: 'petrol', transmission: 'manual' }] } as Partial<RawCar>), brandMap)!;
    const { container } = render(<PowertrainTable powertrains={bare.powertrains} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('capacity and power rows in comparison', () => {
  const vda = rawCar('vda', 'alpha', {
    specifications: { bootSpaceMethod: 'VDA' },
    powertrains: [
      { id: 'v1', fuel: 'petrol', transmission: 'manual', maxPowerKw: 60, bootSpaceLitres: 300, fuelTankLitres: 37 },
      { id: 'v2', fuel: 'cng', transmission: 'manual', maxPowerKw: 50, bootSpaceLitres: 200, cngTankWaterLitres: 55 },
    ],
  } as Partial<RawCar>);
  const iso = rawCar('iso', 'beta', {
    specifications: { bootSpaceMethod: 'ISO V215' },
    powertrains: [{ id: 'i1', fuel: 'petrol', transmission: 'manual', maxPowerPs: 120, bootSpaceLitres: 364 }],
  } as Partial<RawCar>);
  const { svc } = build([vda, iso]);
  const row = (c: ReturnType<typeof svc.compareCars>, label: string) => c.rows.find(r => r.label === label)!;

  it('boot space is a range until an engine is chosen, then exact and ranked', () => {
    const open = svc.compareCars(['alpha-vda', 'beta-iso']);
    expect(row(open, 'Boot space').values).toEqual(['200–300 L', '364 L']);
    expect(row(open, 'Boot space').bestIndex).toBe(-1);
    const cng = svc.compareCars(['alpha-vda', 'beta-iso'], {}, { 'alpha-vda': 'v2' });
    expect(row(cng, 'Boot space').values).toEqual(['200 L', '364 L']);
    expect(row(cng, 'Boot space').bestIndex).toBe(1);
  });

  it('shows the CNG tank as water capacity and the petrol tank separately', () => {
    const cng = svc.compareCars(['alpha-vda', 'beta-iso'], {}, { 'alpha-vda': 'v2' });
    expect(row(cng, 'CNG tank (water capacity)').values).toEqual(['55 L', NOT_AVAILABLE]);
    expect(row(cng, 'Fuel tank').allMissing).toBe(true);
  });

  it('keeps kW and PS in separate rows, so a PS-only car is never converted', () => {
    const c = svc.compareCars(['alpha-vda', 'beta-iso'], {}, { 'alpha-vda': 'v1' });
    expect(row(c, 'Max power (kW)').values).toEqual(['60 kW', NOT_AVAILABLE]);
    expect(row(c, 'Max power (PS)').values).toEqual([NOT_AVAILABLE, '120 PS']);
    expect(row(c, 'Max power (kW)').bestIndex).toBe(-1);
  });

  it('warns when boot space was measured by different methods', () => {
    const c = svc.compareCars(['alpha-vda', 'beta-iso']);
    expect(c.limitations.some(l => l.includes('VDA, ISO V215'))).toBe(true);
    const same = svc.compareCars(['alpha-vda']);
    expect(same.limitations.some(l => l.includes('different methods'))).toBe(false);
  });
});
