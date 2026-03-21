/**
 * Parse Google Maps link or raw coordinates into { lat, lng }
 */
export function parseGoogleMapsLink(input: string): { lat: number; lng: number } | null {
  if (!input || !input.trim()) return null;

  const trimmed = input.trim();

  // Pattern 1: raw coordinates "28.6692,77.4538" or "28.6692, 77.4538"
  const rawCoord = trimmed.match(/^(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)$/);
  if (rawCoord) {
    const lat = parseFloat(rawCoord[1]);
    const lng = parseFloat(rawCoord[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // Pattern 2: maps.google.com/?q=LAT,LNG or google.com/maps?q=LAT,LNG
  const qParam = trimmed.match(/[?&]q=(-?\d+\.?\d*)\s*[,]\s*(-?\d+\.?\d*)/);
  if (qParam) {
    const lat = parseFloat(qParam[1]);
    const lng = parseFloat(qParam[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // Pattern 3: google.com/maps/@LAT,LNG,ZOOM
  const atPattern = trimmed.match(/\/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
  if (atPattern) {
    const lat = parseFloat(atPattern[1]);
    const lng = parseFloat(atPattern[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // Pattern 4: google.com/maps/place/.../@LAT,LNG,...
  const placePattern = trimmed.match(/\/place\/[^/]*\/@(-?\d+\.?\d*),(-?\d+\.?\d*)/);
  if (placePattern) {
    const lat = parseFloat(placePattern[1]);
    const lng = parseFloat(placePattern[2]);
    if (isValidCoord(lat, lng)) return { lat, lng };
  }

  // Short URL — cannot parse client-side
  if (trimmed.includes("maps.app.goo.gl") || trimmed.includes("goo.gl/maps")) {
    return null; // caller should show "Use the full Google Maps link"
  }

  return null;
}

function isValidCoord(lat: number, lng: number): boolean {
  return (
    !isNaN(lat) && !isNaN(lng) &&
    lat >= -90 && lat <= 90 &&
    lng >= -180 && lng <= 180
  );
}

export function isShortUrl(input: string): boolean {
  return input.includes("maps.app.goo.gl") || input.includes("goo.gl/maps");
}
