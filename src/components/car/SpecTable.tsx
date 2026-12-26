import React from 'react';
import Tooltip from '@/components/common/Tooltip';

interface SpecRow {
  label: string;
  value: string | number | null;
  unit?: string;
  tooltip?: string;
}

interface SpecTableProps {
  specs: SpecRow[];
  title?: string;
  columns?: 1 | 2;
}

function formatValue(value: string | number | null, unit?: string): string {
  if (value === null) return 'Not Available';
  if (value === '') return 'Not Available';
  return unit ? `${value} ${unit}` : String(value);
}

const SpecTable: React.FC<SpecTableProps> = ({ specs, title, columns = 2 }) => {
  const visibleSpecs = specs.filter(s => s.value !== null);

  if (visibleSpecs.length === 0) return null;

  const gridClass = columns === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2';

  return (
    <div>
      {title && (
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          {title}
        </h3>
      )}
      <div className={`grid ${gridClass} gap-px rounded-lg overflow-hidden border border-gray-200 bg-gray-200`}>
        {visibleSpecs.map((spec, idx) => (
          <div key={idx} className="flex items-start justify-between gap-2 bg-white px-4 py-3">
            <span className="text-sm text-gray-500 flex items-center gap-1">
              {spec.tooltip ? (
                <Tooltip content={spec.tooltip} position="top">
                  <span className="cursor-help border-b border-dashed border-gray-400">
                    {spec.label}
                  </span>
                </Tooltip>
              ) : (
                spec.label
              )}
            </span>
            <span className="text-sm font-medium text-gray-900 text-right">
              {formatValue(spec.value, spec.unit)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SpecTable;
