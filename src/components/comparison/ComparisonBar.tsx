import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, GitCompare, Trash2 } from 'lucide-react';
import { useCompareSelection } from '@/hooks/useCompareSelection';
import { carRepository } from '@/repositories/CarRepository';
import { MAX_COMPARE_CARS, MIN_COMPARE_CARS } from '@/constants';
import { getCompareUrl, getFullModelName } from '@/utils/carHelpers';

/** Sticky tray of cars picked for comparison. Hidden on the compare page itself. */
export function ComparisonBar() {
  const { compareIds, removeFromCompare, clearCompare } = useCompareSelection();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const cars = carRepository.getCarsByIds(compareIds);
  const visible = cars.length > 0 && !pathname.startsWith('/compare');
  const ready = cars.length >= MIN_COMPARE_CARS;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 shadow-[0_-4px_24px_rgba(0,0,0,0.08)] backdrop-blur"
          role="region"
          aria-label="Compare tray"
        >
          <div className="mx-auto flex max-w-container items-center gap-3 px-4 py-2.5 sm:px-6">
            <span className="hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-text-primary md:flex">
              <GitCompare className="h-4 w-4 text-accent" aria-hidden="true" />
              Compare ({cars.length}/{MAX_COMPARE_CARS})
            </span>

            <ul className="flex min-w-0 flex-1 gap-2 overflow-x-auto scrollbar-hide">
              {cars.map(car => (
                <li key={car.id} className="flex max-w-[11rem] shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface-muted py-1 pl-2.5 pr-1">
                  <span className="truncate text-xs font-medium text-text-primary">{getFullModelName(car)}</span>
                  <button
                    type="button"
                    onClick={() => removeFromCompare(car.id)}
                    aria-label={`Remove ${getFullModelName(car)} from comparison`}
                    className="shrink-0 rounded p-0.5 text-gray-400 hover:text-accent"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
              {!ready && (
                <li className="hidden shrink-0 items-center rounded-lg border border-dashed border-gray-300 px-3 py-1 text-xs text-text-muted sm:flex">
                  Add {MIN_COMPARE_CARS - cars.length} more to compare
                </li>
              )}
            </ul>

            <button
              type="button"
              onClick={() => navigate(getCompareUrl(compareIds))}
              disabled={!ready}
              className="flex shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <GitCompare className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Compare now</span>
              <span className="sm:hidden">Compare</span>
            </button>
            <button
              type="button"
              onClick={clearCompare}
              aria-label="Clear comparison"
              className="shrink-0 rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-accent"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
