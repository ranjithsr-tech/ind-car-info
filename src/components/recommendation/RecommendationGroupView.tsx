import React from 'react';
import { BookmarkCheck } from 'lucide-react';
import type { RecommendationGroup, RecommendedCar } from '@/services/RecommendationService';
import CarCard from '@/components/car/CarCard';
import DataNotice from '@/components/common/DataNotice';

export const ReasonList: React.FC<{ rec: RecommendedCar; max?: number }> = ({ rec, max = 4 }) => (
  <ul className="mt-1 space-y-1 border-t border-gray-100 pt-2">
    {rec.reasons.slice(0, max).map(r => (
      <li key={r} className="flex items-start gap-1.5 text-xs text-text-secondary">
        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" aria-hidden="true" />{r}
      </li>
    ))}
  </ul>
);

export const RecommendedGrid: React.FC<{ items: RecommendedCar[] }> = ({ items }) => (
  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {items.map(rec => <CarCard key={rec.car.id} car={rec.car} footer={<ReasonList rec={rec} />} />)}
  </div>
);

/** A titled recommendation list with its criteria, ordering rule and data note. */
const RecommendationGroupView: React.FC<{ group: RecommendationGroup; headingLevel?: 'h2' | 'h3'; emptyText?: string }> = ({
  group,
  headingLevel: H = 'h2',
  emptyText = 'No cars match these criteria yet.',
}) => {
  const curated = group.cars.filter(c => c.curated).length;
  return (
    <section aria-label={group.title} className="space-y-4">
      <div>
        <H className="text-xl font-bold text-text-primary">{group.title}</H>
        <p className="mt-1 text-sm text-text-secondary">{group.criteria}</p>
        <p className="mt-0.5 text-xs text-text-muted">{group.ordering}</p>
        {curated > 0 && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary-900/5 px-2.5 py-1 text-xs font-medium text-primary-700">
            <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />{curated} from the editorial shortlist
          </p>
        )}
      </div>
      {group.note && <DataNotice>{group.note}</DataNotice>}
      {group.cars.length > 0 ? <RecommendedGrid items={group.cars} /> : <p className="rounded-xl border border-dashed border-border bg-white px-4 py-8 text-center text-sm text-text-secondary">{emptyText}</p>}
    </section>
  );
};

export default RecommendationGroupView;
