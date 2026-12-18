'use client';

import type { ForecastPoint, AirQualitySummary } from '@/lib/types';
import { getAqiColor, getAqiCategory, getCategoryColor } from '@/lib/aqi/cpcb';
import { SourceBadge } from '@/components/shared/SourceBadge';
import { TrendingUp, TrendingDown, Minus, Wind, Droplets, Thermometer, Eye, Gauge } from 'lucide-react';

interface CurrentAirQualityProps {
  summary: AirQualitySummary | null;
  forecast: ForecastPoint[];
}

export function CurrentAirQuality({ summary, forecast }: CurrentAirQualityProps) {
  if (!summary) {
    return <div className="rounded-xl border bg-card p-6 text-muted-foreground">Loading current air quality...</div>;
  }

  const aqiColor = getAqiColor(summary.aqi);
  const category = summary.category;
  const nextForecast = forecast[1];
  const trendArrow = nextForecast
    ? nextForecast.aqi > summary.aqi + 5
      ? 'rising'
      : nextForecast.aqi < summary.aqi - 5
        ? 'falling'
        : 'stable'
    : 'stable';

  const pollutants = [
    { key: 'pm25', label: 'PM2.5', value: summary.pollutants.pm25, unit: 'µg/m³' },
    { key: 'pm10', label: 'PM10', value: summary.pollutants.pm10, unit: 'µg/m³' },
    { key: 'no2', label: 'NO₂', value: summary.pollutants.no2, unit: 'µg/m³' },
    { key: 'o3', label: 'O₃', value: summary.pollutants.o3, unit: 'µg/m³' },
    { key: 'so2', label: 'SO₂', value: summary.pollutants.so2, unit: 'µg/m³' },
    { key: 'co', label: 'CO', value: summary.pollutants.co, unit: 'mg/m³' },
  ];

  const weatherItems = [
    { icon: Thermometer, label: 'Temperature', value: `${summary.weather.temperatureC}°C` },
    { icon: Droplets, label: 'Humidity', value: `${summary.weather.humidity}%` },
    { icon: Wind, label: 'Wind', value: `${summary.weather.windSpeedKph} km/h` },
    { icon: Gauge, label: 'Pressure', value: `${summary.weather.pressureMb} mb` },
    { icon: Droplets, label: 'Precipitation', value: `${summary.weather.precipitationMm} mm` },
    { icon: Eye, label: 'Visibility', value: `${summary.weather.visibilityKm} km` },
  ];

  return (
    <div className="rounded-2xl glass-card p-4 sm:p-5 animate-fade-in h-full flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight text-slate-800">Current Air Quality</h3>
            <p className="text-xs text-slate-500 mt-0.5">{summary.freshness}</p>
          </div>
          <SourceBadge source={summary.source} size="xs" />
        </div>

        <div className="flex items-center gap-4 mb-5">
          <div className="relative flex-shrink-0">
            <div
              className="flex items-center justify-center rounded-2xl w-20 h-20 sm:w-[88px] sm:h-[88px] ring-1 ring-inset ring-white/70 shadow-sm"
              style={{ backgroundColor: `${aqiColor}18` }}
            >
              <span className="font-display text-3xl sm:text-4xl font-bold tracking-tight tabular-nums" style={{ color: aqiColor }}>{summary.aqi}</span>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-display text-lg font-bold tracking-tight" style={{ color: aqiColor }}>{category}</span>
              {trendArrow === 'rising' && <TrendingUp className="w-4 h-4 text-orange-500 flex-shrink-0" />}
              {trendArrow === 'falling' && <TrendingDown className="w-4 h-4 text-green-500 flex-shrink-0" />}
              {trendArrow === 'stable' && <Minus className="w-4 h-4 text-slate-400 flex-shrink-0" />}
            </div>
            <p className="text-xs sm:text-[13px] text-slate-600 leading-snug">{getHealthMessage(category)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
          {pollutants.map((p) => (
            <div key={p.key} className="rounded-xl glass-subcard px-3 py-2">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">{p.label}</div>
              <div className="text-sm font-bold text-slate-800 mt-0.5 tabular-nums">
                {p.value} <span className="text-[11px] text-slate-500 font-normal">{p.unit}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-2 mb-4">
          {weatherItems.map((w) => (
            <div key={w.label} className="flex items-center gap-1.5 text-xs min-w-0">
              <w.icon className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
              <span className="text-slate-500 truncate">{w.label}:</span>
              <span className="font-semibold text-slate-800 whitespace-nowrap tabular-nums">{w.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-200/70">
        <span>Dominant: <strong className="text-slate-700">{summary.dominantPollutant.toUpperCase()}</strong></span>
        <span className="tabular-nums">Updated {new Date(summary.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
    </div>
  );
}

function getHealthMessage(category: string): string {
  const messages: Record<string, string> = {
    'Good': 'Air quality is good. Safe for all outdoor activities.',
    'Satisfactory': 'Air quality is satisfactory. Minimal health risk.',
    'Moderately Polluted': 'May cause breathing discomfort to sensitive groups.',
    'Poor': 'Breathing discomfort on prolonged exposure.',
    'Very Poor': 'Respiratory illness on prolonged exposure.',
    'Severe': 'Serious health impact. Avoid outdoor exposure.',
  };
  return messages[category] || '';
}
