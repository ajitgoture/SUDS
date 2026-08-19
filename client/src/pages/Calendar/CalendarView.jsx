import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar as CalendarIcon, Clock, Tag, Save, Plus } from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import axios from 'axios';

export default function CalendarView() {
  const { addAlert } = useContext(AppContext);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form States
  const [category, setCategory] = useState('food');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');

  const fetchSchedules = async () => {
    try {
      const res = await axios.get('/api/schedules');
      setSchedules(res.data.schedules);
      setLoading(false);
    } catch (err) {
      console.error(err);
      addAlert('Failed to load schedule calendar', 'error');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedules();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!date || !time) {
      return addAlert('Please choose date and time', 'warning');
    }

    try {
      const payload = {
        category,
        date: new Date(date),
        time,
        notes
      };

      await axios.post('/api/schedules', payload);
      addAlert('New schedule appointment saved!', 'success');
      setDate('');
      setTime('');
      setNotes('');
      fetchSchedules();
    } catch (err) {
      addAlert('Failed to save schedule', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Schedules & Calendar</h1>
        <p className="text-sm text-slate-500 font-medium">Keep track of pickup schedules and blood donation appointments.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left Side: Create Schedule Form */}
        <div className="rounded-2xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800 space-y-4">
          <h3 className="text-lg font-bold flex items-center gap-1.5 text-orange-600">
            <Plus className="h-5 w-5" /> Schedule New Event
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Pipeline Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <option value="food">Surplus Food Pickup</option>
                <option value="clothes">Clothes Collection Package</option>
                <option value="blood">Blood Donation Appointment</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Appointment Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-800 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Appointment Time</label>
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-800 dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-slate-500">Notes / Reminders</label>
              <textarea
                rows="3"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Details of the schedule..."
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm outline-none dark:border-slate-800 dark:bg-slate-900"
              />
            </div>

            <button
              type="submit"
              className="flex w-full justify-center items-center gap-1.5 rounded-xl bg-orange-600 py-3 text-sm font-semibold text-white hover:bg-orange-700 shadow-lg shadow-orange-500/20"
            >
              <Save className="h-4 w-4" /> Book Schedule
            </button>
          </form>
        </div>

        {/* Right Side: Schedules list */}
        <div className="rounded-2xl bg-white p-6 shadow-xl border border-slate-100 dark:bg-slate-950 dark:border-slate-800 lg:col-span-2 space-y-4">
          <h3 className="text-lg font-bold">Upcoming Operations</h3>

          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-orange-500 border-t-transparent"></div>
            </div>
          ) : schedules.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No upcoming appointments booked.</p>
          ) : (
            <div className="space-y-3">
              {schedules.map(sch => (
                <div key={sch._id} className="flex justify-between items-center rounded-xl bg-slate-50 p-4 border border-slate-150 dark:bg-slate-900/40 dark:border-slate-800">
                  <div className="space-y-1">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      sch.category === 'blood' ? 'bg-red-50 text-red-600 dark:bg-red-950/20' : 'bg-orange-50 text-orange-600 dark:bg-orange-950/20'
                    }`}>
                      <Tag className="h-3 w-3" /> {sch.category}
                    </span>
                    <p className="text-sm font-semibold">{sch.notes || 'Redistribution Event'}</p>
                    <div className="flex gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1"><CalendarIcon className="h-3.5 w-3.5" /> {new Date(sch.date).toLocaleDateString()}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {sch.time}</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-green-600 capitalize">{sch.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
