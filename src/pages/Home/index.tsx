import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, ArrowRight, GitCompare, Zap, Car, CarFront, Bus, Truck, IndianRupee, Clock, ShieldCheck } from 'lucide-react';
import type { BodyType, Brand, Car as CarModel } from '@/types';
import { carRepository } from '@/repositories/CarRepository';
import { brandRepository } from '@/repositories/BrandRepository';
import { upcomingCarRepository } from '@/repositories/UpcomingCarRepository';
import { catalogueRepository } from '@/repositories/CatalogueRepository';
import { recommendationService } from '@/services/RecommendationService';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { usePageMeta } from '@/hooks/usePageMeta';
import { BUDGET_CATEGORIES, BODY_TYPES, ROUTES } from '@/constants';
import { getCompareUrl } from '@/utils/carHelpers';
import { formatPriceRange, pluralise } from '@/utils/format';
import SectionLayout from '@/layouts/SectionLayout';
import CarCard from '@/components/car/CarCard';
import BrandTile from '@/components/car/BrandTile';

const BODY_ICON: Record<BodyType, React.ElementType> = {
  Hatchback: Car, Sedan: CarFront, SUV: CarFront, MUV: Bus, Pickup: Truck,
};

const HeroSearch: React.FC = () => {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  return (
    <form
      role="search"
      onSubmit={e => { e.preventDefault(); navigate(q.trim() ? `${ROUTES.CARS}?q=${encodeURIComponent(q.trim())}` : ROUTES.CARS); }}
      className="flex w-full max-w-xl items-center overflow-hidden rounded-full bg-white pr-1.5 shadow-lg"
    >
      <Search className="ml-4 mr-2 h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
      <label htmlFor="hero-search" className="sr-only">Search cars or brands</label>
      <input
        id="hero-search"
        type="search"
        value={q}
        onChange={e => setQ(e.target.value)}
        placeholder="Search a model or brand, e.g. “Creta” or “Tata SUV”"
        className="min-w-0 flex-1 bg-transparent py-3.5 text-sm text-gray-800 outline-none placeholder:text-gray-400"
      />
      <button type="submit" className="shrink-0 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">Search</button>
    </form>
  );
};

const CarGrid: React.FC<{ cars: CarModel[] }> = ({ cars }) => (
  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
    {cars.map(car => <CarCard key={car.id} car={car} />)}
  </div>
);

const HomePage: React.FC = () => {
  usePageMeta('', 'Discover, compare and shortlist cars sold in India. Browse by brand, budget, body type and fuel, and compare up to four cars side by side.');
  const { recentIds } = useRecentlyViewed();

  const data = useMemo(() => {
    const all = carRepository.getAllCars();
    const counts = brandRepository.getModelCounts();
    const brands = [...brandRepository.getAllBrands()]
      .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0))
      .slice(0, 12);
    const templates = catalogueRepository.getComparisonTemplates();
    const compared = carRepository.getCarsByIds([...new Set(templates.flatMap(t => t.carIds))]).slice(0, 8);
    return {
      total: all.length,
      heroImage: catalogueRepository.getHeroImages()[0] ?? null,
      brandCount: brandRepository.getAllBrands().length,
      evCount: carRepository.getCarsByFuelType('Electric').length,
      brands, counts, templates, compared,
      family: recommendationService.getFamilyCategory('budget-family'),
      electric: recommendationService.getBestElectricCars(),
      upcoming: upcomingCarRepository.getAllUpcomingCars().slice(0, 4),
      bodyCounts: BODY_TYPES.map(t => ({ type: t, count: carRepository.getCarsByBodyType(t).length })).filter(b => b.count > 0),
      budgets: BUDGET_CATEGORIES.filter(c => [800000, 1000000, 1500000, 2000000].includes(c.max ?? -1)).map(c => ({
        ...c, count: carRepository.getCarsByBudget(c.min, c.max).length,
      })),
    };
  }, []);

  const recent = useMemo(() => carRepository.getCarsByIds(recentIds).slice(0, 4), [recentIds]);
  const carName = (id: string) => { const c = carRepository.getCarById(id); return c ? `${c.brandName} ${c.model}` : id; };

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-hero-gradient px-4 py-14 sm:px-6 md:py-24">
        {data.heroImage && (
          <>
            <img src={data.heroImage} alt="" aria-hidden="true" decoding="async"
              className="absolute inset-0 -z-20 h-full w-full object-cover" />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-primary-900 via-primary-900/85 to-primary-900/40" />
          </>
        )}
        <div className="mx-auto grid max-w-container items-center gap-10 md:grid-cols-[1fr_auto]">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="flex flex-col gap-6">
            <div>
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                Find the right car<br className="hidden sm:block" /> for Indian roads
              </h1>
              <p className="mt-3 max-w-lg text-base text-blue-100 sm:text-lg">
                Browse {data.total} models from {data.brandCount} brands, compare them side by side and shortlist by budget or family needs.
              </p>
            </div>
            <HeroSearch />
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'SUVs', to: `${ROUTES.CARS}?bodyType=SUV` },
                { label: 'Hatchbacks', to: `${ROUTES.CARS}?bodyType=Hatchback` },
                { label: '7-seaters', to: `${ROUTES.CARS}?seats=7` },
                { label: 'Electric', to: `${ROUTES.CARS}?fuelType=Electric` },
                { label: 'Automatic', to: `${ROUTES.CARS}?gearbox=Automatic` },
              ].map(c => (
                <Link key={c.label} to={c.to} className="rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-sm hover:bg-white/20">
                  {c.label}
                </Link>
              ))}
            </div>
          </motion.div>

          <motion.dl initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}
            className="hidden grid-cols-2 gap-3 md:grid">
            {[
              { k: 'Models', v: data.total },
              { k: 'Brands', v: data.brandCount },
              { k: 'Electric models', v: data.evCount },
              { k: 'Compare at once', v: 4 },
            ].map(s => (
              <div key={s.k} className="w-40 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
                <dd className="text-3xl font-extrabold text-white">{s.v}</dd>
                <dt className="mt-1 text-sm text-blue-100">{s.k}</dt>
              </div>
            ))}
          </motion.dl>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-primary-600/25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-accent/15 blur-3xl" />
      </section>

      <div className="mx-auto w-full max-w-container px-4 sm:px-6">
        {recent.length > 0 && (
          <SectionLayout title="Recently viewed" background="white">
            <CarGrid cars={recent} />
          </SectionLayout>
        )}

        <SectionLayout title="Brands" subtitle="Manufacturers with the most models in our catalogue" action={{ label: 'All brands', href: ROUTES.BRANDS }}>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {data.brands.map((b: Brand) => <BrandTile key={b.id} brand={b} modelCount={data.counts.get(b.id) ?? 0} />)}
          </div>
        </SectionLayout>

        <SectionLayout title="Frequently compared" subtitle="Models from the most common head-to-head comparisons" action={{ label: 'All cars', href: ROUTES.CARS }}>
          <CarGrid cars={data.compared} />
        </SectionLayout>

        <SectionLayout title="Shop by budget" subtitle="Ex-showroom starting price">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {data.budgets.map(b => (
              <Link key={b.id} to={`${ROUTES.BUDGET_RECOMMENDATIONS}?max=${b.max}`} className="group rounded-xl border border-border bg-white p-4 transition hover:border-accent hover:shadow-card">
                <IndianRupee className="h-5 w-5 text-accent" aria-hidden="true" />
                <p className="mt-2 font-bold text-text-primary group-hover:text-accent">{b.label}</p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {b.count > 0 ? `${pluralise(b.count, 'car')} with verified prices` : 'Prices being verified'}
                </p>
              </Link>
            ))}
          </div>
        </SectionLayout>

        <SectionLayout title="Browse by body type">
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
            {data.bodyCounts.map(({ type, count }) => {
              const Icon = BODY_ICON[type];
              return (
                <Link key={type} to={`${ROUTES.CARS}?bodyType=${type}`} className="group flex w-32 shrink-0 flex-col items-center gap-1.5 rounded-xl border border-border bg-white px-4 py-5 transition hover:border-accent hover:shadow-card sm:w-auto">
                  <Icon className="h-7 w-7 text-primary-700 group-hover:text-accent" aria-hidden="true" />
                  <span className="text-sm font-semibold">{type}</span>
                  <span className="text-xs text-text-muted">{pluralise(count, 'model')}</span>
                </Link>
              );
            })}
            <Link to={`${ROUTES.CARS}?fuelType=Electric`} className="group flex w-32 shrink-0 flex-col items-center gap-1.5 rounded-xl border border-border bg-white px-4 py-5 transition hover:border-green-500 hover:shadow-card sm:w-auto">
              <Zap className="h-7 w-7 text-green-600" aria-hidden="true" />
              <span className="text-sm font-semibold">Electric</span>
              <span className="text-xs text-text-muted">{pluralise(data.evCount, 'model')}</span>
            </Link>
          </div>
        </SectionLayout>

        {data.family.cars.length > 0 && (
          <SectionLayout title="Family cars on a budget" subtitle={`${data.family.title} — editorial shortlist`} action={{ label: 'Family car guide', href: ROUTES.FAMILY_RECOMMENDATIONS }}>
            <CarGrid cars={data.family.cars.slice(0, 4).map(r => r.car)} />
          </SectionLayout>
        )}

        {data.electric.cars.length > 0 && (
          <SectionLayout title="Electric cars" subtitle={`${data.evCount} electric models in the catalogue`} action={{ label: 'All electric cars', href: `${ROUTES.CARS}?fuelType=Electric` }}>
            <CarGrid cars={data.electric.cars.slice(0, 4).map(r => r.car)} />
          </SectionLayout>
        )}

        <SectionLayout title="Popular comparisons" action={{ label: 'Build your own', href: ROUTES.COMPARE }}>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.templates.map(t => (
              <li key={t.id}>
                <Link to={getCompareUrl(t.carIds)} className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-white p-4 transition hover:border-accent hover:shadow-card">
                  <span className="flex items-center gap-2.5">
                    <GitCompare className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span className="text-sm font-semibold leading-snug">
                      {t.carIds.map(carName).join(' vs ')}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-text-muted group-hover:text-accent" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </SectionLayout>

        <SectionLayout title="Upcoming cars" action={data.upcoming.length ? { label: 'All upcoming', href: ROUTES.UPCOMING } : undefined}>
          {data.upcoming.length > 0 ? (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data.upcoming.map(u => (
                <li key={u.id} className="rounded-xl border border-border bg-white p-4">
                  <p className="text-xs text-text-muted">{u.brandName}</p>
                  <p className="font-bold">{u.model}</p>
                  <p className="mt-1 text-xs text-text-secondary">{u.announcementType} · {u.expectedLaunch ?? 'Launch date TBA'}</p>
                  <p className="mt-1 text-sm font-medium">{formatPriceRange(u.expectedPriceMin, u.expectedPriceMax)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-surface-muted px-5 py-6 text-sm text-text-secondary">
              <Clock className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
              No upcoming launches are listed yet. We only add launches with an official announcement or a cited report.
            </div>
          )}
        </SectionLayout>

        <section className="my-12 flex flex-col items-start gap-3 rounded-card border border-border bg-surface-muted p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-success" aria-hidden="true" />
            <div>
              <p className="font-semibold">How we handle data</p>
              <p className="text-sm text-text-secondary">We never guess prices or specs. Anything not yet verified is labelled “Not Available”.</p>
            </div>
          </div>
          <Link to={ROUTES.DATA_SOURCES} className="shrink-0 text-sm font-semibold text-accent hover:underline">Sources & methodology →</Link>
        </section>
      </div>
    </div>
  );
};

export default HomePage;
