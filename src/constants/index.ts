import type { BodyType, BudgetCategory, FuelType, SortOption, TransmissionGroup, TransmissionType } from '@/types';

/** Brands with no catalogue models are hidden everywhere until this is set to true. */
export const SHOW_BRANDS_WITHOUT_MODELS = false;

export const BUDGET_CATEGORIES: BudgetCategory[] = [
  { id: 'under-5l',  label: 'Under ₹5 Lakh',  min: 0,       max: 500000 },
  { id: 'under-8l',  label: 'Under ₹8 Lakh',  min: 0,       max: 800000 },
  { id: 'under-10l', label: 'Under ₹10 Lakh', min: 0,       max: 1000000 },
  { id: 'under-15l', label: 'Under ₹15 Lakh', min: 0,       max: 1500000 },
  { id: 'under-20l', label: 'Under ₹20 Lakh', min: 0,       max: 2000000 },
  { id: 'under-25l', label: 'Under ₹25 Lakh', min: 0,       max: 2500000 },
  { id: 'above-25l', label: 'Above ₹25 Lakh', min: 2500000, max: null },
];

export const BODY_TYPES: readonly BodyType[] = ['Hatchback', 'Sedan', 'SUV', 'MUV', 'Pickup'];
export const FUEL_TYPES: readonly FuelType[] = ['Petrol', 'Diesel', 'CNG', 'Strong Hybrid', 'Electric'];
export const TRANSMISSION_TYPES: readonly TransmissionType[] = ['Manual', 'iMT', 'AMT', 'Automatic', 'CVT', 'IVT', 'DCT'];
export const TRANSMISSION_GROUPS: readonly TransmissionGroup[] = ['Manual', 'Automatic'];
export const SEATING_OPTIONS: readonly number[] = [4, 5, 6, 7];

export const SORT_OPTIONS: readonly { value: SortOption; label: string }[] = [
  { value: 'name-asc',   label: 'Name: A to Z' },
  { value: 'name-desc',  label: 'Name: Z to A' },
  { value: 'price-asc',  label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'seats-desc', label: 'Most seats' },
];

// Brand name and the coming-soon gate live in ./brand so the visitor bundle stays free of product text.
export { APP_NAME, BRAND_PARTS, COMING_SOON, PREVIEW_PARAM } from './brand';
export const APP_TAGLINE = 'Discover & Compare Cars in India';

export const ROUTES = {
  HOME: '/',
  CARS: '/cars',
  CAR_DETAIL: '/cars/:brandSlug/:modelSlug',
  BRANDS: '/brands',
  BRAND_DETAIL: '/brands/:brandSlug',
  COMPARE: '/compare',
  RECOMMENDATIONS: '/recommendations',
  BUDGET_RECOMMENDATIONS: '/recommendations/budget',
  FAMILY_RECOMMENDATIONS: '/recommendations/family',
  UPCOMING: '/upcoming',
  FAVOURITES: '/favourites',
  DATA_SOURCES: '/about/data',
} as const;

export const MAX_COMPARE_CARS = 4;
export const MIN_COMPARE_CARS = 2;
export const CARS_PER_PAGE = 12;
export const RECENT_VIEWS_LIMIT = 6;
export const RECENT_SEARCHES_LIMIT = 5;

// Keys keep the old "carvista_" prefix on purpose: renaming them would wipe
// visitors' saved cars, compare list and preview access.
export const LOCALSTORAGE_KEYS = {
  FAVOURITES: 'carvista_favourites',
  RECENT_VIEWS: 'carvista_recent_views',
  RECENT_SEARCHES: 'carvista_recent_searches',
  COMPARE_SELECTION: 'carvista_compare',
} as const;
