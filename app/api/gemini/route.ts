// Gemini Intelligence API route
// Accepts AirGuard forecast data and returns Gemini's contextual interpretation.
// Falls back gracefully if GEMINI_API_KEY is not configured.
// The API key is only used server-side — never reaches client JavaScript.

import { NextRequest } from 'next/server';
import { fetchGeminiIntelligence, isGeminiConfigured } from '@/lib/gemini/client';
import { identifyForecastDrivers, driversToStrings } from '@/lib/forecast/drivers';
import { calculateConfidenceFactors, confidenceToPercent } from '@/lib/forecast/confidence';
import type {
  ForecastPoint,
  WeatherReadings,
  PollutantReadings,
  GeminiIntelligence,
  UserMode,
} from '@/lib/types';
import { jsonRes, errorRes } from '@/lib/api/helpers';

export const dynamic = 'force-dynamic';

interface GeminiRequestBody {
  city: string;
  mode: 'LIVE' | 'DEMO';
  userMode: UserMode;
  forecast: ForecastPoint[];
  weather: WeatherReadings;
  pollutants: PollutantReadings;
  stationCount: number;
  stationAgreement?: number;
  dataFreshness?: string;
  liveStations?: Array<{ observedAt: string }>;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as GeminiRequestBody;
    const {
      city, mode, userMode, forecast, weather, pollutants,
      stationCount, stationAgreement = 0.5, dataFreshness = 'unknown',
      liveStations,
    } = body;

    if (!forecast || forecast.length === 0) {
      return errorRes('Forecast data is required', 400);
    }

    // Identify forecast drivers from real data
    const drivers = identifyForecastDrivers(forecast, weather, pollutants);
    const driverStrings = driversToStrings(drivers);

    // If Gemini is not configured, return rich data-driven deterministic intelligence
    if (!isGeminiConfigured()) {
      return jsonRes({
        intelligence: generateFallbackIntelligence(forecast, city, weather, pollutants, driverStrings),
        geminiUsed: false,
        source: 'DETERMINISTIC_FALLBACK',
        drivers: driverStrings,
      });
    }

    // Calculate confidence factors
    const demoStations = liveStations?.map((ls, i) => ({
      id: `station-${i}`,
      name: `Station ${i + 1}`,
      location: { lat: 0, lng: 0 },
      pollutants,
      weather,
      aqi: forecast[0]?.aqi || 0,
      aqiCategory: forecast[0]?.aqiCategory || 'Good' as const,
      riskLevel: forecast[0]?.riskLevel || 'Low' as const,
      dominantPollutant: forecast[0]?.dominantPollutant || 'pm25' as const,
      trend24h: [],
      source: 'LIVE_SENSOR' as const,
    })) || [];
    const confidence = calculateConfidenceFactors(demoStations, forecast, liveStations?.map((ls, i) => ({
      stationId: `station-${i}`,
      stationName: `Station ${i + 1}`,
      latitude: 0, longitude: 0, city, country: '',
      provider: '', source: 'OPENAQ' as const,
      observedAt: ls.observedAt,
    })));

    const current = forecast[0];
    const next6h = forecast[1];
    const next12h = forecast[2];
    const next24h = forecast[4];

    const intelligence = await fetchGeminiIntelligence({
      city,
      currentAqi: current.aqi,
      currentCategory: current.aqiCategory,
      dominantPollutant: current.dominantPollutant,
      forecastAqi6h: next6h?.aqi || current.aqi,
      forecastAqi12h: next12h?.aqi || current.aqi,
      forecastAqi24h: next24h?.aqi || current.aqi,
      trend: current.trendDirection,
      confidence: current.confidence,
      confidenceScore: confidence.overall,
      weather: {
        temperatureC: weather.temperatureC,
        humidity: weather.humidity,
        windSpeedKph: weather.windSpeedKph,
        windDirectionDeg: weather.windDirectionDeg,
        precipitationMm: weather.precipitationMm,
        cloud: weather.cloud,
      },
      pollutants,
      stationCount,
      stationAgreement,
      dataFreshness,
      forecastDrivers: driverStrings,
      mode,
      userMode,
    });

    if (!intelligence) {
      return jsonRes({
        intelligence: generateFallbackIntelligence(forecast, city, weather, pollutants, driverStrings),
        geminiUsed: false,
        source: 'DETERMINISTIC_FALLBACK',
        confidence: confidenceToPercent(confidence.overall),
        drivers: driverStrings,
      });
    }

    return jsonRes({
      intelligence,
      geminiUsed: true,
      source: 'GEMINI',
      confidence: confidenceToPercent(confidence.overall),
      drivers: driverStrings,
    });
  } catch (err) {
    return errorRes('Failed to generate intelligence', 500, err);
  }
}

function generateFallbackIntelligence(
  forecast: ForecastPoint[],
  city: string,
  weather?: WeatherReadings,
  pollutants?: PollutantReadings,
  drivers: string[] = [],
): GeminiIntelligence {
  const current = forecast[0];
  const next6h = forecast[1];
  const next24h = forecast[forecast.length - 1];
  const currentAqi = current?.aqi || 0;
  const nextAqi = next6h?.aqi || currentAqi;
  const endAqi = next24h?.aqi || nextAqi;
  const change = nextAqi - currentAqi;
  const dominant = (current?.dominantPollutant || 'pm25').toUpperCase();

  let summary = `AQI in ${city} is currently ${currentAqi} (${current?.aqiCategory || 'Unknown'}), led by ${dominant}.`;
  if (change > 10) {
    summary += ` Model indicates AQI may rise toward ${nextAqi} over the next 6 hours${weather && weather.windSpeedKph < 8 ? ' amid light winds' : ''}.`;
  } else if (change < -10) {
    summary += ` Model indicates conditions should improve toward ${nextAqi} over the next 6 hours${weather && weather.windSpeedKph >= 10 ? ' aided by dispersion winds' : ''}.`;
  } else {
    summary += ` Near-term levels are expected to remain relatively steady (around ${nextAqi} at +6h and ${endAqi} at +24h).`;
  }

  const why: string[] = [];
  if (drivers.length > 0) {
    why.push(...drivers.slice(0, 3));
  }
  if (weather) {
    if (weather.windSpeedKph < 7) {
      why.push(`Low wind speed (${weather.windSpeedKph} km/h) limits horizontal pollutant dispersion`);
    } else if (weather.windSpeedKph >= 12) {
      why.push(`Moderate wind speed (${weather.windSpeedKph} km/h) supports faster pollutant dispersion`);
    }
    if (weather.precipitationMm > 0.5) {
      why.push(`Rainfall (${weather.precipitationMm} mm) contributes to wet deposition of particulates`);
    }
    if (weather.humidity >= 75) {
      why.push(`High humidity (${weather.humidity}%) favors secondary aerosol retention`);
    }
  }
  if (pollutants && why.length < 3) {
    why.push(`Primary driver ${dominant}: PM2.5 ${pollutants.pm25} µg/m³, PM10 ${pollutants.pm10} µg/m³, O₃ ${pollutants.o3} µg/m³`);
  }
  if (why.length === 0) {
    why.push(`Current baseline AQI is ${currentAqi} with ${dominant} as the dominant pollutant`);
  }

  const peakAqi = Math.max(...forecast.map((f) => f.aqi));
  const lowestPoint = forecast.reduce((best, f) => (f.aqi < best.aqi ? f : best), forecast[0]);

  return {
    summary,
    why: why.slice(0, 4),
    keyRisks: peakAqi > 200
      ? [`Forecast peaks near AQI ${peakAqi}, posing breathing discomfort risks for sensitive and general groups`, `Prolonged outdoor exertion may increase ${dominant} exposure`]
      : peakAqi > 100
        ? [`Moderate AQI (up to ${peakAqi}) may cause mild discomfort for sensitive groups`, `Peak ${dominant} exposure expected around ${forecast.find((f) => f.aqi === peakAqi)?.label || 'midday'}`]
        : ['Current and near-term air quality risk remains low across monitored horizons', 'Continue routine tracking for sudden evening or traffic spikes'],
    generalRecommendations: peakAqi > 200
      ? ['Limit prolonged outdoor exertion and prefer well-ventilated indoor spaces', `Plan essential outdoor travel around ${lowestPoint?.label || 'lower-AQI hours'} (est. AQI ${lowestPoint?.aqi ?? currentAqi})`]
      : peakAqi > 100
        ? [`Schedule strenuous outdoor workouts near ${lowestPoint?.label || 'lower-AQI windows'} (est. AQI ${lowestPoint?.aqi ?? currentAqi})`, 'Sensitive individuals should pace outdoor activity during peak hours']
        : ['Air quality is favorable for normal outdoor activities', 'Check hourly updates before late-evening commutes'],
    studentRecommendations: peakAqi > 200
      ? ['Move campus sports and PE sessions indoors', 'Use a well-fitted mask along high-traffic commute corridors']
      : peakAqi > 100
        ? [`Best outdoor sports window is around ${lowestPoint?.label || 'NOW'} (est. AQI ${lowestPoint?.aqi ?? currentAqi})`, 'Avoid waiting near idling school buses or major intersections']
        : ['Normal outdoor campus activities and sports are appropriate', 'Prefer shaded or green campus routes during commutes'],
    respiratoryRecommendations: peakAqi > 200
      ? ['Avoid prolonged outdoor exposure and follow your personal asthma action plan', 'Keep indoor air clean with closed windows during peak traffic windows']
      : peakAqi > 100
        ? [`Reduce prolonged exertion during higher-AQI hours; lowest forecast is ${lowestPoint?.label || 'NOW'} (AQI ${lowestPoint?.aqi ?? currentAqi})`, 'Keep prescribed rescue medication accessible when commuting']
        : ['Outdoor exposure risk is currently low; pace extended exercise as usual', 'Keep your clinician’s routine guidance in mind during seasonal shifts'],
    governmentRecommendations: peakAqi > 200
      ? ['Issue targeted public health advisory and step up dust/traffic corridor enforcement', 'Inspect high-emission hotspots identified in the spatial forecast']
      : ['Maintain continuous urban station monitoring and traffic flow advisories'],
    industryRecommendations: peakAqi > 200
      ? ['Verify particulate and NOx/SO2 scrubbing controls are operating at peak efficiency', 'Defer non-essential dust-generating operations during stagnant wind hours']
      : ['Maintain standard emission control compliance and routine stack checks'],
    source: 'GEMINI',
    generatedAt: new Date().toISOString(),
  };
}
