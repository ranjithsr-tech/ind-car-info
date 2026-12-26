import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, GitCompare, Fuel, Users, Settings2 } from 'lucide-react';
import type { Car } from '@/types';
import { formatPriceRange } from '@/utils/format';
import { getMinPrice, getMaxPrice, getCarUrl, gearboxLabel, efficiencyLabel } from '@/utils/carHelpers';
import { useFavourites } from '@/hooks/useFavourites';
import { useCompareSelection } from '@/hooks/useCompareSelection';
import CarImage from '@/components/car/CarImage';
import FuelBadge from '@/components/car/FuelBadge';


const Spec: React.FC<{ icon: React.ReactNode; value: string | null; label: string }> = ({ icon, value, label }) => (
  <div className="flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center" title={label}>
    <span className="text-gray-400" aria-hidden="true">{icon}</span>
    <span className="sr-only">{label}: </span>
    <span className={`w-full truncate text-xs font-medium ${value ? 'text-gray-700' : 'italic text-gray-400'}`}>
      {value ?? 'N/A'}
    </span>
  </div>
);

export interface CarCardProps {
  car: Car;
  /** Optional extra content under the card body, e.g. recommendation reasons. */
  footer?: React.ReactNode;
}

const CarCard: React.FC<CarCardProps> = ({ car, footer }) => {
  const { isFavourite, toggle } = useFavourites();
  const { isInCompare, toggleCompare, canAdd } = useCompareSelection();
  const href = getCarUrl(car);
  const fav = isFavourite(car.id);
  const inCompare = isInCompare(car.id);
  const compareDisabled = !inCompare && !canAdd;
  const price = formatPriceRange(getMinPrice(car), getMaxPrice(car));
  const priceVerified = getMinPrice(car) !== null;
  const name = `${car.brandName} ${car.model}`;

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.18 }}
      className="group flex h-full flex-col overflow-hidden rounded-card border border-border bg-white shadow-card transition-shadow hover:shadow-card-hover"
    >
      <Link to={href} className="flex flex-1 flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label={`View ${name}`}>
        <div className="relative w-full" style={{ aspectRatio: '16 / 9' }}>
          <CarImage src={car.imageUrls[0] ?? null} bodyType={car.bodyType} alt={name} className="absolute inset-0 h-full w-full" />
          <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
            {car.fuelTypes.slice(0, 2).map(ft => <FuelBadge key={ft} fuelType={ft} size="sm" />)}
            {car.fuelTypes.length > 2 && (
              <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-xs font-medium text-gray-600">+{car.fuelTypes.length - 2}</span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-2 p-3">
          <div>
            <p className="text-xs font-medium text-text-muted">{car.brandName} · {car.segmentLabel}</p>
            <h3 className="line-clamp-1 text-base font-bold leading-tight text-text-primary">{car.model}</h3>
          </div>
          <p className={`text-sm font-semibold ${priceVerified ? 'text-text-primary' : 'text-text-muted'}`}>
            {price}
            {priceVerified && <span className="ml-1 text-2xs font-normal text-text-muted">ex-showroom</span>}
          </p>
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-gray-100 pt-2">
            <Spec icon={<Users className="h-3.5 w-3.5" />} label="Seating" value={car.seatingCapacity !== null ? `${car.seatingCapacity} seats` : null} />
            <Spec icon={<Settings2 className="h-3.5 w-3.5" />} label="Transmission" value={gearboxLabel(car)} />
            <Spec icon={<Fuel className="h-3.5 w-3.5" />} label="Fuel / efficiency" value={efficiencyLabel(car)} />
          </div>
          {footer}
        </div>
      </Link>

      <div className="flex items-center gap-2 border-t border-gray-100 px-3 py-2">
        <button
          type="button"
          onClick={() => toggleCompare(car.id)}
          disabled={compareDisabled}
          aria-pressed={inCompare}
          title={compareDisabled ? 'You can compare up to 4 cars' : undefined}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            inCompare ? 'border-accent bg-accent-light text-accent' : 'border-border text-text-secondary hover:border-accent hover:text-accent'
          }`}
        >
          <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
          {inCompare ? 'Added to compare' : 'Compare'}
        </button>
        <button
          type="button"
          onClick={() => toggle(car.id)}
          aria-pressed={fav}
          aria-label={fav ? `Remove ${name} from saved cars` : `Save ${name}`}
          className={`rounded-lg border p-1.5 transition-colors ${
            fav ? 'border-accent bg-accent-light text-accent' : 'border-border text-gray-400 hover:text-accent'
          }`}
        >
          <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>
    </motion.article>
  );
};

export default CarCard;
