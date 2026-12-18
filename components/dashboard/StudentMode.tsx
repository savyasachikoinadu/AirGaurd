'use client';

import type { StudentGuidance } from '@/lib/types';
import { GraduationCap, Clock, Activity, Wind, Sun } from 'lucide-react';

interface StudentModeProps {
  guidance: StudentGuidance | null;
}

export function StudentMode({ guidance }: StudentModeProps) {
  if (!guidance) {
    return (
      <div className="rounded-xl border bg-card p-5 text-muted-foreground">
        Loading student guidance...
      </div>
    );
  }

  return (
    <div className="rounded-2xl glass-card p-4 sm:p-5 animate-fade-in h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-2 mb-3.5">
          <GraduationCap className="w-5 h-5 text-sky-600" />
          <div>
            <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">Student Mode</h3>
            <p className="text-xs text-slate-500">Commute, sports &amp; campus guidance</p>
          </div>
        </div>

        {/* Forecast note */}
        <div className="rounded-xl bg-sky-500/8 border border-sky-500/20 p-3 mb-3">
          <div className="flex items-start gap-2">
            <Activity className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed">{guidance.forecastNote}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-xl glass-subcard p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px] font-semibold uppercase text-slate-500">Commute</span>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-700 leading-snug">{guidance.commuteAdvice}</p>
          </div>

          <div className="rounded-xl glass-subcard p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <Sun className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px] font-semibold uppercase text-slate-500">Outdoor Sports</span>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-700 leading-snug">{guidance.outdoorSportsAdvice}</p>
          </div>

          <div className="rounded-xl glass-subcard p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <Wind className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-[11px] font-semibold uppercase text-slate-500">Best Outdoor Window</span>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-700 leading-snug">{guidance.bestWindowForOutdoor}</p>
          </div>

          <div className="rounded-xl glass-subcard p-3">
            <span className="text-[11px] font-semibold uppercase text-slate-500">Campus Exposure</span>
            <p className="text-xs sm:text-[13px] text-slate-700 leading-snug mt-1">{guidance.campusExposureNote}</p>
          </div>
        </div>
      </div>

      <p className="mt-3 text-[11px] text-slate-500 border-t border-slate-200/70 pt-2.5">{guidance.disclaimer}</p>
    </div>
  );
}
