import { useState, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { MapPin, Navigation, Check, X } from "lucide-react";
import LocationPicker from "@/components/LocationPicker";

interface LocationInputProps {
  /** The text address value */
  value: string;
  /** Called when address text changes (manual or from map) */
  onChange: (address: string) => void;
  /** Called when GPS coords are set from the map */
  onCoordsChange?: (lat: number | null, lng: number | null) => void;
  /** Current lat value (to show indicator) */
  lat?: number | null;
  /** Current lng value (to show indicator) */
  lng?: number | null;
  /** Input placeholder */
  placeholder?: string;
  /** Label for the map dialog */
  mapLabel?: string;
  /** Whether the input is disabled */
  disabled?: boolean;
  /** Use textarea instead of input (for longer addresses) */
  multiline?: boolean;
  /** Number of rows for textarea */
  rows?: number;
  /** Icon type for LocationPicker */
  icon?: "delivery" | "pickup";
}

export default function LocationInput({
  value,
  onChange,
  onCoordsChange,
  lat,
  lng,
  placeholder = "Enter address...",
  mapLabel = "Set Location on Map",
  disabled = false,
  multiline = false,
  rows = 2,
  icon = "delivery",
}: LocationInputProps) {
  const [mapOpen, setMapOpen] = useState(false);
  // Temp state — keeps map edits local until user confirms
  const [tempAddress, setTempAddress] = useState("");
  const [tempCoords, setTempCoords] = useState<{ lat: number; lng: number } | null>(null);
  // Use refs to capture the latest temp values for the confirm handler
  const tempAddressRef = useRef(tempAddress);
  const tempCoordsRef = useRef(tempCoords);
  tempAddressRef.current = tempAddress;
  tempCoordsRef.current = tempCoords;

  const openMap = () => {
    // Seed temp state with current values so the map shows existing location
    setTempAddress(value || "");
    setTempCoords(lat && lng ? { lat, lng } : null);
    setMapOpen(true);
  };

  // Apply temp state to parent form and close dialog
  const confirmMap = () => {
    const addr = tempAddressRef.current;
    const coords = tempCoordsRef.current;
    console.log('[LocationInput confirmMap] addr:', addr, '| coords:', coords);
    if (addr.trim()) {
      onChange(addr.trim());
    }
    if (coords) {
      onCoordsChange?.(coords.lat, coords.lng);
    }
    setMapOpen(false);
  };

  const hasCoords = lat != null && lng != null;

  return (
    <>
      <div className="space-y-2">
        <div className="flex gap-2">
          {multiline ? (
            <Textarea
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              disabled={disabled}
              rows={rows}
              className="flex-1"
            />
          ) : (
            <Input
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              disabled={disabled}
              className="flex-1"
            />
          )}
          {!disabled && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openMap}
              className="shrink-0 h-auto px-3 border-blue-200 text-blue-700 hover:bg-blue-50 hover:text-blue-800"
              title="Set location from map"
            >
              <Navigation className="h-4 w-4 mr-1" />
              Map
            </Button>
          )}
        </div>
        {hasCoords && (
          <p className="text-xs text-green-600 flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            GPS: {lat!.toFixed(5)}, {lng!.toFixed(5)}
          </p>
        )}
      </div>

      {/* Map Dialog — adjust freely, applied only on Confirm */}
      <Dialog open={mapOpen} onOpenChange={setMapOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-blue-600" />
              {mapLabel}
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Click on the map, drag the pin, or use "My Location" to adjust. Press <strong>Confirm</strong> when ready.
            </p>
          </DialogHeader>

          <LocationPicker
            label=""
            address={tempAddress}
            onAddressChange={setTempAddress}
            onCoordsChange={(lt, lg) => setTempCoords({ lat: lt, lng: lg })}
            placeholder="Address will auto-fill when you pick a location on the map"
            helpText="Click or drag to adjust the pin — nothing is saved until you confirm"
            icon={icon}
            autoLocate={true}
          />

          {/* Live preview of selected coordinates */}
          {tempCoords && (
            <div className="flex items-center gap-2 text-sm bg-blue-50 text-blue-700 px-3 py-2 rounded-md">
              <MapPin className="h-4 w-4 shrink-0" />
              <span className="font-medium">Selected:</span>
              <span>{tempCoords.lat.toFixed(5)}, {tempCoords.lng.toFixed(5)}</span>
              {tempAddress && <span className="text-xs truncate ml-1">— {tempAddress.slice(0, 60)}{tempAddress.length > 60 ? '…' : ''}</span>}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setMapOpen(false)}>
              <X className="mr-2 h-4 w-4" />
              Cancel
            </Button>
            <Button
              onClick={confirmMap}
              disabled={!tempAddress.trim() && !tempCoords}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              <Check className="mr-2 h-4 w-4" />
              Confirm Location
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
