import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, Users, Building2, Route, Zap } from 'lucide-react';
import { recommendationService } from '@/services/RecommendationService';
import { usePageMeta } from '@/hooks/usePageMeta';
import { ROUTES } from '@/constants';
import RecommendationGroupView from '@/components/recommendation/RecommendationGroupView';

const HUB = [
  { to: ROUTES.BUDGET_RECOMMENDATIONS, icon: Wallet, title: 'By budget', text: 'Cars that fit a starting-price budget, from under ₹5 lakh to above ₹25 lakh.' },
  { to: ROUTES.FAMILY_RECOMMENDATIONS, icon: Users, title: 'Family cars', text: 'Families of four or five, 7-seaters, budget picks and family SUVs.' },
  { to: '#city', icon: Building2, title: 'City driving', text: 'Lower running-cost picks for daily commutes.' },
  { to: '#highway', icon: Route, title: 'Highway travel', text: 'Models suited to long-distance use.' },
  { to: '#electric', icon: Zap, title: 'Electric', text: 'EV shortlist and every electric model we list.' },
];

const RecommendationsPage: React.FC = () => {
  usePageMeta('Car recommendations', 'Shortlists of cars for city driving, highway travel, families, EV buyers and every budget.');
  const groups = useMemo(() => [
    { anchor: 'city', group: recommendationService.getBestCityCars() },
    { anchor: 'highway', group: recommendationService.getBestHighwayCars() },
    { anchor: 'electric', group: recommendationService.getBestElectricCars() },
  ], []);

  return (
    <div className="py-8">
      <h1 className="text-2xl font-bold sm:text-3xl">Find the right car for you</h1>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">Shortlists built from verified catalogue data and editorial picks. Each list states how it was made.</p>

      <nav aria-label="Recommendation categories" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {HUB.map(({ to, icon: Icon, title, text }) => {
          const inner = (
            <>
              <Icon className="h-6 w-6 text-accent" aria-hidden="true" />
              <span className="mt-3 block font-bold text-text-primary">{title}</span>
              <span className="mt-1 block text-xs leading-relaxed text-text-secondary">{text}</span>
            </>
          );
          const cls = 'block h-full rounded-card border border-border bg-white p-5 transition hover:border-accent hover:shadow-card';
          return to.startsWith('#')
            ? <a key={title} href={to} className={cls}>{inner}</a>
            : <Link key={title} to={to} className={cls}>{inner}</Link>;
        })}
      </nav>

      {groups.map(({ anchor, group }) => (
        <div key={anchor} id={anchor} className="mt-12 scroll-mt-24">
          <RecommendationGroupView group={group} />
        </div>
      ))}
    </div>
  );
};

export default RecommendationsPage;
