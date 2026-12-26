import React from 'react';
import { CheckCircle, XCircle } from 'lucide-react';
import type { EditorialPoint } from '@/types';

interface ProsConsListProps {
  pros: EditorialPoint[];
  cons: EditorialPoint[];
}

const Column: React.FC<{ title: string; items: EditorialPoint[]; tone: 'pro' | 'con' }> = ({ title, items, tone }) => {
  const Icon = tone === 'pro' ? CheckCircle : XCircle;
  const box = tone === 'pro' ? 'border-green-100 bg-green-50' : 'border-red-100 bg-red-50';
  const head = tone === 'pro' ? 'text-green-700' : 'text-red-700';
  const icon = tone === 'pro' ? 'text-green-500' : 'text-red-500';
  return (
    <div className={`rounded-xl border p-4 ${box}`}>
      <h3 className={`mb-3 flex items-center gap-1.5 text-sm font-semibold ${head}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
        {title}
      </h3>
      <ul className="flex flex-col gap-2.5">
        {items.map((p, i) => (
          <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${icon}`} aria-hidden="true" />
            <span>
              {p.text}
              {p.category && <span className="ml-1.5 rounded bg-white/70 px-1.5 py-0.5 text-2xs text-gray-500">{p.category}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** Editorial pros and cons. Renders nothing when the dataset has none. */
const ProsConsList: React.FC<ProsConsListProps> = ({ pros, cons }) => {
  if (pros.length === 0 && cons.length === 0) return null;
  return (
    <div>
      <p className="mb-3 text-xs text-text-secondary">Editorial assessment, not manufacturer data.</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {pros.length > 0 && <Column title="What we like" items={pros} tone="pro" />}
        {cons.length > 0 && <Column title="What could be better" items={cons} tone="con" />}
      </div>
    </div>
  );
};

export default ProsConsList;
