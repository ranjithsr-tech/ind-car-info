import { Link } from 'react-router-dom';
import { Car } from 'lucide-react';
import { ROUTES, APP_TAGLINE } from '@/constants';

interface FooterLink {
  label: string;
  to: string;
}

const QUICK_LINKS: FooterLink[] = [
  { label: 'Home',       to: ROUTES.HOME },
  { label: 'Cars',       to: ROUTES.CARS },
  { label: 'Compare',    to: ROUTES.COMPARE },
  { label: 'Upcoming',   to: ROUTES.UPCOMING },
];

const CAR_TYPES: FooterLink[] = [
  { label: 'Hatchback', to: `${ROUTES.CARS}?bodyType=Hatchback` },
  { label: 'Sedan',     to: `${ROUTES.CARS}?bodyType=Sedan` },
  { label: 'SUV',       to: `${ROUTES.CARS}?bodyType=SUV` },
  { label: 'Electric',  to: `${ROUTES.CARS}?fuelType=Electric` },
];

const ABOUT_LINKS: FooterLink[] = [
  { label: 'Recommendations', to: ROUTES.RECOMMENDATIONS },
  { label: 'Favourites',      to: ROUTES.FAVOURITES },
  { label: 'Data sources',    to: ROUTES.DATA_SOURCES },
];

const CURRENT_YEAR = new Date().getFullYear();

function FooterLinkList({ items }: { items: FooterLink[] }) {
  return (
    <ul className="mt-4 space-y-2.5">
      {items.map(({ label, to }) => (
        <li key={to}>
          <Link
            to={to}
            className="text-sm text-slate-400 hover:text-white transition-colors duration-150"
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function FooterHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500">
      {children}
    </h3>
  );
}

export default function Footer() {
  return (
    <footer className="bg-primary-900 text-white">
      {/* Main columns */}
      <div className="mx-auto max-w-container px-4 sm:px-6 py-14 md:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">

          {/* ── Column 1: Brand ── */}
          <div>
            <Link
              to={ROUTES.HOME}
              className="inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              aria-label="CarVista India home"
            >
              <span className="flex items-center justify-center rounded-md bg-accent p-1.5 text-white">
                <Car size={18} strokeWidth={2.5} />
              </span>
              <span className="text-lg font-extrabold tracking-tight">
                CarVista <span className="text-accent">India</span>
              </span>
            </Link>

            <p className="mt-3 text-sm font-medium text-slate-300">{APP_TAGLINE}</p>

            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              India's most comprehensive car comparison platform. Research, compare and discover the
              perfect car across every segment and budget.
            </p>
          </div>

          {/* ── Column 2: Quick Links ── */}
          <div>
            <FooterHeading>Quick Links</FooterHeading>
            <FooterLinkList items={QUICK_LINKS} />
          </div>

          {/* ── Column 3: Car Types ── */}
          <div>
            <FooterHeading>Car Types</FooterHeading>
            <FooterLinkList items={CAR_TYPES} />
          </div>

          {/* ── Column 4: About ── */}
          <div>
            <FooterHeading>About</FooterHeading>
            <FooterLinkList items={ABOUT_LINKS} />
          </div>

        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-primary-800">
        <div className="mx-auto max-w-container px-4 sm:px-6 py-4 flex flex-col items-center gap-1 sm:flex-row sm:justify-between">
          <p className="text-xs text-slate-500">
            © {CURRENT_YEAR} CarVista India. All rights reserved.
          </p>
          <p className="text-xs text-slate-600">
            Prices shown are ex-showroom where verified. Catalogue details are being verified against official sources.
          </p>
        </div>
      </div>
    </footer>
  );
}
