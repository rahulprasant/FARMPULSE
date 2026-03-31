import { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Navigation, Loader2, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";

// Fix Leaflet default marker icons (webpack/vite issue)
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface LocationPickerProps {
  label: string;
  address: string;
  onAddressChange: (address: string) => void;
  onCoordsChange?: (lat: number, lng: number) => void;
  placeholder?: string;
  helpText?: string;
  icon?: "delivery" | "pickup";
  autoLocate?: boolean;
}

// Reverse geocode using OpenStreetMap Nominatim (free, no API key)
async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      { headers: { "Accept-Language": "en" } }
    );
    if (!res.ok) return "";
    const data = await res.json();
    return data.display_name || "";
  } catch {
    return "";
  }
}

export default function LocationPicker({
  label,
  address,
  onAddressChange,
  onCoordsChange,
  placeholder = "Enter address or pick on map",
  helpText,
  icon = "delivery",
  autoLocate = false,
}: LocationPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [locating, setLocating] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Default center (India center)
  const DEFAULT_CENTER: L.LatLngExpression = [20.5937, 78.9629];
  const DEFAULT_ZOOM = 5;
  const LOCATED_ZOOM = 16;

  const updateMarker = useCallback(
    (lat: number, lng: number, shouldGeocode = true) => {
      if (!mapInstance.current) return;

      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        markerRef.current = L.marker([lat, lng], { draggable: true }).addTo(
          mapInstance.current
        );

        // When marker is dragged
        markerRef.current.on("dragend", async () => {
          const pos = markerRef.current!.getLatLng();
          setCoords({ lat: pos.lat, lng: pos.lng });
          onCoordsChange?.(pos.lat, pos.lng);
          const addr = await reverseGeocode(pos.lat, pos.lng);
          if (addr) onAddressChange(addr);
        });
      }

      setCoords({ lat, lng });
      onCoordsChange?.(lat, lng);
      mapInstance.current.setView([lat, lng], LOCATED_ZOOM);

      if (shouldGeocode) {
        reverseGeocode(lat, lng).then((addr) => {
          if (addr) onAddressChange(addr);
        });
      }
    },
    [onAddressChange, onCoordsChange]
  );

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const map = L.map(mapRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(map);

    // Click on map to place marker
    map.on("click", async (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      updateMarker(lat, lng);
    });

    mapInstance.current = map;
    setMapReady(true);

    // Invalidate size after dialog animation
    setTimeout(() => map.invalidateSize(), 300);

    return () => {
      map.remove();
      mapInstance.current = null;
      markerRef.current = null;
    };
  }, []);

  // Auto-locate on mount
  useEffect(() => {
    if (mapReady && autoLocate && !coords) {
      handleLocate();
    }
  }, [mapReady, autoLocate]);

  // Resize fix when dialog opens
  useEffect(() => {
    if (mapReady && mapInstance.current) {
      const timer = setTimeout(() => mapInstance.current?.invalidateSize(), 400);
      return () => clearTimeout(timer);
    }
  }, [mapReady]);

  const handleLocate = async () => {
    if (!navigator.geolocation) {
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateMarker(pos.coords.latitude, pos.coords.longitude);
        setLocating(false);
      },
      (err) => {
        console.error("Geolocation error:", err);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const IconComp = icon === "delivery" ? Navigation : MapPin;

  return (
    <div className="space-y-2">
      <label className="text-sm font-semibold flex items-center gap-2">
        <IconComp className={`h-4 w-4 ${icon === "delivery" ? "text-green-600" : "text-blue-600"}`} />
        {label}
        {icon === "delivery" && <span className="text-red-500">*</span>}
      </label>

      {/* Map */}
      <div className="relative rounded-lg overflow-hidden border border-input">
        <div ref={mapRef} style={{ height: 220, width: "100%" }} />

        {/* Locate Me button */}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="absolute top-2 right-2 z-[1000] shadow-md bg-white hover:bg-gray-100 gap-1"
          onClick={handleLocate}
          disabled={locating}
        >
          {locating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LocateFixed className="h-4 w-4 text-blue-600" />
          )}
          {locating ? "Locating..." : "My Location"}
        </Button>

        {!coords && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/5 pointer-events-none z-[500]">
            <div className="bg-white/90 rounded-lg px-4 py-2 shadow text-sm text-muted-foreground flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Click map or use "My Location"
            </div>
          </div>
        )}
      </div>

      {/* Coordinates display */}
      {coords && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <MapPin className="h-3 w-3" />
          <span>{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</span>
        </div>
      )}

      {/* Address text input */}
      <textarea
        className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        placeholder={placeholder}
        value={address}
        onChange={(e) => onAddressChange(e.target.value)}
      />

      {helpText && (
        <p className="text-xs text-muted-foreground">{helpText}</p>
      )}
    </div>
  );
}
