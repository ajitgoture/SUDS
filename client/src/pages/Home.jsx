import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Heart, Users, MapPin, Truck, ChevronRight, Activity, Calendar, Volume2, Sparkles } from 'lucide-react';
import { AppContext } from '../context/AppContext';
import { speakText } from '../utils/speech';
import axios from 'axios';

export default function Home() {
  const { t } = useTranslation();
  const { token } = useContext(AppContext);
  const [emergencies, setEmergencies] = useState([]);

  const playAudio = (text) => {
    speakText(text);
  };

  useEffect(() => {
    if (!token) return;
    const fetchEmergencies = async () => {
      try {
        const res = await axios.get('/api/blood/requests');
        const activeEm = res.data.requests
          .filter(r => r.emergencyLevel === 'emergency' && r.status === 'approved')
          .slice(0, 3);
        setEmergencies(activeEm);
      } catch (err) {
        console.error(err);
      }
    };
    fetchEmergencies();
  }, [token]);

  return (
    <div className="flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 lg:py-28 bg-gradient-to-b from-orange-50/50 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        {/* Ambient background glow */}
        <div className="absolute top-0 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-orange-400/20 blur-3xl dark:bg-orange-600/10"></div>
        
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-4 py-2 text-xs font-black text-orange-700 shadow-sm dark:bg-orange-950/40 dark:text-orange-300">
            <Activity className="h-4 w-4 animate-pulse text-orange-600" />
            <span>SUDS — Smart Unified Donation Platform</span>
            <button
              onClick={() => playAudio('Welcome to SUDS. Tap big buttons below to donate food, donate clothes, or find emergency blood.')}
              className="flex items-center gap-1 rounded-full bg-orange-600 px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-orange-700 transition"
            >
              <Volume2 className="h-3.5 w-3.5" /> 🔊 Listen
            </button>
          </div>
          
          <h1 className="mt-6 text-4xl font-black tracking-tight text-slate-900 dark:text-white sm:text-5xl md:text-6xl max-w-4xl mx-auto leading-tight">
            Share Food, Clothes & Blood to Save Lives
          </h1>
          <p className="mt-6 text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto font-medium">
            Designed for everyone. Tap big visual icons below to quickly donate or request relief items in your city.
          </p>

          {/* 3 Main Visual Action Buttons */}
          <div className="mt-10 grid gap-4 max-w-3xl mx-auto sm:grid-cols-3">
            <Link
              to={token ? "/donate/food" : "/register"}
              onClick={() => playAudio('Opening Food Donation')}
              className="group flex flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 p-6 text-white shadow-xl hover:scale-105 transition-all"
            >
              <span className="text-4xl">🍱</span>
              <span className="mt-3 text-xl font-black">Donate Food</span>
              <span className="text-xs text-amber-100 mt-1 font-semibold">1-Tap Food Rescue</span>
            </Link>

            <Link
              to={token ? "/donate/clothes" : "/register"}
              onClick={() => playAudio('Opening Clothes Donation')}
              className="group flex flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-600 p-6 text-white shadow-xl hover:scale-105 transition-all"
            >
              <span className="text-4xl">👕</span>
              <span className="mt-3 text-xl font-black">Donate Clothes</span>
              <span className="text-xs text-purple-100 mt-1 font-semibold">Clean Clothing Drive</span>
            </Link>

            <Link
              to={token ? "/donate/blood" : "/register"}
              onClick={() => playAudio('Opening Blood Donation')}
              className="group flex flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-red-600 to-rose-700 p-6 text-white shadow-xl hover:scale-105 transition-all"
            >
              <span className="text-4xl">🩸</span>
              <span className="mt-3 text-xl font-black">Donate Blood</span>
              <span className="text-xs text-rose-100 mt-1 font-semibold">Emergency Blood Help</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Real-time statistics counters */}
      <section className="border-y border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <div className="text-center">
              <span className="text-4xl font-black text-orange-600 dark:text-orange-500">2,500+</span>
              <p className="mt-2 text-sm font-extrabold text-slate-700 dark:text-slate-300">🍱 Meals Shared</p>
            </div>
            <div className="text-center">
              <span className="text-4xl font-black text-indigo-600 dark:text-indigo-400">450+</span>
              <p className="mt-2 text-sm font-extrabold text-slate-700 dark:text-slate-300">👕 Clothes Packs</p>
            </div>
            <div className="text-center">
              <span className="text-4xl font-black text-red-600">120+</span>
              <p className="mt-2 text-sm font-extrabold text-slate-700 dark:text-slate-300">🩸 Blood Units</p>
            </div>
            <div className="text-center">
              <span className="text-4xl font-black text-emerald-600">15+</span>
              <p className="mt-2 text-sm font-extrabold text-slate-700 dark:text-slate-300">🏢 NGO Partners</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works with visual cards */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-black text-slate-900 dark:text-white">
          3 Simple Steps for Everyone
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-slate-600 dark:text-slate-300 font-medium">
          No complicated forms. Tap images, choose quantity, and pin your location.
        </p>

        <div className="mt-12 grid gap-8 sm:grid-cols-3">
          <div className="rounded-3xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 text-orange-600 text-3xl dark:bg-orange-950/40">
              1️⃣
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">Tap Image Choice</h3>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              Tap pre-made pictures of meals, clothing packages, or blood group pills.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 text-3xl dark:bg-indigo-950/40">
              2️⃣
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">Tap Pin on Map</h3>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              Click Auto-Detect GPS or tap your building location on the map.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 text-3xl dark:bg-emerald-950/40">
              3️⃣
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">NGO Pick Up</h3>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              Volunteer collectors pick up food/clothes directly and deliver to local shelters.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
