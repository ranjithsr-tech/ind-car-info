import React, { useMemo } from 'react';
import { ExternalLink } from 'lucide-react';
import { carRepository } from '@/repositories/CarRepository';
import { brandRepository } from '@/repositories/BrandRepository';
import { catalogueRepository } from '@/repositories/CatalogueRepository';
import { usePageMeta } from '@/hooks/usePageMeta';
import { getMinPrice } from '@/utils/carHelpers';
import { formatDate } from '@/utils/format';
import Breadcrumb from '@/components/common/Breadcrumb';
import DataNotice from '@/components/common/DataNotice';

const RULES = [
  'Missing values are shown as “Not Available” and never as zero or an estimate.',
  'Ex-showroom prices are kept separate from on-road prices, which vary by city and are not shown.',
  'Claimed mileage (manufacturer / ARAI) is kept separate from real-world mileage.',
  'Variant-specific details are only shown for variants that exist in the data.',
  'Cars whose sale status is unverified are labelled and are never described as currently on sale.',
  'Crash-test ratings are only shown with the testing agency, protocol and a source link.',
  'Scores (safety, family suitability) are not published without a documented methodology.',
  'Car images are shown only on the model they depict. Until final images are ready, every model shows a neutral illustration of its body type.',
  'Upcoming launches are listed separately and labelled as confirmed, media report or estimate.',
];

const DataSourcesPage: React.FC = () => {
  usePageMeta('Data sources & methodology', 'Where our car data comes from, how it is verified and how missing information is displayed.');
  const info = catalogueRepository.getDatasetInfo();
  const sources = catalogueRepository.getSources();

  const coverage = useMemo(() => {
    const cars = carRepository.getAllCars();
    const pct = (n: number) => `${n} of ${cars.length}`;
    return [
      { label: 'Brands', value: String(brandRepository.getAllBrands().length) },
      { label: 'Models', value: String(cars.length) },
      { label: 'Models with verified prices', value: pct(cars.filter(c => getMinPrice(c) !== null).length) },
      { label: 'Models with variant lists', value: pct(cars.filter(c => c.variants.length > 0).length) },
      { label: 'Models with engine specs', value: pct(cars.filter(c => c.powertrains.some(p => p.maxPowerKw !== null || p.maxPowerPs !== null)).length) },
      { label: 'Models with images', value: pct(cars.filter(c => c.imageUrls.length > 0).length) },
    ];
  }, []);

  return (
    <div className="max-w-4xl py-6">
      <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Data sources & methodology' }]} />
      <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Data sources & methodology</h1>

      <DataNotice className="mt-5" title={`${info.name} · schema ${info.schemaVersion}`}>
        {info.disclaimer} Generated {formatDate(info.generatedOn)}.
      </DataNotice>

      <section className="mt-8" aria-labelledby="coverage">
        <h2 id="coverage" className="mb-3 text-lg font-bold">Current coverage</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {coverage.map(c => (
            <div key={c.label} className="rounded-xl border border-border bg-white p-4">
              <dd className="text-xl font-bold">{c.value}</dd>
              <dt className="mt-0.5 text-xs text-text-secondary">{c.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-8" aria-labelledby="rules">
        <h2 id="rules" className="mb-3 text-lg font-bold">How we display data</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-text-primary">{RULES.map(r => <li key={r}>{r}</li>)}</ul>
      </section>

      <section className="mt-8" aria-labelledby="sources">
        <h2 id="sources" className="mb-3 text-lg font-bold">Reference sources</h2>
        <ul className="divide-y divide-gray-100 rounded-xl border border-border bg-white">
          {sources.map(s => (
            <li key={s.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary-600 hover:underline">
                  {s.name}<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                {s.notes && <p className="text-xs text-text-secondary">{s.notes}</p>}
              </div>
              <span className={`self-start rounded-full px-2.5 py-0.5 text-xs font-medium sm:self-auto ${s.type === 'manufacturer' ? 'bg-green-100 text-green-800' : 'bg-surface-dark text-text-secondary'}`}>
                {s.type === 'manufacturer' ? 'Manufacturer' : s.type === 'secondary-reference' ? 'Cross-check only' : 'Other'}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-text-muted">Secondary references are used only to cross-check model coverage. We don't copy their text or images.</p>
      </section>
    </div>
  );
};

export default DataSourcesPage;
