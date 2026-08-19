import React, { useContext, useState } from 'react';
import QRCode from 'react-qr-code';
import { User, Phone, MapPin, ShieldAlert, Award, Star, Save, Clipboard } from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import axios from 'axios';

export default function UserProfile() {
  const { user, setUser, addAlert } = useContext(AppContext);

  // Edit states
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [city, setCity] = useState(user?.city || '');
  const [state, setState] = useState(user?.state || '');
  const [pinCode, setPinCode] = useState(user?.pinCode || '');

  // Blood bank specific inventory states
  const [inventory, setInventory] = useState(user?.bloodBankProfile?.inventory || {
    'A+': 0, 'A-': 0, 'B+': 0, 'B-': 0, 'AB+': 0, 'AB-': 0, 'O+': 0, 'O-': 0
  });

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name,
        phone,
        address,
        city,
        state,
        pinCode
      };

      if (user?.role === 'blood_bank') {
        payload.inventory = inventory;
      }

      const res = await axios.put('/api/auth/profile', payload);
      setUser(res.data.user);
      addAlert('Profile details updated successfully!', 'success');
    } catch (err) {
      addAlert('Failed to update profile details', 'error');
    }
  };

  const handleInventoryChange = (group, units) => {
    setInventory((prev) => ({
      ...prev,
      [group]: parseInt(units) || 0
    }));
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="grid gap-8 lg:grid-cols-3">
        
        {/* Left Side: Profile Summary & QR */}
        <div className="rounded-2xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800 space-y-6 flex flex-col items-center">
          
          <div className="relative">
            <div className="h-24 w-24 rounded-full bg-orange-600 text-white flex items-center justify-center text-4xl font-extrabold shadow-lg shadow-orange-500/20">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
            {user?.isVerified && (
              <span
                className="absolute bottom-0 right-0 rounded-full bg-green-500 p-1.5 text-white border-4 border-white dark:border-slate-950"
                title="Verified Organization Partner"
              >
                <Award className="h-4.5 w-4.5" />
              </span>
            )}
          </div>

          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold">{user?.name}</h2>
            <div className="flex items-center justify-center gap-2">
              <span className="text-xs text-slate-500 uppercase font-semibold tracking-wider">{user?.role}</span>
              {user?.emailVerified ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                  <Award className="h-3 w-3"/> Email Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-2 py-0.5 rounded-full">
                  <ShieldAlert className="h-3 w-3"/> Unverified Email
                </span>
              )}
            </div>
            <div className="flex justify-center gap-1 mt-2 text-amber-500">
              {[1, 2, 3, 4, 5].map(s => <Star key={s} className="h-4 w-4 fill-amber-500" />)}
            </div>
          </div>

          {/* QR Verification block */}
          <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50 flex flex-col items-center space-y-2">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Verified Profile ID</h4>
            <div className="bg-white p-2 rounded-xl">
              <QRCode value={user?.qrCode || 'suds-unverified'} size={120} />
            </div>
            <span className="text-[9px] text-slate-400 font-mono mt-2 truncate max-w-44">{user?.qrCode}</span>
          </div>

        </div>

        {/* Right Side: Edit form / inventory configuration */}
        <div className="rounded-2xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800 lg:col-span-2 space-y-6">
          <h3 className="text-lg font-bold">Edit Account Details</h3>
          
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-800 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Phone</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-800 dark:bg-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Street Address</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-800 dark:bg-slate-900"
              />
            </div>

            <div className="grid gap-4 grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-800 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">State</label>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-800 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">PIN Code</label>
                <input
                  type="text"
                  required
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-800 dark:bg-slate-900"
                />
              </div>
            </div>

            {/* Blood Bank Specific Inventory Controls */}
            {user?.role === 'blood_bank' && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/40 space-y-3">
                <h4 className="text-xs font-bold uppercase text-red-600 flex items-center gap-1">
                  <Clipboard className="h-4 w-4" /> Manage Blood Groups Inventory
                </h4>
                <div className="grid gap-2 grid-cols-4">
                  {Object.keys(inventory).map(group => (
                    <div key={group} className="text-center">
                      <label className="text-xs font-bold text-slate-600 dark:text-slate-400">{group}</label>
                      <input
                        type="number"
                        min="0"
                        value={inventory[group]}
                        onChange={(e) => handleInventoryChange(group, e.target.value)}
                        className="w-full text-center mt-1 rounded border border-slate-300 bg-white p-1 text-sm dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="flex w-full justify-center items-center gap-1.5 rounded-xl bg-orange-600 py-3 text-sm font-semibold text-white hover:bg-orange-700 shadow-lg shadow-orange-500/20"
            >
              <Save className="h-4 w-4" /> Save Configuration
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
