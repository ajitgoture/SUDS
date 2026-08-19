import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { SocketContext } from '../../context/SocketContext';
import { AppContext } from '../../context/AppContext';
import { Activity, Clock, CheckCircle, ShieldAlert, Droplet, UserCheck, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export default function BloodRequestTracker() {
  const { token, user } = useContext(AppContext);
  const { socket } = useContext(SocketContext);
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [responses, setResponses] = useState([]);
  
  const [scheduleDates, setScheduleDates] = useState({});
  const [rejectReasons, setRejectReasons] = useState({});

  const fetchRequests = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/blood/requests`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setRequests(data.requests);
      }
    } catch (err) {
      console.error('Error fetching requests', err);
      addAlert('Failed to fetch requests', 'error');
    }
  };

  const fetchResponses = async (reqId) => {
    try {
      const { data } = await axios.get(`${API_URL}/blood/requests/${reqId}/responses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setResponses(data.responses);
      }
    } catch (err) {
      console.error('Error fetching responses', err);
      addAlert('Failed to fetch responses', 'error');
    }
  };

  useEffect(() => {
    if (token) fetchRequests();
    
    if (socket) {
      socket.on('blood_request_updated', fetchRequests);
      socket.on('blood_donor_response_created', () => {
        if (selectedRequest) fetchResponses(selectedRequest._id);
      });
      return () => {
        socket.off('blood_request_updated');
        socket.off('blood_donor_response_created');
      };
    }
  }, [token, socket, selectedRequest]);

  const selectRequest = (req) => {
    setSelectedRequest(req);
    fetchResponses(req._id);
  };

  const handleReview = async (responseId, action) => {
    const reason = rejectReasons[responseId];
    if (action === 'REJECT' && !reason) {
      alert('Please provide a rejection reason.');
      return;
    }
    try {
      await axios.patch(`${API_URL}/blood/responses/${responseId}/review`, {
        action,
        reason: reason || ''
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRejectReasons(prev => ({...prev, [responseId]: ''}));
      fetchResponses(selectedRequest._id);
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating response');
    }
  };

  const handleSchedule = async (responseId) => {
    const date = scheduleDates[responseId];
    if (!date) {
      alert('Please select a date and time.');
      return;
    }
    try {
      await axios.patch(`${API_URL}/blood/responses/${responseId}/schedule`, {
        appointmentDate: date
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setScheduleDates(prev => ({...prev, [responseId]: ''}));
      fetchResponses(selectedRequest._id);
    } catch (err) {
      alert(err.response?.data?.message || 'Error scheduling donation');
    }
  };

  const handleCollect = async (responseId) => {
    if (!window.confirm('Are you sure the donation has been successfully collected?')) return;
    try {
      await axios.patch(`${API_URL}/blood/responses/${responseId}/collect`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchResponses(selectedRequest._id);
      fetchRequests(); // Refresh request fulfillment counts
    } catch (err) {
      alert(err.response?.data?.message || 'Error marking as collected');
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 flex flex-col md:flex-row gap-6">
      
      {/* REQUESTS LIST (LEFT) */}
      <div className="md:w-1/3 space-y-4">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Activity className="text-red-500" /> My Blood Requests
        </h1>
        <div className="flex flex-col gap-3">
          {requests.map(req => {
            const isSelected = selectedRequest?._id === req._id;
            const remaining = req.unitsRequired - req.reservedUnits - req.fulfilledUnits;
            return (
              <div 
                key={req._id}
                onClick={() => selectRequest(req)}
                className={`p-4 rounded-xl shadow cursor-pointer transition ${isSelected ? 'bg-red-50 border border-red-500' : 'bg-white hover:bg-gray-50 border border-transparent'}`}
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-lg text-gray-800">{req.bloodGroup}</span>
                  <span className="px-2 py-1 bg-gray-100 text-xs font-medium rounded uppercase">{req.status.replace(/_/g, ' ')}</span>
                </div>
                <div className="text-sm text-gray-600 mb-2">
                  Patient: <span className="font-medium text-gray-900">{req.patientName}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 mb-1">
                  <div className="bg-red-500 h-2 rounded-full" style={{ width: `${Math.min(100, ((req.reservedUnits + req.fulfilledUnits) / req.unitsRequired) * 100)}%` }}></div>
                </div>
                <div className="flex justify-between text-xs text-gray-500 font-medium">
                  <span>Fulfilled/Reserved: {req.reservedUnits + req.fulfilledUnits}</span>
                  <span>Needed: {remaining}</span>
                </div>
              </div>
            )
          })}
          {requests.length === 0 && (
            <div className="p-8 text-center text-gray-500 bg-white rounded-xl shadow">
              <p>No active requests found.</p>
            </div>
          )}
        </div>
      </div>

      {/* TRACKER & REVIEW (RIGHT) */}
      <div className="md:w-2/3">
        {selectedRequest ? (
          <div className="bg-white rounded-xl shadow overflow-hidden">
            <div className="p-6 border-b border-gray-100 bg-gray-50">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2 mb-4">
                <Droplet className="text-red-500 w-6 h-6" /> 
                {selectedRequest.bloodGroup} Blood Required for {selectedRequest.patientName}
              </h2>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div className="bg-white p-3 rounded-lg border shadow-sm">
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wide">Required</p>
                  <p className="text-2xl font-black text-gray-800">{selectedRequest.unitsRequired}</p>
                </div>
                <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-100 shadow-sm">
                  <p className="text-xs text-yellow-600 font-bold uppercase tracking-wide">Blood Bank</p>
                  <p className="text-2xl font-black text-yellow-700">{selectedRequest.reservedUnits}</p>
                </div>
                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 shadow-sm">
                  <p className="text-xs text-blue-600 font-bold uppercase tracking-wide">Fulfilled</p>
                  <p className="text-2xl font-black text-blue-700">{selectedRequest.fulfilledUnits}</p>
                </div>
                <div className="bg-red-50 p-3 rounded-lg border border-red-100 shadow-sm">
                  <p className="text-xs text-red-600 font-bold uppercase tracking-wide">Remaining Gap</p>
                  <p className="text-2xl font-black text-red-700">{selectedRequest.unitsRequired - selectedRequest.reservedUnits - selectedRequest.fulfilledUnits}</p>
                </div>
              </div>
            </div>

            {/* DONOR RESPONSES SECTION */}
            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-gray-500" />
                Potential Donor Matches
              </h3>
              
              <div className="space-y-4">
                {responses.map(res => (
                  <div key={res._id} className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="font-bold text-gray-900 text-lg">Potential Match</p>
                        <p className="text-sm text-gray-500">Response time: {new Date(res.createdAt).toLocaleString()}</p>
                        <span className={`inline-block mt-2 px-2 py-1 text-xs font-bold rounded uppercase
                          ${res.hospitalReviewStatus === 'PENDING' ? 'bg-yellow-100 text-yellow-800' : ''}
                          ${res.hospitalReviewStatus === 'ACCEPTED' ? 'bg-green-100 text-green-800' : ''}
                          ${res.hospitalReviewStatus === 'REJECTED' ? 'bg-red-100 text-red-800' : ''}
                        `}>
                          {res.hospitalReviewStatus}
                        </span>
                        
                        {/* Only show sensitive info if ACCEPTED */}
                        {res.hospitalReviewStatus === 'ACCEPTED' && res.donor && (
                            <div className="mt-4 p-4 bg-blue-50/50 border border-blue-100 dark:bg-blue-900/10 dark:border-blue-900/30 rounded-2xl">
                              <p className="font-bold text-blue-900 dark:text-blue-300 mb-3 text-sm">Authorized Contact Exchange Unlocked</p>
                              <div className="flex flex-wrap gap-2">
                                {res.donor.phone && (
                                  <a href={`tel:${res.donor.phone}`} className="inline-flex items-center justify-center px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                                    Call
                                  </a>
                                )}
                                {res.donor.email && (
                                  <a href={`mailto:${res.donor.email}`} className="inline-flex items-center justify-center px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                                    Email
                                  </a>
                                )}
                                <button 
                                  onClick={() => navigate('/chat')} 
                                  className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold shadow-sm hover:bg-blue-700 transition"
                                >
                                  Message
                                </button>
                              </div>
                            </div>
                        )}
                      </div>

                      <div className="text-right">
                        <div className="font-bold text-red-600 text-xl">{res.donor?.donorProfile?.bloodGroup || selectedRequest.bloodGroup}</div>
                        <div className="text-sm text-gray-500 font-medium">{res.availability}</div>
                      </div>
                    </div>

                    {/* HOSPITAL ACTIONS */}
                    {res.hospitalReviewStatus === 'PENDING' && (user.role === 'admin' || user.role === 'hospital') && (
                      <div className="pt-4 border-t flex flex-col sm:flex-row gap-3">
                        <button 
                          onClick={() => handleReview(res._id, 'ACCEPT')}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 flex-1"
                        >
                          Accept Donor & Unlock Contact
                        </button>
                        <div className="flex-1 flex gap-2">
                          <input 
                            type="text" 
                            placeholder="Reason for rejection" 
                            className="w-full border rounded-lg px-3 py-2 text-sm"
                            value={rejectReasons[res._id] || ''}
                            onChange={e => setRejectReasons(prev => ({...prev, [res._id]: e.target.value}))}
                          />
                          <button 
                            onClick={() => handleReview(res._id, 'REJECT')}
                            className="px-4 py-2 bg-red-100 text-red-700 rounded-lg font-medium hover:bg-red-200"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    )}

                    {/* SCHEDULING & COLLECTION */}
                    {res.hospitalReviewStatus === 'ACCEPTED' && res.status !== 'DONATION_COLLECTED' && (user.role === 'admin' || user.role === 'hospital') && (
                      <div className="pt-4 border-t mt-4">
                        {res.status === 'SCREENING_PENDING' ? (
                          <div className="flex flex-col sm:flex-row gap-3 items-end">
                            <div className="flex-1 w-full">
                              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Schedule Donation Appointment</label>
                              <input 
                                type="datetime-local" 
                                className="w-full border rounded-lg px-3 py-2 text-sm"
                                value={scheduleDates[res._id] || ''}
                                onChange={e => setScheduleDates(prev => ({...prev, [res._id]: e.target.value}))}
                              />
                            </div>
                            <button 
                              onClick={() => handleSchedule(res._id)}
                              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 w-full sm:w-auto"
                            >
                              Schedule
                            </button>
                          </div>
                        ) : res.status === 'DONATION_SCHEDULED' ? (
                          <div className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border">
                            <div>
                              <p className="text-xs font-bold text-gray-500 uppercase">Appointment Scheduled</p>
                              <p className="font-medium flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-blue-500" />
                                {new Date(res.appointmentDate).toLocaleString()}
                              </p>
                            </div>
                            <button 
                              onClick={() => handleCollect(res._id)}
                              className="px-4 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700"
                            >
                              Mark Collected
                            </button>
                          </div>
                        ) : null}
                      </div>
                    )}

                    {/* COMPLETED STATE */}
                    {res.status === 'DONATION_COLLECTED' && (
                      <div className="pt-4 border-t mt-4">
                        <div className="flex items-center gap-2 text-green-700 bg-green-50 p-3 rounded-lg border border-green-200">
                          <CheckCircle className="w-5 h-5" />
                          <span className="font-bold">Donation Successfully Collected!</span>
                        </div>
                      </div>
                    )}

                  </div>
                ))}
                {responses.length === 0 && (
                  <div className="p-8 text-center text-gray-500 bg-gray-50 rounded-lg border border-dashed">
                    <p>No potential donors have responded yet.</p>
                    <p className="text-sm mt-1">Donors in your area have been notified and we are awaiting their response.</p>
                  </div>
                )}
              </div>
            </div>

          </div>
        ) : (
          <div className="bg-white rounded-xl shadow p-12 text-center text-gray-400">
            <ShieldAlert className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-medium text-gray-500">Select a blood request from the list to view its progress, manage donor responses, and schedule collections.</p>
          </div>
        )}
      </div>

    </div>
  );
}
