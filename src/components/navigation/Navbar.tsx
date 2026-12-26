import { useState, useRef, useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Car, Heart, GitCompare, Search, Menu } from 'lucide-react';
import { ROUTES, APP_NAME } from '@/constants';
import { useCompareSelection } from '@/hooks/useCompareSelection';
import MobileMenu from './MobileMenu';
import SearchBar from './SearchBar';

interface NavItem {
  label: string;
  to: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Cars',      to: ROUTES.CARS },
  { label: 'Brands',    to: ROUTES.BRANDS },
  { label: 'Compare',   to: ROUTES.COMPARE },
  { label: 'Find a car', to: ROUTES.RECOMMENDATIONS },
  { label: 'Upcoming',  to: ROUTES.UPCOMING },
];

const activeLinkClass =
  'text-accent font-semibold border-b-2 border-accent pb-0.5';
const idleLinkClass =
  'text-text-secondary hover:text-text-primary transition-colors duration-150 font-medium';

export default function Navbar() {
  const [mobileOpen, setMobileOpen]   = useState(false);
  const [searchOpen, setSearchOpen]   = useState(false);
  const searchBtnRef                  = useRef<HTMLButtonElement>(null);
  const { compareIds }                = useCompareSelection();
  const compareCount                  = compareIds.length;

  // close mobile menu on route change isn't handled here — consumers can rely
  // on MobileMenu's onClose calling setMobileOpen(false)

  // Prevent body scroll when mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const [brand, india] = APP_NAME.split(' ');

  return (
    <>
      <header className="sticky top-0 z-40 bg-white shadow-nav">
        <div className="mx-auto max-w-container px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-4">

            {/* ── Logo ── */}
            <Link
              to={ROUTES.HOME}
              className="flex shrink-0 items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 rounded"
              aria-label={`${APP_NAME} home`}
            >
              <span className="flex items-center justify-center rounded-md bg-accent p-1.5 text-white">
                <Car size={18} strokeWidth={2.5} />
              </span>
              <span className="text-xl font-extrabold leading-none tracking-tight text-text-primary">
                {brand}
                <span className="text-accent ml-0.5">{india ? ` ${india}` : ''}</span>
              </span>
            </Link>

            {/* ── Desktop nav ── */}
            <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
              {NAV_ITEMS.map(({ label, to }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `text-sm ${isActive ? activeLinkClass : idleLinkClass}`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>

            {/* ── Desktop actions ── */}
            <div className="hidden md:flex items-center gap-1">
              {/* Search */}
              <button
                ref={searchBtnRef}
                onClick={() => setSearchOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-surface-muted hover:text-text-primary transition-colors"
                aria-label="Open search"
              >
                <Search size={18} />
              </button>

              {/* Favourites */}
              <Link
                to={ROUTES.FAVOURITES}
                className="flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-surface-muted hover:text-text-primary transition-colors"
                aria-label="Favourites"
              >
                <Heart size={18} />
              </Link>

              {/* Compare badge */}
              <Link
                to={ROUTES.COMPARE}
                className="relative flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-surface-muted hover:text-text-primary transition-colors"
                aria-label={`Compare${compareCount > 0 ? ` (${compareCount} cars selected)` : ''}`}
              >
                <GitCompare size={18} />
                {compareCount > 0 && (
                  <span
                    className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white leading-none"
                    aria-hidden="true"
                  >
                    {compareCount}
                  </span>
                )}
              </Link>
            </div>

            {/* ── Mobile: search + hamburger ── */}
            <div className="flex md:hidden items-center gap-1">
              <button
                onClick={() => setSearchOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-surface-muted transition-colors"
                aria-label="Open search"
              >
                <Search size={18} />
              </button>
              <button
                onClick={() => setMobileOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-surface-muted transition-colors"
                aria-label="Open menu"
              >
                <Menu size={20} />
              </button>
            </div>

          </div>
        </div>
      </header>

      <MobileMenu isOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <SearchBar  isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
