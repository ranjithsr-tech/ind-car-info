import type { RawBrand, RawCar } from '@/types/raw';
import type { Car } from '@/types';
import { buildDataset } from '@/repositories/dataset';
import { StaticCarRepository } from '@/repositories/CarRepository';
import type { ICatalogueRepository } from '@/repositories/CatalogueRepository';

export const rawBrands: RawBrand[] = [
  { id: 'alpha', name: 'Alpha Motors', segment: 'mass-market', officialWebsite: 'https://alpha.example', market: 'India', status: 'verify-current-lineup' },
  { id: 'beta', name: 'Beta Cars', segment: 'luxury', officialWebsite: 'http://insecure.example', market: 'India', status: 'verified' },
];

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

/** A raw car record in dataset shape with everything unverified unless overridden. */
export function rawCar(id: string, brandId: string, o: DeepPartial<RawCar> & { price?: Partial<RawCar['price']> } = {}): RawCar {
  const base: RawCar = {
    id: `${brandId}-${id}`,
    brandId,
    name: id.toUpperCase(),
    modelYear: null,
    marketStatus: 'verify-current-sale-status',
    bodyType: 'hatchback',
    seatingCapacity: 5,
    fuelTypes: ['petrol'],
    transmissionTypes: ['manual'],
    price: { currency: 'INR', exShowroomMin: null, exShowroomMax: null, priceLastVerified: null, cityDependent: true },
    specifications: {
      engine: { displacementCc: null, configuration: null, maxPower: null, maxTorque: null },
      dimensionsMm: { length: null, width: null, height: null, wheelbase: null, groundClearance: null },
      bootSpaceLitres: null, fuelTankLitres: null, claimedMileage: null, realWorldMileage: null,
      battery: { capacityKwh: null, claimedRangeKm: null, charging: { ac: null, dc: null } },
    },
    variants: [{ id: `${id}-pending`, name: null, fuel: null, transmission: null, priceExShowroomINR: null, dataStatus: 'populate-from-current-official-brochure' }],
    images: { exteriorImageUrl: null, interiorImageUrl: null, galleryImageUrls: [], officialModelPageUrl: null },
    editorial: { pros: [], cons: [], familySuitability: { score: null, reasons: [] }, bestFor: [] },
    dataQuality: { status: 'catalog-seed-only', verifiedFields: ['brand'], unverifiedFields: ['price'], lastChecked: '2026-12-25' },
  };
  return {
    ...base,
    ...o,
    price: { ...base.price, ...o.price },
    specifications: {
      ...base.specifications,
      ...o.specifications,
      engine: { ...base.specifications.engine, ...o.specifications?.engine },
      dimensionsMm: { ...base.specifications.dimensionsMm, ...o.specifications?.dimensionsMm },
      battery: { ...base.specifications.battery, ...(o.specifications?.battery as RawCar['specifications']['battery']) },
    },
    images: { ...base.images, ...(o.images as RawCar['images']) },
    editorial: { ...base.editorial, ...(o.editorial as RawCar['editorial']) },
    variants: (o.variants as RawCar['variants']) ?? base.variants,
  } as RawCar;
}

export const rawCars: RawCar[] = [
  rawCar('city', 'alpha', {
    price: { exShowroomMin: 600000, exShowroomMax: 900000, priceLastVerified: '2026-12-01' },
    powertrains: [{ id: 'city-p', fuel: 'petrol', transmission: 'manual', maxPowerKw: 80, claimedMileage: 22, bootSpaceLitres: 300 }],
    transmissionTypes: ['manual', 'amt'],
    fuelTypes: ['petrol', 'cng'],
  }),
  rawCar('cruiser', 'alpha', {
    bodyType: 'midsize-suv', seatingCapacity: 7,
    price: { exShowroomMin: 1500000, exShowroomMax: 2200000 },
    powertrains: [{ id: 'cruiser-d', fuel: 'diesel', transmission: 'automatic', maxPowerKw: 150, claimedMileage: 15, bootSpaceLitres: 450 }],
    fuelTypes: ['diesel'], transmissionTypes: ['automatic'],
    variants: [
      { id: 'cruiser-base', name: 'Base', fuel: 'diesel', transmission: 'automatic', priceExShowroomINR: 1500000 },
      { id: 'cruiser-top', name: 'Top', fuel: 'diesel', transmission: 'automatic', priceExShowroomINR: 2200000 },
    ],
  }),
  rawCar('volt', 'beta', {
    bodyType: 'electric-suv', fuelTypes: ['electric'], transmissionTypes: ['automatic'],
    powertrains: [{ id: 'volt-e', fuel: 'electric', transmission: 'automatic', batteryKwh: 40, claimedRangeKm: 450, charging: { ac: '7.2 kW', dc: '50 kW' } }],
  }),
  rawCar('ghost', 'unknown-brand'),
  rawCar('odd', 'alpha', { bodyType: 'hovercraft' }),
];

export function buildFixture() {
  const ds = buildDataset({
    brands: rawBrands,
    cars: rawCars,
    upcoming: [],
    comparisons: [{ id: 'c1', title: 'City vs Cruiser', carIds: ['alpha-city', 'alpha-cruiser', 'missing-car'], comparisonDimensions: ['price'], winnerByUseCase: {} }],
    recommendations: [
      { id: 'budget-family-under-8l', title: 'Budget family under 8L', budgetMaxINR: 800000, recommendedCarIds: ['alpha-city', 'nope'], criteria: ['purchasePrice', 'rearSeatSpace'], note: 'Rank later.' },
      { id: 'electric-city', title: 'EV city', recommendedCarIds: ['beta-volt'], criteria: ['range'] },
    ],
    sources: [],
    manifest: { datasetName: 'Fixture', schemaVersion: '1.0.0', generatedOn: '2026-12-25', importantDisclaimer: 'Test' },
  });
  const repo = new StaticCarRepository(ds.cars);
  const catalogue: ICatalogueRepository = {
    getComparisonTemplates: () => ds.comparisons,
    getRecommendationCollections: () => ds.recommendations,
    getRecommendationCollection: id => ds.recommendations.find(r => r.id === id),
    getSources: () => ds.sources,
    getDatasetInfo: () => ds.info,
    getHeroImages: () => ds.heroImages,
  };
  const car = (id: string): Car => repo.getCarById(id)!;
  return { ds, repo, catalogue, car };
}
