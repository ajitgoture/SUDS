import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, ShieldCheck, MapPin, Upload, FileText, AlertCircle, Volume2, Save } from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import { speakText } from '../../utils/speech';
import axios from 'axios';

export default function DonateBlood() {
  const { user, addAlert, setUser } = useContext(AppContext);
  const navigate = useNavigate();

  // Donor states
  const [bloodGroup, setBloodGroup] = useState(user?.donorProfile?.bloodGroup || 'O+');
  const [isAvailable, setIsAvailable] = useState(user?.donorProfile?.isAvailable !== false);

  // Request/Hospital states
  const [patientName, setPatientName] = useState('');
  const [bloodGroupReq, setBloodGroupReq] = useState('O+');
  const [unitsRequired, setUnitsRequired] = useState(1);
  const [hospitalName, setHospitalName] = useState(user?.role === 'hospital' ? user.name : '');
  const [hospitalAddress, setHospitalAddress] = useState(user?.address || '');
  const [doctorName, setDoctorName] = useState('');
  const [doctorContact, setDoctorContact] = useState('');
  const [patientCondition, setPatientCondition] = useState('');
  const [requiredTime, setRequiredTime] = useState('');
  const [emergencyLevel, setEmergencyLevel] = useState('normal');

  const bloodGroupsList = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  const playAudioGuide = (text) => {
    speakText(text);
  };

  const [isSubmittingProfile, setIsSubmittingProfile] = useState(false);
  const handleUpdateDonorProfile = async (e) => {
    e.preventDefault();
    if (isSubmittingProfile) return;
    setIsSubmittingProfile(true);
    try {
      const res = await axios.put('/api/auth/profile', {
        bloodGroup,
        isAvailable
      });
      setUser(res.data.user);
      playAudioGuide(`Blood group set to ${bloodGroup}. Availability updated.`);
      addAlert('Donor availability profile updated successfully!', 'success');
      navigate('/dashboard');
    } catch (err) {
      addAlert('Failed to update donor profile', 'error');
    } finally {
      setIsSubmittingProfile(false);
    }
  };

  const [submittedRequest, setSubmittedRequest] = useState(null);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (isSubmittingRequest) return;
    if (!patientName || !hospitalName || !hospitalAddress || !requiredTime) {
      playAudioGuide('Please fill in all hospital and patient details');
      return addAlert('Please fill all required fields.', 'warning');
    }

    setIsSubmittingRequest(true);
    try {
      const payload = {
        patientName,
        bloodGroup: bloodGroupReq,
        unitsRequired: parseInt(unitsRequired),
        hospitalName,
        hospitalAddress,
        doctorName,
        doctorContact,
        patientCondition,
        requiredTime: new Date(requiredTime),
        emergencyLevel,
        verificationDocument: '/uploads/cert_default.pdf'
      };

      const res = await axios.post('/api/blood/request', payload);
      setSubmittedRequest(res.data.request);
      playAudioGuide('Blood emergency request raised successfully!');
      addAlert('Blood request raised! Pending admin verification.', 'success');
    } catch (err) {
      addAlert(err.response?.data?.message || 'Error raising blood request', 'error');
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Crimson Red Hero Banner */}
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-r from-red-600 via-rose-700 to-rose-900 p-8 text-white shadow-2xl">
        <div className="absolute right-0 top-0 h-64 w-64 -translate-y-12 translate-x-12 rounded-full bg-white/10 blur-2xl"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-md">
                🩸 Emergency Blood Network
              </span>
              <button
                type="button"
                onClick={() => playAudioGuide('Donate Blood Page. Select your blood group pill below, choose availability, and tap Update Availability.')}
                className="flex items-center gap-1 rounded-full bg-white/30 px-3 py-1 text-xs font-bold hover:bg-white/40 transition"
              >
                <Volume2 className="h-4 w-4" /> 🔊 Listen Page Guide
              </button>
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Emergency Blood Panel</h1>
            <p className="mt-1 text-base text-rose-100 font-medium">
              Save lives by keeping your blood group & donor availability updated.
            </p>
          </div>
          <div className="flex shrink-0 items-center justify-center rounded-2xl bg-white/10 p-4 backdrop-blur-md border border-white/20">
            <span className="text-5xl">❤️</span>
          </div>
        </div>
      </div>

      {/* Donor View: Manage Availability */}
      {user?.role === 'donor' ? (
        <div className="rounded-3xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800 space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950/30 text-2xl">🩸</span>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">Active Blood Donor Declaration</h2>
              <p className="text-xs text-slate-500 font-medium">Tap your blood group below to set your profile status.</p>
            </div>
          </div>

          <form onSubmit={handleUpdateDonorProfile} className="space-y-6">
            {/* STEP 1: Big Visual Blood Group Tiles */}
            <div>
              <label className="text-xs font-black uppercase tracking-wider text-rose-600 flex items-center gap-1.5">
                <span>1️⃣</span> CHOOSE YOUR BLOOD GROUP (Tap a Tile)
              </label>
              <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-8">
                {bloodGroupsList.map((bg) => (
                  <button
                    type="button"
                    key={bg}
                    onClick={() => {
                      setBloodGroup(bg);
                      playAudioGuide(`Selected Blood Group ${bg}`);
                    }}
                    className={`flex flex-col items-center justify-center rounded-2xl py-4 transition-all border-2 ${
                      bloodGroup === bg
                        ? 'border-red-600 bg-red-600 text-white shadow-lg shadow-red-500/30 scale-105 font-black'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-red-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 font-bold'
                    }`}
                  >
                    <span className="text-lg">{bg}</span>
                    <span className="text-[10px] opacity-80">🩸</span>
                  </button>
                ))}
              </div>
            </div>

            {/* STEP 2: One-Tap Availability Selector */}
            <div>
              <label className="text-xs font-black uppercase tracking-wider text-rose-600 flex items-center gap-1.5">
                <span>2️⃣</span> DONOR AVAILABILITY STATUS
              </label>
              <div className="mt-3 grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsAvailable(true);
                    playAudioGuide('Set status to Available for Emergency Blood Requests');
                  }}
                  className={`flex flex-col items-center justify-center rounded-2xl p-5 border-2 transition ${
                    isAvailable
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-md dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <span className="text-3xl">🟢</span>
                  <span className="mt-2 text-sm font-extrabold">AVAILABLE TO DONATE</span>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400">Listed in hospital search</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsAvailable(false);
                    playAudioGuide('Set status to Temporarily Unavailable');
                  }}
                  className={`flex flex-col items-center justify-center rounded-2xl p-5 border-2 transition ${
                    !isAvailable
                      ? 'border-rose-500 bg-rose-50 text-rose-800 shadow-md dark:bg-rose-950/40 dark:text-rose-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <span className="text-3xl">🔴</span>
                  <span className="mt-2 text-sm font-extrabold">UNAVAILABLE NOW</span>
                  <span className="text-[11px] text-rose-600 dark:text-rose-400">Hidden from active search</span>
                </button>
              </div>
            </div>

            {/* STEP 3: Save */}
            <button
              type="submit"
              disabled={isSubmittingProfile}
              className="flex w-full justify-center items-center gap-2 rounded-2xl bg-red-600 py-4 text-base font-extrabold text-white hover:bg-red-700 shadow-xl shadow-red-500/20 transition-all hover:scale-[1.01] disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isSubmittingProfile ? (
                <>Saving...</>
              ) : (
                <><Save className="h-5 w-5" /> UPDATE AVAILABILITY STATUS</>
              )}
            </button>
          </form>
        </div>
      ) : submittedRequest ? (
        <div className="mx-auto max-w-3xl rounded-3xl bg-white p-8 text-center shadow-2xl dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
          <Heart className="mx-auto h-20 w-20 text-red-500 mb-4" />
          <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-2">Blood Emergency Request Created!</h2>
          <div className="my-8 rounded-2xl bg-slate-50 p-6 text-left dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800">
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Request ID</p>
            <p className="text-2xl font-black text-red-600 mb-4">{submittedRequest.publicId}</p>
            
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Current Status</p>
            <p className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4">
              {submittedRequest.status === 'DOCUMENT_VERIFICATION' || submittedRequest.status === 'VERIFICATION_PENDING' ? 'Document Verification ⏳' : submittedRequest.status}
            </p>
            
            <p className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-1">Created Time</p>
            <p className="text-base font-semibold text-slate-700 dark:text-slate-300 mb-4">
              {new Date(submittedRequest.createdAt).toLocaleString()}
            </p>

            <div className="rounded-xl bg-red-50 p-4 border border-red-100 dark:bg-red-950/30 dark:border-red-900/40">
              <p className="text-sm font-bold text-red-800 dark:text-red-300">
                <span className="font-black uppercase">Next Step:</span> Admin team will verify hospital documents and alert available nearby donors.
              </p>
            </div>
          </div>
          <div className="flex gap-4 justify-center">
            <button onClick={() => navigate('/dashboard')} className="rounded-2xl bg-slate-200 px-6 py-3 font-bold text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition">
              Go to Dashboard
            </button>
            <button onClick={() => setSubmittedRequest(null)} className="rounded-2xl bg-red-600 px-6 py-3 font-bold text-white hover:bg-red-700 shadow-lg shadow-red-500/20 transition">
              Raise Another Request
            </button>
          </div>
        </div>
      ) : (
        /* Hospital/Receiver View: Raise Blood Request */
        <div className="rounded-3xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800 space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950/30 text-2xl">🏥</span>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight">Raise Official Hospital Blood Request</h2>
              <p className="text-xs text-slate-500 font-medium">Search matching registered blood donors nearby.</p>
            </div>
          </div>

          <form onSubmit={handleCreateRequest} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Patient Full Name</label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Karan Malhotra"
                  className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Required Blood Group</label>
                <select
                  value={bloodGroupReq}
                  onChange={(e) => setBloodGroupReq(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  {bloodGroupsList.map(b => <option key={b} value={b}>{b} 🩸</option>)}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Required Units Count</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={unitsRequired}
                  onChange={(e) => setUnitsRequired(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Emergency Urgency</label>
                <select
                  value={emergencyLevel}
                  onChange={(e) => setEmergencyLevel(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <option value="normal">Normal (Routine)</option>
                  <option value="high">High (Within 24 hours) ⚠️</option>
                  <option value="emergency">🚨 EMERGENCY (Immediate)</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Hospital Name</label>
                <input
                  type="text"
                  required
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Required Date/Time</label>
                <input
                  type="datetime-local"
                  required
                  value={requiredTime}
                  onChange={(e) => setRequiredTime(e.target.value)}
                  className="mt-1 w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmittingRequest}
              className="flex w-full justify-center items-center gap-2 rounded-2xl bg-red-600 py-4 text-base font-extrabold text-white hover:bg-red-700 shadow-xl shadow-red-500/20 transition-all hover:scale-[1.01] disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isSubmittingRequest ? (
                <>Raising Request...</>
              ) : (
                <><AlertCircle className="h-5 w-5" /> RAISE BLOOD REQUEST</>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
