import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { X, MapPin, AlertCircle, CheckCircle2, User as UserIcon } from 'lucide-react';

export default function ReceiverMatchModal({ isOpen, onClose, donation, donationType, onSuccess }) {
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState(null);
  const [sendingOfferId, setSendingOfferId] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  useEffect(() => {
    if (isOpen && donation) {
      fetchMatches();
    }
  }, [isOpen, donation]);

  const fetchMatches = async () => {
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const typeStr = donationType.toLowerCase();
      const res = await axios.get(`/api/matches?type=receiver&id=${donation._id}&donationType=${donationType}`);
      setMatches(res.data.matches || []);
    } catch (err) {
      if (err.response && err.response.status === 400) {
        setError(err.response.data.message || 'NGO logistics are available. Cannot use direct fallback.');
      } else {
        setError('Failed to find receivers. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendOffer = async (receiverId, requestId) => {
    setSendingOfferId(requestId);
    setError(null);
    try {
      const typeStr = donationType === 'FOOD' ? 'foodDonation' : 'clothesDonation';
      await axios.post(`/api/donations/${typeStr}/${donation._id}/offer-receiver`, {
        requestId
      });
      setSuccessMsg('Offer sent successfully. Waiting for receiver confirmation.');
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send offer. It might already be matched or expired.');
      setSendingOfferId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-200 dark:border-slate-800 flex flex-col max-h-[85vh]">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50">
          <div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white">NGO pickup is currently unavailable.</h2>
            <p className="text-sm text-slate-500 font-medium mt-1">You can offer this donation directly to an eligible receiver.</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-10 h-10 border-4 border-slate-200 border-t-amber-500 rounded-full animate-spin"></div>
              <p className="mt-4 text-sm font-bold text-slate-500">Searching for nearby receivers...</p>
            </div>
          )}

          {!loading && error && (
            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-4 rounded-2xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p className="text-sm font-bold">{error}</p>
            </div>
          )}

          {!loading && successMsg && (
            <div className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 p-6 rounded-2xl flex flex-col items-center text-center">
              <CheckCircle2 className="w-12 h-12 mb-3" />
              <h3 className="text-lg font-black">{successMsg}</h3>
              <p className="text-sm font-medium mt-1">They will be notified via SMS/Email.</p>
            </div>
          )}

          {!loading && !error && !successMsg && matches.length === 0 && (
            <div className="text-center py-12">
              <span className="text-5xl block mb-4">🔍</span>
              <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">No suitable receivers found right now.</h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">Your donation will remain available until a suitable receiver is found or an NGO becomes available.</p>
            </div>
          )}

          {!loading && !error && !successMsg && matches.length > 0 && (
            <div className="space-y-4">
              {matches.map((m) => (
                <div key={m.request._id} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center hover:border-amber-300 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <UserIcon className="w-4 h-4 text-slate-400" />
                      <h4 className="font-bold text-slate-900 dark:text-white text-lg">
                        {m.request.receiverName}
                        {m.request.isVerified && <span className="ml-2 inline-block px-1.5 py-0.5 bg-blue-100 text-blue-700 text-[10px] rounded-full uppercase tracking-wider font-extrabold">Verified</span>}
                      </h4>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-400 mt-2">
                      <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-500">
                        📦 Needs {m.request.needs}
                      </span>
                      {m.distance !== null && (
                        <span className="flex items-center gap-1 font-medium">
                          <MapPin className="w-3.5 h-3.5" /> ~{m.distance} km away
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        m.request.urgency === 'emergency' ? 'bg-red-100 text-red-700' :
                        m.request.urgency === 'high' ? 'bg-orange-100 text-orange-700' :
                        'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}>
                        {m.request.urgency.toUpperCase()} URGENCY
                      </span>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleSendOffer(m.request.receiverId, m.request._id)}
                    disabled={sendingOfferId !== null}
                    className="shrink-0 w-full sm:w-auto px-6 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 text-white rounded-xl font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {sendingOfferId === m.request._id ? 'Sending...' : 'Send Donation Offer'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
