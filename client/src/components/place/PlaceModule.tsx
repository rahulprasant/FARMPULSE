import React, { useState, useEffect } from 'react';
import { useGPS, GPSState } from '@/hooks/useGPS';
import MapDisplay from './MapDisplay';
import PlaceCard from './PlaceCard';
import { MapPin, RefreshCw, Settings2 } from 'lucide-react';

interface PlaceModuleProps {
  title?: string;
  showCard?: boolean;
  cardPosition?: 'left' | 'right';
  continuous?: boolean;
  onLocationChange?: (position: any) => void;
}

export const PlaceModule: React.FC<PlaceModuleProps> = ({
  title = 'My Location',
  showCard = true,
  cardPosition = 'left',
  continuous = false,
  onLocationChange,
}) => {
  const [placeName, setPlaceName] = useState<string>('');
  const [showSettings, setShowSettings] = useState(false);
  const [highAccuracy, setHighAccuracy] = useState(true);

  const gpsState = useGPS({
    enableHighAccuracy: highAccuracy,
    continuous,
    timeout: 30000,
    maximumAge: 0,
    targetAccuracy: 10,
    maxWaitTime: 15000,
  }) as GPSState & {
    getCurrentLocation: () => void;
    stopWatching: () => void;
  };

  // Call onLocationChange callback when position updates
  useEffect(() => {
    if (gpsState.position && onLocationChange) {
      onLocationChange(gpsState.position);
    }
  }, [gpsState.position, onLocationChange]);

  // Reverse geocoding to get place name (using a simple API)
  useEffect(() => {
    if (gpsState.position && !placeName) {
      // Using Nominatim for reverse geocoding (free, no API key needed)
      const fetchPlaceName = async () => {
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${gpsState.position?.latitude}&lon=${gpsState.position?.longitude}`,
            { headers: { 'Accept-Language': 'en' } }
          );
          const data = await response.json();
          if (data.address) {
            const place = data.address.city || data.address.town || data.address.village || 'Unknown Location';
            setPlaceName(place);
          }
        } catch (err) {
          console.error('Failed to fetch place name:', err);
        }
      };

      fetchPlaceName();
    }
  }, [gpsState.position?.latitude, gpsState.position?.longitude, placeName]);

  const handleRefresh = () => {
    if (gpsState.getCurrentLocation) {
      gpsState.getCurrentLocation();
    }
  };

  const mapSection = (
    <div className="rounded-lg overflow-hidden shadow-lg border border-gray-200 h-96">
      <MapDisplay
        position={gpsState.position}
        loading={gpsState.loading}
        error={gpsState.error}
        placeName={placeName}
        accuracy={gpsState.position?.accuracy}
      />
    </div>
  );

  const cardSection = showCard && (
    <PlaceCard
      position={gpsState.position}
      placeName={placeName}
      loading={gpsState.loading}
      error={gpsState.error}
      onRefresh={handleRefresh}
    />
  );

  return (
    <div className="w-full max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <MapPin className="text-blue-600" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            <p className="text-gray-600 text-sm">View your GPS location in real-time</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={gpsState.loading}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors"
          >
            <RefreshCw size={18} className={gpsState.loading ? 'animate-spin' : ''} />
            Refresh
          </button>

          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
          >
            <Settings2 size={20} />
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <h3 className="font-semibold text-gray-900 mb-3">Settings</h3>
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={highAccuracy}
                onChange={(e) => setHighAccuracy(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span className="text-gray-700 text-sm">
                High Accuracy Mode (uses more battery)
              </span>
            </label>

            {gpsState.permissionStatus && (
              <div className="text-sm text-gray-600 pt-2 border-t">
                <p>
                  <span className="font-medium">Permission Status:</span>{' '}
                  <span className="capitalize bg-blue-100 text-blue-800 px-2 py-1 rounded">
                    {gpsState.permissionStatus}
                  </span>
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Status Bar */}
      {(gpsState.loading || gpsState.error) && (
        <div className={`mb-6 p-3 rounded-lg ${
          gpsState.error ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200'
        }`}>
          <p className={`text-sm ${
            gpsState.error ? 'text-red-700' : 'text-blue-700'
          }`}>
            {gpsState.loading ? '📍 Getting your location...' : gpsState.error}
          </p>
        </div>
      )}

      {/* Main Content */}
      {showCard ? (
        <div className={`grid gap-6 ${cardPosition === 'left' ? 'lg:grid-cols-3' : 'lg:grid-cols-3'}`}>
          {cardPosition === 'left' ? (
            <>
              <div className="lg:col-span-1">{cardSection}</div>
              <div className="lg:col-span-2">{mapSection}</div>
            </>
          ) : (
            <>
              <div className="lg:col-span-2">{mapSection}</div>
              <div className="lg:col-span-1">{cardSection}</div>
            </>
          )}
        </div>
      ) : (
        <div>{mapSection}</div>
      )}

      {/* Quick Stats */}
      {gpsState.position && (
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <p className="text-gray-600 text-xs font-semibold uppercase">Latitude</p>
            <p className="text-lg font-mono font-bold text-gray-900 mt-1">
              {gpsState.position.latitude.toFixed(4)}
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <p className="text-gray-600 text-xs font-semibold uppercase">Longitude</p>
            <p className="text-lg font-mono font-bold text-gray-900 mt-1">
              {gpsState.position.longitude.toFixed(4)}
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <p className="text-gray-600 text-xs font-semibold uppercase">Accuracy</p>
            <p className="text-lg font-mono font-bold text-gray-900 mt-1">
              ±{gpsState.position.accuracy.toFixed(0)}m
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <p className="text-gray-600 text-xs font-semibold uppercase">Place</p>
            <p className="text-lg font-bold text-gray-900 mt-1 truncate">
              {placeName || 'Fetching...'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlaceModule;
