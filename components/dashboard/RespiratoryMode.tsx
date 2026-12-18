'use client';

import type { RespiratoryGuidance } from '@/lib/types';
import { HeartPulse, AlertTriangle, Shield, TrendingUp, Clock } from 'lucide-react';

interface RespiratoryModeProps {
  guidance: RespiratoryGuidance | null;
}

export function RespiratoryMode({ guidance }: RespiratoryModeProps) {
  if (!guidance) {
    return (
      <div className="rounded-xl border bg-card p-5 text-muted-foreground">
        Loading respiratory sensitivity guidance...
      </div>
    );
  }

  const riskColor = guidance.currentRisk.startsWith('Very High') ? '#dc2626'
    : guidance.currentRisk.startsWith('High') ? '#f97316'
    : guidance.currentRisk.startsWith('Moderate') ? '#eab308'
    : '#16a34a';

  return (
    <div className="rounded-2xl glass-card p-4 sm:p-5 animate-fade-in h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-2 mb-3.5">
          <HeartPulse className="w-5 h-5 text-sky-600" />
          <div>
            <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">Respiratory Sensitivity</h3>
            <p className="text-xs text-slate-500">Exposure guidance for airway sensitivity</p>
          </div>
        </div>

        {/* Current risk */}
        <div className="rounded-xl p-3 mb-3 border" style={{ backgroundColor: `${riskColor}14`, borderColor: `${riskColor}30` }}>
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="w-4 h-4" style={{ color: riskColor }} />
            <span className="text-[11px] font-semibold uppercase" style={{ color: riskColor }}>Current Risk Level</span>
          </div>
          <p className="text-xs sm:text-[13px] font-semibold leading-snug" style={{ color: riskColor }}>{guidance.currentRisk}</p>
        </div>

        {/* Forecast peak + Dominant pollutant */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3">
          <div className="rounded-xl glass-subcard p-3">
            <span className="text-[11px] font-semibold uppercase text-slate-500">Dominant</span>
            <p className="text-xs font-semibold text-slate-800 mt-1 leading-snug">{guidance.dominantPollutantNote}</p>
          </div>
          <div className="rounded-xl glass-subcard p-3">
            <div className="flex items-center gap-1.5 mb-0.5">
              <TrendingUp className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px] font-semibold uppercase text-slate-500">Forecast Peak</span>
            </div>
            <p className="text-sm font-bold text-slate-800">{guidance.forecastPeak}</p>
          </div>
          <div className="rounded-xl glass-subcard p-3">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px] font-semibold uppercase text-slate-500">Peak Window</span>
            </div>
            <p className="text-sm font-bold text-slate-800">{guidance.forecastPeakTime}</p>
          </div>
        </div>

        {/* Exposure reduction tips */}
        <div className="rounded-xl glass-subcard p-3 mb-3">
          <div className="flex items-center gap-2 mb-1.5">
            <Shield className="w-4 h-4 text-sky-600" />
            <span className="text-[11px] font-semibold uppercase text-slate-500">Exposure Reduction</span>
          </div>
          <ul className="space-y-1.5">
            {guidance.exposureReductionTips.slice(0, 4).map((tip, idx) => (
              <li key={idx} className="text-xs sm:text-[13px] text-slate-700 leading-snug flex items-start gap-2">
                <span className="text-sky-600 flex-shrink-0">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-xl border border-amber-200/80 bg-amber-50/75 px-3 py-2">
        <p className="text-[11px] text-amber-900 leading-snug">{guidance.disclaimer}</p>
      </div>
    </div>
  );
}
