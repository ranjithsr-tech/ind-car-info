import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Home, Car, Building2, GitCompare, CalendarClock, Heart , Sparkles } from 'lucide-react';
import { ROUTES } from '@/constants';
import Wordmark from '@/components/common/Wordmark';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

interface MenuItem {
  label: string;
  to: string;
  Icon: React.ElementType;
}

const MENU_ITEMS: MenuItem[] = [
  { label: 'Home',       to: ROUTES.HOME,       Icon: Home },
  { label: 'Cars',       to: ROUTES.CARS,       Icon: Car },
  { label: 'Brands',     to: ROUTES.BRANDS,     Icon: Building2 },
  { label: 'Compare',    to: ROUTES.COMPARE,    Icon: GitCompare },
  { label: 'Find a car', to: ROUTES.RECOMMENDATIONS, Icon: Sparkles },
  { label: 'Upcoming',   to: ROUTES.UPCOMING,   Icon: CalendarClock },
  { label: 'Favourites', to: ROUTES.FAVOURITES, Icon: Heart },
];

const activeLinkClass =
  'bg-accent/10 text-accent font-semibold';
const idleLinkClass =
  'text-text-primary hover:bg-surface-dark hover:text-text-primary';

export default function MobileMenu({ isOpen, onClose }: Props) {
  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer */}
          <motion.aside
            key="drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
            className="fixed inset-y-0 right-0 z-50 flex w-72 flex-col bg-white shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            {/* Header */}
            <div className="flex h-16 items-center justify-between border-b border-border px-5">
              <span className="text-base font-semibold text-text-primary">Menu</span>
              <button
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full text-text-secondary hover:bg-surface-dark hover:text-text-primary transition-colors"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>

            {/* Nav links */}
            <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Mobile navigation">
              <ul className="space-y-1">
                {MENU_ITEMS.map(({ label, to, Icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={to === ROUTES.HOME}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                          isActive ? activeLinkClass : idleLinkClass
                        }`
                      }
                    >
                      <Icon size={18} className="shrink-0 opacity-80" />
                      {label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Footer tag */}
            <div className="border-t border-border px-5 py-4">
              <p className="text-xs text-text-muted"><Wordmark /></p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
