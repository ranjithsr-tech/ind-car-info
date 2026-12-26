import React, { useCallback, useId } from 'react';

interface RangeSliderProps {
  min: number;
  max: number;
  value: [number, number];
  onChange: (val: [number, number]) => void;
  step?: number;
  formatLabel?: (val: number) => string;
}

const defaultFormat = (val: number): string => String(val);

const RangeSlider: React.FC<RangeSliderProps> = ({
  min,
  max,
  value,
  onChange,
  step = 1,
  formatLabel = defaultFormat,
}) => {
  const baseId = useId();
  const lowId = `${baseId}-low`;
  const highId = `${baseId}-high`;

  const [low, high] = value;

  const handleLowChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = Math.min(Number(e.target.value), high - step);
      onChange([next, high]);
    },
    [high, onChange, step],
  );

  const handleHighChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = Math.max(Number(e.target.value), low + step);
      onChange([low, next]);
    },
    [low, onChange, step],
  );

  // Track fill percentages
  const range = max - min;
  const lowPct = range === 0 ? 0 : ((low - min) / range) * 100;
  const highPct = range === 0 ? 100 : ((high - min) / range) * 100;

  const thumbStyle =
    'appearance-none w-4 h-4 rounded-full bg-accent border-2 border-white shadow cursor-pointer';

  return (
    <div className="w-full select-none">
      {/* Track container */}
      <div className="relative h-6 flex items-center">
        {/* Background track */}
        <div className="absolute w-full h-1.5 rounded-full bg-gray-200" />

        {/* Filled range */}
        <div
          className="absolute h-1.5 rounded-full bg-accent"
          style={{ left: `${lowPct}%`, right: `${100 - highPct}%` }}
        />

        {/* Low thumb */}
        <input
          id={lowId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={low}
          onChange={handleLowChange}
          aria-label="Minimum value"
          aria-valuemin={min}
          aria-valuemax={high}
          aria-valuenow={low}
          className={`absolute w-full h-1.5 opacity-0 cursor-pointer z-20 ${thumbStyle}`}
          style={{ pointerEvents: 'auto' }}
        />

        {/* High thumb — rendered on top only where it covers low */}
        <input
          id={highId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={high}
          onChange={handleHighChange}
          aria-label="Maximum value"
          aria-valuemin={low}
          aria-valuemax={max}
          aria-valuenow={high}
          className={`absolute w-full h-1.5 opacity-0 cursor-pointer z-20 ${thumbStyle}`}
          style={{ pointerEvents: 'auto' }}
        />

        {/* Visible low thumb dot */}
        <div
          className="absolute w-4 h-4 rounded-full bg-accent border-2 border-white shadow-sm pointer-events-none z-10"
          style={{ left: `calc(${lowPct}% - 8px)` }}
          aria-hidden="true"
        />

        {/* Visible high thumb dot */}
        <div
          className="absolute w-4 h-4 rounded-full bg-accent border-2 border-white shadow-sm pointer-events-none z-10"
          style={{ left: `calc(${highPct}% - 8px)` }}
          aria-hidden="true"
        />
      </div>

      {/* Labels */}
      <div className="relative mt-3 h-5">
        <span
          className="absolute text-xs text-text-secondary whitespace-nowrap -translate-x-1/2"
          style={{ left: `${lowPct}%` }}
          aria-hidden="true"
        >
          {formatLabel(low)}
        </span>
        <span
          className="absolute text-xs text-text-secondary whitespace-nowrap -translate-x-1/2"
          style={{ left: `${highPct}%` }}
          aria-hidden="true"
        >
          {formatLabel(high)}
        </span>
      </div>
    </div>
  );
};

export default RangeSlider;
