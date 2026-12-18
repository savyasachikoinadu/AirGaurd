'use client';

import type { Alert } from '@/lib/types';
import { getSeverityColor, getSeverityBg, formatTime } from '@/lib/ui/utils';
import { Bell, AlertCircle } from 'lucide-react';

interface AlertsPanelProps {
  alerts: Alert[];
}

export function AlertsPanel({ alerts }: AlertsPanelProps) {
  return (
    <div className="rounded-2xl glass-card p-4 sm:p-5 animate-fade-in h-full flex flex-col">
      <div className="flex items-center gap-2 mb-3.5">
        <Bell className="w-4 h-4 text-sky-600" />
        <div>
          <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">Smart Alerts</h3>
          <p className="text-xs text-slate-500">{alerts.length} active alert{alerts.length === 1 ? '' : 's'}</p>
        </div>
      </div>

      <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-0.5">
        {alerts.map((alert) => {
          const sevColor = getSeverityColor(alert.severity);
          const sevBg = getSeverityBg(alert.severity);

          return (
            <div
              key={alert.id}
              className="rounded-xl border p-3.5 flex items-start gap-2.5 backdrop-blur-sm"
              style={{ backgroundColor: sevBg, borderColor: `${sevColor}35` }}
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: sevColor }} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold" style={{ color: sevColor }}>
                    {alert.severity}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase">
                    {alert.type}
                  </span>
                  <span className="text-[11px] text-slate-500 ml-auto tabular-nums">{formatTime(alert.timestamp)}</span>
                </div>
                <p className="text-[13px] text-slate-800 mb-1 leading-snug">{alert.reason}</p>
                <div className="text-xs text-slate-600 leading-snug">
                  <span className="font-semibold text-slate-700">Action: </span>{alert.recommendedAction}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {alert.location} · +{alert.horizon}h
                </div>
              </div>
            </div>
          );
        })}
        {alerts.length === 0 && (
          <p className="text-[13px] text-slate-500">No active alerts for this forecast window.</p>
        )}
      </div>
    </div>
  );
}
