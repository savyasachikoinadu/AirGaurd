'use client';

import type { Threat } from '@/lib/types';
import { SourceBadge } from '@/components/shared/SourceBadge';
import { AlertTriangle, TrendingUp, MapPin, Clock, ShieldAlert } from 'lucide-react';

interface FutureThreatsProps {
  threats: Threat[];
}

export function FutureThreats({ threats }: FutureThreatsProps) {
  if (!threats.length) {
    return (
      <div className="rounded-2xl glass-card p-4 sm:p-5">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">Future Threats</h3>
          <SourceBadge source="MODEL_FORECAST" size="xs" />
        </div>
        <p className="text-[13px] text-slate-600">No significant threats detected in the current 24-hour forecast.</p>
      </div>
    );
  }

  const getThreatIcon = (type: Threat['type']) => {
    switch (type) {
      case 'aqi_deterioration': return TrendingUp;
      case 'rapid_pm25_increase': return TrendingUp;
      case 'hotspot_formation': return MapPin;
      case 'prolonged_high_risk': return ShieldAlert;
      case 'low_confidence': return Clock;
      default: return AlertTriangle;
    }
  };

  const getSeverityColor = (severity: Threat['severity']) => {
    const colors = { INFO: '#0891b2', WATCH: '#eab308', WARNING: '#f97316', CRITICAL: '#dc2626' };
    return colors[severity];
  };

  const getSeverityBg = (severity: Threat['severity']) => {
    const colors = { INFO: '#ecfeff', WATCH: '#fef9c3', WARNING: '#ffedd5', CRITICAL: '#fee2e2' };
    return colors[severity];
  };

  return (
    <div className="rounded-2xl glass-card p-4 sm:p-5 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">Future Threats</h3>
          <p className="text-xs text-slate-500 mt-0.5">Detected from forecast progression</p>
        </div>
        <SourceBadge source="MODEL_FORECAST" size="xs" />
      </div>

      <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-0.5">
        {threats.map((threat) => {
          const Icon = getThreatIcon(threat.type);
          const sevColor = getSeverityColor(threat.severity);
          const sevBg = getSeverityBg(threat.severity);

          return (
            <div
              key={threat.id}
              className="rounded-xl border p-3.5"
              style={{ backgroundColor: sevBg, borderColor: `${sevColor}35` }}
            >
              <div className="flex items-start gap-2.5">
                <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: sevColor }} />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-bold" style={{ color: sevColor }}>
                      {threat.severity}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600">
                      {threat.type.replace(/_/g, ' ').toUpperCase()}
                    </span>
                  </div>
                  <div className="text-[13px] font-semibold text-slate-800 mb-1">{threat.location}</div>
                  <div className="space-y-0.5 text-xs text-slate-600">
                    {threat.contributingFactors.map((f, i) => (
                      <div key={i}>• {f}</div>
                    ))}
                  </div>
                  <div className="text-xs mt-2 pt-2 border-t" style={{ borderColor: `${sevColor}20` }}>
                    <span className="font-semibold" style={{ color: sevColor }}>Response: </span>
                    <span className="text-slate-700">{threat.recommendedResponse}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500">
                    <span>Horizon: +{threat.horizon}h</span>
                    <span>Confidence: {threat.confidence}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
