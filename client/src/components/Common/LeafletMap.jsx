import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

// Dynamic HTML/SVG DivIcon builder based on color
const createCustomIcon = (color) => {
  return L.divIcon({
    html: `
      <div class="flex items-center justify-center">
        <span class="relative flex h-8 w-8">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-${color}-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-8 w-8 items-center justify-center bg-${color}-600 text-white shadow-lg text-sm border-2 border-white">
            📍
          </span>
        </span>
      </div>
    `,
    className: 'custom-leaflet-icon',
    iconSize: [32, 32],
    iconAnchor: [16, 32]
  });
};

// Colors mapping dictionary helper
const getColorClass = (type) => {
  switch (type) {
    case 'donor': return 'green';
    case 'ngo': return 'blue';
    case 'receiver': return 'amber';
    case 'emergency': return 'red';
    case 'hospital':
    case 'blood_bank': return 'purple';
    default: return 'orange';
  }
};

// Map click handler sub-component for choosing location
function LocationPickerEvents({ onSelect }) {
  useMapEvents({
    click(e) {
      if (onSelect) {
        onSelect({
          latitude: e.latlng.lat,
          longitude: e.latlng.lng
        });
      }
    }
  });
  return null;
}

// Map center updates helper
function ChangeMapCenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] != null && center[1] != null) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
}

// Map resizer helper to prevent grey tiles on tab/layout change
function InvalidateMapSize() {
  const map = useMap();
  useEffect(() => {
    const timeout = setTimeout(() => {
      map.invalidateSize();
    }, 250);
    
    const container = map.getContainer();
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    if (container) {
      resizeObserver.observe(container);
    }
    
    return () => {
      clearTimeout(timeout);
      resizeObserver.disconnect();
    };
  }, [map]);
  return null;
}

// Custom polyline route drawer helper — fixes cleanup bug by returning cleanup from useEffect
function RouteLayer({ startCoords, endCoords }) {
  const map = useMap();
  useEffect(() => {
    if (!startCoords || !endCoords) return;

    // MongoDB GeoJSON format is [lng, lat], convert to Leaflet [lat, lng]
    const points = [
      [startCoords[1], startCoords[0]],
      [endCoords[1], endCoords[0]]
    ];
    const polyline = L.polyline(points, { color: '#ea580c', weight: 4, dashArray: '8, 8' }).addTo(map);

    // Fit map bounds to show route
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [50, 50] });

    // Properly return cleanup function from useEffect (not from nested if block)
    return () => {
      map.removeLayer(polyline);
    };
  }, [startCoords, endCoords, map]);
  return null;
}

export default function LeafletMap({
  center = null,
  zoom = 13,
  markers = [], // [{ latitude, longitude, label, type }]
  pickerMode = false,
  onLocationSelect,
  routeStart, // [longitude, latitude] — MongoDB GeoJSON format
  routeEnd    // [longitude, latitude] — MongoDB GeoJSON format
}) {
  // center prop is expected as [lat, lng] (standard Leaflet format)
  // Validate and provide fallback
  const validCenter = (
    Array.isArray(center) &&
    center[0] != null && !isNaN(center[0]) &&
    center[1] != null && !isNaN(center[1])
  ) ? [center[0], center[1]] : [20.5937, 78.9629]; // Default to center of India

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-inner dark:border-slate-800 dark:bg-slate-900">
      <MapContainer
        center={validCenter}
        zoom={zoom}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <InvalidateMapSize />
        <ChangeMapCenter center={validCenter} />

        {/* Draw tracking route polyline */}
        {routeStart && routeEnd && (
          <RouteLayer startCoords={routeStart} endCoords={routeEnd} />
        )}

        {/* Display single or multiple markers */}
        {markers.map((marker, index) => {
          if (marker.latitude == null || marker.longitude == null) return null;
          const markerColor = getColorClass(marker.type);
          return (
            <Marker
              key={index}
              position={[marker.latitude, marker.longitude]}
              icon={createCustomIcon(markerColor)}
            >
              <Popup>
                <div className="p-1">
                  <h4 className="font-bold text-slate-800">{marker.label}</h4>
                  {marker.details && <p className="text-xs text-slate-500 mt-1">{marker.details}</p>}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Picker Mode Click Listener */}
        {pickerMode && <LocationPickerEvents onSelect={onLocationSelect} />}
      </MapContainer>
    </div>
  );
}
