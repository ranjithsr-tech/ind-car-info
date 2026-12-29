import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Share2, Trash2, X, GitCompare, Check } from 'lucide-react';
import { carRepository } from '@/repositories/CarRepository';
import { catalogueRepository } from '@/repositories/CatalogueRepository';
import { comparisonService } from '@/services/ComparisonService';
import { useCompareSelection } from '@/hooks/useCompareSelection';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ComparisonTable } from '@/components/comparison/ComparisonTable';
import { ComparisonSummary } from '@/components/comparison/ComparisonSummary';
import { CarSelectorModal } from '@/components/comparison/CarSelectorModal';
import DataNotice from '@/components/common/DataNotice';
import { absoluteAppUrl, getCompareUrl, getFullModelName } from '@/utils/carHelpers';
import { formatPrice } from '@/utils/format';
import { MAX_COMPARE_CARS, MIN_COMPARE_CARS } from '@/constants';
import type { ComparisonEntry } from '@/services/ComparisonService';

const FuelCostEstimator: React.FC<{ entries: ComparisonEntry[] }> = ({ entries }) => {
  const [km, setKm] = useState(1000);
  const [price, setPrice] = useState('');
  const pricePerLitre = Number(price);
  const estimates = comparisonService.estimateFuelCost(entries, km, pricePerLitre);
  const anyMileage = entries.some(e => e.car.powertrains.some(p => p.claimedMileage !== null || p.realWorldMileage !== null));

  return (
    <section aria-labelledby="fuel-cost-heading" className="rounded-card border border-border bg-white p-5 shadow-card">
      <h2 id="fuel-cost-heading" className="text-lg font-bold text-text-primary">Fuel cost estimate</h2>
      {!anyMileage ? (
        <p className="mt-2 text-sm text-text-secondary">
          Not enough data yet: none of the selected cars has a verified mileage figure, so running costs can't be compared.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-text-secondary">Enter your monthly distance and local fuel price. Uses real-world mileage where available, otherwise claimed mileage.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <label className="text-sm">
              <span className="mb-1 block text-xs font-medium text-text-muted">Km per month</span>
              <input type="number" min={0} value={km} onChange={e => setKm(Number(e.target.value))} className="w-32 rounded-lg border border-border px-3 py-2" />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-xs font-medium text-text-muted">Fuel price (₹/litre)</span>
              <input type="number" min={0} step="0.01" value={price} placeholder="e.g. 100" onChange={e => setPrice(e.target.value)} className="w-32 rounded-lg border border-border px-3 py-2" />
            </label>
          </div>
          {pricePerLitre > 0 && (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {estimates.map(est => {
                const car = entries.find(e => e.car.id === est.carId)!.car;
                return (
                  <li key={est.carId} className="rounded-lg bg-surface-muted p-3 text-sm">
                    <p className="font-semibold">{getFullModelName(car)}</p>
                    {est.monthlyCost !== null
                      ? <p>{formatPrice(est.monthlyCost)} / month <span className="text-xs text-text-muted">({est.basis} mileage)</span></p>
                      : <p className="italic text-text-muted">{est.reason ?? 'Mileage not available'}</p>}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
};

const ComparePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { compareIds, addToCompare, removeFromCompare, clearCompare, setCompare, canAdd } = useCompareSelection();
  const [variantMap, setVariantMap] = useState<Record<string, string | undefined>>({});
  const [powertrainMap, setPowertrainMap] = useState<Record<string, string | undefined>>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [showEmptyRows, setShowEmptyRows] = useState(false);
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle');
  const hydrated = useRef(false);

  // A shared ?cars= link wins over stored selection on first load.
  useEffect(() => {
    const param = searchParams.get('cars');
    if (param) setCompare(param.split(',').filter(Boolean).slice(0, MAX_COMPARE_CARS));
    hydrated.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the URL shareable.
  useEffect(() => {
    if (!hydrated.current) return;
    const current = searchParams.get('cars') ?? '';
    const next = compareIds.join(',');
    if (current !== next) setSearchParams(next ? { cars: next } : {}, { replace: true });
  }, [compareIds, searchParams, setSearchParams]);

  const cars = useMemo(() => carRepository.getCarsByIds(compareIds), [compareIds]);
  const comparison = useMemo(
    () => (cars.length >= MIN_COMPARE_CARS ? comparisonService.compareCars(compareIds, variantMap, powertrainMap) : null),
    [cars.length, compareIds, variantMap, powertrainMap],
  );

  usePageMeta(
    cars.length >= 2 ? `${cars.map(getFullModelName).join(' vs ')}` : 'Compare cars',
    'Compare up to four cars side by side on price, specifications, safety and features using verified data.',
  );

  // Picking a variant lets its own engine apply, so any separate engine pick is cleared.
  const handleChangeVariant = useCallback((carId: string, variantId: string | undefined) => {
    setVariantMap(prev => ({ ...prev, [carId]: variantId }));
    setPowertrainMap(prev => ({ ...prev, [carId]: undefined }));
  }, []);

  // A variant tied to a different engine would contradict the pick, so it is cleared.
  const handleChangePowertrain = useCallback((carId: string, powertrainId: string | undefined) => {
    setPowertrainMap(prev => ({ ...prev, [carId]: powertrainId }));
    setVariantMap(prev => {
      const car = carRepository.getCarById(carId);
      const current = car?.variants.find(v => v.id === prev[carId]);
      return current?.powertrainId && current.powertrainId !== powertrainId ? { ...prev, [carId]: undefined } : prev;
    });
  }, []);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(absoluteAppUrl(getCompareUrl(compareIds)));
      setCopied('ok');
    } catch {
      setCopied('fail');
    }
    setTimeout(() => setCopied('idle'), 2500);
  };

  const templates = catalogueRepository.getComparisonTemplates();

  return (
    <div className="py-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary sm:text-3xl">Compare cars</h1>
          <p className="mt-1 text-sm text-text-secondary">Pick {MIN_COMPARE_CARS}–{MAX_COMPARE_CARS} cars. Missing data is shown as “Not Available”, never guessed.</p>
        </div>
        <div className="flex gap-2">
          {cars.length >= 2 && (
            <button type="button" onClick={handleShare} className="flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-2 text-sm font-medium hover:border-accent" aria-live="polite">
              {copied === 'ok' ? <Check className="h-4 w-4 text-success" /> : <Share2 className="h-4 w-4" />}
              {copied === 'ok' ? 'Link copied' : copied === 'fail' ? 'Copy failed' : 'Share'}
            </button>
          )}
          {cars.length > 0 && (
            <button type="button" onClick={clearCompare} className="flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-2 text-sm font-medium text-text-secondary hover:text-accent">
              <Trash2 className="h-4 w-4" />Clear
            </button>
          )}
        </div>
      </div>

      {/* Selection strip */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {cars.map(car => (
          <span key={car.id} className="flex items-center gap-1.5 rounded-full border border-border bg-white py-1.5 pl-3 pr-1.5 text-sm font-medium shadow-sm">
            {getFullModelName(car)}
            <button type="button" onClick={() => removeFromCompare(car.id)} aria-label={`Remove ${getFullModelName(car)}`} className="rounded-full p-0.5 text-gray-400 hover:bg-gray-100 hover:text-accent">
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
        {canAdd && (
          <button type="button" onClick={() => setModalOpen(true)} className="flex items-center gap-1.5 rounded-full border-2 border-dashed border-gray-300 px-3 py-1.5 text-sm font-medium text-text-secondary hover:border-accent hover:text-accent">
            <Plus className="h-4 w-4" />Add a car
          </button>
        )}
      </div>

      {comparison ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={onlyDifferences} onChange={e => setOnlyDifferences(e.target.checked)} className="h-4 w-4 accent-accent" />
              Show only differences
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={showEmptyRows} onChange={e => setShowEmptyRows(e.target.checked)} className="h-4 w-4 accent-accent" />
              Show rows with no data ({comparison.rows.filter(r => r.allMissing).length})
            </label>
          </div>

          <ComparisonTable
            comparison={comparison}
            onRemoveCar={removeFromCompare}
            onChangeVariant={handleChangeVariant}
            onChangePowertrain={handleChangePowertrain}
            onlyDifferences={onlyDifferences}
            hideEmptyRows={!showEmptyRows}
          />

          {comparison.limitations.map(l => <DataNotice key={l} tone="info">{l}</DataNotice>)}
          <ComparisonSummary summary={comparison.summary} />
          <FuelCostEstimator entries={comparison.entries} />
        </div>
      ) : (
        <div className="rounded-card border-2 border-dashed border-border bg-surface-muted px-6 py-12 text-center">
          <GitCompare className="mx-auto h-10 w-10 text-gray-300" aria-hidden="true" />
          <p className="mt-3 text-lg font-semibold text-text-primary">
            {cars.length === 0 ? 'Select at least 2 cars to compare' : 'Add one more car to start comparing'}
          </p>
          <button type="button" onClick={() => setModalOpen(true)} className="mt-4 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover">
            Choose a car
          </button>
          {templates.length > 0 && (
            <div className="mx-auto mt-8 max-w-2xl text-left">
              <p className="mb-2 text-sm font-semibold text-text-secondary">Or start with a popular comparison</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {templates.map(t => (
                  <li key={t.id}>
                    <Link
                      to={getCompareUrl(t.carIds)}
                      onClick={() => setCompare(t.carIds)}
                      className="block rounded-lg border border-border bg-white px-3 py-2.5 text-sm font-medium hover:border-accent hover:text-accent"
                    >
                      {t.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <CarSelectorModal isOpen={modalOpen} onClose={() => setModalOpen(false)} onSelect={addToCompare} excludeIds={compareIds} />
    </div>
  );
};

export default ComparePage;
