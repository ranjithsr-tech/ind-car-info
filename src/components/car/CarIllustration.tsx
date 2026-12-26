import React from 'react';
import type { BodyType } from '@/types';

/**
 * Neutral side-profile drawing per body type, shown when a model has no photo.
 * Deliberately generic: no brand cues, so it can't be mistaken for a real model.
 */
interface Shape {
  body: string;
  windows: string[];
  wheels: [number, number];
  extra?: string;
}

const SHAPES: Record<BodyType, Shape> = {
  Hatchback: {
    body: 'M48 102 L46 80 Q46 72 54 68 L80 50 Q86 46 94 46 L168 46 Q176 46 182 51 L208 70 L258 76 Q272 78 274 90 L274 102 Z',
    windows: ['M86 66 L98 54 Q101 52 105 52 L128 52 L128 66 Z', 'M134 66 L134 52 L166 52 Q171 52 175 56 L195 66 Z'],
    wheels: [96, 228],
  },
  Sedan: {
    body: 'M38 102 L38 86 Q38 78 48 76 L82 72 L110 50 Q115 46 122 46 L182 46 Q189 46 194 50 L220 70 L264 76 Q278 78 280 90 L280 102 Z',
    windows: ['M114 68 L126 55 Q129 53 133 53 L150 53 L150 68 Z', 'M156 68 L156 53 L180 53 Q185 53 189 57 L205 68 Z'],
    wheels: [90, 236],
  },
  SUV: {
    body: 'M44 102 L44 66 Q44 56 54 54 L70 38 Q74 34 82 34 L176 34 Q184 34 190 40 L212 62 L262 68 Q276 70 278 84 L278 102 Z',
    windows: ['M68 58 L80 44 Q82 42 86 42 L126 42 L126 58 Z', 'M132 58 L132 42 L174 42 Q179 42 183 47 L196 58 Z'],
    wheels: [96, 232],
    extra: 'M88 30 L170 30 M94 30 L94 34 M164 30 L164 34',
  },
  MUV: {
    body: 'M40 102 L40 58 Q40 46 52 44 L64 34 Q68 30 76 30 L196 30 Q204 30 210 36 L228 60 L266 66 Q278 68 280 82 L280 102 Z',
    windows: ['M58 56 L70 40 L104 40 L104 56 Z', 'M110 56 L110 40 L150 40 L150 56 Z', 'M156 56 L156 40 L194 40 Q199 40 202 44 L211 56 Z'],
    wheels: [90, 238],
  },
  Pickup: {
    body: 'M38 102 L38 70 L150 70 L150 44 Q150 38 158 38 L196 38 Q203 38 208 44 L224 66 L266 72 Q278 74 280 86 L280 102 Z',
    windows: ['M158 64 L158 46 L194 46 Q198 46 201 50 L211 64 Z'],
    wheels: [86, 240],
    extra: 'M44 78 L144 78',
  },
};

interface Props {
  bodyType: BodyType;
  label?: string;
  className?: string;
}

const CarIllustration: React.FC<Props> = ({ bodyType, label = 'Photo coming soon', className = '' }) => {
  const s = SHAPES[bodyType] ?? SHAPES.SUV;
  return (
    <div className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 ${className}`}>
      <svg viewBox="20 18 280 112" className="w-3/4 max-w-[18rem]" aria-hidden="true" focusable="false">
        <ellipse cx="160" cy="121" rx="128" ry="5" fill="#94a3b8" opacity="0.25" />
        <path d={s.body} fill="#94a3b8" />
        {s.windows.map(w => <path key={w} d={w} fill="#e2e8f0" />)}
        {s.extra && <path d={s.extra} stroke="#64748b" strokeWidth="3" strokeLinecap="round" fill="none" />}
        {s.wheels.map(cx => (
          <g key={cx}>
            <circle cx={cx} cy="102" r="19" fill="#475569" stroke="#e2e8f0" strokeWidth="5" />
            <circle cx={cx} cy="102" r="7" fill="#cbd5e1" />
          </g>
        ))}
      </svg>
      {label && <span className="mt-1 text-2xs font-medium uppercase tracking-wide text-slate-400">{label}</span>}
    </div>
  );
};

export default CarIllustration;
