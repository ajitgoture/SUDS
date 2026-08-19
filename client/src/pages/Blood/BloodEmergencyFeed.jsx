import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { SocketContext } from '../../context/SocketContext';
import { AppContext } from '../../context/AppContext';
import { AlertTriangle, Droplet, Clock, CheckCircle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function BloodEmergencyFeed() {
  const { token, user } = useContext(AppContext);
  const { socket } = useContext(SocketContext);
  const [requests, setRequests] = useState([]);
  const [responses, setResponses] = useState({}); // to track responded ones


  const fetchFeed = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/blood/emergency-feed`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setRequests(data.requests);
      }
    } catch (err) {
      console.error('Error fetching emergency feed', err);
      addAlert('Failed to fetch emergency feed', 'error');
    }
  };

  useEffect(() => {
    if (token) {
      fetchFeed();
    }
    
    if (socket) {
      socket.on('blood_request_updated', fetchFeed);
      return () => {
        socket.off('blood_request_updated', fetchFeed);
      };
    }
  }, [token, socket]);

  const handleRespond = async (id) => {
    if(!window.confirm('Are you available to donate and proceed to screening?')) return;
    try {
      const dynamicIdempotencyKey = uuidv4();
      const { data } = await axios.post(`${API_URL}/blood/requests/${id}/respond`, {
        availability: 'AVAILABLE',
        idempotencyKey: dynamicIdempotencyKey
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setResponses(prev => ({...prev, [id]: true}));
      alert('Response submitted. Waiting for Hospital Review.');
      fetchFeed();
    } catch (err) {
      alert(err.response?.data?.message || 'Error responding to request');
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <div className="flex items-center gap-3 border-b pb-4 border-red-200">
        <AlertTriangle className="text-red-500 w-8 h-8" />
        <h1 className="text-2xl font-bold text-gray-800">Blood Emergency Feed</h1>
      </div>

      <div className="grid gap-4">
        {requests.map(req => {
          const remaining = req.unitsRequired - req.reservedUnits - req.fulfilledUnits;
          const isEmergency = req.emergencyLevel === 'emergency';
          const hasResponded = responses[req._id];

          return (
            <div key={req._id} className={`p-5 rounded-xl border-l-4 shadow bg-white ${isEmergency ? 'border-red-600' : 'border-yellow-500'}`}>
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2">
                  <Droplet className="text-red-500 w-6 h-6" />
                  <span className="text-xl font-bold text-gray-800">{req.bloodGroup} Needed</span>
                </div>
                {isEmergency && (
                  <span className="bg-red-100 text-red-800 text-xs font-bold px-2 py-1 rounded animate-pulse">EMERGENCY</span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                <div>
                  <p className="text-gray-500 font-medium">Units Required</p>
                  <p className="font-bold text-lg">{remaining} Units</p>
                </div>
                <div>
                  <p className="text-gray-500 font-medium">Time Required</p>
                  <p className="font-bold flex items-center gap-1">
                    <Clock className="w-4 h-4 text-gray-400" />
                    {new Date(req.requiredTime).toLocaleDateString()}
                  </p>
                </div>
              </div>
              
              <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-600 mb-4 flex gap-2">
                <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0" />
                <p><strong>Potential Match — Requires Hospital/Blood Bank Screening.</strong> Exact coordinates and details are hidden for privacy until hospital authorization.</p>
              </div>

              <button
                onClick={() => handleRespond(req._id)}
                disabled={hasResponded}
                className={`w-full py-3 rounded-lg font-bold transition-colors ${
                  hasResponded 
                  ? 'bg-green-100 text-green-800 cursor-not-allowed' 
                  : 'bg-red-600 hover:bg-red-700 text-white'
                }`}
              >
                {hasResponded ? 'Donor Response Received - Waiting for Review' : 'Respond & Commit'}
              </button>
            </div>
          );
        })}

        {requests.length === 0 && (
          <div className="text-center py-10 text-gray-500">
            <Droplet className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p>No active emergencies nearby.</p>
          </div>
        )}
      </div>
    </div>
  );
}
