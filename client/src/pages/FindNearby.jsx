import React, { useState, useEffect, useContext } from 'react';
import { Map, Users, HeartHandshake, MapPin } from 'lucide-react';
import { AppContext } from '../context/AppContext';
import GoogleMapView from '../components/Common/GoogleMapView';
import axios from 'axios';

export default function FindNearby() {
  const { addAlert } = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [locationPermitted, setLocationPermitted] = useState(false);
  const [userLocation, setUserLocation] = useState(null); // [longitude, latitude]
  const [nearbyUsers, setNearbyUsers] = useState([]);
  const [radius, setRadius] = useState(10); // km
  const [filterType, setFilterType] = useState('all');

  const requestLocation = () => {
    if (!navigator.geolocation) {
      addAlert('Geolocation is not supported by your browser', 'error');
      return;
    }
    
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = [position.coords.longitude, position.coords.latitude];
        setUserLocation(coords);
        setLocationPermitted(true);
        fetchNearby(coords, radius, filterType);
      },
      (error) => {
        setLoading(false);
        addAlert('Location permission denied. Please enable it to find nearby services.', 'error');
      }
    );
  };

  const fetchNearby = async (coords, searchRadius, type) => {
    try {
      setLoading(true);
      const res = await axios.get('/api/location/nearby', {
        params: {
          longitude: coords[0],
          latitude: coords[1],
          radius: searchRadius,
          type: type === 'all' ? undefined : type
        }
      });
      setNearbyUsers(res.data.users);
      setLoading(false);
    } catch (err) {
      console.error(err);
      addAlert('Failed to load nearby users', 'error');
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userLocation) {
      fetchNearby(userLocation, radius, filterType);
    }
  }, [radius, filterType]);

  const mapMarkers = nearbyUsers.map(u => ({
    latitude: u.location?.coordinates[1] || 0,
    longitude: u.location?.coordinates[0] || 0,
    label: u.role === 'donor' ? 'Donor (Approximate Location)' : u.name,
    type: u.role
  })).filter(m => m.latitude !== 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Find Nearby</h1>
        <p className="text-slate-500">Locate verified NGOs, Receivers, and Donors in your area.</p>
      </div>

      {!locationPermitted ? (
        <div className="flex flex-col items-center justify-center h-96 rounded-2xl border-2 border-dashed border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-950">
          <MapPin className="mb-4 h-16 w-16 text-slate-400" />
          <h2 className="text-xl font-bold mb-2">Location Required</h2>
          <p className="mb-6 text-slate-500 max-w-md">We need access to your location to find the resources and organizations nearest to you. We respect your privacy.</p>
          <button 
            onClick={requestLocation}
            disabled={loading}
            className="rounded-xl bg-orange-600 px-6 py-3 font-bold text-white shadow-lg hover:bg-orange-700 disabled:opacity-50"
          >
            {loading ? 'Requesting...' : 'Share My Location'}
          </button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-4">
          
          {/* Controls Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <div className="rounded-2xl bg-white p-5 border shadow-sm dark:bg-slate-950 dark:border-slate-800">
              <h3 className="font-bold mb-3">Filters</h3>
              
              <label className="block text-sm font-semibold mb-1">Search Radius ({radius} km)</label>
              <input 
                type="range" 
                min="5" 
                max="50" 
                step="5"
                value={radius}
                onChange={(e) => setRadius(e.target.value)}
                className="w-full mb-4 accent-orange-600"
              />

              <label className="block text-sm font-semibold mb-1">Show Types</label>
              <select 
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-2.5 outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="all">All</option>
                <option value="ngo">NGOs</option>
                <option value="donor">Donors</option>
                <option value="receiver">Receivers</option>
                <option value="hospital">Hospitals</option>
                <option value="blood_bank">Blood Banks</option>
              </select>
            </div>

            <div className="rounded-2xl bg-white p-0 border shadow-sm dark:bg-slate-950 dark:border-slate-800 overflow-hidden">
              <div className="p-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-bold flex items-center gap-2"><Users className="h-4 w-4" /> Results ({nearbyUsers.length})</h3>
              </div>
              <div className="max-h-[500px] overflow-y-auto p-2">
                {nearbyUsers.length === 0 ? (
                  <p className="text-sm text-center p-4 text-slate-500">No results found within {radius}km.</p>
                ) : (
                  <ul className="space-y-2">
                    {nearbyUsers.map(user => (
                      <li key={user._id} className="p-3 rounded-xl border border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900 transition-colors">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 uppercase mb-1 inline-block">
                              {user.role}
                            </span>
                            <h4 className="font-bold">{user.role === 'donor' ? 'Anonymous Donor' : user.name}</h4>
                            <p className="text-xs text-slate-500 mt-1">{user.city}, {user.state}</p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Map View */}
          <div className="lg:col-span-3 h-[700px] rounded-2xl overflow-hidden border border-slate-200 shadow-lg dark:border-slate-800">
             <GoogleMapView 
               center={userLocation} 
               zoom={12} 
               markers={[
                 { latitude: userLocation[1], longitude: userLocation[0], label: 'You are here', type: 'self' },
                 ...mapMarkers
               ]} 
             />
          </div>

        </div>
      )}
    </div>
  );
}
