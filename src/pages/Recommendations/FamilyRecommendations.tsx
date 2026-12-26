import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { recommendationService, type FamilyCategoryId } from '@/services/RecommendationService';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ROUTES } from '@/constants';
import Breadcrumb from '@/components/common/Breadcrumb';
import DataNotice from '@/components/common/DataNotice';
import RecommendationGroupView from '@/components/recommendation/RecommendationGroupView';

const CATEGORIES: { id: FamilyCategoryId; label: string }[] = [
  { id: 'family-of-4', label: 'Family of 4' },
  { id: 'family-of-5', label: 'Family of 5' },
  { id: 'seven-seater', label: '7-seaters' },
  { id: 'budget-family', label: 'Budget family' },
  { id: 'family-suv', label: 'Family SUVs' },
];

const FamilyRecommendationsPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const raw = params.get('type');
  const active: FamilyCategoryId = CATEGORIES.some(c => c.id === raw) ? (raw as FamilyCategoryId) : 'family-of-5';
  const group = useMemo(() => recommendationService.getFamilyCategory(active), [active]);

  usePageMeta(group.title, `${group.title} in India. ${group.criteria}`);

  return (
    <div className="py-6">
      <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Recommendations', href: ROUTES.RECOMMENDATIONS }, { label: 'Family cars' }]} />
      <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Family cars</h1>
      <p className="mt-1 max-w-3xl text-sm text-text-secondary">
        Pick the situation that matches your family. Each list states the rule used to build it.
      </p>

      <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-hide sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Family car categories">
        {CATEGORIES.map(c => (
          <button key={c.id} type="button" role="tab" aria-selected={active === c.id} onClick={() => setParams({ type: c.id }, { replace: true })}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition ${active === c.id ? 'border-primary-900 bg-primary-900 text-white' : 'border-border bg-white text-text-secondary hover:border-primary-900'}`}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        <RecommendationGroupView group={group} />
      </div>

      <DataNotice tone="info" className="mt-10" title="How these lists are built">
        Lists use verified catalogue fields (seating capacity, body type, fuel and transmission options) plus editorial shortlists.
        We don't publish safety or family-suitability scores until crash-test results, airbag counts, rear-seat space, boot capacity and
        service-network data are verified. Ordering uses crash-test rating, then airbags, then boot space where known.
      </DataNotice>
    </div>
  );
};

export default FamilyRecommendationsPage;
