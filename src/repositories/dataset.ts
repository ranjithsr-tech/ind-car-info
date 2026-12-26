/**
 * Static JSON data source (Version 1).
 *
 * The only module that imports JSON files. To move to a REST API, replace this
 * module (or the repositories) with an adapter returning the same domain types.
 */
import brandsJson from '@/data/brands.json';
import carsJson from '@/data/cars.json';
import comparisonsJson from '@/data/comparisons.json';
import recommendationsJson from '@/data/recommendations.json';
import sourcesJson from '@/data/source-registry.json';
import manifestJson from '@/data/manifest.json';
import upcomingJson from '@/data/upcoming-cars.json';
import type { RawBrand, RawCar, RawComparison, RawRecommendation, RawSource, RawUpcomingCar } from '@/types/raw';
import type { Brand, Car, ComparisonTemplate, DataSource, DatasetInfo, RecommendationCollection, UpcomingCar } from '@/types';
import { mapBrand, mapCar, mapComparison, mapRecommendation, mapSource, mapUpcomingCar } from './mappers';

export interface Dataset {
  brands: Brand[];
  cars: Car[];
  upcomingCars: UpcomingCar[];
  comparisons: ComparisonTemplate[];
  recommendations: RecommendationCollection[];
  sources: DataSource[];
  info: DatasetInfo;
  /** Raw records rejected by the mappers (unknown brand or body type). */
  rejectedCarIds: string[];
}

export function buildDataset(raw: {
  brands: RawBrand[];
  cars: RawCar[];
  upcoming: RawUpcomingCar[];
  comparisons: RawComparison[];
  recommendations: RawRecommendation[];
  sources: RawSource[];
  manifest: { datasetName: string; schemaVersion: string; generatedOn: string; importantDisclaimer: string };
}): Dataset {
  const brands = raw.brands.map(mapBrand);
  const brandMap = new Map(brands.map(b => [b.id, b]));

  const cars: Car[] = [];
  const rejectedCarIds: string[] = [];
  for (const rc of raw.cars) {
    const car = mapCar(rc, brandMap);
    if (car) cars.push(car);
    else rejectedCarIds.push(rc.id);
  }
  const carIds = new Set(cars.map(c => c.id));
  const onlyKnown = (ids: string[]) => ids.filter(id => carIds.has(id));

  return {
    brands,
    cars,
    rejectedCarIds,
    upcomingCars: raw.upcoming
      .map(u => mapUpcomingCar(u, brandMap))
      .filter((u): u is UpcomingCar => u !== null),
    comparisons: raw.comparisons
      .map(mapComparison)
      .map(c => ({ ...c, carIds: onlyKnown(c.carIds) }))
      .filter(c => c.carIds.length >= 2),
    recommendations: raw.recommendations
      .map(mapRecommendation)
      .map(r => ({ ...r, carIds: onlyKnown(r.carIds) })),
    sources: raw.sources.map(mapSource),
    info: {
      name: raw.manifest.datasetName,
      schemaVersion: raw.manifest.schemaVersion,
      generatedOn: raw.manifest.generatedOn,
      disclaimer: raw.manifest.importantDisclaimer,
    },
  };
}

export const dataset: Dataset = buildDataset({
  brands: brandsJson as RawBrand[],
  cars: carsJson as unknown as RawCar[],
  upcoming: upcomingJson as unknown as RawUpcomingCar[],
  comparisons: comparisonsJson as RawComparison[],
  recommendations: recommendationsJson as RawRecommendation[],
  sources: sourcesJson as RawSource[],
  manifest: manifestJson,
});
