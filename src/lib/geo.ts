const LOCATION_COORDS: Record<string, [number, number]> = {
  // Armenia & Yerevan districts
  kentron: [40.1792, 44.5136],
  center: [40.1792, 44.5136],
  arabkir: [40.2028, 44.5112],
  davtashen: [40.2192, 44.4926],
  'nor nork': [40.1931, 44.5653],
  avan: [40.2141, 44.5692],
  ajapnyak: [40.1966, 44.4628],
  malatia: [40.1764, 44.4526],
  shengavit: [40.1516, 44.4879],
  erebuni: [40.1476, 44.5349],
  kanaker: [40.2131, 44.5364],
  zeytun: [40.2071, 44.5345],
  'nork-marash': [40.1815, 44.5396],
  nubarashen: [40.0886, 44.5494],
  vahagni: [40.2039, 44.4265],
  arinj: [40.2323, 44.5666],
  dzoraghbyur: [40.1995, 44.6361],
  ptghni: [40.2512, 44.5761],
  abovyan: [40.2739, 44.6261],
  abowjan: [40.2739, 44.6261],
  getamej: [40.2719, 44.5855],
  gyumri: [40.7894, 43.8475],
  gjumri: [40.7894, 43.8475],
  dilijan: [40.741, 44.8636],
  dilidschan: [40.741, 44.8636],
  tsaghkadsor: [40.5336, 44.7259],
  tsaghkadzor: [40.5336, 44.7259],
  vanadzor: [40.8128, 44.4883],
  yerevan: [40.1872, 44.5152],
  jerewan: [40.1872, 44.5152],
  armenien: [40.1872, 44.5152],
  armenia: [40.1872, 44.5152],

  // Worldwide major cities/countries
  berlin: [52.52, 13.405],
  deutschland: [51.1657, 10.4515],
  madrid: [40.4168, -3.7038],
  barcelona: [41.3874, 2.1686],
  spanien: [40.4168, -3.7038],
  athen: [37.9838, 23.7275],
  athens: [37.9838, 23.7275],
  griechenland: [37.9838, 23.7275],
  sanaa: [15.3694, 44.191],
  aden: [12.7855, 45.0187],
  jemen: [15.3694, 44.191],
  yemen: [15.3694, 44.191],
  dubai: [25.2048, 55.2708],
  tokio: [35.6762, 139.6503],
  tokyo: [35.6762, 139.6503],
  japan: [35.6762, 139.6503],
  tbilisi: [41.7151, 44.8271],
  georgien: [41.7151, 44.8271],
  istanbul: [41.0082, 28.9784],
  paris: [48.8566, 2.3522],
  london: [51.5072, -0.1276],
  rom: [41.9028, 12.4964],
  lissabon: [38.7223, -9.1393],
  'new york': [40.7128, -74.006],
  usa: [39.8283, -98.5795],
};

function deterministicJitter(seed: string): [number, number] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const latOff = (((hash & 0xff) / 255) - 0.5) * 0.018;
  const lngOff = ((((hash >> 8) & 0xff) / 255) - 0.5) * 0.022;
  return [latOff, lngOff];
}

export function resolveCoordinates(
  district?: string,
  city?: string,
  country?: string,
  seed = 'default'
): { lat: number; lng: number } {
  const hay = [district, city, country]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  for (const [key, coords] of Object.entries(LOCATION_COORDS)) {
    if (hay.includes(key)) {
      const [jLat, jLng] = deterministicJitter(seed);
      return {
        lat: Number((coords[0] + jLat).toFixed(5)),
        lng: Number((coords[1] + jLng).toFixed(5)),
      };
    }
  }

  const [jLat, jLng] = deterministicJitter(seed);
  return {
    lat: Number((40.1872 + jLat).toFixed(5)),
    lng: Number((44.5152 + jLng).toFixed(5)),
  };
}
