import { getDataQualityForApi, getAllLocations, jsonRes, errorRes } from '@/lib/api/helpers';
import { getServerDatasetProfile } from '@/lib/data/historical-csv';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { demoData } = getDataQualityForApi();
    const profile = getServerDatasetProfile();
    const locations = getAllLocations();
    return jsonRes({
      profile,
      demoData: {
        ...demoData,
        historicalCsvConnected: profile.connected,
      },
      locations: locations.map((l) => ({ id: l.id, city: l.city, country: l.country })),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return errorRes('Failed to fetch data quality', 500, err);
  }
}
