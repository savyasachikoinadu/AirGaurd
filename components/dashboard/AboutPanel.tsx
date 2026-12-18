'use client';

import { Info, Database, Brain, Map as MapIcon, Shield } from 'lucide-react';

export function AboutPanel() {
  return (
    <div className="rounded-2xl glass-card p-4 sm:p-5 animate-fade-in h-full">
      <div className="flex items-center gap-2 mb-4">
        <Info className="w-4 h-4 text-sky-600" />
        <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">About AI AirGuard</h3>
      </div>

      <div className="space-y-3 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
        <div className="rounded-xl glass-subcard p-3.5">
          <h4 className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-sky-600" /> Live &amp; Baseline Data
          </h4>
          <p>
            Combines Open-Meteo real-time weather, multi-zone air quality, and 24-hour forecasts with optional OpenAQ ground station telemetry and an offline Demo mode.
          </p>
        </div>

        <div className="rounded-xl glass-subcard p-3.5">
          <h4 className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
            <Brain className="w-3.5 h-3.5 text-sky-600" /> CPCB AQI &amp; AI Insights
          </h4>
          <p>
            Computes air quality using India&apos;s 6-category CPCB AQI standard and pairs deterministic meteorological drivers with contextual guidance.
          </p>
        </div>

        <div className="rounded-xl glass-subcard p-3.5">
          <h4 className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
            <MapIcon className="w-3.5 h-3.5 text-sky-600" /> Spatial Hotspot Mapping
          </h4>
          <p>
            Uses inverse distance weighting (IDW) across a 7×7 grid to track localized pollution movement over 24 hours.
          </p>
        </div>

        <div className="rounded-xl glass-subcard p-3.5">
          <h4 className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-sky-600" /> Health Advisory Notice
          </h4>
          <p>
            Guidance is for general informational planning only; always follow official local public-health advisories during severe pollution episodes.
          </p>
        </div>
      </div>
    </div>
  );
}
