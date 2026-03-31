import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { MapPin, AlertCircle, Loader2 } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

interface LocationCoords {
  latitude: number;
  longitude: number;
}

const MapCenter = ({ coords }: { coords: LocationCoords }) => {
  const map = useMap();
  
  useEffect(() => {
    if (coords.latitude && coords.longitude) {
      map.setView([coords.latitude, coords.longitude], 13);
    }
  }, [coords, map]);
  
  return null;
};

export function MyPlace() {
  const { user } = useAuth();
  const [location, setLocation] = useState<LocationCoords | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const getLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setLocation({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            });
            setLoading(false);
          },
          (error) => {
            console.error("Geolocation error:", error);
            setError("Unable to get your current location. Please enable location services.");
            setLoading(false);
          }
        );
      } else {
        setError("Geolocation is not supported by your browser.");
        setLoading(false);
      }
    };

    getLocation();
  }, []);

  // Default to a reasonable center if location not available
  const defaultCoords: LocationCoords = {
    latitude: 13.0827, // Default to India center
    longitude: 80.2707,
  };

  const displayCoords = location || defaultCoords;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-8 p-6 bg-blue-50 border-l-4 border-blue-500 rounded-lg">
        <div className="flex items-center gap-2">
          <MapPin className="h-8 w-8 text-blue-600" />
          <h1 className="text-3xl font-bold tracking-tight text-blue-900">
            MY PLACE
          </h1>
        </div>
        <p className="text-muted-foreground flex items-center gap-2 mt-2">
          {user?.name || "Farmer"}'s current location and farm details
        </p>
      </div>

      {/* Map Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            <CardTitle className="text-lg">Your Location</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg">
              <div className="text-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-2" />
                <p className="text-muted-foreground">Loading map...</p>
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-96 bg-red-50 rounded-lg border border-red-200">
              <div className="text-center">
                <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
                <p className="text-red-600">{error}</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Showing default map location
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-lg overflow-hidden border border-gray-200 h-96">
              <MapContainer
                center={[displayCoords.latitude, displayCoords.longitude]}
                zoom={13}
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {location && (
                  <>
                    <Marker position={[location.latitude, location.longitude]}>
                      <Popup>
                        <div className="text-sm">
                          <p className="font-semibold">{user?.name || "Your Location"}</p>
                          <p className="text-xs text-gray-600">
                            Lat: {location.latitude.toFixed(4)}
                          </p>
                          <p className="text-xs text-gray-600">
                            Lon: {location.longitude.toFixed(4)}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                    <MapCenter coords={location} />
                  </>
                )}
              </MapContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Location Details */}
      {location && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Location Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Latitude</p>
                <p className="text-lg font-semibold text-primary">
                  {location.latitude.toFixed(6)}°
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Longitude</p>
                <p className="text-lg font-semibold text-primary">
                  {location.longitude.toFixed(6)}°
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">About Your Location</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              📍 Your current location is displayed on the map above. This helps you:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-2">
              <li>Track your farm's precise GPS coordinates</li>
              <li>Plan crop management activities</li>
              <li>Monitor weather conditions for your specific area</li>
              <li>Connect with nearby farmers and distributors</li>
              <li>Navigate to market locations or supply points</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
