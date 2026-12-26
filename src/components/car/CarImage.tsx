import React from 'react';
import type { BodyType } from '@/types';
import LazyImage from '@/components/common/LazyImage';
import CarIllustration from '@/components/car/CarIllustration';

interface CarImageProps {
  src: string | null;
  bodyType: BodyType;
  alt: string;
  className?: string;
  eager?: boolean;
  /** Hide the "Photo coming soon" caption (small thumbnails). */
  compact?: boolean;
}

/** Car photo with a body-type illustration when the photo is missing or fails to load. */
const CarImage: React.FC<CarImageProps> = ({ src, bodyType, alt, className, eager, compact = false }) => (
  <LazyImage
    src={src}
    alt={alt}
    className={className}
    eager={eager}
    placeholderLabel={compact ? '' : 'Photo coming soon'}
    fallback={<CarIllustration bodyType={bodyType} label={compact ? '' : 'Photo coming soon'} />}
  />
);

export default CarImage;
