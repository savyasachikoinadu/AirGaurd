// Server-only historical CSV profile reader for data/GlobalWeatherRepository.csv
import fs from 'fs';
import path from 'path';
import type { DatasetProfile } from '../types';

let cachedProfile: DatasetProfile | null = null;

export function getServerDatasetProfile(): DatasetProfile {
  if (cachedProfile) return cachedProfile;

  const csvPath = path.join(process.cwd(), 'data', 'GlobalWeatherRepository.csv');
  if (!fs.existsSync(csvPath)) {
    return {
      connected: false,
      rowCount: 0,
      columnCount: 0,
      countries: 0,
      locations: [],
      dateRangeStart: null,
      dateRangeEnd: null,
      pollutantCoverage: [],
      weatherCoverage: [],
      missingDataRate: 0,
      source: 'GlobalWeatherRepository.csv (not found)',
      lastChecked: new Date().toISOString(),
    };
  }

  try {
    const raw = fs.readFileSync(csvPath, 'utf-8');
    const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error('CSV has no data rows');
    }

    const headers = lines[0].split(',').map((h) => h.trim());
    const countryIdx = headers.indexOf('country');
    const locIdx = headers.indexOf('location_name');
    const dateIdx = headers.indexOf('last_updated');

    const countries = new Set<string>();
    const locations = new Set<string>();
    let minDate: string | null = null;
    let maxDate: string | null = null;
    let missingCells = 0;
    let totalCheckedCells = 0;

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',');
      if (countryIdx >= 0 && cols[countryIdx]) countries.add(cols[countryIdx].trim());
      if (locIdx >= 0 && cols[locIdx]) locations.add(cols[locIdx].trim());
      if (dateIdx >= 0 && cols[dateIdx]) {
        const d = cols[dateIdx].trim();
        if (!minDate || d < minDate) minDate = d;
        if (!maxDate || d > maxDate) maxDate = d;
      }
      totalCheckedCells += 6;
      for (let c = 0; c < headers.length; c++) {
        if (headers[c].startsWith('air_quality_') && (!cols[c] || cols[c].trim() === '')) {
          missingCells++;
        }
      }
    }

    const profile: DatasetProfile = {
      connected: true,
      rowCount: lines.length - 1,
      columnCount: headers.length,
      countries: countries.size,
      locations: Array.from(locations).slice(0, 25),
      dateRangeStart: minDate,
      dateRangeEnd: maxDate,
      pollutantCoverage: ['PM2.5', 'PM10', 'NO2', 'O3', 'SO2', 'CO'],
      weatherCoverage: ['Temperature', 'Wind Speed', 'Wind Direction', 'Pressure', 'Precipitation', 'Humidity', 'Cloud', 'Visibility'],
      missingDataRate: totalCheckedCells > 0 ? Math.round((missingCells / totalCheckedCells) * 1000) / 10 : 0,
      source: 'data/GlobalWeatherRepository.csv',
      lastChecked: new Date().toISOString(),
    };

    cachedProfile = profile;
    return profile;
  } catch (err) {
    console.error('[historical-csv] Failed to parse CSV:', err);
    return {
      connected: false,
      rowCount: 0,
      columnCount: 0,
      countries: 0,
      locations: [],
      dateRangeStart: null,
      dateRangeEnd: null,
      pollutantCoverage: [],
      weatherCoverage: [],
      missingDataRate: 0,
      source: 'CSV parse error',
      lastChecked: new Date().toISOString(),
    };
  }
}
