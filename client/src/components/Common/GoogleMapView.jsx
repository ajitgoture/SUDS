import React, { useEffect, useRef, useState } from 'react';
import LeafletMap from './LeafletMap';

export default function GoogleMapView({ center, zoom = 13, markers = [], routeStart, routeEnd }) {
  const mapRef = useRef(null);
  const [useFallback, setUseFallback] = useState(false);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    // If no API key, use fallback
    if (!apiKey) {
      setUseFallback(true);
      return;
    }

    // Load Google Maps script if not already loaded
    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
      script.async = true;
      script.defer = true;
      script.onload = initMap;
      script.onerror = () => setUseFallback(true);
      document.head.appendChild(script);
    } else {
      initMap();
    }

    function initMap() {
      if (!mapRef.current) return;

      const map = new window.google.maps.Map(mapRef.current, {
        center: { lat: center[1], lng: center[0] }, // Google expects {lat, lng}
        zoom: zoom,
        styles: [
          { featureType: 'poi', stylers: [{ visibility: 'off' }] }, // Clean map style
          { featureType: 'transit', stylers: [{ visibility: 'off' }] }
        ]
      });

      // Add markers
      markers.forEach(m => {
        let iconUrl = 'http://maps.google.com/mapfiles/ms/icons/red-dot.png';
        if (m.type === 'donor') iconUrl = 'http://maps.google.com/mapfiles/ms/icons/green-dot.png';
        if (m.type === 'ngo') iconUrl = 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png';
        if (m.type === 'receiver') iconUrl = 'http://maps.google.com/mapfiles/ms/icons/orange-dot.png';
        
        new window.google.maps.Marker({
          position: { lat: m.latitude, lng: m.longitude },
          map,
          title: m.label,
          icon: iconUrl
        });
      });

      // Route Directions
      if (routeStart && routeEnd) {
        const directionsService = new window.google.maps.DirectionsService();
        const directionsRenderer = new window.google.maps.DirectionsRenderer();
        directionsRenderer.setMap(map);

        directionsService.route({
          origin: { lat: routeStart[1], lng: routeStart[0] },
          destination: { lat: routeEnd[1], lng: routeEnd[0] },
          travelMode: window.google.maps.TravelMode.DRIVING
        }, (response, status) => {
          if (status === 'OK') {
            directionsRenderer.setDirections(response);
          } else {
            console.error('Directions request failed due to ' + status);
          }
        });
      }
    }
  }, [center, zoom, markers, routeStart, routeEnd, apiKey]);

  if (useFallback) {
    return (
      <div className="relative h-full w-full">
        <div className="absolute top-2 left-2 z-[1000] rounded-lg bg-orange-600 px-3 py-1 text-xs font-bold text-white shadow-md">
          DEV MODE MAP
        </div>
        <LeafletMap center={center} zoom={zoom} markers={markers} routeStart={routeStart} routeEnd={routeEnd} />
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <div ref={mapRef} className="h-full w-full bg-slate-100 rounded-xl" />
    </div>
  );
}
