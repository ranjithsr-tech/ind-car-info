import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Check } from 'lucide-react';
import type { Car } from '@/types';
import { carRepository } from '@/repositories/CarRepository';
import { getMinPrice, getMaxPrice } from '@/utils/carHelpers';
import { formatPriceRange } from '@/utils/format';
import CarImage from '@/components/car/CarImage';

interface CarSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (carId: string) => void;
  excludeIds?: string[];
}

export function CarSelectorModal({
  isOpen,
  onClose,
  onSelect,
  excludeIds = [],
}: CarSelectorModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Car[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const search = useCallback((q: string) => {
    const all = q.trim()
      ? carRepository.searchCars(q)
      : carRepository.getAllCars();
    setResults(all);
  }, []);

  // Seed results when modal opens; focus input.
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      search('');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen, search]);

  // Re-run search on query change.
  useEffect(() => {
    search(query);
  }, [query, search]);

  // Close on Escape.
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  // Prevent body scroll while open.
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Panel */}
          <motion.div
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label="Select a car for comparison"
            initial={{ opacity: 0, scale: 0.95, y: -16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -16 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            className="fixed inset-x-4 top-[10vh] z-50 mx-auto max-w-xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[80vh] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-gray-100 shrink-0">
              <h2 className="text-base font-semibold text-gray-900">Select a car to compare</h2>
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search input */}
            <div className="px-4 py-3 border-b border-gray-100 shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search brand or model…"
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-gray-400"
                />
              </div>
            </div>

            {/* Car list */}
            <div className="overflow-y-auto flex-1 py-1">
              {results.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                  <Search className="w-8 h-8 mb-2 opacity-50" />
                  <p className="text-sm">No cars found for "{query}"</p>
                </div>
              ) : (
                <ul role="listbox">
                  {results.map((car) => {
                    const isExcluded = excludeIds.includes(car.id);
                    const minPrice = getMinPrice(car);
                    const maxPrice = getMaxPrice(car);

                    return (
                      <li key={car.id} role="option" aria-selected={isExcluded}>
                        <button
                          onClick={() => {
                            if (!isExcluded) {
                              onSelect(car.id);
                              onClose();
                            }
                          }}
                          disabled={isExcluded}
                          className={[
                            'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors',
                            isExcluded
                              ? 'opacity-40 cursor-not-allowed bg-gray-50'
                              : 'hover:bg-blue-50 cursor-pointer',
                          ].join(' ')}
                        >
                          {/* Car image */}
                          <CarImage src={car.imageUrls[0] ?? null} bodyType={car.bodyType} alt="" className="h-10 w-14 shrink-0 rounded-md" compact />

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 truncate">
                              {car.brandName} {car.model}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-gray-500 bg-gray-100 rounded px-1.5 py-0.5">
                                {car.segmentLabel}
                              </span>
                              <span className="text-xs text-gray-500">
                                {formatPriceRange(minPrice, maxPrice)}
                              </span>
                            </div>
                          </div>

                          {/* Already-added indicator */}
                          {isExcluded && (
                            <span className="shrink-0 flex items-center gap-1 text-xs text-green-600 font-medium">
                              <Check className="w-3.5 h-3.5" />
                              Added
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
