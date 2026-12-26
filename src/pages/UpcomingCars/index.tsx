import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, ExternalLink } from 'lucide-react';
import type { AnnouncementType, BodyType, UpcomingCar } from '@/types';
import { upcomingCarRepository } from '@/repositories/UpcomingCarRepository';
import { usePageMeta } from '@/hooks/usePageMeta';
import { BODY_TYPES, ROUTES } from '@/constants';
import { formatDate, formatPriceRange } from '@/utils/format';
import Breadcrumb from '@/components/common/Breadcrumb';
import DataNotice from '@/components/common/DataNotice';
import EmptyState from '@/components/common/EmptyState';
import CarImage from '@/components/car/CarImage';
import FuelBadge from '@/components/car/FuelBadge';

const ANNOUNCEMENT_TYPES: AnnouncementType[] = ['Confirmed', 'Media report', 'Estimate'];
const ANNOUNCEMENT_STYLE: Record<AnnouncementType, string> = {
  Confirmed: 'bg-green-100 text-green-800',
  'Media report': 'bg-amber-100 text-amber-800',
  Estimate: 'bg-gray-200 text-gray-700',
};
const ANNOUNCEMENT_HELP: Record<AnnouncementType, string> = {
  Confirmed: 'Announced by the manufacturer',
  'Media report': 'Reported by the motoring press, not confirmed',
  Estimate: 'Our estimate from available information',
};

const UpcomingCard: React.FC<{ car: UpcomingCar }> = ({ car }) => (
  <article className="flex flex-col overflow-hidden rounded-card border border-border bg-white shadow-card">
    <div className="relative" style={{ aspectRatio: '16 / 9' }}>
      <CarImage src={car.imageUrl} bodyType={car.bodyType} alt={`${car.brandName} ${car.model}`} className="absolute inset-0 h-full w-full" />
      <span title={ANNOUNCEMENT_HELP[car.announcementType]} className={`absolute left-2 top-2 rounded-full px-2.5 py-1 text-xs font-semibold ${ANNOUNCEMENT_STYLE[car.announcementType]}`}>
        {car.announcementType}
      </span>
    </div>
    <div className="flex flex-1 flex-col gap-2 p-4">
      <div>
        <p className="text-xs text-text-muted">{car.brandName} · {car.bodyType}</p>
        <h2 className="text-base font-bold">{car.model}</h2>
      </div>
      <p className="flex items-center gap-1.5 text-xs text-text-secondary">
        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />Expected: {car.expectedLaunch ?? 'Date not announced'}
      </p>
      <p className="text-sm font-semibold">
        {car.expectedPriceMin !== null || car.expectedPriceMax !== null ? <>Expected {formatPriceRange(car.expectedPriceMin, car.expectedPriceMax)}</> : <span className="font-normal italic text-text-muted">Price not announced</span>}
      </p>
      {car.fuelTypes.length > 0 && <div className="flex flex-wrap gap-1">{car.fuelTypes.map(f => <FuelBadge key={f} fuelType={f} size="sm" />)}</div>}
      {car.highlights.length > 0 && (
        <ul className="space-y-1 text-xs text-text-secondary">{car.highlights.slice(0, 3).map(h => <li key={h}>• {h}</li>)}</ul>
      )}
      <div className="mt-auto flex items-center justify-between pt-2 text-xs text-text-muted">
        {car.verifiedAt ? <span>Checked {formatDate(car.verifiedAt)}</span> : <span />}
        {car.sourceUrl && <a href={car.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 font-medium text-primary-600 hover:underline">Source<ExternalLink className="h-3 w-3" aria-hidden="true" /></a>}
      </div>
    </div>
  </article>
);

const UpcomingCarsPage: React.FC = () => {
  usePageMeta('Upcoming cars in India', 'Upcoming car launches in India, labelled as confirmed announcements, media reports or estimates.');
  const all = useMemo(() => upcomingCarRepository.getAllUpcomingCars(), []);
  const [brand, setBrand] = useState('all');
  const [body, setBody] = useState<BodyType | 'all'>('all');
  const [status, setStatus] = useState<AnnouncementType | 'all'>('all');

  const brands = useMemo(() => [...new Map(all.map(c => [c.brandId, c.brandName])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [all]);
  const bodies = BODY_TYPES.filter(t => all.some(c => c.bodyType === t));
  const filtered = all.filter(c => (brand === 'all' || c.brandId === brand) && (body === 'all' || c.bodyType === body) && (status === 'all' || c.announcementType === status));
  const selectCls = 'rounded-lg border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-accent';

  return (
    <div className="py-6">
      <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Upcoming cars' }]} />
      <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Upcoming cars in India</h1>
      <p className="mt-1 text-sm text-text-secondary">Kept separate from cars on sale. Every entry says whether it is confirmed, reported or estimated.</p>

      <ul className="mt-4 flex flex-wrap gap-3 text-xs">
        {ANNOUNCEMENT_TYPES.map(t => (
          <li key={t} className="flex items-center gap-1.5"><span className={`rounded-full px-2 py-0.5 font-semibold ${ANNOUNCEMENT_STYLE[t]}`}>{t}</span><span className="text-text-secondary">{ANNOUNCEMENT_HELP[t]}</span></li>
        ))}
      </ul>

      {all.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={<CalendarClock className="h-8 w-8" />}
            title="No upcoming launches listed yet"
            description="We only list a launch once there is an official announcement or a cited media report. Meanwhile, browse cars in the current catalogue."
          />
          <p className="mt-4 text-center"><Link to={ROUTES.CARS} className="text-sm font-semibold text-accent hover:underline">Browse the catalogue →</Link></p>
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <select aria-label="Filter by brand" value={brand} onChange={e => setBrand(e.target.value)} className={selectCls}>
              <option value="all">All brands</option>{brands.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <select aria-label="Filter by body type" value={body} onChange={e => setBody(e.target.value as BodyType | 'all')} className={selectCls}>
              <option value="all">All body types</option>{bodies.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
            <select aria-label="Filter by launch status" value={status} onChange={e => setStatus(e.target.value as AnnouncementType | 'all')} className={selectCls}>
              <option value="all">All statuses</option>{ANNOUNCEMENT_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <span className="ml-auto text-sm text-text-secondary" aria-live="polite">{filtered.length} of {all.length}</span>
          </div>
          {filtered.length > 0 ? (
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map(c => <UpcomingCard key={c.id} car={c} />)}
            </div>
          ) : (
            <div className="mt-8"><EmptyState title="Nothing matches these filters" action={{ label: 'Clear filters', onClick: () => { setBrand('all'); setBody('all'); setStatus('all'); } }} /></div>
          )}
        </>
      )}

      <DataNotice className="mt-10">Expected launch dates and prices can change. Prices shown are expected ex-showroom ranges, not confirmed prices.</DataNotice>
    </div>
  );
};

export default UpcomingCarsPage;
