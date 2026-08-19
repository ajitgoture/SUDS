import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Shirt, Search, CheckCircle, Clock, MapPin, Package, Activity } from 'lucide-react';
import LoadingState from '../../../components/Common/LoadingState';
import EmptyState from '../../../components/Common/EmptyState';

export default function ClothesOversightView() {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchDonations = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get('/api/admin/donations/clothes');
      setDonations(data.donations || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch clothes donations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, []);

  const handleVerify = async (id) => {
    try {
      await axios.patch(`/api/admin/verify/clothes/${id}`);
      fetchDonations();
    } catch (err) {
      alert(err.response?.data?.message || 'Verification failed');
    }
  };

  const filteredDonations = donations.filter(d => 
    d.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d._id.includes(searchTerm) ||
    d.donor?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'VERIFICATION_PENDING':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"><Clock className="h-3 w-3"/> Pending</span>;
      case 'VERIFIED':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400"><CheckCircle className="h-3 w-3"/> Verified</span>;
      case 'ASSIGNED':
      case 'IN_PROGRESS':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400"><Activity className="h-3 w-3"/> Active</span>;
      case 'COMPLETED':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"><CheckCircle className="h-3 w-3"/> Completed</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{status?.replace(/_/g, ' ')}</span>;
    }
  };

  if (loading) return <LoadingState message="Loading clothes donations..." />;
  if (error) return <EmptyState icon={Shirt} title="Error" description={error} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Clothes Oversight</h1>
          <p className="text-slate-500 dark:text-slate-400">Monitor and verify clothes donations.</p>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search donations..." 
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
                <th className="px-6 py-4 font-semibold">Details</th>
                <th className="px-6 py-4 font-semibold">Donor</th>
                <th className="px-6 py-4 font-semibold">Location</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredDonations.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-8">
                    <EmptyState icon={Shirt} title="No Donations Found" description="Try adjusting your search." />
                  </td>
                </tr>
              ) : (
                filteredDonations.map(don => (
                  <tr key={don._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
                          <Package className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white capitalize">{don.category} ({don.genderType})</div>
                          <div className="text-xs text-slate-500">{don.quantity} items • {new Date(don.createdAt).toLocaleDateString()}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900 dark:text-white">{don.donor?.name || 'Unknown'}</div>
                      <div className="text-xs text-slate-500">{don.donor?.email}</div>
                    </td>
                    <td className="px-6 py-4 max-w-[200px] truncate text-slate-600 dark:text-slate-400">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{don.address || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(don.status)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {don.status === 'VERIFICATION_PENDING' && (
                        <button 
                          onClick={() => handleVerify(don._id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg text-xs font-bold transition shadow-sm"
                        >
                          <CheckCircle className="h-4 w-4" /> Verify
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
