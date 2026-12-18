'use client';

import { useState, useEffect, useCallback } from 'react';
import type {
  Recommendation,
  Stakeholder,
  SmartRecommendationGroup,
  GeminiIntelligence,
  ForecastPoint,
  WeatherReadings,
  PollutantReadings,
  UserMode,
} from '@/lib/types';
import { SourceBadge } from '@/components/shared/SourceBadge';
import { Users, Building2, Factory, GraduationCap, HeartPulse, Sparkles, Loader2 } from 'lucide-react';

interface RecommendationsProps {
  recommendations: Recommendation[];
  forecast?: ForecastPoint[];
  weather?: WeatherReadings;
  pollutants?: PollutantReadings;
  city?: string;
  mode?: 'LIVE' | 'DEMO';
  userMode?: UserMode;
  stationCount?: number;
  stationAgreement?: number;
  dataFreshness?: string;
  smartGroups?: SmartRecommendationGroup[];
}

type TabKey = Stakeholder | 'STUDENTS' | 'RESPIRATORY';

export function Recommendations({
  recommendations,
  forecast,
  weather,
  pollutants,
  city = 'Bengaluru',
  mode = 'LIVE',
  userMode = 'default',
  stationCount = 0,
  stationAgreement = 0.5,
  dataFreshness = 'unknown',
  smartGroups,
}: RecommendationsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>(
    userMode === 'student' ? 'STUDENTS' : userMode === 'respiratory' ? 'RESPIRATORY' : 'PUBLIC'
  );

  useEffect(() => {
    setActiveTab(userMode === 'student' ? 'STUDENTS' : userMode === 'respiratory' ? 'RESPIRATORY' : 'PUBLIC');
  }, [userMode]);
  const [geminiIntel, setGeminiIntel] = useState<GeminiIntelligence | null>(null);
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiUsed, setGeminiUsed] = useState(false);

  // Fetch Gemini intelligence when user opens recommendations or data changes
  const fetchGemini = useCallback(async () => {
    if (!forecast || forecast.length === 0 || !weather || !pollutants) return;
    setGeminiLoading(true);
    try {
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city, mode, userMode,
          forecast, weather, pollutants,
          stationCount, stationAgreement, dataFreshness,
        }),
      });
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = await res.json();
      if (data.intelligence) setGeminiIntel(data.intelligence);
      setGeminiUsed(data.geminiUsed || false);
    } catch (err) {
      console.error('[Recommendations] Gemini fetch failed:', err);
    } finally {
      setGeminiLoading(false);
    }
  }, [forecast, weather, pollutants, city, mode, userMode, stationCount, stationAgreement, dataFreshness]);

  useEffect(() => {
    if (forecast && forecast.length > 0 && weather && pollutants) {
      fetchGemini();
    }
  }, [fetchGemini]);

  const tabs: { key: TabKey; label: string; icon: typeof Users }[] = [
    { key: 'PUBLIC', label: 'Public', icon: Users },
    { key: 'STUDENTS', label: 'Students', icon: GraduationCap },
    { key: 'RESPIRATORY', label: 'Respiratory', icon: HeartPulse },
    { key: 'GOVERNMENT', label: 'Government', icon: Building2 },
    { key: 'INDUSTRY', label: 'Industry', icon: Factory },
  ];

  // Determine which recommendations to show
  const getActiveRecommendations = (): { title: string; description: string; priority: string; timing?: string; context?: string }[] => {
    // Use Gemini recommendations if available, otherwise fall back to smart groups or deterministic
    if (geminiIntel) {
      switch (activeTab) {
        case 'PUBLIC': return geminiIntel.generalRecommendations.map((r, i) => ({ title: `Recommendation ${i + 1}`, description: r, priority: 'medium' }));
        case 'STUDENTS': return geminiIntel.studentRecommendations.map((r, i) => ({ title: `Student Guidance ${i + 1}`, description: r, priority: 'medium' }));
        case 'RESPIRATORY': return geminiIntel.respiratoryRecommendations.map((r, i) => ({ title: `Respiratory Guidance ${i + 1}`, description: r, priority: 'medium' }));
        case 'GOVERNMENT': return geminiIntel.governmentRecommendations.map((r, i) => ({ title: `Government Action ${i + 1}`, description: r, priority: 'medium' }));
        case 'INDUSTRY': return geminiIntel.industryRecommendations.map((r, i) => ({ title: `Industry Action ${i + 1}`, description: r, priority: 'medium' }));
      }
    }

    // Use smart recommendation groups if available
    if (smartGroups) {
      const group = smartGroups.find((g) => g.stakeholder === activeTab);
      if (group) {
        return group.recommendations;
      }
    }

    // Fall back to deterministic recommendations (legacy)
    const filtered = recommendations.filter((r) => r.stakeholder === activeTab);
    return filtered.map((r) => ({ title: r.title, description: r.description, priority: r.priority, context: r.context }));
  };

  const activeRecs = getActiveRecommendations();
  const filtered = recommendations.filter((r) => r.stakeholder === activeTab);

  const priorityColor = (priority: string) => {
    if (priority === 'high') return '#dc2626';
    if (priority === 'medium') return '#eab308';
    return '#64748b';
  };

  return (
    <div className="rounded-2xl glass-card p-4 sm:p-5 animate-fade-in h-full flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">Smart Recommendations</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {geminiUsed ? 'AI-enhanced by Gemini · ' : ''}Actionable guidance by group
          </p>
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

      {/* Tabs */}
      <div className="flex gap-1 mb-4 border-b border-slate-200/70 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs sm:text-[13px] font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab.key
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Gemini loading state */}
      {geminiLoading && (
        <div className="flex items-center gap-2 mb-3 text-[13px] text-slate-600">
          <Loader2 className="w-4 h-4 text-sky-600 animate-spin" />
          <span>Generating contextual guidance...</span>
        </div>
      )}

      {/* Recommendations */}
      <div className="space-y-2.5">
        {activeRecs.map((rec, idx) => (
          <div key={idx} className="rounded-xl glass-subcard p-3.5">
            <div className="flex items-start justify-between gap-2 mb-1">
              <span className="text-[13px] sm:text-sm font-semibold text-slate-800">{rec.title}</span>
              {rec.priority && (
                <span
                  className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-md"
                  style={{ backgroundColor: `${priorityColor(rec.priority)}18`, color: priorityColor(rec.priority) }}
                >
                  {rec.priority}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">{rec.description}</p>
            {rec.timing && (
              <div className="mt-1.5 text-xs text-sky-700 font-medium">
                {rec.timing}
              </div>
            )}
            {rec.context && (
              <div className="mt-1 text-xs text-slate-500">
                Context: {rec.context}
              </div>
            )}
          </div>
        ))}
        {activeRecs.length === 0 && !geminiLoading && (
          <p className="text-[13px] text-slate-500">No recommendations available for this group.</p>
        )}
      </div>
    </div>
  );
}
