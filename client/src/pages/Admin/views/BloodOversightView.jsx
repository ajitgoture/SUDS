import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Droplet, Search, CheckCircle, Clock, MapPin, Activity } from 'lucide-react';
import LoadingState from '../../../components/Common/LoadingState';
import EmptyState from '../../../components/Common/EmptyState';

export default function BloodOversightView() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get('/api/admin/requests/blood');
      setRequests(data.requests || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch blood requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleVerify = async (id) => {
    try {
      await axios.patch(`/api/admin/verify/blood/${id}`);
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.message || 'Verification failed');
    }
  };

  const filteredRequests = requests.filter(r => 
    r.bloodGroup?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r._id.includes(searchTerm) ||
    r.hospital?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'DOCUMENT_VERIFICATION':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"><Clock className="h-3 w-3"/> Pending Docs</span>;
      case 'VERIFIED':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400"><CheckCircle className="h-3 w-3"/> Verified</span>;
      case 'DONOR_MATCHING':
      case 'DONOR_RESPONDED':
      case 'HOSPITAL_REVIEW':
      case 'SCREENING_PENDING':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400"><Activity className="h-3 w-3"/> Active</span>;
      case 'REQUEST_COMPLETED':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"><CheckCircle className="h-3 w-3"/> Completed</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{status?.replace(/_/g, ' ')}</span>;
    }
  };

  if (loading) return <LoadingState message="Loading blood requests..." />;
  if (error) return <EmptyState icon={Droplet} title="Error" description={error} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Blood Oversight</h1>
          <p className="text-slate-500 dark:text-slate-400">Monitor and verify blood requests.</p>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search requests..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full sm:w-64 pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-4 font-semibold">Blood Required</th>
                <th className="px-6 py-4 font-semibold">Hospital</th>
                <th className="px-6 py-4 font-semibold">Urgency</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-8">
                    <EmptyState icon={Droplet} title="No Requests Found" description="Try adjusting your search." />
                  </td>
                </tr>
              ) : (
                filteredRequests.map(req => (
                  <tr key={req._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/30 rounded-xl text-red-600 dark:text-red-400 font-bold">
                          {req.bloodGroup}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{req.unitsRequired} Units</div>
                          <div className="text-xs text-slate-500">{new Date(req.createdAt).toLocaleDateString()}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900 dark:text-white">{req.hospital?.name || 'Unknown'}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {req.city || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 rounded-md text-xs font-bold ${
                        req.urgency === 'CRITICAL' ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-400 animate-pulse' :
                        req.urgency === 'HIGH' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-400' :
                        'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-400'
                      }`}>
                        {req.urgency}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(req.status)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {req.status === 'DOCUMENT_VERIFICATION' && (
                        <button 
                          onClick={() => handleVerify(req._id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg text-xs font-bold transition shadow-sm"
                        >
                          <CheckCircle className="h-4 w-4" /> Verify Docs
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
