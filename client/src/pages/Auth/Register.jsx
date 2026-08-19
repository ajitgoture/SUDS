import React, { useContext, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User, Mail, Lock, Phone, MapPin, Building2, ShieldCheck, HeartHandshake,
  Eye, EyeOff, Navigation, CheckCircle2, Award, Stethoscope, Droplet, Building,
  ArrowRight, Sparkles
} from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import LeafletMap from '../../components/Common/LeafletMap';

export default function Register() {
  const { registerUser, addAlert } = useContext(AppContext);
  const navigate = useNavigate();

  // Role Selection
  const [role, setRole] = useState('donor');

  // Common Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [locating, setLocating] = useState(false);

  // Role-Specific Fields
  const [receiverType, setReceiverType] = useState('individual');
  const [ngoRegNo, setNgoRegNo] = useState('');
  const [ngoCategories, setNgoCategories] = useState(['food']);
  const [bloodGroup, setBloodGroup] = useState('');
  const [licenseNo, setLicenseNo] = useState('');
  const [contactPerson, setContactPerson] = useState('');

  const rolesConfig = [
    {
      id: 'donor',
      title: 'Donor',
      desc: 'Share food, clothes & blood',
      icon: HeartHandshake,
      color: 'from-orange-500 to-amber-500',
      badge: 'Immediate Action'
    },
    {
      id: 'receiver',
      title: 'Receiver',
      desc: 'Shelters, orphanages & patients',
      icon: User,
      color: 'from-blue-500 to-indigo-500',
      badge: 'Verified Need'
    },
    {
      id: 'ngo',
      title: 'NGO Partner',
      desc: 'Logistics, pickup & quality checks',
      icon: Building2,
      color: 'from-emerald-500 to-teal-500',
      badge: 'Verified Org'
    },
    {
      id: 'blood_bank',
      title: 'Blood Bank',
      desc: 'Manage critical emergency inventory',
      icon: Droplet,
      color: 'from-red-500 to-rose-600',
      badge: 'Medical Hub'
    },
    {
      id: 'hospital',
      title: 'Hospital',
      desc: 'Patient screening & blood requests',
      icon: Stethoscope,
      color: 'from-purple-500 to-indigo-600',
      badge: 'Licensed Hospital'
    }
  ];

  const handleMapSelect = (coords) => {
    setLatitude(coords.latitude);
    setLongitude(coords.longitude);
    addAlert(`GPS Location set: ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`, 'info');
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      addAlert('Geolocation is not supported by your browser', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setLocating(false);
        addAlert('Current GPS coordinates fetched successfully!', 'success');
      },
      (err) => {
        setLocating(false);
        addAlert('Could not retrieve location. Please pin manually on the map.', 'warning');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCategoryCheckbox = (cat) => {
    if (ngoCategories.includes(cat)) {
      setNgoCategories(ngoCategories.filter(c => c !== cat));
    } else {
      setNgoCategories([...ngoCategories, cat]);
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    if (password !== confirmPassword) {
      return addAlert('Passwords do not match', 'warning');
    }

    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      return addAlert('Enter a valid 10-digit Indian mobile number.', 'error');
    }

    const pinRegex = /^\d{6}$/;
    if (!pinRegex.test(pinCode)) {
      return addAlert('Enter a valid 6-digit PIN code.', 'error');
    }

    if (!latitude || !longitude) {
      return addAlert('Please pin your location on the map before registering.', 'error');
    }

    setIsSubmitting(true);
    const payload = {
      name,
      email,
      password,
      phone,
      role,
      address,
      city,
      state,
      pinCode,
      latitude,
      longitude,
      receiverType,
      ngoRegNo,
      ngoCategories,
      bloodGroup,
      licenseNo,
      contactPerson
    };

    const res = await registerUser(payload);
    setIsSubmitting(false);
    if (res.success) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 py-10 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="mx-auto max-w-7xl">

        {/* Brand Header Banner */}
        <div className="mb-8 text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 text-xs font-bold tracking-wide">
            <Sparkles className="h-3.5 w-3.5 animate-spin" />
            Smart Unified Donation Network
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Create Your SUDS Account
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Join thousands of verified donors, shelters, NGOs, and medical centers redistributing resources in real time.
          </p>
        </div>

        {/* Role Selector Card Grid */}
        <div className="mb-8">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 text-center sm:text-left">
            Select Your Account Category
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {rolesConfig.map((r) => {
              const Icon = r.icon;
              const isSelected = role === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  className={`relative flex flex-col items-start p-4 rounded-2xl border text-left transition-all duration-200 ${
                    isSelected
                      ? 'border-orange-500 bg-white dark:bg-slate-900 shadow-xl shadow-orange-500/10 ring-2 ring-orange-500/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-2.5 right-2.5 text-orange-600 dark:text-orange-400">
                      <CheckCircle2 className="h-4 w-4 fill-orange-500 text-white" />
                    </span>
                  )}
                  <div className={`p-2.5 rounded-xl bg-gradient-to-br ${r.color} text-white shadow-md mb-3`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 mb-1">
                    {r.badge}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{r.title}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-tight">
                    {r.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 2-Column Split: Registration Form + Map Selector */}
        <div className="grid gap-8 lg:grid-cols-12 items-start">

          {/* Left Form (7 Columns) */}
          <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xl shadow-slate-200/50 dark:shadow-none space-y-6">

            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <User className="h-5 w-5 text-orange-600" />
                  Registration Credentials
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Fill in your details below to activate your account.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase">
                {role.replace('_', ' ')}
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Basic Info */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name / Organization Name <span className="text-orange-600">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rahul Sharma / Hope NGO"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address <span className="text-orange-600">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Phone & Donor Blood Group */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Mobile Number <span className="text-orange-600">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit Mobile Number"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                    />
                  </div>
                </div>

                {role === 'donor' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Blood Group (Optional)
                    </label>
                    <div className="relative">
                      <Droplet className="absolute left-3.5 top-3 h-4 w-4 text-red-500" />
                      <select
                        value={bloodGroup}
                        onChange={(e) => setBloodGroup(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                      >
                        <option value="">Select Blood Group</option>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Verification Status
                    </label>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 px-3.5 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                      <ShieldCheck className="h-4 w-4 text-amber-500" />
                      Requires Admin Verification
                    </div>
                  </div>
                )}
              </div>

              {/* Password Fields */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Password <span className="text-orange-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 pl-10 pr-10 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Confirm Password <span className="text-orange-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Address details */}
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-orange-600" />
                  Address & Region
                </h3>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Street Address <span className="text-orange-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Building Name, Street, Locality"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                  />
                </div>

                <div className="grid gap-3 grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">City</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">State</label>
                    <input
                      type="text"
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="Karnataka"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">PIN Code</label>
                    <input
                      type="text"
                      required
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                      placeholder="560001"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                    />
                  </div>
                </div>
              </div>

              {/* Role-Specific Custom Field Panels */}
              {role === 'receiver' && (
                <div className="rounded-2xl border border-blue-200 dark:border-blue-900/40 bg-blue-50/30 dark:bg-blue-950/20 p-4 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                    Receiver Entity Category
                  </label>
                  <select
                    value={receiverType}
                    onChange={(e) => setReceiverType(e.target.value)}
                    className="w-full rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="individual">Individual Patient / Family</option>
                    <option value="orphanage">Orphanage Home (Requires Verification)</option>
                    <option value="old_age_home">Old Age Home (Requires Verification)</option>
                    <option value="ashram">Ashram (Requires Verification)</option>
                    <option value="shelter">Disaster/Night Shelter (Requires Verification)</option>
                  </select>
                </div>
              )}

              {role === 'ngo' && (
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/30 dark:bg-emerald-950/20 p-4 space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    NGO Institutional Credentials
                  </label>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Government Registration Code / Trust ID</label>
                    <input
                      type="text"
                      required
                      value={ngoRegNo}
                      onChange={(e) => setNgoRegNo(e.target.value)}
                      placeholder="e.g. BLR/TRUST/90281"
                      className="w-full rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1.5 font-medium">Redistribution Logistics Handled</label>
                    <div className="flex gap-4">
                      {['food', 'clothes', 'blood'].map((cat) => (
                        <label key={cat} className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={ngoCategories.includes(cat)}
                            onChange={() => handleCategoryCheckbox(cat)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                          />
                          {cat.toUpperCase()}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {role === 'blood_bank' && (
                <div className="rounded-2xl border border-rose-200 dark:border-rose-900/40 bg-rose-50/30 dark:bg-rose-950/20 p-4 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                    Blood Bank License Credentials
                  </label>
                  <input
                    type="text"
                    required
                    value={licenseNo}
                    onChange={(e) => setLicenseNo(e.target.value)}
                    placeholder="e.g. DL-2039-KAR"
                    className="w-full rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>
              )}

              {role === 'hospital' && (
                <div className="rounded-2xl border border-purple-200 dark:border-purple-900/40 bg-purple-50/30 dark:bg-purple-950/20 p-4 space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-400">
                    Hospital Registry & Contact
                  </label>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Medical Registration Number</label>
                    <input
                      type="text"
                      required
                      value={licenseNo}
                      onChange={(e) => setLicenseNo(e.target.value)}
                      placeholder="e.g. HOSP-BLR-0038"
                      className="w-full rounded-xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Incharge Medical Officer Name</label>
                    <input
                      type="text"
                      required
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="Dr. Ramesh / Sister Incharge"
                      className="w-full rounded-xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>
                </div>
              )}

              {/* Submit CTA Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 py-3.5 px-6 text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition-all duration-200 ${isSubmitting ? 'opacity-70 cursor-not-allowed' : 'hover:from-orange-700 hover:to-amber-700 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0'}`}
              >
                {isSubmitting ? 'Creating Account...' : 'Create Account & Join Platform'}
                {!isSubmitting && <ArrowRight className="h-4 w-4" />}
              </button>

              <div className="relative flex items-center justify-center py-2">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200 dark:border-slate-800"></div></div>
                <div className="relative bg-white dark:bg-slate-900 px-4 text-xs font-semibold text-slate-400">OR</div>
              </div>

              <a
                href={`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/google`}
                className="w-full flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 py-3.5 px-6 text-sm font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition shadow-sm"
              >
                <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="h-5 w-5" />
                Sign up with Google
              </a>

              <div className="pt-2 text-center text-xs text-slate-500 dark:text-slate-400">
                Already have a registered profile?{' '}
                <Link to="/login" className="text-orange-600 dark:text-orange-400 font-bold hover:underline">
                  Sign In to Dashboard
                </Link>
              </div>

            </form>

          </div>

          {/* Right Column: Interactive Geolocation Map Pin Card (5 Columns) */}
          <div className="lg:col-span-5 sticky top-6 space-y-4">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-xl shadow-slate-200/50 dark:shadow-none space-y-4">

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Pin Your Street Coordinates</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Click anywhere on the map to place your pin</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleGetCurrentLocation}
                  disabled={locating}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition"
                >
                  <Navigation className={`h-3.5 w-3.5 text-orange-600 ${locating ? 'animate-spin' : ''}`} />
                  {locating ? 'Locating...' : 'Auto GPS'}
                </button>
              </div>

              {/* Coordinates Status Pill */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-800 text-xs">
                <div className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Selected Coordinates</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    Lat: {latitude ? latitude.toFixed(4) : 'N/A'}, Lng: {longitude ? longitude.toFixed(4) : 'N/A'}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Active Pin
                </span>
              </div>

              {/* Leaflet Map Embed */}
              <div className="h-[420px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-inner relative flex flex-col">
                <LeafletMap
                  center={(latitude !== null && longitude !== null) ? [latitude, longitude] : [12.9716, 77.5946]}
                  zoom={13}
                  pickerMode={true}
                  onLocationSelect={handleMapSelect}
                  markers={(latitude !== null && longitude !== null) ? [{ latitude, longitude, label: name || 'Selected Address', type: 'donor' }] : []}
                />
              </div>

              <div className="p-3 rounded-2xl bg-orange-50/60 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30 text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                <span>
                  Exact coordinates enable real-time routing distance calculations for volunteer NGO pickups and nearby emergency blood donor matching.
                </span>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
