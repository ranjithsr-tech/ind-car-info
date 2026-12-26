import { useCallback } from 'react';
import { LOCALSTORAGE_KEYS, MAX_COMPARE_CARS } from '@/constants';
import { carRepository } from '@/repositories/CarRepository';
import { createIdStore, useIdStore } from './persistentIdStore';

export const compareStore = createIdStore(
  LOCALSTORAGE_KEYS.COMPARE_SELECTION,
  id => carRepository.getCarById(id) !== undefined,
  MAX_COMPARE_CARS,
);

export function useCompareSelection() {
  const compareIds = useIdStore(compareStore);

  const addToCompare = useCallback((carId: string) => {
    const cur = compareStore.get();
    if (cur.includes(carId) || cur.length >= MAX_COMPARE_CARS) return;
    compareStore.set([...cur, carId]);
  }, []);

  const removeFromCompare = useCallback((carId: string) => {
    compareStore.set(compareStore.get().filter(id => id !== carId));
  }, []);

  const toggleCompare = useCallback((carId: string) => {
    const cur = compareStore.get();
    if (cur.includes(carId)) compareStore.set(cur.filter(id => id !== carId));
    else if (cur.length < MAX_COMPARE_CARS) compareStore.set([...cur, carId]);
  }, []);

  /** Replace the whole selection (e.g. from a shared URL). Invalid ids are dropped. */
  const setCompare = useCallback((ids: string[]) => {
    compareStore.set([...new Set(ids)].filter(id => carRepository.getCarById(id)));
  }, []);

  const clearCompare = useCallback(() => compareStore.set([]), []);
  const isInCompare = useCallback((carId: string) => compareIds.includes(carId), [compareIds]);

  return {
    compareIds,
    addToCompare,
    removeFromCompare,
    toggleCompare,
    setCompare,
    clearCompare,
    isInCompare,
    canAdd: compareIds.length < MAX_COMPARE_CARS,
  };
}
