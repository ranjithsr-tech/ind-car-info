import { useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X, Car, Building2, Clock } from 'lucide-react';
import { useSearch } from '@/hooks/useSearch';
import { ROUTES } from '@/constants';
import type { SearchSuggestion } from '@/types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

function SuggestionIcon({ type }: { type: SearchSuggestion['type'] }) {
  return type === 'brand'
    ? <Building2 size={16} className="shrink-0 text-primary-500" />
    : <Car size={16} className="shrink-0 text-primary-600" />;
}

export default function SearchBar({ isOpen, onClose }: Props) {
  const navigate                             = useNavigate();
  const inputRef                             = useRef<HTMLInputElement>(null);
  const containerRef                         = useRef<HTMLDivElement>(null);
  const { query, setQuery, suggestions, recentSearches, commitSearch } = useSearch();

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      // slight delay so the animation starts first
      const id = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(id);
    }
  }, [isOpen]);

  // Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Click-outside — only on the overlay, not the panel itself
  const handleOverlayClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleClose();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleClose = useCallback(() => {
    setQuery('');
    onClose();
  }, [onClose, setQuery]);

  const handleSuggestionClick = useCallback(
    (s: SearchSuggestion) => {
      commitSearch(s.label);
      navigate(s.href);
      handleClose();
    },
    [commitSearch, navigate, handleClose]
  );

  const handleRecentClick = useCallback(
    (term: string) => {
      setQuery(term);
      inputRef.current?.focus();
    },
    [setQuery]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!query.trim()) return;
      commitSearch(query.trim());
      navigate(`${ROUTES.CARS}?q=${encodeURIComponent(query.trim())}`);
      handleClose();
    },
    [query, commitSearch, navigate, handleClose]
  );

  const showSuggestions = query.trim().length >= 2 && suggestions.length > 0;
  const showRecent      = query.trim().length < 2 && recentSearches.length > 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="search-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex flex-col items-center bg-black/50 backdrop-blur-sm pt-14 px-4"
          onClick={handleOverlayClick}
          aria-modal="true"
          role="dialog"
          aria-label="Search"
        >
          {/* Search panel */}
          <motion.div
            ref={containerRef}
            initial={{ y: -16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden"
          >
            {/* Input row */}
            <form onSubmit={handleSubmit} className="flex items-center gap-3 px-4 py-3 border-b border-border">
              <Search size={20} className="shrink-0 text-text-muted" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search cars, brands…"
                className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-muted outline-none"
                autoComplete="off"
                aria-label="Search query"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-text-muted hover:bg-surface-dark hover:text-text-primary transition-colors"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-secondary hover:bg-surface-dark transition-colors"
                aria-label="Close search"
              >
                <X size={16} />
              </button>
            </form>

            {/* Suggestions list */}
            {showSuggestions && (
              <ul className="max-h-80 overflow-y-auto py-2" role="listbox" aria-label="Suggestions">
                {suggestions.map((s, i) => (
                  <li key={i} role="option" aria-selected="false">
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-muted transition-colors"
                      onClick={() => handleSuggestionClick(s)}
                    >
                      <SuggestionIcon type={s.type} />
                      <span className="flex-1 text-sm text-text-primary">{s.label}</span>
                      <span className="text-xs capitalize text-text-muted">{s.type}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Recent searches */}
            {showRecent && (
              <div className="py-2">
                <p className="px-4 pb-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Recent searches
                </p>
                <ul>
                  {recentSearches.map((term, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-muted transition-colors"
                        onClick={() => handleRecentClick(term)}
                      >
                        <Clock size={15} className="shrink-0 text-text-muted" />
                        <span className="text-sm text-text-secondary">{term}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Empty hint */}
            {!showSuggestions && !showRecent && query.trim().length >= 2 && (
              <div className="px-4 py-6 text-center text-sm text-text-muted">
                No results for &ldquo;{query}&rdquo;. Press Enter to search all cars.
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
