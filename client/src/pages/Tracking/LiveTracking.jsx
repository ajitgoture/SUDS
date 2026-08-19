import React, { useContext, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Truck, MapPin, Compass, Clock, CheckCircle } from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import { SocketContext } from '../../context/SocketContext';
import LeafletMap from '../../components/Common/LeafletMap';
import axios from 'axios';

export default function LiveTracking() {
  const { id: donationId } = useParams();
  const { addAlert } = useContext(AppContext);
  const { socket } = useContext(SocketContext);

  const [donation, setDonation] = useState(null);
  const [loading, setLoading] = useState(true);

  // Live coordinate states (updated via socket)
  const [ngoCoords, setNgoCoords] = useState(null);
  const [eta, setEta] = useState('18 mins');
  const [distance, setDistance] = useState('4.2 km');
  const [isTracking, setIsTracking] = useState(false);

  const fetchDonation = async () => {
    try {
      const res = await axios.get('/api/food/donations');
      const item = res.data.donations.find(d => d._id === donationId);
      if (item) {
        setDonation(item);
        // Default NGO coordinates initially to donor coordinates
        if (item.pickupLocation?.coordinates) {
          setNgoCoords({
            longitude: item.pickupLocation.coordinates[0],
            latitude: item.pickupLocation.coordinates[1]
          });
        }
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      addAlert('Failed to load tracking data', 'error');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonation();

    if (socket) {
      // Join specific donation channel
      socket.emit('joinTracking', donationId);

      // Listen for coordinates broadcasts
      socket.on('locationUpdated', (data) => {
        if (data.donationId === donationId) {
          setNgoCoords({
            longitude: data.longitude,
            latitude: data.latitude
          });
          // Update mock ETA/distance dynamically
          setDistance((prev) => {
            const current = parseFloat(prev);
            return current > 0.5 ? `${(current - 0.4).toFixed(1)} km` : '0.1 km';
          });
          setEta((prev) => {
            const current = parseInt(prev);
            return current > 2 ? `${current - 2} mins` : '1 min';
          });
        }
      });
    }

    return () => {
      if (socket) {
        socket.off('locationUpdated');
      }
    };
  }, [donationId, socket]);

  // Haversine distance calculation
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const [watchId, setWatchId] = useState(null);
  const [lastEmitted, setLastEmitted] = useState({ time: 0, lat: null, lng: null });

  const startJourney = () => {
    if (!navigator.geolocation) {
      addAlert('Geolocation is not supported by your browser', 'error');
      return;
    }

    if (isTracking) {
      // Stop Journey
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      setIsTracking(false);
      setWatchId(null);
      addAlert('Journey tracking stopped', 'info');
      return;
    }

    addAlert('Starting live GPS tracking...', 'info');
    setIsTracking(true);

    const geoWatchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setNgoCoords({ latitude, longitude });

        const now = Date.now();
        const timeDiff = now - lastEmitted.time;
        
        let distDiff = 0;
        if (lastEmitted.lat !== null) {
          distDiff = calculateDistance(lastEmitted.lat, lastEmitted.lng, latitude, longitude) * 1000; // meters
        }

        // Throttle logic: emit if > 10 seconds OR moved > 50 meters
        if (timeDiff > 10000 || distDiff > 50 || lastEmitted.lat === null) {
          if (socket) {
            socket.emit('updateLocation', {
              donationId,
              latitude,
              longitude
            });
          }
          setLastEmitted({ time: now, lat: latitude, lng: longitude });

          // Compute remaining distance & ETA dynamically
          if (donation?.pickupLocation?.coordinates) {
            const donorLat = donation.pickupLocation.coordinates[1];
            const donorLng = donation.pickupLocation.coordinates[0];
            const remainingKm = calculateDistance(latitude, longitude, donorLat, donorLng);
            setDistance(`${remainingKm.toFixed(1)} km`);
            
            // Assume 30km/h average urban speed
            const hours = remainingKm / 30;
            const mins = Math.max(1, Math.round(hours * 60));
            setEta(`${mins} min${mins !== 1 ? 's' : ''}`);
          }
        }
      },
      (error) => {
        console.error('GPS Error:', error);
        addAlert('Failed to get location. Check permissions.', 'error');
        setIsTracking(false);
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        setWatchId(null);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 5000
      }
    );

    setWatchId(geoWatchId);
  };

  useEffect(() => {
    return () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    };
  }, [watchId]);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!donation) {
    return <div className="p-8 text-center">Donation tracking details not found.</div>;
  }

  const milestones = [
    { label: 'Donation Available', status: 'available' },
    { label: 'NGO Assigned', status: 'ngo_assigned' },
    { label: 'Collected', status: 'collected' },
    { label: 'Verified Safe', status: 'verified' },
    { label: 'Completed', status: 'completed' }
  ];

  const currentMilestoneIndex = milestones.findIndex(m => m.status === donation.status);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Real-Time Courier Tracking</h1>
          <p className="text-sm text-slate-500 font-semibold">Tracking Shipment ID: #{donation._id.substring(0, 8).toUpperCase()}</p>
        </div>

        {/* Simulator Button -> Real GPS Button */}
        <button
          onClick={startJourney}
          className={`flex items-center gap-1.5 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-lg transition-all ${
            isTracking ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20' : 'bg-orange-600 hover:bg-orange-700 shadow-orange-500/20 hover:-translate-y-0.5'
          }`}
        >
          <Compass className={`h-4.5 w-4.5 ${isTracking ? 'animate-spin' : ''}`} />
          {isTracking ? 'Stop Tracking' : 'Start Journey (GPS)'}
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left Side: Map rendering */}
        <div className="lg:col-span-2 h-[550px] rounded-2xl overflow-hidden border border-slate-200 shadow-lg">
          <LeafletMap
            center={donation.pickupLocation.coordinates}
            zoom={13}
            markers={[
              {
                latitude: donation.pickupLocation.coordinates[1],
                longitude: donation.pickupLocation.coordinates[0],
                label: `Donor: ${donation.donor?.name || 'Surplus Venue'}`,
                type: 'donor'
              },
              ...(ngoCoords ? [{
                latitude: ngoCoords.latitude,
                longitude: ngoCoords.longitude,
                label: 'NGO Courier Volunteer',
                type: 'ngo'
              }] : [])
            ]}
            routeStart={donation.pickupLocation.coordinates}
            routeEnd={ngoCoords ? [ngoCoords.longitude, ngoCoords.latitude] : null}
          />
        </div>

        {/* Right Side: Dashboard indicators */}
        <div className="space-y-6">
          
          {/* Status Details Card */}
          <div className="rounded-2xl bg-white p-6 border border-slate-100 shadow-sm dark:bg-slate-950 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-lg">Delivery Metrics</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900/50">
                <span className="flex items-center gap-1 text-xs text-slate-500 font-semibold mb-1">
                  <Clock className="h-3.5 w-3.5 text-orange-600" /> Est. Arrival (ETA)
                </span>
                <span className="text-xl font-extrabold">{eta}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900/50">
                <span className="flex items-center gap-1 text-xs text-slate-500 font-semibold mb-1">
                  <Truck className="h-3.5 w-3.5 text-orange-600" /> Remaining Dist
                </span>
                <span className="text-xl font-extrabold">{distance}</span>
              </div>
            </div>
          </div>

          {/* Status timeline milestones */}
          <div className="rounded-2xl bg-white p-6 border border-slate-100 shadow-sm dark:bg-slate-950 dark:border-slate-800">
            <h3 className="font-bold text-lg mb-4">Milestone Timeline</h3>
            <div className="relative border-l border-slate-200 dark:border-slate-800 ml-3 space-y-6">
              {milestones.map((m, idx) => {
                const isActive = idx <= currentMilestoneIndex;
                return (
                  <div key={m.status} className="relative pl-6">
                    <span className={`absolute -left-2.5 top-1 flex h-5 w-5 items-center justify-center rounded-full text-white text-[10px] font-bold ${
                      isActive ? 'bg-orange-600 animate-pulse' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                    }`}>
                      {isActive ? '✓' : idx + 1}
                    </span>
                    <h4 className={`text-sm font-semibold ${isActive ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>{m.label}</h4>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
