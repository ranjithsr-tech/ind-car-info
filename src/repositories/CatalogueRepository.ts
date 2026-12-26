import type { ComparisonTemplate, DataSource, DatasetInfo, RecommendationCollection } from '@/types';
import { dataset } from './dataset';

/** Comparison templates, recommendation collections, sources and dataset metadata. */
export interface ICatalogueRepository {
  getComparisonTemplates(): ComparisonTemplate[];
  getRecommendationCollections(): RecommendationCollection[];
  getRecommendationCollection(id: string): RecommendationCollection | undefined;
  getSources(): DataSource[];
  getDatasetInfo(): DatasetInfo;
  /** Decorative hero images. */
  getHeroImages(): string[];
}

export const catalogueRepository: ICatalogueRepository = {
  getComparisonTemplates: () => dataset.comparisons,
  getRecommendationCollections: () => dataset.recommendations,
  getRecommendationCollection: id => dataset.recommendations.find(r => r.id === id),
  getSources: () => dataset.sources,
  getDatasetInfo: () => dataset.info,
  getHeroImages: () => dataset.heroImages,
};
