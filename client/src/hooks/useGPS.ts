import { useState, useEffect, useCallback, useRef } from 'react';

export interface GPSPosition {
  latitude: number;
  longitude: number;
  accuracy: number; // in meters
  altitude: number | null;
  altitudeAccuracy: number | null;
  heading: number | null;
  speed: number | null;
  timestamp: number;
}

export interface GPSState {
  position: GPSPosition | null;
  loading: boolean;
  error: string | null;
  errorCode: number | null;
  isWatching: boolean;
  permissionStatus: 'granted' | 'denied' | 'prompt' | 'unknown';
}

export interface UseGPSOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  targetAccuracy?: number; // Stop improving when this accuracy is reached
  maxWaitTime?: number; // Maximum time to wait for good accuracy
  continuous?: boolean; // Keep watching even after good accuracy
}

const defaultOptions: UseGPSOptions = {
  enableHighAccuracy: true,
  timeout: 30000, // 30 seconds
  maximumAge: 0, // Always get fresh position
  targetAccuracy: 10, // Accept ≤10 meters accuracy
  maxWaitTime: 10000, // Wait up to 10 seconds for best accuracy
  continuous: false, // Stop after getting good accuracy
};

/**
 * Custom hook for high-accuracy GPS location using device hardware.
 * Does NOT use IP-based geolocation - only real device GPS.
 */
export function useGPS(options: UseGPSOptions = {}) {
  const opts = { ...defaultOptions, ...options };
  
  const [state, setState] = useState<GPSState>({
    position: null,
    loading: true,
    error: null,
    errorCode: null,
    isWatching: false,
    permissionStatus: 'unknown',
  });

  const watchIdRef = useRef<number | null>(null);
  const bestPositionRef = useRef<GPSPosition | null>(null);
  const startTimeRef = useRef<number>(0);

  // Check if geolocation is supported
  const isSupported = typeof navigator !== 'undefined' && 'geolocation' in navigator;

  // Convert GeolocationPosition to our GPSPosition type
  const toGPSPosition = (pos: GeolocationPosition): GPSPosition => ({
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    accuracy: pos.coords.accuracy,
    altitude: pos.coords.altitude,
    altitudeAccuracy: pos.coords.altitudeAccuracy,
    heading: pos.coords.heading,
    speed: pos.coords.speed,
    timestamp: pos.timestamp,
  });

  // Get human-readable error message
  const getErrorMessage = (error: GeolocationPositionError): string => {
    switch (error.code) {
      case error.PERMISSION_DENIED:
        return 'Location permission denied. Please enable location access in your browser settings.';
      case error.POSITION_UNAVAILABLE:
        return 'Location unavailable. Please ensure GPS is enabled on your device.';
      case error.TIMEOUT:
        return 'Location request timed out. Please try again in an area with better GPS signal.';
      default:
        return 'Unable to determine your location. Please try again.';
    }
  };

  // Check permission status
  const checkPermission = useCallback(async () => {
    if (!isSupported) return 'unknown';
    
    try {
      if ('permissions' in navigator) {
        const result = await navigator.permissions.query({ name: 'geolocation' });
        return result.state as 'granted' | 'denied' | 'prompt';
      }
    } catch {
      // permissions API not supported
    }
    return 'unknown';
  }, [isSupported]);

  // Stop watching position
  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      setState(prev => ({ ...prev, isWatching: false }));
    }
  }, []);

  // Start watching position
  const startWatching = useCallback(() => {
    if (!isSupported) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: 'Geolocation is not supported by this browser.',
        errorCode: -1,
      }));
      return;
    }

    // Reset state
    setState(prev => ({
      ...prev,
      loading: true,
      error: null,
      errorCode: null,
      isWatching: true,
    }));
    
    bestPositionRef.current = null;
    startTimeRef.current = Date.now();

    const positionOptions: PositionOptions = {
      enableHighAccuracy: opts.enableHighAccuracy,
      timeout: opts.timeout,
      maximumAge: opts.maximumAge,
    };

    // Success handler
    const onSuccess = (position: GeolocationPosition) => {
      const gpsPos = toGPSPosition(position);
      const elapsed = Date.now() - startTimeRef.current;
      
      console.log(`GPS reading: ±${Math.round(gpsPos.accuracy)}m at (${gpsPos.latitude.toFixed(6)}, ${gpsPos.longitude.toFixed(6)})`);

      // Keep track of best position
      if (!bestPositionRef.current || gpsPos.accuracy < bestPositionRef.current.accuracy) {
        bestPositionRef.current = gpsPos;
      }

      // Update state with current position
      setState(prev => ({
        ...prev,
        position: gpsPos,
        loading: false,
        error: null,
        errorCode: null,
        permissionStatus: 'granted',
      }));

      // Check if we've achieved target accuracy or max wait time
      const hasGoodAccuracy = gpsPos.accuracy <= (opts.targetAccuracy || 10);
      const hasWaitedEnough = elapsed >= (opts.maxWaitTime || 10000);

      if (!opts.continuous && (hasGoodAccuracy || hasWaitedEnough)) {
        // Use best position we have
        if (bestPositionRef.current && bestPositionRef.current.accuracy < gpsPos.accuracy) {
          setState(prev => ({
            ...prev,
            position: bestPositionRef.current,
          }));
        }
        stopWatching();
      }
    };

    // Error handler
    const onError = (error: GeolocationPositionError) => {
      console.error('GPS error:', error.code, error.message);
      
      const errorMsg = getErrorMessage(error);
      const permStatus = error.code === error.PERMISSION_DENIED ? 'denied' : state.permissionStatus;
      
      // If we have a best position, use it despite the error
      if (bestPositionRef.current) {
        setState(prev => ({
          ...prev,
          position: bestPositionRef.current,
          loading: false,
          isWatching: false,
          permissionStatus: permStatus as any,
        }));
      } else {
        setState(prev => ({
          ...prev,
          loading: false,
          error: errorMsg,
          errorCode: error.code,
          isWatching: false,
          permissionStatus: permStatus as any,
        }));
      }
      
      stopWatching();
    };

    // Start watching
    watchIdRef.current = navigator.geolocation.watchPosition(
      onSuccess,
      onError,
      positionOptions
    );

    // Safety timeout - use best position we have after maxWaitTime
    setTimeout(() => {
      if (watchIdRef.current !== null && !opts.continuous) {
        if (bestPositionRef.current) {
          setState(prev => ({
            ...prev,
            position: bestPositionRef.current,
            loading: false,
          }));
        }
        stopWatching();
      }
    }, opts.maxWaitTime || 10000);

  }, [isSupported, opts, stopWatching, state.permissionStatus]);

  // Refresh location
  const refresh = useCallback(() => {
    stopWatching();
    startWatching();
  }, [stopWatching, startWatching]);

  // Initialize on mount
  useEffect(() => {
    const init = async () => {
      const permStatus = await checkPermission();
      setState(prev => ({ ...prev, permissionStatus: permStatus }));
      startWatching();
    };
    
    init();
    
    // Cleanup on unmount
    return () => {
      stopWatching();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    ...state,
    isSupported,
    refresh,
    stopWatching,
    startWatching,
  };
}

/**
 * Format accuracy for display
 */
export function formatAccuracy(meters: number): string {
  if (meters < 1) {
    return `±${(meters * 100).toFixed(0)}cm`;
  } else if (meters < 10) {
    return `±${meters.toFixed(1)}m`;
  } else if (meters < 1000) {
    return `±${Math.round(meters)}m`;
  } else {
    return `±${(meters / 1000).toFixed(1)}km`;
  }
}

/**
 * Get accuracy quality level
 */
export function getAccuracyLevel(meters: number): 'excellent' | 'good' | 'fair' | 'poor' {
  if (meters <= 5) return 'excellent';
  if (meters <= 15) return 'good';
  if (meters <= 50) return 'fair';
  return 'poor';
}

/**
 * Get color class for accuracy level
 */
export function getAccuracyColor(meters: number): string {
  const level = getAccuracyLevel(meters);
  switch (level) {
    case 'excellent': return 'text-green-600 bg-green-100';
    case 'good': return 'text-blue-600 bg-blue-100';
    case 'fair': return 'text-yellow-600 bg-yellow-100';
    case 'poor': return 'text-red-600 bg-red-100';
  }
}

export default useGPS;
