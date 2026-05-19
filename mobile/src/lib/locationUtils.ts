// PocketFix Location & Mapping Utilities
// Provides client-side haversine formulas, path interpolation, and zero-cost mock reverse geocoding

export interface Coordinate {
  latitude: number;
  longitude: number;
}

// DHA Karachi Reference Coordinate Center
export const KARACHI_DHA_CENTER: Coordinate = {
  latitude: 24.815,
  longitude: 67.050
};

// Calculate haversine distance in kilometers
export function getHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Generate intermediate coordinates along a path between start and end coordinates
export function interpolateRoute(start: Coordinate, end: Coordinate, steps: number = 8): Coordinate[] {
  const route: Coordinate[] = [];
  for (let i = 0; i <= steps; i++) {
    const fraction = i / steps;
    // Add a slight curvature (curved Bezier path) to make the route look like actual city roads
    const lat = start.latitude + (end.latitude - start.latitude) * fraction;
    const lng = start.longitude + (end.longitude - start.longitude) * fraction;
    
    // Add a small sinus wave deviation to simulate a realistic street driving path
    const deviation = 0.0015 * Math.sin(fraction * Math.PI);
    
    route.push({
      latitude: lat + (i % 2 === 0 ? deviation : -deviation),
      longitude: lng + (i % 2 === 0 ? -deviation : deviation)
    });
  }
  return route;
}

// High-fidelity local reverse geocoder for DHA Karachi sectors (saves cost, instant response)
export function reverseGeocodeKarachi(lat: number, lng: number): string {
  const dLat = lat - KARACHI_DHA_CENTER.latitude;
  const dLng = lng - KARACHI_DHA_CENTER.longitude;

  if (Math.abs(dLat) < 0.003 && Math.abs(dLng) < 0.003) {
    return 'DHA Phase 5 Commercial Area, Karachi';
  }
  if (dLat > 0.003 && dLng > 0.003) {
    return 'DHA Phase 6, Khayaban-e-Ittehad, Karachi';
  }
  if (dLat > 0.003 && dLng <= 0.003) {
    return 'DHA Phase 6, Khayaban-e-Muhafiz, Karachi';
  }
  if (dLat <= 0.003 && dLng > 0.003) {
    return 'DHA Phase 8, E-Street Commercial, Karachi';
  }
  if (dLat < -0.003) {
    return 'DHA Phase 4, Gizri Boulevard, Karachi';
  }
  return 'DHA Phase 5, Khayaban-e-Badban, Karachi';
}
