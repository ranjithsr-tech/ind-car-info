import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IndianRupee } from 'lucide-react';
import { recommendationService } from '@/services/RecommendationService';
import { carRepository } from '@/repositories/CarRepository';
import { usePageMeta } from '@/hooks/usePageMeta';
import { BUDGET_CATEGORIES, ROUTES } from '@/constants';
import { formatPrice } from '@/utils/format';
import { getMinPrice } from '@/utils/carHelpers';
import Breadcrumb from '@/components/common/Breadcrumb';
import RangeSlider from '@/components/common/RangeSlider';
import DataNotice from '@/components/common/DataNotice';
import RecommendationGroupView, { RecommendedGrid } from '@/components/recommendation/RecommendationGroupView';

const SLIDER_MAX = 5000000;
const STEP = 50000;
const DEFAULT_MAX = 1000000;

interface Budget { min: number; max: number | null }

function readBudget(p: URLSearchParams): Budget {
  const min = Number(p.get('min')) || 0;
  const rawMax = p.get('max');
  const max = rawMax === null || rawMax === '' ? (min > 0 ? null : DEFAULT_MAX) : Number(rawMax);
  return { min: Math.max(0, min), max: max !== null && Number.isFinite(max) && max > 0 ? max : null };
}

const BudgetRecommendationsPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const [budget, setBudget] = useState<Budget>(() => readBudget(params));
  const [lakhInput, setLakhInput] = useState(budget.max ? String(budget.max / 100000) : '');

  useEffect(() => {
    const next = new URLSearchParams();
    if (budget.min) next.set('min', String(budget.min));
    next.set('max', budget.max === null ? '' : String(budget.max));
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
  }, [budget]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = budget.max === null ? `above ${formatPrice(budget.min)}` : `under ${formatPrice(budget.max)}`;
  usePageMeta(`Best cars ${label}`, `Cars with a verified ex-showroom price ${label}, with the reasons each one fits.`);

  const results = useMemo(() => recommendationService.getBestCarsByBudget(budget.max, budget.min), [budget]);
  const shortlists = useMemo(() => recommendationService.getBudgetShortlists(budget.max), [budget.max]);
  const pricedCount = carRepository.getAllCars().filter(c => getMinPrice(c) !== null).length;

  const applyLakh = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(lakhInput);
    if (Number.isFinite(n) && n > 0) setBudget({ min: 0, max: Math.round(n * 100000) });
  };

  return (
    <div className="py-6">
      <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Recommendations', href: ROUTES.RECOMMENDATIONS }, { label: 'By budget' }]} />
      <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Best cars by budget</h1>
      <p className="mt-1 text-sm text-text-secondary">Based on verified ex-showroom starting prices. On-road prices are higher and vary by city.</p>

      <div className="mt-5 flex flex-wrap gap-2">
        {BUDGET_CATEGORIES.map(c => {
          const active = budget.min === c.min && budget.max === c.max;
          return (
            <button key={c.id} type="button" aria-pressed={active} onClick={() => { setBudget({ min: c.min, max: c.max }); setLakhInput(c.max ? String(c.max / 100000) : ''); }}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${active ? 'border-primary-900 bg-primary-900 text-white' : 'border-border bg-white text-text-secondary hover:border-primary-900'}`}>
              {c.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-5 rounded-card border border-border bg-white p-5 shadow-card md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="mb-3 flex items-center justify-between text-sm font-medium">
            Custom budget <span className="text-base font-bold">{budget.max === null ? `Above ${formatPrice(budget.min)}` : `Up to ${formatPrice(budget.max)}`}</span>
          </p>
          <RangeSlider min={0} max={SLIDER_MAX} step={STEP} value={[budget.min, budget.max ?? SLIDER_MAX]}
            onChange={([min, max]) => setBudget({ min, max: max >= SLIDER_MAX ? null : max })}
            formatLabel={v => (v >= SLIDER_MAX ? '₹50L+' : formatPrice(v))} />
        </div>
        <form onSubmit={applyLakh} className="flex items-end gap-2">
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium text-text-muted">Or type a maximum (₹ lakh)</span>
            <input type="number" min={1} step="0.5" inputMode="decimal" value={lakhInput} onChange={e => setLakhInput(e.target.value)} className="w-32 rounded-lg border border-border px-3 py-2" />
          </label>
          <button type="submit" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover">Apply</button>
        </form>
      </div>

      <section className="mt-8" aria-live="polite">
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
          <IndianRupee className="h-5 w-5 text-accent" aria-hidden="true" />
          {results.length} {results.length === 1 ? 'car' : 'cars'} {label}
        </h2>
        {results.length > 0 ? (
          <RecommendedGrid items={results} />
        ) : (
          <DataNotice title={pricedCount === 0 ? 'Prices are still being verified' : 'No verified prices in this range'}>
            {pricedCount === 0
              ? 'None of the cars in our catalogue has a verified ex-showroom price yet, so we can’t match cars to a budget without guessing.'
              : `Only ${pricedCount} cars have verified prices so far, and none falls ${label}.`}
            {shortlists.length > 0 && ' The editorial shortlist below was compiled for this budget, but prices are not yet confirmed.'}
          </DataNotice>
        )}
      </section>

      {shortlists.map(g => (
        <div key={g.id} className="mt-10"><RecommendationGroupView group={g} /></div>
      ))}
    </div>
  );
};

export default BudgetRecommendationsPage;
