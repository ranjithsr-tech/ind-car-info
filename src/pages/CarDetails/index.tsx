import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, GitCompare, Users, Fuel, Settings2, ExternalLink, ShieldCheck, ClipboardList } from 'lucide-react';
import type { Car } from '@/types';
import { carRepository } from '@/repositories/CarRepository';
import { catalogueRepository } from '@/repositories/CatalogueRepository';
import { useFavourites } from '@/hooks/useFavourites';
import { useCompareSelection } from '@/hooks/useCompareSelection';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { usePageMeta } from '@/hooks/usePageMeta';
import Breadcrumb from '@/components/common/Breadcrumb';
import Tabs from '@/components/common/Tabs';
import EmptyState from '@/components/common/EmptyState';
import DataNotice from '@/components/common/DataNotice';
import CarGallery from '@/components/car/CarGallery';
import SpecTable from '@/components/car/SpecTable';
import VariantSelector from '@/components/car/VariantSelector';
import ProsConsList from '@/components/car/ProsConsList';
import SimilarCarsRow from '@/components/car/SimilarCarsRow';
import FuelBadge from '@/components/car/FuelBadge';
import { getMinPrice, getMaxPrice, getFullModelName, getBrandUrl, isElectric, gearboxLabel } from '@/utils/carHelpers';
import { formatPrice, formatPriceRange, formatMileage, formatDate, NOT_AVAILABLE } from '@/utils/format';
import { humanise } from '@/services/RecommendationService';
import { ROUTES } from '@/constants';

type SpecRows = { label: string; value: string | number | null; unit?: string; tooltip?: string }[];

function specSections(car: Car): { title: string; rows: SpecRows }[] {
  const s = car.specs;
  const d = s.dimensions;
  return [
    {
      title: 'Engine & performance',
      rows: [
        { label: 'Displacement', value: s.engine.displacementCc, unit: 'cc' },
        { label: 'Configuration', value: s.engine.configuration },
        { label: 'Max power', value: s.engine.maxPowerBhp, unit: 'bhp' },
        { label: 'Max torque', value: s.engine.maxTorqueNm, unit: 'Nm' },
      ],
    },
    {
      title: 'Mileage & range',
      rows: [
        { label: 'Claimed mileage', value: s.claimedMileageKmpl !== null ? formatMileage(s.claimedMileageKmpl, 'claimed') : null, tooltip: 'Manufacturer / ARAI test figure' },
        { label: 'Real-world mileage', value: s.realWorldMileageKmpl !== null ? formatMileage(s.realWorldMileageKmpl, 'real-world') : null, tooltip: 'Typical figure in mixed driving; varies with conditions' },
        { label: 'Battery capacity', value: s.battery.capacityKwh, unit: 'kWh' },
        { label: 'Claimed range', value: s.battery.claimedRangeKm, unit: 'km' },
        { label: 'AC charging', value: s.battery.acCharging },
        { label: 'DC fast charging', value: s.battery.dcCharging },
      ],
    },
    {
      title: 'Dimensions & capacity',
      rows: [
        { label: 'Length', value: d.lengthMm, unit: 'mm' },
        { label: 'Width', value: d.widthMm, unit: 'mm' },
        { label: 'Height', value: d.heightMm, unit: 'mm' },
        { label: 'Wheelbase', value: d.wheelbaseMm, unit: 'mm' },
        { label: 'Ground clearance', value: d.groundClearanceMm, unit: 'mm' },
        { label: 'Boot space', value: s.bootSpaceLitres, unit: 'L' },
        { label: 'Fuel tank', value: s.fuelTankLitres, unit: 'L' },
      ],
    },
  ];
}

const FeatureList: React.FC<{ title: string; items: string[] }> = ({ title, items }) =>
  items.length === 0 ? null : (
    <div>
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">{title}</h3>
      <ul className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm text-text-primary sm:grid-cols-2">
        {items.map(i => <li key={i} className="flex gap-2"><span className="text-success" aria-hidden="true">✓</span>{i}</li>)}
      </ul>
    </div>
  );

const QuickFact: React.FC<{ icon: React.ReactNode; label: string; value: string | null }> = ({ icon, label, value }) => (
  <div className="rounded-xl border border-gray-100 bg-surface-muted p-3">
    <span className="flex items-center gap-1.5 text-xs text-text-muted">{icon}{label}</span>
    <span className={`mt-0.5 block text-sm font-semibold ${value ? 'text-text-primary' : 'italic font-normal text-text-muted'}`}>{value ?? NOT_AVAILABLE}</span>
  </div>
);

const CarDetailsPage: React.FC = () => {
  const { brandSlug = '', modelSlug = '' } = useParams();
  const navigate = useNavigate();
  const car = useMemo(() => carRepository.getCarBySlug(brandSlug, modelSlug), [brandSlug, modelSlug]);
  const { toggle, isFavourite } = useFavourites();
  const { toggleCompare, isInCompare, canAdd } = useCompareSelection();
  const { addView } = useRecentlyViewed();
  const [variantId, setVariantId] = useState<string>('');

  useEffect(() => {
    setVariantId(car?.variants[0]?.id ?? '');
    if (car) addView(car.id);
  }, [car, addView]);

  const name = car ? getFullModelName(car) : 'Car not found';
  usePageMeta(
    car ? `${name} — specifications, variants & comparison` : 'Car not found',
    car
      ? `${name} (${car.segmentLabel}, ${car.seatingCapacity ?? '—'} seats, ${car.fuelTypes.join('/')}). Explore variants, specifications and compare with similar cars.`
      : 'The car you are looking for is not in our catalogue.',
  );

  if (!car) {
    return (
      <div className="py-16">
        <EmptyState
          title="Car not found"
          description="This model isn't in our catalogue. It may have been renamed or removed."
          action={{ label: 'Browse all cars', onClick: () => navigate(ROUTES.CARS) }}
        />
      </div>
    );
  }

  const variant = car.variants.find(v => v.id === variantId) ?? null;
  const minPrice = getMinPrice(car);
  const sections = specSections(car);
  const filledSections = sections.filter(s => s.rows.some(r => r.value !== null));
  const pendingSections = sections.filter(s => !s.rows.some(r => r.value !== null)).map(s => s.title);
  const shortlists = catalogueRepository.getRecommendationCollections().filter(r => r.carIds.includes(car.id));
  const f = car.features;
  const hasSafety = car.safety !== null || (f?.safety.length ?? 0) > 0;
  const hasFeatures = !!f && [f.infotainment, f.comfort, f.interior, f.exterior].some(l => l.length > 0);
  const hasEditorial = car.editorial.pros.length > 0 || car.editorial.cons.length > 0;
  const fav = isFavourite(car.id);
  const inCompare = isInCompare(car.id);
  const fs = car.editorial.familySuitability;

  const tabs = [
    {
      id: 'specs',
      label: 'Specifications',
      content: (
        <div className="space-y-6">
          {filledSections.map(s => <SpecTable key={s.title} title={s.title} specs={s.rows} />)}
          {pendingSections.length > 0 && (
            <DataNotice title="Awaiting verification" tone="info">
              {pendingSections.join(', ')} for the {car.model} {pendingSections.length === 1 ? 'is' : 'are'} not yet verified from the official brochure, so {pendingSections.length === 1 ? 'it is' : 'they are'} not shown.
            </DataNotice>
          )}
          {car.specs.verifiedAt && (
            <p className="text-xs text-text-muted">
              Specifications verified {formatDate(car.specs.verifiedAt)}
              {car.specs.sourceUrl && <> · <a className="underline" href={car.specs.sourceUrl} target="_blank" rel="noopener noreferrer">source</a></>}
            </p>
          )}
        </div>
      ),
    },
    car.variants.length > 0 && {
      id: 'variants',
      label: `Variants (${car.variants.length})`,
      content: (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface-muted text-left text-xs uppercase tracking-wide text-text-muted">
              <tr><th className="px-4 py-2.5">Variant</th><th className="px-4 py-2.5">Fuel</th><th className="px-4 py-2.5">Transmission</th><th className="px-4 py-2.5 text-right">Ex-showroom</th></tr>
            </thead>
            <tbody>
              {car.variants.map(v => (
                <tr key={v.id} className="border-t border-gray-100">
                  <th scope="row" className="px-4 py-2.5 text-left font-semibold">{v.name}</th>
                  <td className="px-4 py-2.5">{v.fuel ?? <span className="italic text-text-muted">{NOT_AVAILABLE}</span>}</td>
                  <td className="px-4 py-2.5">{v.transmission ?? <span className="italic text-text-muted">{NOT_AVAILABLE}</span>}</td>
                  <td className={`px-4 py-2.5 text-right ${v.exShowroomPrice === null ? 'italic text-text-muted' : 'font-medium'}`}>{formatPrice(v.exShowroomPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="border-t border-gray-100 px-4 py-2 text-xs text-text-muted">Variant names should be checked against the current official brochure. Variant-level equipment is not yet available.</p>
        </div>
      ),
    },
    hasSafety && {
      id: 'safety',
      label: 'Safety',
      content: (
        <div className="space-y-5">
          <SpecTable specs={[
            { label: 'Airbags', value: car.safety?.airbags ?? null },
            { label: `Crash test (${car.safety?.ncap?.agency ?? 'NCAP'})`, value: car.safety?.ncap?.adultRating != null ? `${car.safety.ncap.adultRating}/5 adult${car.safety.ncap.childRating != null ? `, ${car.safety.ncap.childRating}/5 child` : ''}` : null },
            { label: 'Tested variant', value: car.safety?.ncap?.testedVariant ?? null },
          ]} />
          {car.safety?.ncap && (
            <p className="text-xs text-text-muted">
              {car.safety.ncap.protocol && `${car.safety.ncap.protocol} protocol · `}
              {car.safety.ncap.testedAt && `Tested ${formatDate(car.safety.ncap.testedAt)} · `}
              <a className="underline" href={car.safety.ncap.sourceUrl} target="_blank" rel="noopener noreferrer">Official result</a>
            </p>
          )}
          <FeatureList title="Safety features" items={f?.safety ?? []} />
        </div>
      ),
    },
    hasFeatures && {
      id: 'features',
      label: 'Features',
      content: (
        <div className="space-y-6">
          <FeatureList title="Infotainment" items={f!.infotainment} />
          <FeatureList title="Comfort & convenience" items={f!.comfort} />
          <FeatureList title="Interior" items={f!.interior} />
          <FeatureList title="Exterior" items={f!.exterior} />
        </div>
      ),
    },
    hasEditorial && { id: 'pros-cons', label: 'Pros & cons', content: <ProsConsList pros={car.editorial.pros} cons={car.editorial.cons} /> },
    {
      id: 'family',
      label: 'Family suitability',
      content: (
        <div className="space-y-4 text-sm text-text-primary">
          <ul className="space-y-1.5">
            <li><strong>Seating:</strong> {car.seatingCapacity !== null ? `${car.seatingCapacity} seats` : NOT_AVAILABLE}</li>
            <li><strong>Body type:</strong> {car.segmentLabel}</li>
            <li><strong>Boot space:</strong> {car.specs.bootSpaceLitres !== null ? `${car.specs.bootSpaceLitres} L` : NOT_AVAILABLE}</li>
            <li><strong>Automatic option:</strong> {gearboxLabel(car)?.includes('Auto') ? 'Yes' : gearboxLabel(car) ? 'No' : NOT_AVAILABLE}</li>
          </ul>
          {fs.score !== null && fs.methodology && (
            <p><strong>Family score: {fs.score}</strong> <span className="text-text-muted">— {fs.methodology}</span></p>
          )}
          {fs.reasons.length > 0 && <ul className="list-disc pl-5">{fs.reasons.map(r => <li key={r}>{r}</li>)}</ul>}
          {shortlists.length > 0 && (
            <div>
              <p className="mb-1.5 font-semibold">Appears in these editorial shortlists</p>
              <ul className="space-y-1">
                {shortlists.map(s => (
                  <li key={s.id}>
                    {s.title} <span className="text-text-muted">— judged on {s.criteria.map(humanise).join(', ')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {fs.score === null && (
            <p className="text-xs text-text-muted">No family-suitability score is shown: scores are only published with a documented methodology and verified safety, space and comfort data.</p>
          )}
        </div>
      ),
    },
  ].filter((t): t is { id: string; label: string; content: JSX.Element } => Boolean(t));

  return (
    <div className="py-6 lg:py-8">
      <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Cars', href: ROUTES.CARS }, { label: car.brandName, href: getBrandUrl(car.brandSlug) }, { label: car.model }]} />

      {/* Mobile order: gallery → price & actions → details. Desktop: sidebar spans both rows. */}
      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-x-8">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <CarGallery images={car.imageUrls} alt={name} bodyType={car.bodyType} />
        </div>
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
          {(car.saleStatus === 'unverified' || car.dataQuality.status === 'catalog-seed-only') && (
            <DataNotice title="Catalogue entry — details being verified">
              Verified so far: {car.dataQuality.verifiedFields.map(humanise).join(', ') || 'none'}.
              {' '}Price, specifications and current sale status are pending confirmation from official sources.
              {car.dataQuality.lastChecked && <> Last checked {formatDate(car.dataQuality.lastChecked)}.</>}
            </DataNotice>
          )}
          <Tabs tabs={tabs} />
        </div>

        <aside className="lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start" aria-label="Price and actions">
          <div className="space-y-5 rounded-card border border-border bg-white p-5 shadow-card">
            <div>
              <Link to={getBrandUrl(car.brandSlug)} className="text-sm font-medium text-text-secondary hover:text-accent">{car.brandName}</Link>
              <h1 className="text-2xl font-bold leading-tight text-text-primary">{car.model}</h1>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-surface-dark px-2.5 py-1 text-xs font-medium text-text-secondary">{car.segmentLabel}</span>
                {car.fuelTypes.map(ft => <FuelBadge key={ft} fuelType={ft} size="sm" />)}
                {car.modelYear && <span className="rounded-full bg-surface-dark px-2.5 py-1 text-xs font-medium text-text-secondary">{car.modelYear}</span>}
                {car.saleStatus === 'discontinued' && <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">Discontinued</span>}
                {car.saleStatus === 'unverified' && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">Sale status unverified</span>}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-text-muted">Ex-showroom price</p>
              <p className={`text-xl font-bold ${minPrice !== null ? 'text-text-primary' : 'text-text-muted'}`}>
                {variant?.exShowroomPrice != null ? formatPrice(variant.exShowroomPrice) : formatPriceRange(minPrice, getMaxPrice(car))}
              </p>
              <p className="mt-0.5 text-xs text-text-muted">
                {car.price.verifiedAt ? `Verified ${formatDate(car.price.verifiedAt)}. ` : ''}
                On-road price varies by city and is not included.
              </p>
            </div>

            {car.variants.length > 0 && (
              <VariantSelector variants={car.variants} selectedVariantId={variantId} onChange={setVariantId} />
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => toggleCompare(car.id)}
                disabled={!inCompare && !canAdd}
                aria-pressed={inCompare}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 ${inCompare ? 'border border-accent bg-accent-light text-accent' : 'bg-accent text-white hover:bg-accent-hover'}`}
              >
                <GitCompare className="h-4 w-4" aria-hidden="true" />{inCompare ? 'In compare' : 'Compare'}
              </button>
              <button
                type="button"
                onClick={() => toggle(car.id)}
                aria-pressed={fav}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors ${fav ? 'border-accent text-accent' : 'border-border text-text-primary hover:border-accent'}`}
              >
                <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} aria-hidden="true" />{fav ? 'Saved' : 'Save'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <QuickFact icon={<Users className="h-3.5 w-3.5" />} label="Seating" value={car.seatingCapacity !== null ? `${car.seatingCapacity} seats` : null} />
              <QuickFact icon={<Settings2 className="h-3.5 w-3.5" />} label="Gearbox" value={car.transmissions.join(', ') || null} />
              <QuickFact icon={<Fuel className="h-3.5 w-3.5" />} label={isElectric(car) ? 'Claimed range' : 'Claimed mileage'} value={isElectric(car) ? (car.specs.battery.claimedRangeKm ? `${car.specs.battery.claimedRangeKm} km` : null) : (car.specs.claimedMileageKmpl ? `${car.specs.claimedMileageKmpl} km/l` : null)} />
              <QuickFact icon={<ShieldCheck className="h-3.5 w-3.5" />} label="Airbags" value={car.safety?.airbags ? String(car.safety.airbags) : null} />
            </div>

            <div className="space-y-2 border-t border-gray-100 pt-4 text-sm">
              {car.officialModelPageUrl && (
                <a href={car.officialModelPageUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 font-medium text-primary-600 hover:underline">
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />Official {car.brandName} website
                </a>
              )}
              <Link to={ROUTES.DATA_SOURCES} className="flex items-center gap-1.5 text-text-secondary hover:text-accent">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />How we source this data
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <SimilarCarsRow carId={car.id} />
    </div>
  );
};

export default CarDetailsPage;
