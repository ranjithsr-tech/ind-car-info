import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '@/App';
import { compareStore } from '@/hooks/useCompareSelection';
import { brandRepository } from '@/repositories/BrandRepository';

const brandNames = new Set(brandRepository.getAllBrands().map(b => b.name));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

// Warm the lazy route chunks so assertions measure rendering, not module transforms.
beforeAll(async () => {
  await Promise.all([
    import('@/pages/Home'), import('@/pages/Cars'), import('@/pages/CarDetails'), import('@/pages/Compare'),
    import('@/pages/Brands/BrandDetail'), import('@/pages/UpcomingCars'), import('@/pages/NotFound'),
  ]);
}, 60000);

beforeEach(() => {
  localStorage.clear();
  compareStore.set([]);
});

describe('routing', () => {
  it('home page renders catalogue stats from the dataset', async () => {
    renderAt('/');
    expect(await screen.findByRole('heading', { level: 1, name: /find the right car/i })).toBeInTheDocument();
    expect(screen.getByText(/Browse 104 models from 18 brands/)).toBeInTheDocument();
  });

  it('car listing reads filters from the URL', async () => {
    renderAt('/cars?bodyType=MUV');
    expect(await screen.findByRole('heading', { level: 1, name: /MUV cars in India/i })).toBeInTheDocument();
  });

  it('car details shows variants and labels unverified data', async () => {
    renderAt('/cars/tata/nexon');
    expect(await screen.findByRole('heading', { level: 1, name: 'Nexon' })).toBeInTheDocument();
    expect(screen.queryByText('Sale status unverified')).not.toBeInTheDocument();
    expect(screen.getAllByText('Price not verified').length).toBeGreaterThan(0);
    expect(screen.getByRole('tab', { name: /Variants \(45\)/ })).toBeInTheDocument();
    // No photo → body-type illustration instead of a generic icon
    expect(screen.getAllByRole('img', { name: /Tata Motors Nexon.*photo coming soon/i }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/image not available/i)).not.toBeInTheDocument();
  });

  it('unknown car shows a not-found state', async () => {
    renderAt('/cars/foo/bar');
    expect(await screen.findByText('Car not found', { selector: 'h2,h3,p' })).toBeInTheDocument();
  });

  it('brand page lists that brand only', async () => {
    renderAt('/brands/kia');
    expect(await screen.findByRole('heading', { level: 1, name: 'Kia' })).toBeInTheDocument();
  });

  it('upcoming page shows an empty state when no launches are listed', async () => {
    renderAt('/upcoming');
    expect(await screen.findByText(/No upcoming launches listed yet/i)).toBeInTheDocument();
  });

  it('compare page restores a shared selection from ?cars=', async () => {
    renderAt('/compare?cars=hyundai-creta,kia-seltos');
    const table = await screen.findByRole('table');
    expect(within(table).getByText('Creta')).toBeInTheDocument();
    expect(within(table).getByText('Seltos')).toBeInTheDocument();
  });

  it('unknown routes render the 404 page', async () => {
    renderAt('/does-not-exist');
    expect(await screen.findByText(/page not found/i)).toBeInTheDocument();
  });
});

describe('interactions', () => {
  it('brand filter shows the top 8 brands and expands to the 18 brands that have models', async () => {
    const user = userEvent.setup();
    renderAt('/cars');
    const sidebar = await screen.findByRole('complementary', { name: 'Filters' });
    const brandCount = () => within(sidebar).getAllByRole('checkbox').filter(cb => brandNames.has(cb.closest('label')!.textContent!.replace(/\d+$/, ''))).length;
    expect(brandCount()).toBe(8);
    await user.click(within(sidebar).getByRole('button', { name: 'Show all 18 brands' }));
    expect(brandCount()).toBe(18);
  });

  it('adding a car to compare updates the shared compare tray', async () => {
    const user = userEvent.setup();
    renderAt('/brands/kia');
    const buttons = await screen.findAllByRole('button', { name: 'Compare' });
    await user.click(buttons[0]);
    expect(await screen.findByRole('region', { name: 'Compare tray' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Added to compare' })).toHaveLength(1);
  });
});
