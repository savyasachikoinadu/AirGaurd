'use client';

import type { ForecastPoint } from '@/lib/types';
import { getAqiColor, getAqiCategory, getPollutantLabel } from '@/lib/aqi/cpcb';
import { SourceBadge } from '@/components/shared/SourceBadge';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface ForecastTimelineProps {
  forecast: ForecastPoint[];
}

export function ForecastTimeline({ forecast }: ForecastTimelineProps) {
  if (!forecast.length) return null;

  return (
    <div className="rounded-2xl glass-card p-4 sm:p-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">AI Forecast Timeline</h3>
          <p className="text-xs text-slate-500 mt-0.5">24-hour outlook across horizons</p>
        </div>
        <SourceBadge source="MODEL_FORECAST" size="xs" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
        {forecast.map((fp, idx) => {
          const color = getAqiColor(fp.aqi);
          const category = getAqiCategory(fp.aqi);
          const isNow = idx === 0;

          return (
            <div
              key={fp.horizon}
              className={`rounded-xl border p-3.5 text-center transition-all backdrop-blur-sm ${isNow ? 'ring-2 ring-sky-500/35' : ''} ${idx === forecast.length - 1 ? 'col-span-2 sm:col-span-1' : ''}`}
              style={{ backgroundColor: `${color}12`, borderColor: `${color}35` }}
            >
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{fp.label}</div>
              <div className="font-display text-2xl sm:text-[26px] font-bold mb-1 tabular-nums" style={{ color }}>{fp.aqi}</div>
              <div className="text-xs font-semibold mb-2" style={{ color }}>{category}</div>
              <div className="space-y-0.5 text-xs text-slate-600 tabular-nums">
                <div>PM2.5: {fp.pollutants.pm25}</div>
                <div>PM10: {fp.pollutants.pm10}</div>
              </div>
              <div className="flex items-center justify-center gap-1 mt-2">
                {fp.trendDirection === 'rising' && <TrendingUp className="w-3.5 h-3.5 text-orange-500" />}
                {fp.trendDirection === 'falling' && <TrendingDown className="w-3.5 h-3.5 text-green-500" />}
                {fp.trendDirection === 'stable' && <Minus className="w-3.5 h-3.5 text-slate-400" />}
                <span className="text-[11px] font-semibold" style={{ color: getConfidenceColor(fp.confidence) }}>
                  {fp.confidence}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {getPollutantLabel(fp.dominantPollutant)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getConfidenceColor(level: string): string {
  if (level === 'High') return '#16a34a';
  if (level === 'Medium') return '#eab308';
  return '#f97316';
}
