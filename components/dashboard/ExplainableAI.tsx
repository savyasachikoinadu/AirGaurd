'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ExplanationResult, ForecastPoint, WeatherReadings, PollutantReadings, GeminiIntelligence, ForecastDriver } from '@/lib/types';
import { SourceBadge } from '@/components/shared/SourceBadge';
import { Brain, Sparkles, Loader2, AlertCircle } from 'lucide-react';

interface ExplainableAIProps {
  explanation: ExplanationResult | null;
  forecast?: ForecastPoint[];
  weather?: WeatherReadings;
  pollutants?: PollutantReadings;
  city?: string;
  mode?: 'LIVE' | 'DEMO';
  stationCount?: number;
  stationAgreement?: number;
  dataFreshness?: string;
}

export function ExplainableAI({
  explanation,
  forecast,
  weather,
  pollutants,
  city = 'Bengaluru',
  mode = 'LIVE',
  stationCount = 0,
  stationAgreement = 0.5,
  dataFreshness = 'unknown',
}: ExplainableAIProps) {
  const [geminiIntel, setGeminiIntel] = useState<GeminiIntelligence | null>(null);
  const [drivers, setDrivers] = useState<ForecastDriver[]>([]);
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiUsed, setGeminiUsed] = useState(false);
  const [confidencePct, setConfidencePct] = useState<number | null>(null);

  const fetchGemini = useCallback(async () => {
    if (!forecast || forecast.length === 0 || !weather || !pollutants) return;
    setGeminiLoading(true);
    try {
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city, mode, userMode: 'default',
          forecast, weather, pollutants,
          stationCount, stationAgreement, dataFreshness,
        }),
      });
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = await res.json();
      if (data.intelligence) setGeminiIntel(data.intelligence);
      if (data.drivers) {
        // Drivers are string[] from API — we'll use them as description-only
        setDrivers(data.drivers.map((d: string, i: number) => ({
          factor: `driver_${i}`,
          direction: 'neutral' as const,
          description: d,
          weight: 1 - i * 0.15,
        })));
      }
      setGeminiUsed(data.geminiUsed || false);
      if (data.confidence) setConfidencePct(data.confidence);
    } catch (err) {
      // Silently fall back to deterministic explanation
      console.error('[ExplainableAI] Gemini fetch failed:', err);
    } finally {
      setGeminiLoading(false);
    }
  }, [forecast, weather, pollutants, city, mode, stationCount, stationAgreement, dataFreshness]);

  // Fetch Gemini intelligence when user opens the Why? section or data changes
  useEffect(() => {
    if (forecast && forecast.length > 0 && weather && pollutants) {
      fetchGemini();
    }
  }, [fetchGemini]);

  if (!explanation) {
    return (
      <div className="rounded-xl border bg-card p-5 text-muted-foreground">
        Loading explanation...
      </div>
    );
  }

  const maxWeight = Math.max(...explanation.factors.map((f) => f.weight), 0.01);

  return (
    <div className="rounded-2xl glass-card p-4 sm:p-5 animate-fade-in h-full flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-sky-600" />
            <div>
              <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">Why is pollution changing?</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {geminiUsed ? 'AI interpretation by Gemini + model factors' : 'Structured meteorological & pollutant drivers'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {geminiUsed && (
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: '#2563eb15', color: '#2563eb' }}>
                <Sparkles className="w-3 h-3" />
                Gemini
              </span>
            )}
            <SourceBadge source="MODEL_FORECAST" size="xs" />
          </div>
        </div>

        {/* Gemini AI summary */}
        {geminiLoading && (
          <div className="rounded-xl glass-subcard p-3 mb-4 flex items-center gap-2">
            <Loader2 className="w-4 h-4 text-sky-600 animate-spin" />
            <span className="text-[13px] text-slate-600">Interpreting forecast...</span>
          </div>
        )}

        {geminiIntel && !geminiLoading && (
          <div className="rounded-xl bg-sky-500/8 border border-sky-500/20 p-3.5 mb-4">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-[13px] sm:text-sm text-slate-800 leading-relaxed font-medium">{geminiIntel.summary}</p>
                {geminiIntel.why.length > 0 && (
                  <div className="mt-2.5 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Key reasons</span>
                    {geminiIntel.why.map((reason, idx) => (
                      <p key={idx} className="text-xs sm:text-[13px] text-slate-600 flex items-start gap-1.5 leading-snug">
                        <span className="text-sky-600 flex-shrink-0">•</span>
                        <span>{reason}</span>
                      </p>
                    ))}
                  </div>
                )}
                {geminiIntel.keyRisks.length > 0 && (
                  <div className="mt-2.5 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Key risks</span>
                    {geminiIntel.keyRisks.map((risk, idx) => (
                      <p key={idx} className="text-xs sm:text-[13px] text-slate-600 flex items-start gap-1.5 leading-snug">
                        <AlertCircle className="w-3.5 h-3.5 text-orange-500 flex-shrink-0 mt-0.5" />
                        <span>{risk}</span>
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Confidence badge */}
        {confidencePct !== null && (
          <div className="mb-3 text-xs text-slate-600">
            Forecast confidence: <span className="font-semibold tabular-nums" style={{ color: confidencePct >= 70 ? '#16a34a' : confidencePct >= 45 ? '#eab308' : '#f97316' }}>{confidencePct}%</span>
          </div>
        )}

        {/* Deterministic factor bars */}
        <div className="space-y-2.5 mb-4">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Deterministic Factors</span>
          {explanation.factors.map((factor) => {
            const barWidth = (factor.weight / maxWeight) * 100;
            const directionColor =
              factor.direction === 'increase' ? '#f97316' :
              factor.direction === 'decrease' ? '#16a34a' : '#64748b';

            return (
              <div key={factor.factor}>
                <div className="flex flex-wrap items-center justify-between gap-x-2 mb-1">
                  <span className="text-xs sm:text-[13px] font-medium text-slate-800">{factor.label}</span>
                  <span className="text-xs text-slate-500">{factor.description}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200/70 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${barWidth}%`, backgroundColor: directionColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Uncertainty statement */}
      <div className="rounded-xl border border-amber-200/80 bg-amber-50/75 px-3.5 py-2.5">
        <p className="text-xs text-amber-900 leading-snug">
          <span className="font-semibold">Note:</span> {explanation.uncertaintyStatement}
        </p>
      </div>
    </div>
  );
}
