/** @type {import('next').NextConfig} */
module.exports = {
  images: { unoptimized: true },
  outputFileTracingIncludes: { '/api/health': ['./data/GlobalWeatherRepository.csv'], '/api/data-quality': ['./data/GlobalWeatherRepository.csv'] },
};
