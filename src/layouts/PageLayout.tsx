import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '@/components/navigation/Navbar';
import Footer from '@/components/navigation/Footer';
import { useCompareSelection } from '@/hooks/useCompareSelection';

/** Routes that render full-bleed and manage their own containers. */
const FULL_BLEED = new Set(['/']);

/**
 * Root layout: skip link → Navbar → main (animated per route) → Footer.
 */
export default function PageLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { compareIds } = useCompareSelection();
  const trayVisible = compareIds.length > 0 && !pathname.startsWith('/compare');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={`flex min-h-screen flex-col bg-surface-muted ${trayVisible ? 'pb-16' : ''}`}>
      <a href="#main" className="sr-only z-[60] rounded bg-white px-3 py-2 text-sm font-semibold focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <Navbar />
      <motion.main
        id="main"
        key={pathname}
        className="flex-1"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
      >
        {FULL_BLEED.has(pathname) ? children : (
          <div className="mx-auto w-full max-w-container px-4 sm:px-6">{children}</div>
        )}
      </motion.main>
      <Footer />
    </div>
  );
}
