/**
 * Raw JSON schema (dataset schemaVersion 1.0.0).
 *
 * These types mirror the files in src/data/*.json exactly and are used ONLY by
 * the mappers in src/repositories/mappers.ts. UI code must use the domain types
 * in src/types/index.ts instead.
 *
 * `null` means "not yet verified". It must never be displayed as zero.
 * Fields marked optional are not present in the starter dataset but are read
 * if a later enrichment adds them (see docs/DATA_SCHEMA.md).
 */

export interface RawBrand {
  id: string;
  name: string;
  segment: string;
  officialWebsite: string | null;
  market: string;
  status: string;
  logoUrl?: string | null;
}

export interface RawSourceRef {
  verifiedAt?: string | null;
}

export interface RawPrice extends RawSourceRef {
  currency: string;
  exShowroomMin: number | null;
  exShowroomMax: number | null;
  priceLastVerified: string | null;
  cityDependent: boolean;
}

export interface RawSpecifications extends RawSourceRef {
  /**
   * The starter dataset's model-level engine, mileage and battery fields are NOT read: they
   * don't say which unit or engine they refer to. Use `powertrains` on the car instead.
   */
  engine: {
    displacementCc: number | null;
    configuration: string | null;
    maxPower: number | null;
    maxTorque: number | null;
  };
  dimensionsMm: {
    length: number | null;
    width: number | null;
    height: number | null;
    wheelbase: number | null;
    groundClearance: number | null;
  };
  /** Default for every powertrain that doesn't give its own value. */
  bootSpaceLitres: number | null;
  fuelTankLitres: number | null;
  /** "VDA", "ISO V215", ... as stated in the brochure footnote. */
  bootSpaceMethod?: string | null;
  /** km/l (petrol/diesel/hybrid) */
  claimedMileage: number | null;
  /** km/l */
  realWorldMileage: number | null;
  battery: {
    capacityKwh: number | null;
    claimedRangeKm: number | null;
    charging: { ac: string | null; dc: string | null };
  };
}

/**
 * One engine + gearbox combination (a row of a manufacturer's specification table).
 * Not in the starter dataset; added as data is entered.
 */
export interface RawPowertrain extends RawSourceRef {
  id: string;
  /** Optional display name; otherwise built from fuel, displacement and gearbox. */
  name?: string | null;
  fuel: string | null;
  transmission: string | null;
  displacementCc?: number | null;
  configuration?: string | null;
  /** As published: kW and/or PS. Enter only what the brochure states; no conversion. */
  maxPowerKw?: number | null;
  maxPowerPs?: number | null;
  /** Nm */
  maxTorque?: number | null;
  /** Litres. Own value, else the model-level default in `specifications`. */
  bootSpaceLitres?: number | null;
  /** Petrol or diesel tank, litres. */
  fuelTankLitres?: number | null;
  /** CNG tank, water-filling capacity in litres. */
  cngTankWaterLitres?: number | null;
  /** km/l, or km/kg for CNG. */
  claimedMileage?: number | null;
  realWorldMileage?: number | null;
  batteryKwh?: number | null;
  claimedRangeKm?: number | null;
  charging?: { ac: string | null; dc: string | null };
}

export interface RawVariant {
  id: string;
  name: string | null;
  fuel: string | null;
  transmission: string | null;
  /** Id of an entry in the car's `powertrains`. */
  powertrainId?: string | null;
  priceExShowroomINR: number | null;
  /** On-road price as shown for a default city (see onRoadCity). Indicative only. */
  priceOnRoadINR?: number | null;
  onRoadCity?: string | null;
  dataStatus?: string;
  priceVerifiedAt?: string | null;
}

export interface RawImages {
  exteriorImageUrl: string | null;
  interiorImageUrl: string | null;
  galleryImageUrls: string[];
  officialModelPageUrl: string | null;
  imageUsageNote?: string;
}

export interface RawEditorialPoint {
  text: string;
  category?: string;
}

export interface RawEditorial {
  pros: (string | RawEditorialPoint)[];
  cons: (string | RawEditorialPoint)[];
  familySuitability: { score: number | null; reasons: string[]; methodology?: string | null };
  bestFor: string[];
}

export interface RawSafety {
  airbags: number | null;
  ncap: {
    agency: string;
    protocol: string | null;
    adultRating: number | null;
    childRating: number | null;
    testedVariant: string | null;
    testedAt: string | null;
    sourceUrl: string;
  } | null;
}

export interface RawFeatureLists {
  safety?: string[];
  infotainment?: string[];
  comfort?: string[];
  interior?: string[];
  exterior?: string[];
}

export interface RawDataQuality {
  status: string;
  verifiedFields: string[];
  unverifiedFields: string[];
  lastChecked: string | null;
}

export interface RawCar {
  id: string;
  brandId: string;
  name: string;
  modelYear: number | null;
  marketStatus: string;
  bodyType: string;
  seatingCapacity: number | null;
  fuelTypes: string[];
  transmissionTypes: string[];
  price: RawPrice;
  specifications: RawSpecifications;
  variants: RawVariant[];
  powertrains?: RawPowertrain[];
  images: RawImages;
  editorial: RawEditorial;
  dataQuality: RawDataQuality;
  safety?: RawSafety;
  features?: RawFeatureLists;
}

export interface RawComparison {
  id: string;
  title: string;
  carIds: string[];
  comparisonDimensions: string[];
  winnerByUseCase: Record<string, string>;
}

export interface RawRecommendation {
  id: string;
  title: string;
  budgetMaxINR?: number;
  recommendedCarIds: string[];
  criteria: string[];
  note?: string;
}

export interface RawSource {
  id: string;
  name: string;
  url: string;
  type: string;
  notes?: string;
}

/** src/data/image-overrides.json — temporary self-hosted images (paths relative to the site base). */
export interface RawImageOverrides {
  cars?: Record<string, { images?: string[]; credit?: string }>;
  hero?: string[];
}

export interface RawUpcomingCar {
  id: string;
  brandId: string;
  name: string;
  bodyType: string;
  fuelTypes: string[];
  /** confirmed = official announcement; media-report; estimate */
  announcementType: string;
  expectedLaunch: string | null;
  expectedPriceMinINR: number | null;
  expectedPriceMaxINR: number | null;
  imageUrl: string | null;
  highlights: string[];
  sourceUrl: string | null;
  verifiedAt: string | null;
}
