import React, { useMemo } from 'react';
import { carRepository } from '@/repositories/CarRepository';
import CarCard from '@/components/car/CarCard';

interface SimilarCarsRowProps {
  carId: string;
  limit?: number;
}

/** Cars in the same body category with matching segment, seating and fuel options. */
const SimilarCarsRow: React.FC<SimilarCarsRowProps> = ({ carId, limit = 4 }) => {
  const cars = useMemo(() => carRepository.getSimilarCars(carId, limit), [carId, limit]);
  if (cars.length === 0) return null;

  return (
    <section aria-labelledby="similar-cars-heading" className="mt-12">
      <h2 id="similar-cars-heading" className="mb-1 text-xl font-bold text-text-primary">Similar cars</h2>
      <p className="mb-4 text-sm text-text-secondary">Same body type, matched on segment, seating and fuel options.</p>
      <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 scrollbar-hide sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {cars.map(car => (
          <div key={car.id} className="w-64 shrink-0 snap-start sm:w-auto">
            <CarCard car={car} />
          </div>
        ))}
      </div>
    </section>
  );
};

export default SimilarCarsRow;
