import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Info, Save, Shirt, Volume2, Sparkles } from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import { speakText } from '../../utils/speech';
import LeafletMap from '../../components/Common/LeafletMap';
import axios from 'axios';

export default function DonateClothes() {
  const { addAlert, user } = useContext(AppContext);
  const navigate = useNavigate();

  // Form Fields
  const [category, setCategory] = useState('winterwear');
  const [genderType, setGenderType] = useState('mixed');
  const [quantity, setQuantity] = useState(8);
  const [condition, setCondition] = useState('good');
  const [sizes, setSizes] = useState(['M', 'L']);
  const [description, setDescription] = useState('');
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

  const availableSizes = ['S', 'M', 'L', 'XL', 'Kids'];

  const playAudioGuide = (text) => {
    speakText(text);
  };

  const handleSizeCheckbox = (sz) => {
    if (sizes.includes(sz)) {
      setSizes(sizes.filter(s => s !== sz));
    } else {
      setSizes([...sizes, sz]);
    }
  };

  const handleMapSelect = (coords) => {
    setLatitude(coords.latitude);
    setLongitude(coords.longitude);
    playAudioGuide('Location pin updated on map');
  };

  const [submittedDonation, setSubmittedDonation] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (quantity < 4) {
      playAudioGuide('Minimum requirement is 4 clothing pairs per package');
      return addAlert('Minimum requirement is 4 clothing pairs/items per package.', 'warning');
    }

    setIsSubmitting(true);
    try {
      const payload = {
        category,
        genderType,
        quantity: parseInt(quantity),
        sizes,
        condition,
        description,
        address,
        latitude,
        longitude,
        photos: ['https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?q=80&w=300']
      };

      const res = await axios.post('/api/clothes/donate', payload);
      setSubmittedDonation(res.data.donation);
      playAudioGuide('Clothes donation package submitted successfully! Please wait for verification.');
      addAlert('Clothes donation package submitted!', 'success');
    } catch (err) {
      addAlert(err.response?.data?.message || 'Failed to submit clothes donation', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const categoryPresets = [
    { title: 'Winter Wear 🧥', desc: 'Sweaters, Jackets, Coats', key: 'winterwear' },
    { title: 'Shirts & Tops 👕', desc: 'T-shirts, Formals, Casuals', key: 'shirts' },
    { title: 'Kids & Baby 👶', desc: 'Baby clothes, Frocks, Shorts', key: 'traditional' },
    { title: 'Blankets & Bedding 🛌', desc: 'Bed sheets, Warm Blankets', key: 'mixed' }
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Visual Indigo Hero Banner */}
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 p-8 text-white shadow-2xl">
        <div className="absolute right-0 top-0 h-64 w-64 -translate-y-12 translate-x-12 rounded-full bg-white/10 blur-2xl"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-md">
                👕 Clothes Collection Drive
              </span>
              <button
                type="button"
                onClick={() => playAudioGuide('Donate Clothes Page. Select clothing type below, choose package quantity, and click Submit Package button.')}
                className="flex items-center gap-1 rounded-full bg-white/30 px-3 py-1 text-xs font-bold hover:bg-white/40 transition"
              >
                <Volume2 className="h-4 w-4" /> 🔊 Listen Page Guide
              </button>
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Donate Clean Clothes</h1>
            <p className="mt-1 text-base text-purple-100 font-medium">
              Tap images and big buttons below to quickly donate clean wearable clothes.
            </p>
          </div>
          <div className="flex shrink-0 items-center justify-center rounded-2xl bg-white/10 p-4 backdrop-blur-md border border-white/20">
            <span className="text-5xl">👔</span>
          </div>
        </div>
      </div>

      {submittedDonation ? (
        <div className="mx-auto max-w-3xl rounded-3xl bg-white p-8 text-center shadow-2xl dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
          <Shirt className="mx-auto h-20 w-20 text-indigo-500 mb-4" />
          <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-2">Clothes Donation Created!</h2>
          <div className="my-8 rounded-2xl bg-slate-50 p-6 text-left dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800">
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Donation ID</p>
            <p className="text-2xl font-black text-indigo-600 mb-4">{submittedDonation.publicId}</p>
            
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Current Status</p>
            <p className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4">
              {submittedDonation.status === 'VERIFICATION_PENDING' ? 'Verification Pending ⏳' : submittedDonation.status}
            </p>
            
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Created Time</p>
            <p className="text-base font-semibold text-slate-700 dark:text-slate-300 mb-4">
              {new Date(submittedDonation.createdAt).toLocaleString()}
            </p>

            <div className="rounded-xl bg-indigo-50 p-4 border border-indigo-100 dark:bg-indigo-950/30 dark:border-indigo-900/40">
              <p className="text-sm font-bold text-indigo-800 dark:text-indigo-300">
                <span className="font-black uppercase">Next Step:</span> Our system will verify the details and match your clothes with a verified coordinator or NGO.
              </p>
            </div>
          </div>
          <div className="flex gap-4 justify-center">
            <button onClick={() => navigate('/dashboard')} className="rounded-2xl bg-slate-200 px-6 py-3 font-bold text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition">
              Go to Dashboard
            </button>
            <button onClick={() => setSubmittedDonation(null)} className="rounded-2xl bg-indigo-600 px-6 py-3 font-bold text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 transition">
              Donate More Clothes
            </button>
          </div>
        </div>
      ) : (
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Form Panel */}
        <div className="rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-950 border border-slate-100 dark:border-slate-800 space-y-6">
          
          {/* STEP 1: Visual Category Preset */}
          <div>
            <label className="text-xs font-black uppercase tracking-wider text-indigo-600 flex items-center gap-1.5">
              <span>1️⃣</span> CHOOSE CLOTHING TYPE (Tap an Image)
            </label>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {categoryPresets.map((p) => (
                <button
                  type="button"
                  key={p.key}
                  onClick={() => {
                    setCategory(p.key);
                    playAudioGuide(`Selected ${p.title}`);
                  }}
                  className={`flex flex-col items-start rounded-2xl p-4 text-left transition-all border-2 ${
                    category === p.key
                      ? 'border-indigo-500 bg-indigo-50/80 shadow-md dark:bg-indigo-950/40'
                      : 'border-slate-200 bg-slate-50/60 hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900'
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
            {/* STEP 2: Presets Quantity Selectors */}
            <div>
              <label className="text-xs font-black uppercase tracking-wider text-indigo-600 flex items-center gap-1.5">
                <span>2️⃣</span> NUMBER OF CLOTHING PAIRS (MIN 4)
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {[4, 8, 15, 25, 50].map((num) => (
                  <button
                    type="button"
                    key={num}
                    onClick={() => {
                      setQuantity(num);
                      playAudioGuide(`Selected ${num} pairs of clothes`);
                    }}
                    className={`rounded-2xl px-4 py-2.5 text-xs font-extrabold border-2 transition ${
                      Number(quantity) === num
                        ? 'border-indigo-500 bg-indigo-600 text-white shadow-md'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    📦 {num} Pairs
                  </button>
                ))}
              </div>
            </div>

            {/* STEP 3: Sizes Pills */}
            <div>
              <label className="text-xs font-black uppercase tracking-wider text-indigo-600 flex items-center gap-1.5">
                <span>3️⃣</span> SIZES INCLUDED (Tap to select)
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {availableSizes.map((sz) => (
                  <button
                    type="button"
                    key={sz}
                    onClick={() => {
                      handleSizeCheckbox(sz);
                      playAudioGuide(`Toggled size ${sz}`);
                    }}
                    className={`rounded-2xl px-4 py-2 text-xs font-extrabold border-2 transition ${
                      sizes.includes(sz)
                        ? 'border-purple-500 bg-purple-600 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Gender & Condition */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Gender Target</label>
                <select
                  value={genderType}
                  onChange={(e) => setGenderType(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <option value="mixed">Mixed (All Groups) 👥</option>
                  <option value="male">Male 👨</option>
                  <option value="female">Female 👩</option>
                  <option value="kids">Kids 👶</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Wear Condition</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <option value="good">Good Condition 👍</option>
                  <option value="new">Brand New (Unused) ✨</option>
                  <option value="excellent">Excellent Condition 🌟</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Street Address</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full justify-center items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 py-4 text-base font-extrabold text-white hover:from-indigo-700 hover:to-purple-700 shadow-xl shadow-indigo-500/20 transition-all hover:scale-[1.01] disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>Submitting...</>
              ) : (
                <><Save className="h-5 w-5" /> 👕 SUBMIT CLOTHES PACKAGE</>
              )}
            </button>
          </form>
        </div>

        {/* Location Picker */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-lg dark:border-slate-800 dark:bg-slate-950">
            <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <MapPin className="h-5 w-5 text-indigo-600" /> 📍 Tap Map to Pin Pickup Spot
            </h3>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Click anywhere on the map to mark the exact entrance for NGO volunteers collecting the clothes package.
            </p>
          </div>
          <div className="h-[480px] rounded-3xl overflow-hidden shadow-xl border border-slate-200 dark:border-slate-800">
            <LeafletMap
              center={[latitude, longitude]}
              zoom={14}
              pickerMode={true}
              onLocationSelect={handleMapSelect}
              markers={[{ latitude, longitude, label: 'Clothes Pickup Spot', type: 'donor' }]}
            />
          </div>
        </div>

      </div>
      )}
    </div>
  );
}
