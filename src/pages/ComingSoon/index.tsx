import React, { useEffect } from 'react';
import { APP_NAME } from '@/constants/brand';
import Wordmark from '@/components/common/Wordmark';

/**
 * Shown to visitors while the site is under development. Deliberately says nothing about
 * what the site will offer: just the name and "Launching soon".
 */
const ComingSoon: React.FC = () => {
  useEffect(() => {
    document.title = `${APP_NAME} — Launching soon`;
    // Keep search engines from indexing the unfinished site.
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    return () => robots.remove();
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-hero-gradient px-6 text-center text-white">
      <p className="text-4xl font-extrabold tracking-tight sm:text-5xl"><Wordmark /></p>
      <h1 className="rounded-full border border-white/20 bg-white/10 px-6 py-2 text-base font-semibold tracking-wide sm:text-lg">
        Launching soon
      </h1>
    </main>
  );
};

export default ComingSoon;
