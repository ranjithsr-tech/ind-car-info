import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

type Background = 'none' | 'white' | 'muted';

interface ActionLink {
  label: string;
  href: string;
}

interface Props {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  background?: Background;
  action?: ActionLink;
}

const bgClass: Record<Background, string> = {
  none: '',
  white: 'bg-white',
  muted: 'bg-surface-muted',
};

/**
 * Generic section wrapper with optional heading, subtitle, and "View All" action.
 * Callers choose 'white' or 'muted' background; defaults to transparent.
 */
export default function SectionLayout({
  title,
  subtitle,
  children,
  className = '',
  background = 'none',
  action,
}: Props) {
  const hasHeader = Boolean(title ?? subtitle ?? action);

  return (
    <section className={`py-8 md:py-10 ${bgClass[background]} ${className}`}>
      <div className="mx-auto w-full max-w-container px-4 sm:px-6">

        {/* Section header */}
        {hasHeader && (
          <div className="mb-8 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              {title && (
                <h2 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-1.5 text-sm text-text-secondary sm:text-base">{subtitle}</p>
              )}
            </div>

            {action && (
              <Link
                to={action.href}
                className="mt-3 inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-500 transition-colors sm:mt-0"
              >
                {action.label}
                <ArrowRight size={15} />
              </Link>
            )}
          </div>
        )}

        {children}
      </div>
    </section>
  );
}
