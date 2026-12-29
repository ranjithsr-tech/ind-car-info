import { X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ComparisonRow, StructuredComparison } from '@/services/ComparisonService';
import { getCarUrl, getFullModelName } from '@/utils/carHelpers';
import { NOT_AVAILABLE, formatPrice } from '@/utils/format';
import CarImage from '@/components/car/CarImage';

interface ComparisonTableProps {
  comparison: StructuredComparison;
  onRemoveCar: (carId: string) => void;
  onChangeVariant: (carId: string, variantId: string | undefined) => void;
  onChangePowertrain: (carId: string, powertrainId: string | undefined) => void;
  onlyDifferences?: boolean;
  hideEmptyRows?: boolean;
}

function groupByCategory(rows: ComparisonRow[]): [string, ComparisonRow[]][] {
  const map = new Map<string, ComparisonRow[]>();
  for (const r of rows) {
    if (!map.has(r.category)) map.set(r.category, []);
    map.get(r.category)!.push(r);
  }
  return [...map.entries()];
}

export function ComparisonTable({
  comparison,
  onRemoveCar,
  onChangeVariant,
  onChangePowertrain,
  onlyDifferences = false,
  hideEmptyRows = true,
}: ComparisonTableProps) {
  const { entries } = comparison;
  const rows = comparison.rows.filter(r => (!hideEmptyRows || !r.allMissing) && (!onlyDifferences || r.hasDifference));
  const groups = groupByCategory(rows);
  const cols = entries.length;

  return (
    <div className="w-full overflow-x-auto rounded-card border border-border bg-white shadow-card" tabIndex={0} aria-label="Comparison table, scroll horizontally on small screens">
      <table className="w-full border-collapse text-sm" style={{ minWidth: `${128 + cols * 168}px` }}>
        <caption className="sr-only">Side-by-side comparison of {entries.map(e => getFullModelName(e.car)).join(', ')}</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="sticky left-0 z-20 w-32 min-w-[8rem] border-r border-border bg-white px-3 py-3 text-left text-2xs font-semibold uppercase tracking-wider text-text-muted sm:w-48 sm:min-w-[12rem]">
              Specification
            </th>
            {entries.map(({ car, variant, powertrain }) => {
              const name = getFullModelName(car);
              return (
                <th key={car.id} scope="col" className="relative min-w-[10.5rem] border-r border-gray-100 px-3 py-3 align-top last:border-r-0">
                  <button
                    type="button"
                    onClick={() => onRemoveCar(car.id)}
                    aria-label={`Remove ${name} from comparison`}
                    className="absolute right-1.5 top-1.5 z-10 rounded-full bg-white/90 p-1 text-gray-400 shadow-sm hover:text-accent"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <CarImage src={car.imageUrls[0] ?? null} bodyType={car.bodyType} alt={name} className="mb-2 aspect-video w-full rounded-lg" />
                  <Link to={getCarUrl(car)} className="block text-left text-sm font-bold leading-tight text-text-primary hover:text-accent">
                    <span className="block text-xs font-medium text-text-muted">{car.brandName}</span>
                    {car.model}
                  </Link>
                  {car.variants.length > 0 && (
                    <select
                      value={variant?.id ?? ''}
                      onChange={e => onChangeVariant(car.id, e.target.value || undefined)}
                      aria-label={`Variant for ${name}`}
                      className="mt-2 w-full rounded-lg border border-border bg-surface-muted px-2 py-1.5 text-xs font-normal text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                    >
                      <option value="">All variants (model data)</option>
                      {car.variants.map(v => (
                        <option key={v.id} value={v.id}>
                          {v.name}{v.transmission ? ` · ${v.transmission}` : ''}{v.exShowroomPrice !== null ? ` — ${formatPrice(v.exShowroomPrice)}` : ''}
                        </option>
                      ))}
                    </select>
                  )}
                  {car.powertrains.length > 1 && (
                    <select
                      value={powertrain?.id ?? ''}
                      onChange={e => onChangePowertrain(car.id, e.target.value || undefined)}
                      aria-label={`Engine and gearbox for ${name}`}
                      className="mt-2 w-full rounded-lg border border-border bg-surface-muted px-2 py-1.5 text-xs font-normal text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
                    >
                      <option value="">All engines (shows ranges)</option>
                      {car.powertrains.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {groups.length === 0 && (
            <tr>
              <td colSpan={cols + 1} className="px-4 py-8 text-center text-sm text-text-secondary">
                {onlyDifferences ? 'No differences found in verified data.' : 'No rows to show.'}
              </td>
            </tr>
          )}
          {groups.map(([category, catRows]) => [
            <tr key={`h-${category}`}>
              <th colSpan={cols + 1} scope="colgroup" className="border-y border-border bg-surface-muted px-3 py-2 text-left text-2xs font-bold uppercase tracking-wider text-primary-700">
                {category}
              </th>
            </tr>,
            ...catRows.map(row => (
              <tr key={`${category}-${row.label}`} className="border-b border-gray-100 last:border-b-0">
                <th scope="row" className="sticky left-0 z-10 border-r border-border bg-white px-3 py-2.5 text-left text-xs font-medium text-text-secondary">
                  {row.label}
                </th>
                {row.values.map((value, i) => {
                  const best = row.bestIndex === i;
                  const missing = value === NOT_AVAILABLE;
                  return (
                    <td
                      key={i}
                      className={`border-r border-gray-100 px-3 py-2.5 text-xs leading-snug last:border-r-0 ${
                        missing ? 'italic text-text-muted' : best ? 'bg-green-50 font-semibold text-green-800' : 'text-text-primary'
                      }`}
                    >
                      {value}
                      {best && <span className="sr-only"> (best among selected)</span>}
                    </td>
                  );
                })}
              </tr>
            )),
          ])}
        </tbody>
      </table>
    </div>
  );
}
