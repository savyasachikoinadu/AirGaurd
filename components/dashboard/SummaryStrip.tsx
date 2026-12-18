'use client';

import type { ForecastPoint } from '@/lib/types';
import { getAqiColor, getAqiCategory } from '@/lib/aqi/cpcb';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface SummaryStripProps {
  forecast: ForecastPoint[];
}

export function SummaryStrip({ forecast }: SummaryStripProps) {
  if (!forecast.length) return null;

  const cards = forecast.slice(0, 5);
  const labels = ['CURRENT AQI', 'CURRENT RISK', 'NEXT 6H', 'NEXT 12H', 'NEXT 24H'];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {cards.map((fp, idx) => {
        const color = getAqiColor(fp.aqi);
        const category = getAqiCategory(fp.aqi);
        const label = labels[idx] || `+${fp.horizon}H`;
        const prev = idx > 0 ? cards[idx - 1].aqi : fp.aqi;
        const change = fp.aqi - prev;
        const trendIcon = change > 5 ? <TrendingUp className="w-3.5 h-3.5" /> : change < -5 ? <TrendingDown className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />;

        return (
          <div
            key={fp.horizon}
            className={`rounded-2xl glass-card p-3.5 sm:p-4 transition-all hover:shadow-md flex flex-col justify-between ${
              idx === cards.length - 1 ? 'col-span-2 sm:col-span-1' : ''
            }`}
            style={{ borderLeftColor: color, borderLeftWidth: 4 }}
          >
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">{label}</div>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="font-display text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums" style={{ color }}>{fp.aqi}</span>
              <span className="text-xs font-semibold truncate" style={{ color }}>{category}</span>
            </div>
            {idx > 0 && (
              <div className="flex items-center gap-1 mt-1 text-xs font-medium tabular-nums" style={{ color: change > 0 ? '#ea580c' : change < 0 ? '#16a34a' : '#64748b' }}>
                {trendIcon}
                <span>{change > 0 ? '+' : ''}{change} vs prev</span>
              </div>
            )}
            {idx === 0 && (
              <div className="text-xs font-medium text-slate-500 mt-1">Risk: {fp.riskLevel}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
