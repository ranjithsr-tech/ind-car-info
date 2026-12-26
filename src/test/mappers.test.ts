import { describe, it, expect } from 'vitest';
import { httpsUrl, mapBodyType, mapCar, mapFuel, mapSaleStatus, mapTransmission, num, posNum, humaniseLabel, mapBrand } from '@/repositories/mappers';
import { buildFixture, rawBrands, rawCar } from './fixtures';

const brandMap = new Map(rawBrands.map(b => [b.id, mapBrand(b)]));

describe('primitive guards', () => {
  it('num rejects non-numbers and NaN', () => {
    expect(num('12')).toBeNull();
    expect(num(NaN)).toBeNull();
    expect(num(0)).toBe(0);
  });

  it('posNum treats zero and negatives as missing', () => {
    expect(posNum(0)).toBeNull();
    expect(posNum(-5)).toBeNull();
    expect(posNum(12.5)).toBe(12.5);
  });

  it('httpsUrl accepts only https', () => {
    expect(httpsUrl('https://a.example/x.jpg')).toBe('https://a.example/x.jpg');
    expect(httpsUrl('http://a.example/x.jpg')).toBeNull();
    expect(httpsUrl('not a url')).toBeNull();
    expect(httpsUrl(null)).toBeNull();
  });
});

describe('enum normalisation', () => {
  it('maps dataset body labels to filter categories', () => {
    expect(mapBodyType('premium-hatchback')).toBe('Hatchback');
    expect(mapBodyType('electric-coupe-suv')).toBe('SUV');
    expect(mapBodyType('luxury-mpv')).toBe('MUV');
    expect(mapBodyType('hovercraft')).toBeNull();
  });

  it('maps fuels, transmissions and sale status', () => {
    expect(mapFuel('strong-hybrid')).toBe('Strong Hybrid');
    expect(mapTransmission('imt')).toBe('iMT');
    expect(mapTransmission('warp')).toBeNull();
    expect(mapSaleStatus('verify-current-sale-status')).toBe('unverified');
    expect(mapSaleStatus('on-sale')).toBe('on-sale');
  });

  it('humanises labels with acronyms', () => {
    expect(humaniseLabel('midsize-suv')).toBe('Midsize SUV');
    expect(humaniseLabel('luxury-mpv')).toBe('Luxury MPV');
  });
});

describe('mapCar', () => {
  it('drops placeholder variants with no name', () => {
    const car = mapCar(rawCar('x', 'alpha'), brandMap)!;
    expect(car.variants).toEqual([]);
  });

  it('keeps nulls as null — never zero', () => {
    const car = mapCar(rawCar('x', 'alpha', { price: { exShowroomMin: 0 } }), brandMap)!;
    expect(car.price.exShowroomMin).toBeNull();
    expect(car.specs.engine.maxPowerBhp).toBeNull();
    expect(car.specs.claimedMileageKmpl).toBeNull();
  });

  it('marks unverified sale status and derives slug from id', () => {
    const car = mapCar(rawCar('x-one', 'alpha'), brandMap)!;
    expect(car.saleStatus).toBe('unverified');
    expect(car.slug).toBe('x-one');
    expect(car.brandSlug).toBe('alpha');
  });

  it('keeps only https image URLs, exterior first, de-duplicated', () => {
    const car = mapCar(rawCar('x', 'alpha', {
      images: { exteriorImageUrl: 'https://img.example/a.jpg', interiorImageUrl: 'http://img.example/i.jpg', galleryImageUrls: ['https://img.example/a.jpg', 'https://img.example/b.jpg'], officialModelPageUrl: 'https://alpha.example/x' },
    }), brandMap)!;
    expect(car.imageUrls).toEqual(['https://img.example/a.jpg', 'https://img.example/b.jpg']);
  });

  it('discards a family score without a methodology', () => {
    const car = mapCar(rawCar('x', 'alpha', { editorial: { pros: [], cons: [], bestFor: [], familySuitability: { score: 8, reasons: ['roomy'] } } }), brandMap)!;
    expect(car.editorial.familySuitability.score).toBeNull();
    expect(car.editorial.familySuitability.reasons).toEqual(['roomy']);
  });

  it('only keeps an NCAP rating that has an agency and https source', () => {
    const withSource = mapCar({ ...rawCar('x', 'alpha'), safety: { airbags: 6, ncap: { agency: 'Bharat NCAP', protocol: '2023', adultRating: 5, childRating: 4, testedVariant: 'Base', testedAt: null, sourceUrl: 'https://bharatncap.example' } } }, brandMap)!;
    const noSource = mapCar({ ...rawCar('x', 'alpha'), safety: { airbags: null, ncap: { agency: 'X', protocol: null, adultRating: 5, childRating: null, testedVariant: null, testedAt: null, sourceUrl: 'http://bad' } } }, brandMap)!;
    expect(withSource.safety?.ncap?.adultRating).toBe(5);
    expect(noSource.safety).toBeNull();
  });

  it('rejects cars with unknown brand or body type', () => {
    expect(mapCar(rawCar('x', 'nobody'), brandMap)).toBeNull();
    expect(mapCar(rawCar('x', 'alpha', { bodyType: 'hovercraft' }), brandMap)).toBeNull();
  });
});

describe('buildDataset', () => {
  const { ds } = buildFixture();

  it('records rejected car ids instead of silently dropping them', () => {
    expect(ds.rejectedCarIds.sort()).toEqual(['alpha-odd', 'unknown-brand-ghost']);
  });

  it('removes unknown car ids from comparisons and recommendations', () => {
    expect(ds.comparisons[0].carIds).toEqual(['alpha-city', 'alpha-cruiser']);
    expect(ds.recommendations[0].carIds).toEqual(['alpha-city']);
  });

  it('drops non-https brand websites', () => {
    expect(ds.brands.find(b => b.id === 'beta')!.officialWebsite).toBeNull();
  });
});
