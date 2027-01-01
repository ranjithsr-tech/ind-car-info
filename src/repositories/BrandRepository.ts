import type { Brand } from '@/types';
import { SHOW_BRANDS_WITHOUT_MODELS } from '@/constants';
import { dataset } from './dataset';

export interface IBrandRepository {
  getAllBrands(): Brand[];
  getBrandById(id: string): Brand | undefined;
  getBrandBySlug(slug: string): Brand | undefined;
  /** Number of catalogue models per brand id. */
  getModelCounts(): Map<string, number>;
}

class StaticBrandRepository implements IBrandRepository {
  private readonly counts: Map<string, number>;

  private readonly brands: Brand[];
  constructor(allBrands: Brand[], carBrandIds: string[]) {
    this.counts = new Map();
    for (const id of carBrandIds) this.counts.set(id, (this.counts.get(id) ?? 0) + 1);
    this.brands = SHOW_BRANDS_WITHOUT_MODELS
      ? allBrands
      : allBrands.filter(b => (this.counts.get(b.id) ?? 0) > 0);
  }

  getAllBrands(): Brand[] {
    return this.brands;
  }

  getBrandById(id: string): Brand | undefined {
    return this.brands.find(b => b.id === id);
  }

  getBrandBySlug(slug: string): Brand | undefined {
    return this.brands.find(b => b.slug === slug);
  }

  getModelCounts(): Map<string, number> {
    return this.counts;
  }
}

export const brandRepository: IBrandRepository = new StaticBrandRepository(
  dataset.brands,
  dataset.cars.map(c => c.brandId),
);
