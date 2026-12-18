import { NextRequest } from 'next/server';
import { fetchGeminiChatReply, isGeminiConfigured } from '@/lib/gemini/client';
import { jsonRes, errorRes } from '@/lib/api/helpers';
import type { ForecastPoint, PollutantReadings, WeatherReadings, UserMode } from '@/lib/types';

export const dynamic = 'force-dynamic';

interface ChatContext {
  city?: string;
  country?: string;
  mode?: 'LIVE' | 'DEMO';
  userMode?: UserMode;
  aqi?: number;
  category?: string;
  dominantPollutant?: string;
  pollutants?: PollutantReadings;
  weather?: WeatherReadings;
  forecast?: ForecastPoint[];
  alertCount?: number;
}

interface ChatRequestBody {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  context?: ChatContext;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    const message = (body.message || '').trim();
    if (!message) {
      return errorRes('Message is required', 400);
    }

    const ctx = body.context || {};
    const city = ctx.city || 'the selected city';
    const aqi = ctx.aqi ?? ctx.forecast?.[0]?.aqi ?? 0;
    const category = ctx.category || ctx.forecast?.[0]?.aqiCategory || 'Unknown';
    const dominant = (ctx.dominantPollutant || ctx.forecast?.[0]?.dominantPollutant || 'pm25').toUpperCase();

    if (isGeminiConfigured()) {
      const forecastSummary = (ctx.forecast || [])
        .map((f) => `${f.label}: AQI ${f.aqi} (${f.aqiCategory})`)
        .join(', ');
      const systemPrompt = [
        `You are AirGuard AI, a concise, helpful air-quality assistant for ${city}${ctx.country ? `, ${ctx.country}` : ''}.`,
        `Current conditions: AQI ${aqi} (${category}), dominant pollutant ${dominant}.`,
        ctx.pollutants
          ? `Pollutants: PM2.5 ${ctx.pollutants.pm25} µg/m³, PM10 ${ctx.pollutants.pm10} µg/m³, NO2 ${ctx.pollutants.no2} µg/m³, O3 ${ctx.pollutants.o3} µg/m³, SO2 ${ctx.pollutants.so2} µg/m³, CO ${ctx.pollutants.co} mg/m³.`
          : '',
        ctx.weather
          ? `Weather: ${ctx.weather.temperatureC}°C, humidity ${ctx.weather.humidity}%, wind ${ctx.weather.windSpeedKph} km/h, rain ${ctx.weather.precipitationMm} mm, visibility ${ctx.weather.visibilityKm} km.`
          : '',
        forecastSummary ? `24h Forecast: ${forecastSummary}.` : '',
        `User profile mode: ${ctx.userMode || 'default'}. Active alerts: ${ctx.alertCount ?? 0}.`,
        'Rules: Keep answers concise (2–4 sentences), strictly grounded in the supplied data, give practical public/student/respiratory guidance without medical diagnosis, and never mention API keys or internal credentials.',
      ]
        .filter(Boolean)
        .join('\n');

      const geminiReply = await fetchGeminiChatReply({
        message,
        history: body.history || [],
        systemPrompt,
      });

      if (geminiReply) {
        return jsonRes({ reply: geminiReply, aiEngine: 'gemini' });
      }
    }

    const reply = buildDeterministicReply(message, ctx);
    return jsonRes({ reply, aiEngine: 'airguard' });
  } catch (err) {
    return errorRes('Failed to process chat message', 500, err);
  }
}

function buildDeterministicReply(question: string, ctx: ChatContext): string {
  const q = question.toLowerCase();
  const city = ctx.city || 'this location';
  const forecast = ctx.forecast || [];
  const aqi = ctx.aqi ?? forecast[0]?.aqi ?? 0;
  const category = ctx.category || forecast[0]?.aqiCategory || 'Unknown';
  const dominant = (ctx.dominantPollutant || forecast[0]?.dominantPollutant || 'pm25').toUpperCase();
  const p = ctx.pollutants;
  const w = ctx.weather;

  const bestPoint = forecast.length
    ? forecast.reduce((best, cur) => (cur.aqi < best.aqi ? cur : best), forecast[0])
    : null;
  const peakPoint = forecast.length
    ? forecast.reduce((peak, cur) => (cur.aqi > peak.aqi ? cur : peak), forecast[0])
    : null;

  if (/\b(hello|hi|hey|good morning|good afternoon|good evening)\b/.test(q)) {
    return `Hi! I'm AirGuard AI. Right now in ${city}, AQI is ${aqi} (${category}), led by ${dominant}. Ask me about outdoor safety, the 24-hour forecast, pollutants, or health precautions.`;
  }

  if (/best\s+(?:outdoor\s+)?(time|window|hour)|cleanest\s+(time|window|hour)|when.*(outside|outdoor|walk|run|jog|exercise|sport)/.test(q)) {
    if (bestPoint) {
      return `In ${city}, the cleanest forecasted window over the next 24 hours is ${bestPoint.label} (est. AQI ${bestPoint.aqi} · ${bestPoint.aqiCategory}), while conditions peak around ${peakPoint?.label || 'later'} (est. AQI ${peakPoint?.aqi ?? aqi}).`;
    }
    return `Current AQI in ${city} is ${aqi} (${category}). Early morning or well-ventilated periods outside rush hour usually offer lower exposure.`;
  }

  if (/exercise|sport|run|jog|outdoor|safe|walk|commute|student|school|campus/.test(q)) {
    if (aqi <= 50) {
      return `Air quality in ${city} is Good (AQI ${aqi}), so outdoor exercise, sports, and commuting are safe for everyone.`;
    }
    if (aqi <= 100) {
      return `AQI in ${city} is ${aqi} (Satisfactory). Outdoor sports and commuting are generally fine; very sensitive individuals can pace intense cardio during ${bestPoint ? `${bestPoint.label} (AQI ${bestPoint.aqi})` : 'cooler hours'}.`;
    }
    if (aqi <= 200) {
      return `AQI in ${city} is ${aqi} (${category}), driven by ${dominant}. Light outdoor activity is okay for most people, while strenuous workouts or sensitive groups should shift toward ${bestPoint ? `${bestPoint.label} (est. AQI ${bestPoint.aqi})` : 'lower-AQI periods'} and avoid heavy traffic corridors.`;
    }
    return `AQI in ${city} is ${aqi} (${category}). Avoid prolonged outdoor workouts or sports; move PE/training indoors, wear a well-fitted N95 mask on commutes, and follow local advisories.`;
  }

  if (/mask|asthma|breath|respirat|lung|health|sensitive|cough|allerg/.test(q)) {
    const tips =
      aqi > 200
        ? 'Limit outdoor exposure, keep windows closed during peak traffic, and keep prescribed rescue inhalers or action plans handy.'
        : aqi > 100
          ? `Sensitive airways may feel mild irritation from ${dominant}. Reduce prolonged outdoor exertion, consider an N95/KN95 mask near busy roads, and plan errands around ${bestPoint ? `${bestPoint.label} (AQI ${bestPoint.aqi})` : 'cleaner hours'}.`
          : `Current risk is low at AQI ${aqi} (${category}), though keeping your clinician's routine guidance in mind during dust or traffic spikes is always helpful.`;
    return `${city} currently has AQI ${aqi} (${category}, primary pollutant ${dominant}). ${tips}`;
  }

  if (/why|cause|reason|driver|weather|wind|rain|humid|temp/.test(q)) {
    const weatherPart = w
      ? `Current weather is ${w.temperatureC}°C with ${w.humidity}% humidity, ${w.windSpeedKph} km/h wind, and ${w.precipitationMm} mm rain.`
      : '';
    const windEffect =
      w && w.windSpeedKph < 8
        ? 'Light winds slow down pollutant dispersion.'
        : w && w.windSpeedKph >= 12
          ? 'Moderate winds are helping disperse pollutants.'
          : '';
    return `In ${city}, ${dominant} is currently driving the AQI of ${aqi} (${category}). ${weatherPart} ${windEffect}`.trim();
  }

  if (/pm2\.?5|pm10|no2|o3|ozone|so2|co|pollutant/.test(q)) {
    if (p) {
      return `Current pollutant levels in ${city}: PM2.5 ${p.pm25} µg/m³, PM10 ${p.pm10} µg/m³, O₃ ${p.o3} µg/m³, NO₂ ${p.no2} µg/m³, SO₂ ${p.so2} µg/m³, and CO ${p.co} mg/m³. ${dominant} is the dominant contributor to AQI ${aqi}.`;
    }
    return `The dominant pollutant in ${city} right now is ${dominant} at AQI ${aqi} (${category}).`;
  }

  if (/forecast|next|tomorrow|24h|trend|predict|later/.test(q)) {
    if (forecast.length >= 2) {
      const summary = forecast.map((f) => `${f.label}: ${f.aqi}`).join(' → ');
      return `24-hour AQI forecast for ${city}: ${summary}. Lowest projected level is ${bestPoint?.label} (AQI ${bestPoint?.aqi}) and highest is ${peakPoint?.label} (AQI ${peakPoint?.aqi}).`;
    }
    return `Current AQI in ${city} is ${aqi} (${category}). Switch to the Forecast tab for the hourly curve.`;
  }

  if (/aqi|cpcb|what is airguard|how.*work|about/.test(q)) {
    return `AI AirGuard monitors live weather and pollutant levels using India's 6-category CPCB AQI standard (0–50 Good up to 401+ Severe) and forecasts 24-hour trends and hotspots. ${city} is currently at AQI ${aqi} (${category}).`;
  }

  return `In ${city}, AQI is currently ${aqi} (${category}), led by ${dominant}.${bestPoint ? ` The cleanest forecasted window is ${bestPoint.label} (est. AQI ${bestPoint.aqi}).` : ''} You can ask me about outdoor safety, the 24-hour forecast, pollutants, or respiratory tips.`;
}
