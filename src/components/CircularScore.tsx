import React from 'react';

interface CircularScoreProps {
  score: number;
  label?: string;
  size?: number;
  strokeWidth?: number;
  darkBg?: boolean;
}

export const CircularScore: React.FC<CircularScoreProps> = ({
  score,
  label,
  size = 76,
  strokeWidth = 6,
  darkBg = false,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80
      ? '#10B981'
      : clamped >= 60
      ? '#6366F1'
      : clamped >= 40
      ? '#F59E0B'
      : '#EF4444';

  return (
    <div className="inline-flex flex-col items-center justify-center shrink-0">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={darkBg ? 'rgba(255,255,255,0.14)' : '#E2E8F0'}
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className={`text-base font-bold tabular-nums leading-none ${
              darkBg ? 'text-white' : 'text-slate-900'
            }`}
          >
            {clamped}%
          </span>
          {label && (
            <span
              className={`mt-0.5 text-[9px] font-medium tracking-wide ${
                darkBg ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              {label}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
