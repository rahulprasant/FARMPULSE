import React from 'react';
import PlaceModule from '@/components/place/PlaceModule';

/**
 * Places Page - Display GPS location on interactive map
 * Shows real-time location with accuracy, altitude, and place name
 */
export default function PlacesPage() {
  const handleLocationChange = (position: any) => {
    console.log('Location updated:', position);
    // You can add additional logic here, like sending to backend
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
      <PlaceModule
        title="My GPS Location"
        showCard={true}
        cardPosition="left"
        continuous={false}
        onLocationChange={handleLocationChange}
      />
    </div>
  );
}
