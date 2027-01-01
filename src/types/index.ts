/**
 * Domain model used by the UI, services and hooks.
 * Built from raw JSON by src/repositories/mappers.ts.
 *
 * Convention: `null` = not verified / not available. Never render as 0.
 */

// ─── Enumerations (normalised from raw dataset strings) ───────────────────────

export type FuelType = 'Petrol' | 'Diesel' | 'CNG' | 'Electric' | 'Strong Hybrid';

/** Broad category used for filtering. The dataset's finer label is kept in `segmentLabel`. */
export type BodyType = 'Hatchback' | 'Sedan' | 'SUV' | 'MUV' | 'Pickup';

export type TransmissionType = 'Manual' | 'iMT' | 'AMT' | 'Automatic' | 'CVT' | 'IVT' | 'DCT';

/** Manual vs automatic grouping. iMT has a manual gear lever, so it counts as manual. */
export type TransmissionGroup = 'Manual' | 'Automatic';

/** 'unverified' cars must never be shown as currently on sale. */
export type SaleStatus = 'on-sale' | 'discontinued' | 'unverified';

export type AnnouncementType = 'Confirmed' | 'Media report' | 'Estimate';

export type BrandSegment = 'Mass market' | 'Premium' | 'Luxury' | 'EV' | 'EV premium' | 'Utility' | 'Other';

// ─── Brand ────────────────────────────────────────────────────────────────────

export interface Brand {
  id: string;
  slug: string;
  name: string;
  segment: BrandSegment;
  officialWebsite: string | null;
  logoUrl: string | null;
  lineupVerified: boolean;
}

// ─── Car ──────────────────────────────────────────────────────────────────────

export interface Verification {
  verifiedAt: string | null;
}

export interface PriceInfo extends Verification {
  /** Ex-showroom INR. On-road prices are city-specific and not part of this record. */
  exShowroomMin: number | null;
  exShowroomMax: number | null;
  cityDependent: boolean;
}

export interface DimensionSpec {
  lengthMm: number | null;
  widthMm: number | null;
  heightMm: number | null;
  wheelbaseMm: number | null;
  groundClearanceMm: number | null;
}

/** CNG mileage is quoted per kg, everything else per litre. Never mix the two. */
export type MileageUnit = 'km/l' | 'km/kg';

/**
 * One engine + gearbox combination, as listed in a manufacturer's specification table.
 * A model usually has several (e.g. petrol manual, petrol automatic, diesel, CNG), and
 * power, torque and mileage differ between them.
 */
export interface Powertrain extends Verification {
  id: string;
  /** Short display name, e.g. "1.2L Petrol · Manual". Supplied, or built from the fields. */
  label: string;
  fuel: FuelType | null;
  transmission: TransmissionType | null;
  displacementCc: number | null;
  configuration: string | null;
  /** Power as published: brochures give kW and/or PS (never bhp). No conversion between them. */
  maxPowerKw: number | null;
  maxPowerPs: number | null;
  maxTorqueNm: number | null;
  /** Boot space and tank differ by fuel (CNG tanks use boot space), so they live here. */
  bootSpaceLitres: number | null;
  /** Petrol or diesel tank. */
  fuelTankLitres: number | null;
  /** CNG tank, quoted as water-filling capacity rather than fuel litres. */
  cngTankWaterLitres: number | null;
  /** Manufacturer / ARAI claimed figure in `mileageUnit`. Kept separate from real-world. */
  claimedMileage: number | null;
  realWorldMileage: number | null;
  mileageUnit: MileageUnit;
  batteryKwh: number | null;
  claimedRangeKm: number | null;
  acCharging: string | null;
  dcCharging: string | null;
}

/** Model-level specifications shared by every engine and variant. */
export interface Specifications extends Verification {
  dimensions: DimensionSpec;
  /** How boot space was measured (e.g. "VDA", "ISO V215"). Methods differ between brands. */
  bootSpaceMethod: string | null;
}

export interface Variant {
  id: string;
  name: string;
  fuel: FuelType | null;
  transmission: TransmissionType | null;
  exShowroomPrice: number | null;
  /** Indicative on-road price for onRoadCity only; varies by city. */
  onRoadPrice: number | null;
  onRoadCity: string | null;
  priceVerifiedAt: string | null;
  /** Engine + gearbox this variant is sold with, when the data says so. */
  powertrainId: string | null;
}

export interface NcapRating {
  agency: string;
  protocol: string | null;
  adultRating: number | null;
  childRating: number | null;
  testedVariant: string | null;
  testedAt: string | null;
  sourceUrl: string;
}

export interface SafetyInfo {
  airbags: number | null;
  ncap: NcapRating | null;
}

export interface FeatureLists {
  safety: string[];
  infotainment: string[];
  comfort: string[];
  interior: string[];
  exterior: string[];
}

export interface EditorialPoint {
  text: string;
  category: string | null;
}

export interface Editorial {
  pros: EditorialPoint[];
  cons: EditorialPoint[];
  /** Only populated when the dataset provides a score with a methodology. */
  familySuitability: { score: number | null; reasons: string[]; methodology: string | null };
  bestFor: string[];
}

export interface DataQuality {
  status: string;
  verifiedFields: string[];
  unverifiedFields: string[];
  lastChecked: string | null;
}

export interface Car {
  id: string;
  brandId: string;
  brandName: string;
  brandSlug: string;
  /** Model name, e.g. "Nexon". */
  model: string;
  slug: string;
  modelYear: number | null;
  saleStatus: SaleStatus;
  bodyType: BodyType;
  /** Human-readable dataset label, e.g. "Midsize SUV". */
  segmentLabel: string;
  seatingCapacity: number | null;
  fuelTypes: FuelType[];
  transmissions: TransmissionType[];
  price: PriceInfo;
  specs: Specifications;
  /** Only variants with a verified name. Placeholder records are dropped. */
  variants: Variant[];
  /** Engine and gearbox options with their own power, torque and mileage. */
  powertrains: Powertrain[];
  /** Direct HTTPS image URLs only; index 0 is the primary image. */
  imageUrls: string[];
  officialModelPageUrl: string | null;
  safety: SafetyInfo | null;
  features: FeatureLists | null;
  editorial: Editorial;
  dataQuality: DataQuality;
}

// ─── Upcoming ─────────────────────────────────────────────────────────────────

export interface UpcomingCar {
  id: string;
  brandId: string;
  brandName: string;
  brandSlug: string;
  model: string;
  bodyType: BodyType;
  fuelTypes: FuelType[];
  announcementType: AnnouncementType;
  expectedLaunch: string | null;
  expectedPriceMin: number | null;
  expectedPriceMax: number | null;
  imageUrl: string | null;
  highlights: string[];
  sourceUrl: string | null;
  verifiedAt: string | null;
}

// ─── Comparisons & recommendations ───────────────────────────────────────────

export interface ComparisonTemplate {
  id: string;
  title: string;
  carIds: string[];
  dimensions: string[];
}

export interface RecommendationCollection {
  id: string;
  title: string;
  budgetMax: number | null;
  carIds: string[];
  criteria: string[];
  note: string | null;
}

export interface DataSource {
  id: string;
  name: string;
  url: string;
  type: 'manufacturer' | 'secondary-reference' | 'other';
  notes: string | null;
}

export interface DatasetInfo {
  name: string;
  schemaVersion: string;
  generatedOn: string;
  disclaimer: string;
}

// ─── Filter & search ─────────────────────────────────────────────────────────

export interface CarFilters {
  brands: string[];
  bodyTypes: BodyType[];
  fuelTypes: FuelType[];
  transmissions: TransmissionType[];
  transmissionGroups: TransmissionGroup[];
  minPrice: number | null;
  maxPrice: number | null;
  minSeats: number | null;
  searchQuery: string;
}

export type SortOption = 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc' | 'seats-desc';

export interface SearchSuggestion {
  type: 'car' | 'brand';
  label: string;
  href: string;
}

export interface BudgetCategory {
  id: string;
  label: string;
  min: number;
  max: number | null;
}
