import React, { useEffect, useRef, useState } from 'react';
import { Car } from 'lucide-react';

interface LazyImageProps {
  /** Direct HTTPS image URL, or null when no verified image exists. */
  src: string | null;
  alt: string;
  className?: string;
  /** Text shown in the placeholder tile. */
  placeholderLabel?: string;
  /** Load immediately (e.g. above-the-fold hero image). */
  eager?: boolean;
  /** Custom content for missing/broken images (e.g. a body-type illustration). */
  fallback?: React.ReactNode;
}

type LoadState = 'idle' | 'loading' | 'loaded' | 'error';

/**
 * Lazy-loads an external image when it nears the viewport. Missing or broken
 * URLs render a neutral placeholder — never a photo of a different car.
 */
const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt,
  className = '',
  placeholderLabel = 'Image not available',
  eager = false,
  fallback,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(eager);
  const [state, setState] = useState<LoadState>(src ? 'idle' : 'error');

  useEffect(() => {
    setState(src ? 'idle' : 'error');
  }, [src]);

  useEffect(() => {
    if (visible || !src) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [src, visible]);

  return (
    <div ref={ref} className={`relative overflow-hidden bg-surface-dark ${className}`}>
      {src && state !== 'loaded' && state !== 'error' && (
        <div className="absolute inset-0 animate-pulse bg-gray-200" aria-hidden="true" />
      )}

      {src && visible && state !== 'error' && (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setState('loaded')}
          onError={() => setState('error')}
          className={`h-full w-full object-cover transition-opacity duration-300 ${state === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
        />
      )}

      {state === 'error' && (
        <div
          {...(alt ? { role: 'img', 'aria-label': `${alt}${placeholderLabel ? ` — ${placeholderLabel.toLowerCase()}` : ''}` } : { 'aria-hidden': true })}
          className={fallback ? 'absolute inset-0' : 'absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400'}
        >
          {fallback ?? (<><Car className="h-10 w-10" strokeWidth={1.25} aria-hidden="true" />
          <span className="mt-1.5 text-2xs font-medium uppercase tracking-wide">{placeholderLabel}</span></>)}
        </div>
      )}
    </div>
  );
};

export default LazyImage;
