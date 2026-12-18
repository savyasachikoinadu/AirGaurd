'use client';

import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import type { HotspotJourney as HotspotJourneyData, DemoStation, LocationDef } from '@/lib/types';
import { SourceBadge } from '@/components/shared/SourceBadge';
import { Play, Pause, SkipForward, SkipBack } from 'lucide-react';

const AirQualityMap = dynamic(
  () => import('./AirQualityMap').then((m) => m.AirQualityMap),
  { ssr: false, loading: () => <div className="skeleton-shimmer h-full w-full" /> },
);

interface HotspotJourneyProps {
  journey: HotspotJourneyData;
  stations: DemoStation[];
  location: LocationDef;
}

export function HotspotJourney({ journey, stations, location }: HotspotJourneyProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const steps = journey.grids;
  const currentGrid = steps[currentStep];
  const narrative = journey.narrative;

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentStep((prev) => {
          if (prev >= steps.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 2500);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, steps.length]);

  const handlePlayPause = () => {
    if (currentStep >= steps.length - 1 && !isPlaying) {
      setCurrentStep(0);
    }
    setIsPlaying(!isPlaying);
  };

  const handleStep = (direction: 'forward' | 'back') => {
    setIsPlaying(false);
    if (direction === 'forward') {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
    } else {
      setCurrentStep((prev) => Math.max(prev - 1, 0));
    }
  };

  return (
    <div className="rounded-2xl glass-card p-4 sm:p-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">Pollution Hotspot Journey</h3>
          <p className="text-xs text-slate-500 mt-0.5">Estimated local risk movement over 24 hours</p>
        </div>
        <SourceBadge source="AI_ESTIMATE" size="xs" />
      </div>

      {/* Map */}
      <div className="relative h-[280px] sm:h-[360px] lg:h-[400px] rounded-xl overflow-hidden border border-white/70 shadow-inner mb-4">
        <AirQualityMap
          location={location}
          stations={stations}
          gridCells={currentGrid?.cells}
          layer="prediction_risk"
          className="h-full w-full"
        />
        {/* Overlay info */}
        <div className="absolute top-2.5 left-2.5 z-[1000] max-w-[48%] bg-white/85 backdrop-blur-md border border-white/80 rounded-xl px-3 py-2 shadow-md pointer-events-none">
          <div className="text-xs font-bold text-slate-500">{currentGrid?.label}</div>
          <div className="font-display text-lg font-bold tabular-nums" style={{ color: getAqiColorForValue(currentGrid?.averageAqi || 0) }}>
            AQI {Math.round(currentGrid?.averageAqi || 0)}
          </div>
          {currentGrid?.topHotspot && (
            <div className="text-[11px] text-slate-600 mt-0.5 truncate">
              Peak: AQI {currentGrid.topHotspot.aqi}
            </div>
          )}
        </div>
        <div className="absolute top-2.5 right-2.5 z-[1000] bg-white/85 backdrop-blur-md border border-white/80 rounded-xl px-2.5 py-2 shadow-md pointer-events-none">
          <div className="text-[10px] font-bold text-slate-500 mb-1">DATA TYPE</div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-700">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500" />Measured</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" />Model</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500" />AI Est.</span>
          </div>
        </div>
      </div>

      {/* Timeline controls */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleStep('back')}
            disabled={currentStep === 0}
            aria-label="Previous step"
            className="p-2 rounded-xl glass-subcard hover:bg-white/80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <SkipBack className="w-4 h-4 text-slate-700" />
          </button>
          <button
            onClick={handlePlayPause}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors font-semibold text-xs sm:text-[13px] shadow-sm"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isPlaying ? 'Pause' : 'Play Journey'}
          </button>
          <button
            onClick={() => handleStep('forward')}
            disabled={currentStep >= steps.length - 1}
            aria-label="Next step"
            className="p-2 rounded-xl glass-subcard hover:bg-white/80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <SkipForward className="w-4 h-4 text-slate-700" />
          </button>
        </div>

        {/* Timeline slider */}
        <div className="w-full sm:w-auto sm:flex-1 flex items-center gap-1.5 pt-1 sm:pt-0">
          {steps.map((step, idx) => (
            <button
              key={step.horizon}
              onClick={() => { setIsPlaying(false); setCurrentStep(idx); }}
              className={`flex-1 h-2.5 sm:h-2 rounded-full transition-all ${
                idx === currentStep ? 'bg-primary' : idx < currentStep ? 'bg-primary/45' : 'bg-slate-200/80'
              }`}
              title={step.label}
              aria-label={`Jump to ${step.label}`}
            />
          ))}
        </div>
      </div>

      {/* Journey summary narrative */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
        {narrative.map((step, idx) => (
          <div
            key={step.horizon}
            className={`rounded-xl border p-3 text-center transition-all ${idx === currentStep ? 'ring-2 ring-sky-500/40' : 'glass-subcard'} ${idx === narrative.length - 1 ? 'col-span-2 sm:col-span-1' : ''}`}
            style={{ backgroundColor: idx === currentStep ? `${getAqiColorForValue(step.aqi)}16` : undefined }}
          >
            <div className="text-[11px] font-bold text-slate-500 uppercase">{step.label}</div>
            <div className="font-display text-lg font-bold mt-0.5 tabular-nums" style={{ color: getAqiColorForValue(step.aqi) }}>
              {step.aqi}
            </div>
            <div className="text-xs font-semibold text-slate-700 mt-0.5">{step.status}</div>
            <div className="text-[11px] text-slate-500 mt-1 leading-snug">{step.description}</div>
          </div>
        ))}
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-200/70 text-xs text-slate-500">
        Affected area: {currentGrid?.affectedAreaKm2} km² · Hotspot cells: {currentGrid?.hotspotCount} · 7×7 IDW grid
      </div>
    </div>
  );
}

function getAqiColorForValue(aqi: number): string {
  if (aqi <= 50) return '#16a34a';
  if (aqi <= 100) return '#84cc16';
  if (aqi <= 200) return '#eab308';
  if (aqi <= 300) return '#f97316';
  if (aqi <= 400) return '#dc2626';
  return '#991b1b';
}
