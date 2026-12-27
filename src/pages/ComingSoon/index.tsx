import React, { useEffect } from 'react';
import { GitCompare, IndianRupee, Users } from 'lucide-react';
import { APP_NAME } from '@/constants';
import CarIllustration from '@/components/car/CarIllustration';

const HIGHLIGHTS = [
  { icon: GitCompare, text: 'Compare up to four cars side by side' },
  { icon: IndianRupee, text: 'Find cars that fit your budget' },
  { icon: Users, text: 'Shortlist cars that suit your family' },
];

/** Shown to visitors while the site is under development. */
const ComingSoon: React.FC = () => {
  useEffect(() => {
    document.title = `${APP_NAME} — launching soon`;
    // Keep search engines from indexing the unfinished site.
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    return () => robots.remove();
  }, []);

  const [first, second] = APP_NAME.split(' ');

  return (
    <main className="flex min-h-screen flex-col bg-hero-gradient text-white">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-2xl font-extrabold tracking-tight">
          {first} <span className="text-accent">{second}</span>
        </p>

        <div className="my-10 w-full max-w-sm overflow-hidden rounded-2xl opacity-90" style={{ aspectRatio: '16 / 9' }}>
          <CarIllustration bodyType="SUV" label="" />
        </div>

        <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">We’re getting things ready</h1>
        <p className="mt-4 max-w-xl text-base text-blue-100 sm:text-lg">
          A simple way to discover and compare cars sold in India is on its way. We’re adding car details and
          checking every price and specification before we open the doors.
        </p>
        <p className="mt-6 inline-flex rounded-full border border-white/20 bg-white/10 px-5 py-2 text-sm font-semibold tracking-wide">
          Launching soon
        </p>

        <ul className="mt-12 grid w-full gap-3 sm:grid-cols-3">
          {HIGHLIGHTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-blue-50">
              <Icon className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
      </div>
      <footer className="pb-6 text-center text-xs text-blue-200/70">© {new Date().getFullYear()} {APP_NAME}</footer>
    </main>
  );
};

export default ComingSoon;
