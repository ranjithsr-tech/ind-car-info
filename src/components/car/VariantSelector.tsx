import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import type { Variant } from '@/types';
import { formatPrice } from '@/utils/format';

interface VariantSelectorProps {
  variants: Variant[];
  selectedVariantId: string;
  onChange: (variantId: string) => void;
}

const VariantSelector: React.FC<VariantSelectorProps> = ({
  variants,
  selectedVariantId,
  onChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  if (variants.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        Select Variant
      </span>
      <div
        ref={containerRef}
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Car variants"
      >
        {variants.map(variant => {
          const isActive = variant.id === selectedVariantId;
          return (
            <button
              key={variant.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(variant.id)}
              className={`relative shrink-0 rounded-xl border px-4 py-2.5 text-left transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isActive
                  ? 'border-accent bg-accent-light text-accent'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="variant-active-bg"
                  className="absolute inset-0 rounded-xl bg-accent-light"
                  style={{ zIndex: -1 }}
                  transition={{ type: 'spring', duration: 0.3, bounce: 0.15 }}
                />
              )}
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold leading-tight">
                  {variant.name}
                </span>
                <span
                  className={`text-xs leading-tight ${
                    isActive ? 'text-accent' : 'text-gray-500'
                  }`}
                >
                  {variant.exShowroomPrice !== null
                    ? formatPrice(variant.exShowroomPrice)
                    : [variant.fuel, variant.transmission].filter(Boolean).join(' · ') || 'Details pending'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default VariantSelector;
