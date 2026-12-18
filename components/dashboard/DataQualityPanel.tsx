'use client';

import { useEffect, useState } from 'react';
import type { DatasetProfile, DemoDataStatus, DataQualityLive } from '@/lib/types';
import { Database, CheckCircle2, Activity, Wifi } from 'lucide-react';

interface DataQualityPanelProps {
  profile: DatasetProfile;
  demoData: DemoDataStatus;
  liveDataQuality?: DataQualityLive | null;
}

export function DataQualityPanel({ profile, demoData, liveDataQuality }: DataQualityPanelProps) {
  const [serverProfile, setServerProfile] = useState<DatasetProfile>(profile);

  useEffect(() => {
    if (profile.connected) {
      setServerProfile(profile);
      return;
    }
    fetch('/api/data-quality')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.profile) setServerProfile(data.profile);
      })
      .catch(() => {});
  }, [profile]);

  return (
    <div className="rounded-2xl glass-card p-4 sm:p-5 animate-fade-in h-full">
      <div className="flex items-center gap-2 mb-4">
        <Database className="w-4 h-4 text-sky-600" />
        <div>
          <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">Data Quality &amp; Pipeline</h3>
          <p className="text-xs text-slate-500 mt-0.5">Provider telemetry and archive status</p>
        </div>
      </div>

      {/* Live data status */}
      {liveDataQuality && liveDataQuality.mode === 'LIVE' ? (
        <div className="rounded-xl glass-subcard p-3.5 mb-3.5">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Wifi className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-[13px] font-semibold text-slate-800">Live Data Providers</span>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-500/15 px-2 py-0.5 rounded-md">LIVE</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            <StatRow label="Live stations" value={liveDataQuality.liveStations} />
            <StatRow label="Stations with PM2.5" value={liveDataQuality.stationsWithPm25} />
            <StatRow label="Stations with PM10" value={liveDataQuality.stationsWithPm10} />
            <StatRow label="Stale observations" value={liveDataQuality.staleObservations} />
            <StatRow label="OpenAQ status" value={liveDataQuality.openaqStatus === 'ok' ? 'Connected' : 'Standby'} />
            <StatRow label="Open-Meteo status" value={liveDataQuality.openmeteoStatus === 'ok' ? 'Connected' : liveDataQuality.openmeteoStatus} />
            <StatRow label="Forecast source" value={liveDataQuality.forecastSource} />
            <StatRow label="Missing pollutants" value={liveDataQuality.missingPollutants.length > 0 ? liveDataQuality.missingPollutants.join(', ') : 'None'} />
          </div>
        </div>
      ) : null}

      {/* Historical CSV status */}
      <div className="rounded-xl glass-subcard p-3.5 mb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <span className="text-[13px] font-semibold text-slate-800">Historical Weather &amp; AQ Archive</span>
          <span className={`flex items-center gap-1 text-xs font-semibold ${serverProfile.connected ? 'text-emerald-600' : 'text-amber-600'}`}>
            <CheckCircle2 className="w-3.5 h-3.5" /> {serverProfile.connected ? 'Connected' : 'Checking...'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          <StatRow label="Total records" value={serverProfile.rowCount.toLocaleString()} />
          <StatRow label="Columns" value={serverProfile.columnCount} />
          <StatRow label="Countries covered" value={serverProfile.countries} />
          <StatRow label="Missing AQ rate" value={`${serverProfile.missingDataRate}%`} />
          {serverProfile.dateRangeStart && <StatRow label="Date start" value={serverProfile.dateRangeStart} />}
          {serverProfile.dateRangeEnd && <StatRow label="Date end" value={serverProfile.dateRangeEnd} />}
        </div>
      </div>

      {/* Demo data status */}
      <div className="rounded-xl glass-subcard p-3.5">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <Activity className="w-3.5 h-3.5 text-cyan-600" />
          <span className="text-[13px] font-semibold text-slate-800">Offline Demo Baseline</span>
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
            liveDataQuality?.mode === 'LIVE' ? 'text-slate-500 bg-slate-200/60' : 'text-cyan-700 bg-cyan-500/15'
          }`}>
            {liveDataQuality?.mode === 'LIVE' ? 'STANDBY' : 'ACTIVE'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          <StatRow label="Cities" value={demoData.locations} />
          <StatRow label="Stations" value={demoData.stations} />
          <StatRow label="Generated records" value={demoData.generatedRecords} />
          <StatRow label="Pollutants" value={demoData.pollutants.length} />
        </div>
      </div>
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-muted-foreground">{label}:</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}
