import React from 'react';
import type { Powertrain } from '@/types';
import { NOT_AVAILABLE, formatDate, formatPower } from '@/utils/format';
import { hasPowertrainFigures } from '@/utils/carHelpers';

interface Props {
  powertrains: Powertrain[];
  /** Highlighted row, e.g. the engine of the selected variant. */
  selectedId?: string | null;
  /** How boot space was measured; shown under the table when boot figures are listed. */
  bootMethod?: string | null;
}

interface Column {
  key: string;
  header: string;
  tip?: string;
  cell: (p: Powertrain) => string | null;
}

const COLUMNS: Column[] = [
  { key: 'power', header: 'Power', cell: p => formatPower(p.maxPowerKw, p.maxPowerPs) },
  { key: 'torque', header: 'Torque', cell: p => (p.maxTorqueNm !== null ? `${p.maxTorqueNm} Nm` : null) },
  {
    key: 'claimed', header: 'Claimed mileage', tip: 'Manufacturer / ARAI test figure',
    cell: p => (p.claimedMileage !== null ? `${p.claimedMileage} ${p.mileageUnit}` : null),
  },
  {
    key: 'real', header: 'Real-world mileage', tip: 'Typical figure in mixed driving',
    cell: p => (p.realWorldMileage !== null ? `~${p.realWorldMileage} ${p.mileageUnit}` : null),
  },
  { key: 'range', header: 'Claimed range', cell: p => (p.claimedRangeKm !== null ? `${p.claimedRangeKm} km` : null) },
  { key: 'battery', header: 'Battery', cell: p => (p.batteryKwh !== null ? `${p.batteryKwh} kWh` : null) },
  {
    key: 'charging', header: 'Charging',
    cell: p => {
      const parts = [p.acCharging && `AC ${p.acCharging}`, p.dcCharging && `DC ${p.dcCharging}`].filter(Boolean);
      return parts.length ? parts.join(', ') : null;
    },
  },
  { key: 'boot', header: 'Boot space', cell: p => (p.bootSpaceLitres !== null ? `${p.bootSpaceLitres} L` : null) },
  { key: 'tank', header: 'Fuel tank', cell: p => (p.fuelTankLitres !== null ? `${p.fuelTankLitres} L` : null) },
  {
    key: 'cng-tank', header: 'CNG tank', tip: 'Water-filling capacity, not litres of fuel',
    cell: p => (p.cngTankWaterLitres !== null ? `${p.cngTankWaterLitres} L (water)` : null),
  },
];

/**
 * Engine and gearbox options with their own figures. Only columns that have data are shown,
 * and an option with no verified figures is left out. Renders nothing if there is nothing to show.
 */
const PowertrainTable: React.FC<Props> = ({ powertrains, selectedId = null, bootMethod = null }) => {
  const rows = powertrains.filter(hasPowertrainFigures);
  if (rows.length === 0) return null;
  const columns = COLUMNS.filter(c => rows.some(p => c.cell(p) !== null));
  const source = rows.find(p => p.sourceUrl)?.sourceUrl ?? null;
  const verifiedAt = rows.find(p => p.verifiedAt)?.verifiedAt ?? null;

  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Engine &amp; gearbox options</h3>
      <div className="overflow-x-auto rounded-lg border border-border" tabIndex={0} aria-label="Engine options, scroll horizontally on small screens">
        <table className="w-full min-w-[28rem] text-sm">
          <caption className="sr-only">Power, torque and mileage for each engine and gearbox option</caption>
          <thead className="bg-surface-muted text-left text-xs uppercase tracking-wide text-text-muted">
            <tr>
              <th scope="col" className="px-4 py-2.5">Engine &amp; gearbox</th>
              {columns.map(c => (
                <th key={c.key} scope="col" title={c.tip} className="px-4 py-2.5">{c.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(p => {
              const selected = p.id === selectedId;
              return (
                <tr key={p.id} aria-current={selected || undefined} className={`border-t border-gray-100 ${selected ? 'bg-accent-light' : ''}`}>
                  <th scope="row" className="px-4 py-2.5 text-left font-semibold">
                    {p.label}
                    {p.configuration && <span className="block text-xs font-normal text-text-muted">{p.configuration}</span>}
                  </th>
                  {columns.map(c => {
                    const v = c.cell(p);
                    return (
                      <td key={c.key} className={`px-4 py-2.5 ${v === null ? 'italic text-text-muted' : 'font-medium'}`}>
                        {v ?? NOT_AVAILABLE}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {bootMethod && columns.some(c => c.key === 'boot') && (
        <p className="mt-2 text-xs text-text-muted">Boot space measured by {bootMethod}. Methods differ between brands, so compare across brands with care.</p>
      )}
      {(verifiedAt || source) && (
        <p className="mt-2 text-xs text-text-muted">
          {verifiedAt && <>Verified {formatDate(verifiedAt)}</>}
          {verifiedAt && source && ' · '}
          {source && <a className="underline" href={source} target="_blank" rel="noopener noreferrer">source</a>}
        </p>
      )}
    </div>
  );
};

export default PowertrainTable;
