import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Gift, HeartHandshake, CheckCircle, XCircle, Volume2, Sparkles, Navigation } from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import { speakText } from '../../utils/speech';
import axios from 'axios';
import NGOOperationsPanel from './NGOOperationsPanel';
import ReceiverMatchModal from '../../components/Donor/ReceiverMatchModal';

export default function DashboardContainer() {
  const { user, addAlert } = useContext(AppContext);
  const [foodDonations, setFoodDonations] = useState([]);
  const [clothesDonations, setClothesDonations] = useState([]);
  const [bloodRequests, setBloodRequests] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [pendingOffers, setPendingOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showLiveTracking, setShowLiveTracking] = useState(false);
  const [activeTrackingId, setActiveTrackingId] = useState(null);
  
  // Phase 14: Direct Receiver Match Modal State
  const [matchModalOpen, setMatchModalOpen] = useState(false);
  const [selectedDonationForMatch, setSelectedDonationForMatch] = useState(null);
  const [selectedDonationType, setSelectedDonationType] = useState('');

  const playAudio = (text) => {
    speakText(text);
  };

  const fetchData = async () => {
    try {
      const [foodRes, clothesRes, bloodRes] = await Promise.all([
        axios.get('/api/food/donations'),
        axios.get('/api/clothes/donations'),
        axios.get('/api/blood/requests')
      ]);
      setFoodDonations(foodRes.data.donations);
      setClothesDonations(clothesRes.data.donations);
      setBloodRequests(bloodRes.data.requests);

      if (user?.role === 'ngo') {
        const asgRes = await axios.get('/api/ngo/assignments');
        setAssignments(asgRes.data.assignments || []);
      }
      
      if (user?.role === 'receiver') {
        const offersRes = await axios.get('/api/donations/matches/pending');
        setPendingOffers(offersRes.data.offers || []);
      }

      setLoading(false);
    } catch (err) {
      console.error(err);
      addAlert('Failed to refresh dashboard stats', 'error');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateStatus = async (type, id, newStatus) => {
    try {
      await axios.patch(`/api/donations/${type}/${id}/status`, { status: newStatus });
      playAudio('Status updated successfully');
      addAlert('Status updated successfully!', 'success');
      fetchData();
    } catch (err) {
      addAlert('Failed to update status', 'error');
    }
  };

  const handleVerifyFood = async (id, isApproved, rejectionReason = '') => {
    try {
      await axios.patch(`/api/food/${id}/verify`, {
        smell: 'good',
        appearance: 'fresh',
        temperature: 4,
        packaging: 'sealed',
        isApproved,
        rejectionReason
      });
      playAudio(isApproved ? 'Food approved and verified safe!' : 'Food rejected due to safety audit.');
      addAlert(isApproved ? 'Food approved!' : 'Food rejected', 'success');
      fetchData();
    } catch (err) {
      addAlert('Quality verification failed', 'error');
    }
  };

  const handleRespondToOffer = async (matchId, responseType) => {
    try {
      await axios.post(`/api/donations/matches/${matchId}/respond`, { response: responseType });
      playAudio(responseType === 'ACCEPT' ? 'Donation accepted.' : 'Donation declined.');
      addAlert(responseType === 'ACCEPT' ? 'Donation accepted!' : 'Donation declined', 'success');
      fetchData();
    } catch (err) {
      addAlert(err.response?.data?.message || 'Failed to respond to offer', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-500 border-t-transparent"></div>
      </div>
    );
  }

  // =========================================================
  // DONOR DASHBOARD VIEW
  // =========================================================
  if (user?.role === 'donor') {
    return (
      <div className="space-y-8 p-4 sm:p-6">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-orange-600 via-amber-600 to-emerald-600 p-6 text-white shadow-xl">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold backdrop-blur-md">
                👋 DONOR DESK
              </span>
              <button
                onClick={() => playAudio(`Welcome back ${user.name}. You can tap the big food, clothes, or blood cards below to make a donation.`)}
                className="flex items-center gap-1 rounded-full bg-white/30 px-3 py-1 text-xs font-bold hover:bg-white/40 transition"
              >
                <Volume2 className="h-4 w-4" /> 🔊 Listen Summary
              </button>
            </div>
            <h1 className="mt-2 text-3xl font-black">Welcome, {user.name}!</h1>
            <p className="mt-1 text-sm text-amber-100 font-medium">Tap any big card below to create a new donation.</p>
          </div>
          <div className="flex items-center gap-3 bg-white/10 p-3.5 rounded-2xl backdrop-blur-md border border-white/20">
            <span className="text-3xl">❤️</span>
            <div>
              <p className="text-xs text-amber-100 font-bold uppercase">Impact Status</p>
              <p className="text-sm font-extrabold">{foodDonations.length + clothesDonations.length} Active Donations</p>
            </div>
          </div>
        </div>

        {/* Big Visual CTA Cards */}
        <div className="grid gap-6 sm:grid-cols-3">
          <Link
            to="/donate/food"
            onClick={() => playAudio('Opening Donate Food form')}
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 p-6 text-white shadow-xl hover:scale-[1.02] transition-all"
          >
            <div className="flex justify-between items-start">
              <span className="text-4xl">🍱</span>
              <span className="rounded-full bg-white/20 p-2 text-xs font-extrabold backdrop-blur-md">1-TAP</span>
            </div>
            <h3 className="mt-6 text-2xl font-black">Donate Food</h3>
            <p className="text-xs text-amber-100 mt-1 font-medium">Share surplus meals from events or kitchens.</p>
          </Link>

          <Link
            to="/donate/clothes"
            onClick={() => playAudio('Opening Donate Clothes form')}
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-600 p-6 text-white shadow-xl hover:scale-[1.02] transition-all"
          >
            <div className="flex justify-between items-start">
              <span className="text-4xl">👕</span>
              <span className="rounded-full bg-white/20 p-2 text-xs font-extrabold backdrop-blur-md">1-TAP</span>
            </div>
            <h3 className="mt-6 text-2xl font-black">Donate Clothes</h3>
            <p className="text-xs text-purple-100 mt-1 font-medium">Pack clean outfits & blankets (Min 4 items).</p>
          </Link>

          <Link
            to="/donate/blood"
            onClick={() => playAudio('Opening Donate Blood form')}
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-600 to-rose-700 p-6 text-white shadow-xl hover:scale-[1.02] transition-all"
          >
            <div className="flex justify-between items-start">
              <span className="text-4xl">🩸</span>
              <span className="rounded-full bg-white/20 p-2 text-xs font-extrabold backdrop-blur-md">1-TAP</span>
            </div>
            <h3 className="mt-6 text-2xl font-black">Donate Blood</h3>
            <p className="text-xs text-rose-100 mt-1 font-medium">Keep your blood group active for emergency saves.</p>
          </Link>
        </div>

        {/* Current Donations Summary */}
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Food List */}
          <div className="rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <span>🍱</span> My Food Contributions
              </h3>
              <button
                onClick={() => playAudio(`You have ${foodDonations.length} active food donations.`)}
                className="text-xs font-bold text-orange-600 flex items-center gap-1 hover:underline"
              >
                <Volume2 className="h-4 w-4" /> Listen
              </button>
            </div>

            {foodDonations.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">No food donations submitted yet</p>
            ) : (
              <div className="space-y-3">
                {foodDonations.map(f => (
                  <div key={f._id} className="flex items-center justify-between rounded-2xl bg-slate-50 p-4 border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
                    <div>
                      <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200">{f.foodItems}</p>
                      <p className="text-xs text-slate-500 font-bold text-orange-600 mb-0.5">{f.publicId || 'ID Pending'}</p>
                      <p className="text-xs text-slate-500">👥 {f.servingsCount} People Servings</p>
                      {f.status === 'VERIFIED' && !f.assignedNgo && (
                         <button 
                           onClick={() => {
                             setSelectedDonationForMatch(f);
                             setSelectedDonationType('FOOD');
                             setMatchModalOpen(true);
                           }}
                           className="mt-2 text-xs font-bold px-3 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-900/40 dark:text-amber-400 dark:hover:bg-amber-900/60 rounded-full transition border border-amber-200 dark:border-amber-800"
                         >
                           Find Eligible Receiver
                         </button>
                      )}
                    </div>
                    <span className="rounded-xl bg-orange-100 px-3 py-1.5 text-[10px] font-extrabold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300 uppercase tracking-wider">
                      {f.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Clothes List */}
          <div className="rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <span>👕</span> My Clothes Packages
              </h3>
              <button
                onClick={() => playAudio(`You have ${clothesDonations.length} active clothes donations.`)}
                className="text-xs font-bold text-indigo-600 flex items-center gap-1 hover:underline"
              >
                <Volume2 className="h-4 w-4" /> Listen
              </button>
            </div>

            {clothesDonations.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">No clothes packages submitted yet</p>
            ) : (
              <div className="space-y-3">
                {clothesDonations.map(c => (
                  <div key={c._id} className="flex items-center justify-between rounded-2xl bg-slate-50 p-4 border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
                    <div>
                      <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200">{c.category}</p>
                      <p className="text-xs text-slate-500 font-bold text-indigo-600 mb-0.5">{c.publicId || 'ID Pending'}</p>
                      <p className="text-xs text-slate-500">👕 {c.quantity} items ({c.genderType})</p>
                      {c.status === 'VERIFIED' && !c.assignedNgo && (
                         <button 
                           onClick={() => {
                             setSelectedDonationForMatch(c);
                             setSelectedDonationType('CLOTHES');
                             setMatchModalOpen(true);
                           }}
                           className="mt-2 text-xs font-bold px-3 py-1 bg-indigo-100 hover:bg-indigo-200 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-400 dark:hover:bg-indigo-900/60 rounded-full transition border border-indigo-200 dark:border-indigo-800"
                         >
                           Find Eligible Receiver
                         </button>
                      )}
                    </div>
                    <span className="rounded-xl bg-indigo-100 px-3 py-1.5 text-[10px] font-extrabold text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 uppercase tracking-wider">
                      {c.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    );
  }

  // =========================================================
  // NGO DASHBOARD VIEW
  // =========================================================
  if (user?.role === 'ngo') {
    return (
      <div className="space-y-8 p-4 sm:p-6">
        <div className="rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 p-6 text-white shadow-xl">
          <h1 className="text-3xl font-black">NGO Operations Control Desk</h1>
          <p className="text-sm text-emerald-100 mt-1 font-medium">Manage surplus collections, conduct food quality audits, and deliver to shelters.</p>
        </div>

        <NGOOperationsPanel assignments={assignments} onRefresh={fetchData} />

        <div className="rounded-3xl bg-white p-6 shadow-xl dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
          <h3 className="font-extrabold text-xl mb-4">Quality Audits & Pickups</h3>
          
          <div className="space-y-4">
            {foodDonations.filter(f => f.status === 'ngo_assigned').map(f => (
              <div key={f._id} className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <div className="flex justify-between items-start flex-wrap gap-2">
                  <div>
                    <h4 className="font-black text-emerald-950 dark:text-emerald-300 text-lg">🍱 {f.foodItems}</h4>
                    <p className="text-xs text-slate-600 mt-1">📍 Address: {f.pickupLocation.address}</p>
                    <p className="text-xs text-slate-600 font-bold">👥 Servings: {f.servingsCount} People</p>
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleUpdateStatus('food', f._id, 'collected')}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white hover:bg-emerald-700 shadow-md"
                    >
                      Mark Collected
                    </button>
                    <Link
                      to={`/tracking/${f._id}`}
                      className="flex items-center gap-1 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold hover:bg-slate-50 dark:border-slate-700"
                    >
                      <Navigation className="h-3.5 w-3.5" /> Navigate Map
                    </Link>
                  </div>
                </div>
              </div>
            ))}

            {foodDonations.filter(f => f.status === 'collected').map(f => (
              <div key={f._id} className="rounded-2xl border-2 border-orange-300 bg-orange-50 p-4 dark:bg-orange-950/30 dark:border-orange-800 space-y-3">
                <div>
                  <h4 className="font-black text-orange-900 dark:text-orange-300 text-base">🚨 Quality Safety Audit Required</h4>
                  <p className="text-xs text-slate-600">Inspect smell, seals, and freshness for: <strong>{f.foodItems}</strong></p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleVerifyFood(f._id, true)}
                    className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white hover:bg-emerald-700 shadow-md"
                  >
                    <CheckCircle className="h-4 w-4" /> Approve Safe 🟢
                  </button>
                  <button
                    onClick={() => handleVerifyFood(f._id, false, 'Unsafe quality')}
                    className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-black text-white hover:bg-rose-700 shadow-md"
                  >
                    <XCircle className="h-4 w-4" /> Reject Unsafe 🔴
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Receiver Match Modal */}
        {matchModalOpen && (
          <ReceiverMatchModal 
            isOpen={matchModalOpen} 
            onClose={() => setMatchModalOpen(false)} 
            donation={selectedDonationForMatch} 
            donationType={selectedDonationType}
            onSuccess={() => {
              fetchDashboardData();
            }}
          />
        )}

      </div>
    );
  }

  // =========================================================
  // HOSPITAL & RECEIVER DASHBOARD VIEW
  // =========================================================
  return (
    <div className="space-y-8 p-4 sm:p-6">
      <div className="rounded-3xl bg-gradient-to-r from-rose-600 to-red-700 p-6 text-white shadow-xl">
        <h1 className="text-3xl font-black">Relief & Medical Receiver Desk</h1>
        <p className="text-sm text-rose-100 mt-1 font-medium">Request food supplies, clothes packages, or emergency blood units.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-6">
          {pendingOffers.length > 0 && (
            <div className="rounded-3xl bg-amber-50 p-6 shadow-xl border border-amber-200 dark:bg-amber-900/20 dark:border-amber-800 space-y-4">
              <h3 className="font-extrabold text-lg text-amber-900 dark:text-amber-100 flex items-center gap-2">
                <Gift className="w-5 h-5" /> Donation Offers
              </h3>
              <div className="space-y-3">
                {pendingOffers.map(offer => (
                  <div key={offer._id} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-amber-100 dark:border-amber-900/50">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
                      A donor has offered a donation that matches your request.
                    </p>
                    {offer.donationId && (
                      <p className="text-xs text-slate-500 mb-3">
                        {offer.donationType === 'FOOD' ? `🍱 ${offer.donationId.servingsCount} servings` : `👕 ${offer.donationId.quantity} items`}
                      </p>
                    )}
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => handleRespondToOffer(offer._id, 'ACCEPT')} className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition">
                        Accept Donation
                      </button>
                      <button onClick={() => handleRespondToOffer(offer._id, 'DECLINE')} className="flex-1 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 text-xs font-bold rounded-xl transition">
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-3xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800 space-y-4">
            <h3 className="font-extrabold text-lg">Raise Relief Requirement</h3>
            <div className="grid grid-cols-2 gap-3">
              <Link to="/request/food" className="rounded-2xl bg-orange-600 py-3.5 text-center text-sm font-black text-white hover:bg-orange-700 shadow-lg shadow-orange-500/20">
                🍱 Request Food
              </Link>
              <Link to="/request/clothes" className="rounded-2xl bg-indigo-600 py-3.5 text-center text-sm font-black text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/20">
                👕 Request Clothes
              </Link>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800">
          <h3 className="font-extrabold text-lg mb-3">Pending Emergency Blood Searches</h3>
          {bloodRequests.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">No active blood requests</p>
          ) : (
            <div className="space-y-2">
              {bloodRequests.map(r => (
                <div key={r._id} className="flex justify-between items-center rounded-xl bg-slate-50 p-3 border border-slate-100 dark:bg-slate-900">
                  <div>
                    <span className="bg-red-600 text-white rounded-lg px-2.5 py-1 text-xs font-black">{r.bloodGroup}</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 ml-2">{r.patientName}</span>
                    <div className="mt-1 text-[10px] font-bold text-slate-500">{r.publicId || 'ID Pending'}</div>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-orange-600 bg-orange-100 px-2.5 py-1 rounded-lg dark:bg-orange-950/40">{r.status.replace(/_/g, ' ')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
