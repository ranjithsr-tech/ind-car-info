/**
 * Raw JSON → domain mappers.
 *
 * This is the only module that knows the raw dataset shape. It also defends the
 * UI against bad data: wrong types become null, non-HTTPS image URLs are
 * dropped, and unknown enum strings are ignored rather than guessed.
 */
import type {
  RawBrand, RawCar, RawComparison, RawPowertrain, RawRecommendation, RawSource, RawUpcomingCar, RawVariant,
  RawEditorialPoint,
} from '@/types/raw';
import type {
  AnnouncementType, BodyType, Brand, BrandSegment, Car, ComparisonTemplate, DataSource,
  EditorialPoint, FeatureLists, FuelType, Powertrain, RecommendationCollection, SaleStatus, SafetyInfo,
  TransmissionType, UpcomingCar, Variant,
} from '@/types';

// ─── Primitive guards ────────────────────────────────────────────────────────

export function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/** Positive numbers only — a price, dimension or capacity of 0 is treated as missing. */
export function posNum(v: unknown): number | null {
  const n = num(v);
  return n !== null && n > 0 ? n : null;
}

export function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null;
}

export function httpsUrl(v: unknown): string | null {
  const s = str(v);
  if (!s) return null;
  try {
    return new URL(s).protocol === 'https:' ? s : null;
  } catch {
    return null;
  }
}

const LOCAL_IMAGE = /^images\/[a-z0-9/_-]+\.(jpe?g|png|webp|avif)$/i;

/**
 * Self-hosted image under public/, e.g. "images/cars/x.jpg" → "/ind-car-info/images/cars/x.jpg".
 * Only plain relative paths inside images/ are accepted (no "..", no absolute or protocol URLs).
 */
export function localImageUrl(v: unknown, base: string): string | null {
  const s = str(v);
  if (!s || !LOCAL_IMAGE.test(s) || s.includes('..')) return null;
  return `${base.endsWith('/') ? base : `${base}/`}${s}`;
}

// ─── Enum normalisation ──────────────────────────────────────────────────────

const FUEL_MAP: Record<string, FuelType> = {
  petrol: 'Petrol',
  diesel: 'Diesel',
  cng: 'CNG',
  electric: 'Electric',
  'strong-hybrid': 'Strong Hybrid',
};

const TRANSMISSION_MAP: Record<string, TransmissionType> = {
  manual: 'Manual',
  imt: 'iMT',
  amt: 'AMT',
  automatic: 'Automatic',
  cvt: 'CVT',
  ivt: 'IVT',
  dct: 'DCT',
};

/** Dataset body labels → filter category. Electric variants of a body style keep that body style. */
const BODY_MAP: Record<string, BodyType> = {
  hatchback: 'Hatchback',
  'premium-hatchback': 'Hatchback',
  'electric-hatchback': 'Hatchback',
  sedan: 'Sedan',
  'compact-sedan': 'Sedan',
  'electric-sedan': 'Sedan',
  suv: 'SUV',
  'micro-suv': 'SUV',
  'compact-suv': 'SUV',
  'midsize-suv': 'SUV',
  'full-size-suv': 'SUV',
  'off-road-suv': 'SUV',
  'coupe-suv': 'SUV',
  'electric-suv': 'SUV',
  'electric-coupe-suv': 'SUV',
  crossover: 'SUV',
  'electric-crossover': 'SUV',
  muv: 'MUV',
  'premium-muv': 'MUV',
  'luxury-mpv': 'MUV',
  'electric-mpv': 'MUV',
  pickup: 'Pickup',
};

const SEGMENT_MAP: Record<string, BrandSegment> = {
  'mass-market': 'Mass market',
  premium: 'Premium',
  luxury: 'Luxury',
  ev: 'EV',
  'ev-premium': 'EV premium',
  utility: 'Utility',
};

const ANNOUNCEMENT_MAP: Record<string, AnnouncementType> = {
  confirmed: 'Confirmed',
  'media-report': 'Media report',
  estimate: 'Estimate',
};

const ACRONYMS = new Set(['suv', 'muv', 'mpv', 'ev']);

export function humaniseLabel(raw: string): string {
  return raw
    .split('-')
    .map(w => (ACRONYMS.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

function mapEnumList<T>(values: unknown, map: Record<string, T>): T[] {
  if (!Array.isArray(values)) return [];
  const out: T[] = [];
  for (const v of values) {
    const m = typeof v === 'string' ? map[v.toLowerCase()] : undefined;
    if (m !== undefined && !out.includes(m)) out.push(m);
  }
  return out;
}

export function mapFuel(v: unknown): FuelType | null {
  return typeof v === 'string' ? FUEL_MAP[v.toLowerCase()] ?? null : null;
}

export function mapTransmission(v: unknown): TransmissionType | null {
  return typeof v === 'string' ? TRANSMISSION_MAP[v.toLowerCase()] ?? null : null;
}

export function mapBodyType(v: string): BodyType | null {
  return BODY_MAP[v.toLowerCase()] ?? null;
}

export function mapSaleStatus(v: unknown): SaleStatus {
  const s = typeof v === 'string' ? v.toLowerCase() : '';
  if (s === 'on-sale' || s === 'available') return 'on-sale';
  if (s === 'discontinued') return 'discontinued';
  return 'unverified';
}

// ─── Entity mappers ──────────────────────────────────────────────────────────

export function mapBrand(raw: RawBrand): Brand {
  return {
    id: raw.id,
    slug: raw.id,
    name: raw.name,
    segment: SEGMENT_MAP[raw.segment] ?? 'Other',
    officialWebsite: httpsUrl(raw.officialWebsite),
    logoUrl: httpsUrl(raw.logoUrl),
    lineupVerified: raw.status === 'verified',
  };
}

/** "1.2L Petrol · Manual", "45 kWh Electric · Automatic". Falls back to a supplied name. */
export function buildPowertrainLabel(p: {
  name: string | null;
  fuel: FuelType | null;
  transmission: TransmissionType | null;
  displacementCc: number | null;
  batteryKwh: number | null;
}): string {
  if (p.name) return p.name;
  const size = p.displacementCc !== null
    ? `${(Math.round(p.displacementCc / 100) / 10).toFixed(1)}L`
    : p.batteryKwh !== null ? `${p.batteryKwh} kWh` : null;
  const engine = [size, p.fuel].filter(Boolean).join(' ');
  return [engine, p.transmission].filter(Boolean).join(' · ') || 'Engine details';
}

export function mapPowertrain(raw: RawPowertrain): Powertrain | null {
  const id = str(raw.id);
  if (!id) return null;
  const fuel = mapFuel(raw.fuel);
  const transmission = mapTransmission(raw.transmission);
  const fields = {
    fuel,
    transmission,
    displacementCc: posNum(raw.displacementCc),
    batteryKwh: posNum(raw.batteryKwh),
  };
  return {
    id,
    label: buildPowertrainLabel({ name: str(raw.name), ...fields }),
    ...fields,
    configuration: str(raw.configuration),
    maxPowerBhp: posNum(raw.maxPower),
    maxTorqueNm: posNum(raw.maxTorque),
    claimedMileage: posNum(raw.claimedMileage),
    realWorldMileage: posNum(raw.realWorldMileage),
    mileageUnit: fuel === 'CNG' ? 'km/kg' : 'km/l',
    claimedRangeKm: posNum(raw.claimedRangeKm),
    acCharging: str(raw.charging?.ac),
    dcCharging: str(raw.charging?.dc),
    sourceUrl: httpsUrl(raw.sourceUrl),
    verifiedAt: str(raw.verifiedAt),
  };
}

function hasPowertrainData(p: Powertrain): boolean {
  return [p.displacementCc, p.configuration, p.maxPowerBhp, p.maxTorqueNm, p.claimedMileage, p.realWorldMileage,
    p.batteryKwh, p.claimedRangeKm, p.acCharging, p.dcCharging].some(v => v !== null);
}

/**
 * The starter dataset keeps engine, mileage and battery at model level. If any of those is
 * filled in, treat it as one powertrain so older data keeps working. Fuel and gearbox are
 * only assumed when the model lists exactly one of each.
 */
function legacyPowertrain(raw: RawCar): Powertrain | null {
  const s = raw.specifications;
  const only = (list: string[] | undefined) => (list && new Set(list).size === 1 ? list[0] : null);
  const p = mapPowertrain({
    id: `${raw.id}-model-level`,
    fuel: only(raw.fuelTypes),
    transmission: only(raw.transmissionTypes),
    displacementCc: s.engine?.displacementCc,
    configuration: s.engine?.configuration,
    maxPower: s.engine?.maxPower,
    maxTorque: s.engine?.maxTorque,
    claimedMileage: s.claimedMileage,
    realWorldMileage: s.realWorldMileage,
    batteryKwh: s.battery?.capacityKwh,
    claimedRangeKm: s.battery?.claimedRangeKm,
    charging: s.battery?.charging,
    sourceUrl: s.sourceUrl,
    verifiedAt: s.verifiedAt,
  });
  return p && hasPowertrainData(p) ? p : null;
}

function mapPowertrains(raw: RawCar): Powertrain[] {
  const explicit = (raw.powertrains ?? [])
    .map(p => mapPowertrain(p))
    .filter((p): p is Powertrain => p !== null)
    .filter((p, i, all) => all.findIndex(q => q.id === p.id) === i);
  if (explicit.length > 0) return explicit;
  const legacy = legacyPowertrain(raw);
  return legacy ? [legacy] : [];
}

function mapVariant(raw: RawVariant, powertrainIds: Set<string>): Variant | null {
  const name = str(raw.name);
  if (!name) return null; // placeholder "variant-data-pending" records
  const powertrainId = str(raw.powertrainId);
  return {
    id: raw.id,
    name,
    fuel: mapFuel(raw.fuel),
    transmission: mapTransmission(raw.transmission),
    exShowroomPrice: posNum(raw.priceExShowroomINR),
    priceVerifiedAt: str(raw.priceVerifiedAt),
    sourceUrl: httpsUrl(raw.sourceUrl),
    // A link to an unknown powertrain is dropped rather than guessed.
    powertrainId: powertrainId && powertrainIds.has(powertrainId) ? powertrainId : null,
  };
}

function mapPoint(p: string | RawEditorialPoint): EditorialPoint | null {
  if (typeof p === 'string') return str(p) ? { text: p.trim(), category: null } : null;
  const text = str(p?.text);
  return text ? { text, category: str(p.category) } : null;
}

function mapSafety(raw: RawCar['safety']): SafetyInfo | null {
  if (!raw) return null;
  const airbags = posNum(raw.airbags);
  const n = raw.ncap;
  // An NCAP rating is only shown with its agency and source, per data rules.
  const ncap = n && str(n.agency) && httpsUrl(n.sourceUrl)
    ? {
        agency: n.agency,
        protocol: str(n.protocol),
        adultRating: num(n.adultRating),
        childRating: num(n.childRating),
        testedVariant: str(n.testedVariant),
        testedAt: str(n.testedAt),
        sourceUrl: httpsUrl(n.sourceUrl)!,
      }
    : null;
  return airbags === null && ncap === null ? null : { airbags, ncap };
}

function strList(v: unknown): string[] {
  return Array.isArray(v) ? v.map(str).filter((s): s is string => s !== null) : [];
}

function mapFeatures(raw: RawCar['features']): FeatureLists | null {
  if (!raw) return null;
  const f: FeatureLists = {
    safety: strList(raw.safety),
    infotainment: strList(raw.infotainment),
    comfort: strList(raw.comfort),
    interior: strList(raw.interior),
    exterior: strList(raw.exterior),
  };
  return Object.values(f).some(l => l.length > 0) ? f : null;
}

export function mapCar(raw: RawCar, brands: Map<string, Brand>): Car | null {
  const brand = brands.get(raw.brandId);
  const bodyType = mapBodyType(raw.bodyType);
  if (!brand || !bodyType) return null;

  const s = raw.specifications;
  const powertrains = mapPowertrains(raw);
  const powertrainIds = new Set(powertrains.map(p => p.id));
  const variants = (raw.variants ?? [])
    .map(v => mapVariant(v, powertrainIds))
    .filter((v): v is Variant => v !== null);

  // Image URLs: exterior first, then gallery, then interior; HTTPS only, de-duplicated.
  const imageUrls = [raw.images.exteriorImageUrl, ...(raw.images.galleryImageUrls ?? []), raw.images.interiorImageUrl]
    .map(httpsUrl)
    .filter((u): u is string => u !== null)
    .filter((u, i, arr) => arr.indexOf(u) === i);

  const score = num(raw.editorial.familySuitability?.score);
  const methodology = str(raw.editorial.familySuitability?.methodology);

  return {
    id: raw.id,
    brandId: brand.id,
    brandName: brand.name,
    brandSlug: brand.slug,
    model: raw.name,
    slug: raw.id.startsWith(`${raw.brandId}-`) ? raw.id.slice(raw.brandId.length + 1) : raw.id,
    modelYear: posNum(raw.modelYear),
    saleStatus: mapSaleStatus(raw.marketStatus),
    bodyType,
    segmentLabel: humaniseLabel(raw.bodyType),
    seatingCapacity: posNum(raw.seatingCapacity),
    fuelTypes: mapEnumList(raw.fuelTypes, FUEL_MAP),
    transmissions: mapEnumList(raw.transmissionTypes, TRANSMISSION_MAP),
    price: {
      exShowroomMin: posNum(raw.price.exShowroomMin),
      exShowroomMax: posNum(raw.price.exShowroomMax),
      cityDependent: raw.price.cityDependent !== false,
      verifiedAt: str(raw.price.priceLastVerified) ?? str(raw.price.verifiedAt),
      sourceUrl: httpsUrl(raw.price.sourceUrl),
    },
    specs: {
      dimensions: {
        lengthMm: posNum(s.dimensionsMm.length),
        widthMm: posNum(s.dimensionsMm.width),
        heightMm: posNum(s.dimensionsMm.height),
        wheelbaseMm: posNum(s.dimensionsMm.wheelbase),
        groundClearanceMm: posNum(s.dimensionsMm.groundClearance),
      },
      bootSpaceLitres: posNum(s.bootSpaceLitres),
      fuelTankLitres: posNum(s.fuelTankLitres),
      sourceUrl: httpsUrl(s.sourceUrl),
      verifiedAt: str(s.verifiedAt),
    },
    variants,
    powertrains,
    imageUrls,
    officialModelPageUrl: httpsUrl(raw.images.officialModelPageUrl),
    safety: mapSafety(raw.safety),
    features: mapFeatures(raw.features),
    editorial: {
      pros: (raw.editorial.pros ?? []).map(mapPoint).filter((p): p is EditorialPoint => p !== null),
      cons: (raw.editorial.cons ?? []).map(mapPoint).filter((p): p is EditorialPoint => p !== null),
      // A score without a documented methodology is discarded.
      familySuitability: {
        score: score !== null && methodology ? score : null,
        reasons: strList(raw.editorial.familySuitability?.reasons),
        methodology,
      },
      bestFor: strList(raw.editorial.bestFor),
    },
    dataQuality: {
      status: raw.dataQuality.status,
      verifiedFields: strList(raw.dataQuality.verifiedFields),
      unverifiedFields: strList(raw.dataQuality.unverifiedFields),
      lastChecked: str(raw.dataQuality.lastChecked),
    },
  };
}

export function mapUpcomingCar(raw: RawUpcomingCar, brands: Map<string, Brand>): UpcomingCar | null {
  const brand = brands.get(raw.brandId);
  const bodyType = mapBodyType(raw.bodyType);
  const announcementType = ANNOUNCEMENT_MAP[raw.announcementType];
  if (!brand || !bodyType || !announcementType) return null;
  return {
    id: raw.id,
    brandId: brand.id,
    brandName: brand.name,
    brandSlug: brand.slug,
    model: raw.name,
    bodyType,
    fuelTypes: mapEnumList(raw.fuelTypes, FUEL_MAP),
    announcementType,
    expectedLaunch: str(raw.expectedLaunch),
    expectedPriceMin: posNum(raw.expectedPriceMinINR),
    expectedPriceMax: posNum(raw.expectedPriceMaxINR),
    imageUrl: httpsUrl(raw.imageUrl),
    highlights: strList(raw.highlights),
    sourceUrl: httpsUrl(raw.sourceUrl),
    verifiedAt: str(raw.verifiedAt),
  };
}

export function mapComparison(raw: RawComparison): ComparisonTemplate {
  return { id: raw.id, title: raw.title, carIds: raw.carIds, dimensions: raw.comparisonDimensions };
}

export function mapRecommendation(raw: RawRecommendation): RecommendationCollection {
  return {
    id: raw.id,
    title: raw.title,
    budgetMax: posNum(raw.budgetMaxINR),
    carIds: raw.recommendedCarIds,
    criteria: raw.criteria,
    note: str(raw.note),
  };
}

export function mapSource(raw: RawSource): DataSource {
  const type = raw.type === 'manufacturer' || raw.type === 'secondary-reference' ? raw.type : 'other';
  return { id: raw.id, name: raw.name, url: raw.url, type, notes: str(raw.notes) };
}
