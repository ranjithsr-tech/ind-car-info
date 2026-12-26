import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, GitCompare, Trash2 } from 'lucide-react';
import { carRepository } from '@/repositories/CarRepository';
import { useFavourites } from '@/hooks/useFavourites';
import { useCompareSelection } from '@/hooks/useCompareSelection';
import { usePageMeta } from '@/hooks/usePageMeta';
import { MAX_COMPARE_CARS, ROUTES } from '@/constants';
import { getCompareUrl } from '@/utils/carHelpers';
import CarCard from '@/components/car/CarCard';
import EmptyState from '@/components/common/EmptyState';

const FavouritesPage: React.FC = () => {
  usePageMeta('Saved cars', 'Cars you have saved for later. Stored on this device only.');
  const { favouriteIds, clear } = useFavourites();
  const { setCompare } = useCompareSelection();
  const navigate = useNavigate();
  const cars = useMemo(() => carRepository.getCarsByIds(favouriteIds), [favouriteIds]);

  const compareSaved = () => {
    const ids = cars.slice(0, MAX_COMPARE_CARS).map(c => c.id);
    setCompare(ids);
    navigate(getCompareUrl(ids));
  };

  return (
    <div className="py-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Heart className="h-6 w-6 fill-accent text-accent" aria-hidden="true" />Saved cars
            {cars.length > 0 && <span className="rounded-full bg-surface-dark px-2.5 py-0.5 text-sm font-medium text-text-secondary">{cars.length}</span>}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">Saved on this device only.</p>
        </div>
        {cars.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {cars.length >= 2 && (
              <button type="button" onClick={compareSaved} className="flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover">
                <GitCompare className="h-4 w-4" aria-hidden="true" />
                {cars.length > MAX_COMPARE_CARS ? `Compare first ${MAX_COMPARE_CARS}` : 'Compare saved cars'}
              </button>
            )}
            <button type="button" onClick={clear} className="flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-2 text-sm text-text-secondary hover:text-accent">
              <Trash2 className="h-4 w-4" aria-hidden="true" />Clear all
            </button>
          </div>
        )}
      </div>

      {cars.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {cars.map(car => (
              <motion.div key={car.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}>
                <CarCard car={car} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <EmptyState
          title="No saved cars yet"
          description="Tap the heart on any car to keep it here."
          icon={<Heart className="h-8 w-8" />}
          action={{ label: 'Browse cars', onClick: () => navigate(ROUTES.CARS) }}
        />
      )}
    </div>
  );
};

export default FavouritesPage;
