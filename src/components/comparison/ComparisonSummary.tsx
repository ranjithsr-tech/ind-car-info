import { CheckCircle2 } from 'lucide-react';

interface ComparisonSummaryProps {
  summary: string[];
}

export function ComparisonSummary({ summary }: ComparisonSummaryProps) {
  if (summary.length === 0) return null;

  return (
    <section aria-labelledby="comparison-summary-heading" className="rounded-xl border border-blue-100 bg-blue-50 p-5">
      <h2
        id="comparison-summary-heading"
        className="text-base font-bold text-blue-900 mb-4 flex items-center gap-2"
      >
        <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
        Key Takeaways
      </h2>

      <ul className="flex flex-col gap-2.5">
        {summary.map((point, index) => (
          <li
            key={index}
            className="flex items-start gap-3 bg-white rounded-lg px-4 py-3 shadow-sm border border-blue-100"
          >
            <CheckCircle2
              className="w-4 h-4 text-green-500 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-sm text-gray-700 leading-relaxed">{point}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
