import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { resolvePreviewAccess } from '@/utils/previewAccess';
import ComingSoon from '@/pages/ComingSoon';

describe('preview access', () => {
  beforeEach(() => localStorage.clear());

  it('is denied by default', () => {
    expect(resolvePreviewAccess('')).toBe(false);
    expect(resolvePreviewAccess('?show=yes')).toBe(false);
  });

  it('?show=true grants access and remembers it for later visits', () => {
    expect(resolvePreviewAccess('?show=true')).toBe(true);
    expect(resolvePreviewAccess('')).toBe(true);
    expect(resolvePreviewAccess('?q=nexon')).toBe(true);
  });

  it('?show=false revokes access', () => {
    resolvePreviewAccess('?show=TRUE');
    expect(resolvePreviewAccess('?show=false')).toBe(false);
    expect(resolvePreviewAccess('')).toBe(false);
  });

  it('works without storage, using the query param only', () => {
    const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => {} };
    expect(resolvePreviewAccess('?show=true', broken)).toBe(true);
    expect(resolvePreviewAccess('', broken)).toBe(false);
  });
});

describe('coming soon page', () => {
  it('shows only the name and "Launching soon", nothing about the product', () => {
    const { container, unmount } = render(<ComingSoon />);
    expect(screen.getByRole('heading', { level: 1, name: 'Launching soon' })).toBeInTheDocument();
    expect(container.textContent).toBe('CarLoverzLaunching soon');
    expect(container.querySelector('a, button, img, svg, ul, input')).toBeNull();
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow');
    unmount();
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });
});
