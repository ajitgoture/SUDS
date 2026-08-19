import React, { useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { AppContext } from '../../context/AppContext';
import { CheckCircle, XCircle, Navigation, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NGOOperationsPanel({ assignments, onRefresh }) {
  const { addAlert } = React.useContext(AppContext);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [schedulingId, setSchedulingId] = useState(null);
  const [scheduleData, setScheduleData] = useState({ date: '', startTime: '', endTime: '' });

  const handleRespond = async (matchId, response, reason = '') => {
    try {
      await axios.post('/api/ngo/assignments/respond', { matchId, response, reason });
      addAlert(`Assignment ${response.toLowerCase()}ed successfully`, 'success');
      setRejectingId(null);
      setRejectionReason('');
      onRefresh();
    } catch (err) {
      addAlert(err.response?.data?.message || 'Failed to respond', 'error');
    }
  };

  const handleSchedule = async (match) => {
    try {
      await axios.post('/api/schedules', {
        category: match.donationType === 'FOOD' ? 'FOOD_PICKUP' : 'CLOTHES_PICKUP',
        date: scheduleData.date,
        startTime: scheduleData.startTime,
        endTime: scheduleData.endTime,
        relatedEntity: match.donationId,
        entityType: match.donationType === 'FOOD' ? 'FoodDonation' : 'ClothesDonation'
      });
      // also transition status
      await axios.patch(`/api/donations/${match.donationType.toLowerCase()}/${match.donationId}/status`, { status: 'pickup_pending' });
      addAlert('Pickup scheduled', 'success');
      setSchedulingId(null);
      onRefresh();
    } catch (err) {
      addAlert('Failed to schedule', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="font-extrabold text-xl mb-4">NGO Assignments & Operations</h3>
      
      {assignments.length === 0 ? (
        <p className="text-sm text-slate-500 py-4">No active assignments</p>
      ) : (
        assignments.map(match => (
          <div key={match._id} className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm dark:border-emerald-900/40 dark:bg-slate-900">
            <div className="flex justify-between items-start flex-wrap gap-4">
              <div>
                <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-lg ${match.status === 'ASSIGNED' ? 'bg-orange-100 text-orange-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {match.status}
                </span>
                <h4 className="font-black text-lg mt-2">
                  {match.donationType === 'FOOD' ? '🍱 Food Pickup' : '👕 Clothes Pickup'}
                </h4>
                <p className="text-xs text-slate-500 mt-1">From: {match.donationDetails?.donor?.name || 'Anonymous Donor'}</p>
                <p className="text-xs text-slate-500">Distance: {match.distanceKm?.toFixed(1) || '? '} km away</p>
              </div>

              {/* Action Buttons based on Status */}
              <div className="flex flex-col gap-2">
                
                {match.status === 'ASSIGNED' && (
                  <div className="flex gap-2">
                    <button onClick={() => handleRespond(match._id, 'ACCEPT')} className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white hover:bg-emerald-700 shadow-md flex items-center gap-1">
                      <CheckCircle className="h-3.5 w-3.5" /> Accept
                    </button>
                    <button onClick={() => setRejectingId(match._id)} className="rounded-xl bg-rose-100 px-4 py-2 text-xs font-black text-rose-700 hover:bg-rose-200 shadow-sm flex items-center gap-1">
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                )}

                {match.status === 'ACCEPTED' && (
                  <button onClick={() => setSchedulingId(match._id)} className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700 shadow-md flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Schedule Pickup
                  </button>
                )}

              </div>
            </div>

            {/* Rejecting inline form */}
            {rejectingId === match._id && (
              <div className="mt-4 p-3 bg-rose-50 rounded-xl border border-rose-100 dark:bg-rose-950/20">
                <p className="text-xs font-bold text-rose-800 mb-2">Reason for rejection:</p>
                <input 
                  type="text" 
                  value={rejectionReason} 
                  onChange={(e) => setRejectionReason(e.target.value)} 
                  placeholder="e.g., Too far, fully booked..."
                  className="w-full text-sm p-2 rounded border mb-2"
                />
                <div className="flex gap-2">
                  <button onClick={() => handleRespond(match._id, 'REJECT', rejectionReason)} className="text-xs bg-rose-600 text-white px-3 py-1.5 rounded font-bold hover:bg-rose-700">Confirm Reject</button>
                  <button onClick={() => setRejectingId(null)} className="text-xs bg-white text-slate-700 px-3 py-1.5 rounded font-bold border hover:bg-slate-50">Cancel</button>
                </div>
              </div>
            )}

            {/* Scheduling inline form */}
            {schedulingId === match._id && (
              <div className="mt-4 p-3 bg-indigo-50 rounded-xl border border-indigo-100 dark:bg-indigo-950/20">
                <p className="text-xs font-bold text-indigo-800 mb-2">Schedule Pickup Time:</p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <input type="date" value={scheduleData.date} onChange={e => setScheduleData({...scheduleData, date: e.target.value})} className="text-sm p-2 rounded border" />
                  <input type="time" value={scheduleData.startTime} onChange={e => setScheduleData({...scheduleData, startTime: e.target.value})} className="text-sm p-2 rounded border" />
                  <input type="time" value={scheduleData.endTime} onChange={e => setScheduleData({...scheduleData, endTime: e.target.value})} className="text-sm p-2 rounded border" />
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleSchedule(match)} className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded font-bold hover:bg-indigo-700">Confirm Schedule</button>
                  <button onClick={() => setSchedulingId(null)} className="text-xs bg-white text-slate-700 px-3 py-1.5 rounded font-bold border hover:bg-slate-50">Cancel</button>
                </div>
              </div>
            )}

          </div>
        ))
      )}
    </div>
  );
}
