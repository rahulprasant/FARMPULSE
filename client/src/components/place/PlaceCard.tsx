import React from 'react';
import { MapPin, AlertCircle, Info } from 'lucide-react';
import { GPSPosition } from '@/hooks/useGPS';

interface PlaceCardProps {
  position: GPSPosition | null;
  placeName?: string;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}

export const PlaceCard: React.FC<PlaceCardProps> = ({
  position,
  placeName,
  loading = false,
  error,
  onRefresh,
}) => {
  if (error && !position) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={20} />
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-red-900 mb-1">Location Error</h3>
            <p className="text-red-700 text-sm mb-3">{error}</p>
            {onRefresh && (
              <button
                onClick={onRefresh}
                className="text-red-600 hover:text-red-700 text-sm font-medium underline"
              >
                Try Again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!position) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <div className="flex items-center justify-center gap-2 text-gray-600">
          <div className="animate-spin">
            <MapPin size={20} />
          </div>
          <p className="text-sm">{loading ? 'Fetching your location...' : 'No location data'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3 mb-3">
        <MapPin className="text-blue-500 flex-shrink-0 mt-0.5" size={20} />
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900">
            {placeName || 'Current Location'}
          </h3>
          <p className="text-gray-500 text-sm mt-0.5">
            Your precise GPS location
          </p>
        </div>
      </div>

      <div className="space-y-2 bg-gray-50 rounded p-3">
        <div className="flex justify-between items-start gap-2">
          <span className="text-gray-600 text-sm font-medium">Latitude:</span>
          <span className="text-gray-900 text-sm font-mono">{position.latitude.toFixed(6)}</span>
        </div>
        <div className="flex justify-between items-start gap-2">
          <span className="text-gray-600 text-sm font-medium">Longitude:</span>
          <span className="text-gray-900 text-sm font-mono">{position.longitude.toFixed(6)}</span>
        </div>
        <div className="flex justify-between items-start gap-2">
          <span className="text-gray-600 text-sm font-medium">Accuracy:</span>
          <span className="text-gray-900 text-sm font-mono">±{position.accuracy.toFixed(0)}m</span>
        </div>

        {position.altitude !== null && (
          <div className="flex justify-between items-start gap-2">
            <span className="text-gray-600 text-sm font-medium">Altitude:</span>
            <span className="text-gray-900 text-sm font-mono">
              {position.altitude.toFixed(1)}m
            </span>
          </div>
        )}

        {position.speed !== null && position.speed > 0 && (
          <div className="flex justify-between items-start gap-2">
            <span className="text-gray-600 text-sm font-medium">Speed:</span>
            <span className="text-gray-900 text-sm font-mono">
              {(position.speed * 3.6).toFixed(1)} km/h
            </span>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-start gap-2 p-2 bg-blue-50 rounded text-blue-700 text-xs">
        <Info size={14} className="flex-shrink-0 mt-0.5" />
        <p>Update every time you request location. Accuracy depends on GPS signal strength.</p>
      </div>

      {onRefresh && (
        <button
          onClick={onRefresh}
          className="mt-3 w-full px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm font-medium transition-colors"
        >
          Refresh Location
        </button>
      )}
    </div>
  );
};

export default PlaceCard;
