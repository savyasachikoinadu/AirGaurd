import { jsonRes } from '@/lib/api/helpers';
import { isOpenAQConfigured } from '@/lib/live/openaq';
import { isGeminiConfigured } from '@/lib/gemini/client';
import { getServerDatasetProfile } from '@/lib/data/historical-csv';

export const dynamic = 'force-dynamic';

export async function GET() {
  const openaqConfigured = isOpenAQConfigured();
  const geminiConfigured = isGeminiConfigured();
  const csvProfile = getServerDatasetProfile();

  return jsonRes({
    status: 'operational',
    mode: 'LIVE',
    dataSource: openaqConfigured ? 'OPENAQ + OPEN_METEO' : 'OPEN_METEO_LIVE',
    externalApis: {
      openMeteo: 'connected',
      openAq: openaqConfigured ? 'connected' : 'standby',
      gemini: geminiConfigured ? 'connected' : 'fallback',
    },
    historicalCsv: csvProfile.connected ? `connected (${csvProfile.rowCount} rows)` : 'not_connected',
    liveProviders: {
      openaq: openaqConfigured ? 'ready' : 'standby',
      openmeteo: 'ready',
    },
    timestamp: new Date().toISOString(),
  });
}
