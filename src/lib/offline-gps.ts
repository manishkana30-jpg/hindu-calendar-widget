import { LocationCoordinates } from './vedic-astronomy';
import {
  findNearestCity,
  persistLocationState,
  resolveCurrentTimezone,
} from './location-service';

export interface OfflineGpsResult {
  success: boolean;
  location?: LocationCoordinates;
  errorMessage?: string;
}

function formatCoordinateLabel(lat: number, lng: number): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lng).toFixed(2)}°${ew}`;
}

/**
 * 100% keyless, offline-capable GPS locator using browser Geolocation API
 * paired with local nearest-city resolution and Intl timezone detection.
 * Makes zero external network requests.
 */
export async function requestOfflineGpsLocation(): Promise<OfflineGpsResult> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return {
      success: false,
      errorMessage: 'Geolocation is not supported in this browser.',
    };
  }

  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      });
    });

    const { latitude, longitude } = position.coords;
    const nearest = findNearestCity(latitude, longitude);
    const browserTz = resolveCurrentTimezone();
    const coordLabel = formatCoordinateLabel(latitude, longitude);

    const resolvedName =
      nearest && nearest.distanceKm <= 35
        ? `${nearest.name} (GPS)`
        : `${coordLabel} (GPS)`;

    const resolvedLocation: LocationCoordinates = {
      name: resolvedName,
      country: nearest?.country || 'Global',
      latitude,
      longitude,
      timezone: browserTz.numericOffset,
      ianaTimezone: browserTz.ianaTimezone || 'Asia/Kolkata',
      regionName:
        nearest && nearest.distanceKm <= 120
          ? nearest.state || nearest.name
          : coordLabel,
    };

    try {
      persistLocationState(resolvedLocation, 'gps');
    } catch {
      // Ignore storage quota / private mode failures
    }

    return {
      success: true,
      location: resolvedLocation,
    };
  } catch (err: unknown) {
    const geoErr = err as GeolocationPositionError | undefined;
    if (geoErr?.code === 1) {
      return {
        success: false,
        errorMessage: 'Location permission denied — select your city manually.',
      };
    }
    if (geoErr?.code === 3) {
      return {
        success: false,
        errorMessage: 'GPS detection timed out — showing selected city.',
      };
    }
    return {
      success: false,
      errorMessage: 'Location unavailable offline — using selected city.',
    };
  }
}
