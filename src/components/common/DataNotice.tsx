import React from 'react';
import { Info } from 'lucide-react';

interface DataNoticeProps {
  title?: string;
  children: React.ReactNode;
  tone?: 'info' | 'warning';
  className?: string;
}

/** Inline notice explaining data coverage or verification status. */
const DataNotice: React.FC<DataNoticeProps> = ({ title, children, tone = 'warning', className = '' }) => {
  const styles = tone === 'warning'
    ? 'border-amber-200 bg-amber-50 text-amber-900'
    : 'border-blue-200 bg-blue-50 text-blue-900';
  return (
    <div role="note" className={`flex gap-3 rounded-xl border px-4 py-3 text-sm ${styles} ${className}`}>
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div className="leading-relaxed opacity-90">{children}</div>
      </div>
    </div>
  );
};

export default DataNotice;
