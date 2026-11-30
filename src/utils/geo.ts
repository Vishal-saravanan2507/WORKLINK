export interface LocalityOption {
  name: string;
  lat: number;
  lng: number;
}

export const NEIGHBORHOOD_LOCALITIES: LocalityOption[] = [
  { name: 'RS Puram', lat: 11.0086, lng: 76.9498 },
  { name: 'Race Course', lat: 11.0012, lng: 76.9735 },
  { name: 'Saibaba Colony', lat: 11.0245, lng: 76.9412 },
  { name: 'Gandhipuram', lat: 11.0168, lng: 76.9674 },
  { name: 'Tatabad', lat: 11.0215, lng: 76.9598 },
  { name: 'Peelamedu', lat: 11.0289, lng: 77.0021 },
  { name: 'Singanallur', lat: 10.9992, lng: 77.0246 },
  { name: 'Kuniyamuthur', lat: 10.9718, lng: 76.9463 },
];

export const DEFAULT_CITY_CENTER = NEIGHBORHOOD_LOCALITIES[0];

/**
 * Calculates great-circle distance between two coordinates in kilometers using the Haversine formula.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function estimateEtaMinutes(distanceKm: number): number {
  // Average neighborhood two-wheeler/walking speed ~18 km/h + 3 min prep buffer
  return Math.max(4, Math.round((distanceKm / 18) * 60 + 3));
}

export function interpolatePosition(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  progress: number
): { lat: number; lng: number } {
  const clamped = Math.min(1, Math.max(0, progress));
  return {
    lat: fromLat + (toLat - fromLat) * clamped,
    lng: fromLng + (toLng - fromLng) * clamped,
  };
}

export function getBrowserLocation(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      (err) => {
        reject(new Error(err.message || 'Location permission denied.'));
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  });
}
