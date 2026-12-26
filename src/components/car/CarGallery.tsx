import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import LazyImage from '@/components/common/LazyImage';

interface CarGalleryProps {
  images: string[];
  alt: string;
}

/** Main image + thumbnails. With no verified images, shows a single placeholder tile. */
const CarGallery: React.FC<CarGalleryProps> = ({ images, alt }) => {
  const [active, setActive] = useState(0);
  const current = images[active] ?? null;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative w-full overflow-hidden rounded-xl" style={{ aspectRatio: '16 / 9' }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0"
          >
            <LazyImage src={current} alt={`${alt} — image ${active + 1}`} className="h-full w-full" eager placeholderLabel="Verified image pending" />
          </motion.div>
        </AnimatePresence>
        {images.length > 1 && (
          <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-xs tabular-nums text-white">
            {active + 1} / {images.length}
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide" aria-label="Image thumbnails">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                i === active ? 'border-accent' : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <LazyImage src={src} alt="" className="h-full w-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default CarGallery;
