import React, { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Clock, Calendar, HelpCircle, Save, Volume2, Sparkles, CheckCircle2 } from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import { speakText } from '../../utils/speech';
import LeafletMap from '../../components/Common/LeafletMap';
import axios from 'axios';

export default function DonateFood() {
  const { addAlert, user } = useContext(AppContext);
  const navigate = useNavigate();

  // Form Fields
  const [foodItems, setFoodItems] = useState('');
  const [foodType, setFoodType] = useState('veg');
  const [servingsCount, setServingsCount] = useState(25);
  const [prepTime, setPrepTime] = useState(() => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [expiryTime, setExpiryTime] = useState(() => {
    const now = new Date(Date.now() + 6 * 3600 * 1000);
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [storageCondition, setStorageCondition] = useState('Insulated Hot Box');
  const [address, setAddress] = useState(user?.address || '');
  const [latitude, setLatitude] = useState(user?.location?.coordinates?.[1] || null);
  const [longitude, setLongitude] = useState(user?.location?.coordinates?.[0] || null);

  // Auto-fetch location if missing
  useEffect(() => {
    if (!latitude || !longitude) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setLatitude(pos.coords.latitude);
            setLongitude(pos.coords.longitude);
          },
          (err) => console.log('Geolocation disabled or denied')
        );
      }
    }
  }, [latitude, longitude]);
  
  // Countdown State
  const [countdownText, setCountdownText] = useState('N/A');

  // Voice assist helper for illiterate users
  const playAudioGuide = (text) => {
    speakText(text);
  };

  // Trigger calculation when expiryTime changes
  useEffect(() => {
    if (!expiryTime) {
      setCountdownText('N/A');
      return;
    }

    const interval = setInterval(() => {
      const difference = new Date(expiryTime) - new Date();
      if (difference <= 0) {
        setCountdownText('Expired! Unsafe to rescue.');
        clearInterval(interval);
      } else {
        const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((difference / 1000 / 60) % 60);
        const seconds = Math.floor((difference / 1000) % 60);
        setCountdownText(`${hours}h ${minutes}m ${seconds}s remaining`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiryTime]);

  const handleMapSelect = (coords) => {
    setLatitude(coords.latitude);
    setLongitude(coords.longitude);
    playAudioGuide('Location pin updated on map');
  };

  const handleSetQuickExpiry = (hours) => {
    const now = new Date(Date.now() + hours * 3600 * 1000);
    const isoStr = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setExpiryTime(isoStr);
    playAudioGuide(`Set best before duration to ${hours} hours`);
  };

  const [submittedDonation, setSubmittedDonation] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!foodItems || !prepTime || !expiryTime || !address) {
      playAudioGuide('Please fill in all required details');
      return addAlert('Please fill in all required fields.', 'warning');
    }

    setIsSubmitting(true);
    try {
      const payload = {
        foodItems,
        foodType,
        servingsCount,
        preparationTime: new Date(prepTime),
        expiryTime: new Date(expiryTime),
        storageCondition,
        address,
        latitude,
        longitude,
        photos: ['https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=300']
      };

      const res = await axios.post('/api/food/donate', payload);
      setSubmittedDonation(res.data.donation);
      playAudioGuide('Food donation registered successfully! Please wait for verification.');
      addAlert('Food donation registered successfully!', 'success');
    } catch (err) {
      addAlert(err.response?.data?.message || 'Error registering donation', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Preset visual food categories
  const foodPresets = [
    { title: 'Meals & Thali 🥘', desc: 'Rice, Roti, Dal, Sabzi', val: 'Cooked Meals (Rice, Roti, Dal, Sabzi)' },
    { title: 'Snacks & Bakery 🍞', desc: 'Samosa, Bread, Rolls', val: 'Packaged Snacks, Bread, Rolls' },
    { title: 'Sweets & Fruits 🍎', desc: 'Fresh Fruits, Desserts', val: 'Fresh Fruits & Festival Sweets' },
    { title: 'Beverages & Dairy 🥛', desc: 'Milk, Juices, Packaged', val: 'Milk Packets & Packed Drinks' }
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Visual Banner Header */}
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-amber-500 via-orange-600 to-emerald-600 p-8 text-white shadow-2xl">
        <div className="absolute right-0 top-0 h-64 w-64 -translate-y-12 translate-x-12 rounded-full bg-white/10 blur-2xl"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-md">
                🍱 1-Tap Food Rescue
              </span>
              <button
                type="button"
                onClick={() => playAudioGuide('Donate Surplus Food Page. Choose food item image below, tap people count, and click Save Donation button.')}
                className="flex items-center gap-1 rounded-full bg-white/30 px-3 py-1 text-xs font-bold hover:bg-white/40 transition"
              >
                <Volume2 className="h-4 w-4" /> 🔊 Listen Page Guide
              </button>
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Donate Surplus Food</h1>
            <p className="mt-1 text-base text-amber-100 font-medium">
              Tap images and big buttons below to quickly share food with people in need.
            </p>
          </div>
          <div className="flex shrink-0 items-center justify-center rounded-2xl bg-white/10 p-4 backdrop-blur-md border border-white/20">
            <span className="text-5xl">🍲</span>
          </div>
        </div>
      </div>

      {submittedDonation ? (
        <div className="mx-auto max-w-3xl rounded-3xl bg-white p-8 text-center shadow-2xl dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
          <CheckCircle2 className="mx-auto h-20 w-20 text-emerald-500 mb-4" />
          <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-2">Food Donation Created!</h2>
          <div className="my-8 rounded-2xl bg-slate-50 p-6 text-left dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800">
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Donation ID</p>
            <p className="text-2xl font-black text-orange-600 mb-4">{submittedDonation.publicId}</p>
            
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Current Status</p>
            <p className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4">
              {submittedDonation.status === 'VERIFICATION_PENDING' ? 'Verification Pending ⏳' : submittedDonation.status}
            </p>
            
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Created Time</p>
            <p className="text-base font-semibold text-slate-700 dark:text-slate-300 mb-4">
              {new Date(submittedDonation.createdAt).toLocaleString()}
            </p>

            <div className="rounded-xl bg-orange-50 p-4 border border-orange-100 dark:bg-orange-950/30 dark:border-orange-900/40">
              <p className="text-sm font-bold text-orange-800 dark:text-orange-300">
                <span className="font-black uppercase">Next Step:</span> Our system will verify the details and match your donation with a verified coordinator or NGO.
              </p>
            </div>
          </div>
          <div className="flex gap-4 justify-center">
            <button onClick={() => navigate('/dashboard')} className="rounded-2xl bg-slate-200 px-6 py-3 font-bold text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition">
              Go to Dashboard
            </button>
            <button onClick={() => setSubmittedDonation(null)} className="rounded-2xl bg-orange-600 px-6 py-3 font-bold text-white hover:bg-orange-700 shadow-lg shadow-orange-500/20 transition">
              Donate More Food
            </button>
          </div>
        </div>
      ) : (
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Left Side: Form Panel */}
        <div className="rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-950 border border-slate-100 dark:border-slate-800 space-y-6">
          
          {/* STEP 1: Visual Food Preset Choice */}
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-orange-600 flex items-center gap-1.5">
              <span>1️⃣</span> CHOOSE FOOD TYPE (Tap an Image)
            </label>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {foodPresets.map((p, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => {
                    setFoodItems(p.val);
                    playAudioGuide(`Selected ${p.title}`);
                  }}
                  className={`flex flex-col items-start rounded-2xl p-4 text-left transition-all border-2 ${
                    foodItems === p.val
                      ? 'border-orange-500 bg-orange-50/80 shadow-md dark:bg-orange-950/40'
                      : 'border-slate-200 bg-slate-50/60 hover:border-orange-300 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <span className="text-2xl">{p.title.split(' ').pop()}</span>
                  <span className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-200">{p.title.replace(/\s\S+$/, '')}</span>
                  <span className="text-[11px] text-slate-500">{p.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Selected Food Items Summary</label>
              <input
                type="text"
                required
                value={foodItems}
                onChange={(e) => setFoodItems(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3.5 text-sm font-semibold dark:border-slate-800 dark:bg-slate-900"
              />
            </div>

            {/* STEP 2: Veg / Non-Veg Visual Buttons */}
            <div>
              <label className="text-xs font-black uppercase tracking-wider text-orange-600 flex items-center gap-1.5">
                <span>2️⃣</span> DIETARY CATEGORY
              </label>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => { setFoodType('veg'); playAudioGuide('Selected Pure Vegetarian'); }}
                  className={`flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold border-2 transition ${
                    foodType === 'veg'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <span className="h-3 w-3 rounded-full bg-emerald-500"></span> Pure Veg 🟢
                </button>
                <button
                  type="button"
                  onClick={() => { setFoodType('non-veg'); playAudioGuide('Selected Non-Vegetarian'); }}
                  className={`flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold border-2 transition ${
                    foodType === 'non-veg'
                      ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <span className="h-3 w-3 rounded-full bg-rose-500"></span> Non-Veg 🔴
                </button>
              </div>
            </div>

            {/* STEP 3: Presets People Servings Count */}
            <div>
              <label className="text-xs font-black uppercase tracking-wider text-orange-600 flex items-center gap-1.5">
                <span>3️⃣</span> APPROX NUMBER OF PEOPLE (SERVINGS)
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {[10, 25, 50, 100, 200].map((num) => (
                  <button
                    type="button"
                    key={num}
                    onClick={() => {
                      setServingsCount(num);
                      playAudioGuide(`Selected food for ${num} people`);
                    }}
                    className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold border-2 transition ${
                      Number(servingsCount) === num
                        ? 'border-orange-500 bg-orange-600 text-white shadow-md'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    👥 {num} People
                  </button>
                ))}
              </div>
            </div>

            {/* STEP 4: Expiry Hours Selector */}
            <div>
              <label className="text-xs font-black uppercase tracking-wider text-orange-600 flex items-center gap-1.5">
                <span>4️⃣</span> BEST BEFORE PICKUP WINDOW
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {[3, 6, 12, 24].map((hrs) => (
                  <button
                    type="button"
                    key={hrs}
                    onClick={() => handleSetQuickExpiry(hrs)}
                    className="rounded-xl border border-orange-200 bg-orange-50/70 px-3 py-2 text-xs font-bold text-orange-700 hover:bg-orange-100 dark:border-orange-900/40 dark:bg-orange-950/30 dark:text-orange-400"
                  >
                    ⏱️ Safe for {hrs} Hours
                  </button>
                ))}
              </div>
            </div>

            {/* Storage Condition & Address */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Storage Condition</label>
                <select
                  value={storageCondition}
                  onChange={(e) => setStorageCondition(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <option value="Room Temperature">Room Temperature 🍱</option>
                  <option value="Refrigerated">Refrigerated ❄️</option>
                  <option value="Insulated Hot Box">Insulated Hot Box 🔥</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Street / Area Address</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                />
              </div>
            </div>

            {/* Countdown alert */}
            {expiryTime && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 dark:bg-amber-950/20 dark:border-amber-900/40">
                <span className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <Clock className="h-4 w-4 animate-pulse text-orange-600" />
                  Live Rescue Window: <span className="font-extrabold text-orange-600">{countdownText}</span>
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full justify-center items-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-emerald-600 py-4 text-base font-extrabold text-white hover:from-orange-700 hover:to-emerald-700 shadow-xl shadow-orange-500/20 transition-all hover:scale-[1.01] disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>Submitting...</>
              ) : (
                <><Save className="h-5 w-5" /> 🍱 SAVE & SUBMIT FOOD DONATION</>
              )}
            </button>
          </form>
        </div>

        {/* Right Side: Geolocation Pinning Panel */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-lg dark:border-slate-800 dark:bg-slate-950">
            <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <MapPin className="h-5 w-5 text-orange-600" /> 📍 Tap Map to Pin Pickup Point
            </h3>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Click anywhere on the map below to pinpoint the exact building entrance for the collecting NGO team.
            </p>
          </div>

          <div className="h-[480px] rounded-3xl overflow-hidden shadow-xl border border-slate-200 dark:border-slate-800">
            <LeafletMap
              center={[latitude, longitude]}
              zoom={14}
              pickerMode={true}
              onLocationSelect={handleMapSelect}
              markers={[{ latitude, longitude, label: 'Food Pickup Entrance', type: 'donor' }]}
            />
          </div>
        </div>

      </div>
      )}
    </div>
  );
}
