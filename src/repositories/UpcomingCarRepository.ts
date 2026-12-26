import type { UpcomingCar } from '@/types';
import { dataset } from './dataset';

/** Upcoming launches are kept separate from the on-sale catalogue. */
export interface IUpcomingCarRepository {
  getAllUpcomingCars(): UpcomingCar[];
  getUpcomingCarsByBrand(brandId: string): UpcomingCar[];
}

class StaticUpcomingCarRepository implements IUpcomingCarRepository {
  constructor(private readonly cars: UpcomingCar[]) {}

  getAllUpcomingCars(): UpcomingCar[] {
    return this.cars;
  }

  getUpcomingCarsByBrand(brandId: string): UpcomingCar[] {
    return this.cars.filter(c => c.brandId === brandId);
  }
}

export const upcomingCarRepository: IUpcomingCarRepository = new StaticUpcomingCarRepository(dataset.upcomingCars);
