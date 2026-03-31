import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import { LatLngExpression, icon } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader } from 'lucide-react';
import { GPSPosition } from '@/hooks/useGPS';

interface MapDisplayProps {
  position: GPSPosition | null;
  loading: boolean;
  error: string | null;
  placeName?: string;
  accuracy?: number;
}

// Custom marker icon
const createMarkerIcon = (color: string = '#ef4444') => {
  return icon({ iconUrl: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='${encodeURIComponent(color)}'%3E%3Cpath d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z'/%3E%3C/svg%3E`, iconSize: [32, 32], iconAnchor: [16, 32], popupAnchor: [0, -32] });
};

const currentLocationIcon = createMarkerIcon('#ef4444');
const placeIcon = createMarkerIcon('#3b82f6');

// Map controller component to handle auto-centering
function MapController({ position }: { position: GPSPosition | null }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView([position.latitude, position.longitude], 15);
    }
  }, [position, map]);

  return null;
}

export const MapDisplay: React.FC<MapDisplayProps> = ({
  position,
  loading,
  error,
  placeName,
  accuracy,
}) => {
  const [mapReady, setMapReady] = useState(false);

  // Default center (will be updated when position is available)
  const defaultCenter: LatLngExpression = [20, 78];
  const mapCenter: LatLngExpression = position
    ? [position.latitude, position.longitude]
    : defaultCenter;

  if (error && !position) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-red-50 rounded-lg border border-red-200">
        <div className="text-center">
          <p className="text-red-600 font-semibold mb-2">Location Error</p>
          <p className="text-red-500 text-sm max-w-xs">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden shadow-lg border border-gray-200">
      {loading && !mapReady && (
        <div className="absolute inset-0 bg-white bg-opacity-50 z-50 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <Loader className="animate-spin text-blue-500" size={32} />
            <p className="text-gray-600 text-sm">Getting your location...</p>
          </div>
        </div>
      )}

      <MapContainer
        center={mapCenter}
        zoom={15}
        style={{ height: '100%', width: '100%' }}
        onLoad={() => setMapReady(true)}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        {position && (
          <>
            {/* Accuracy circle */}
            {position.accuracy && (
              <Circle
                center={[position.latitude, position.longitude]}
                radius={position.accuracy}
                fillColor="rgba(59, 130, 246, 0.1)"
                color="rgba(59, 130, 246, 0.5)"
                weight={2}
                dashArray="5, 5"
              />
            )}

            {/* Location marker */}
            <Marker
              position={[position.latitude, position.longitude]}
              icon={currentLocationIcon}
            >
              <Popup>
                <div className="text-sm">
                  <p className="font-semibold">{placeName || 'Your Location'}</p>
                  <p className="text-gray-600 text-xs mt-1">
                    Latitude: {position.latitude.toFixed(6)}
                  </p>
                  <p className="text-gray-600 text-xs">
                    Longitude: {position.longitude.toFixed(6)}
                  </p>
                  <p className="text-gray-600 text-xs mt-1">
                    Accuracy: ±{position.accuracy.toFixed(0)}m
                  </p>
                </div>
              </Popup>
            </Marker>

            {/* Map controller for auto-centering */}
            <MapController position={position} />
          </>
        )}
      </MapContainer>
    </div>
  );
};

export default MapDisplay;
