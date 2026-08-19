import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, Heart, Shirt, Droplet, 
  Activity, ArrowUpRight, ArrowDownRight, Package 
} from 'lucide-react';
import LoadingState from '../../../components/Common/LoadingState';
import EmptyState from '../../../components/Common/EmptyState';

import { 
  Chart as ChartJS, CategoryScale, LinearScale, 
  PointElement, LineElement, BarElement, Title, Tooltip, Legend 
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

export default function AnalyticsView() {
  const [metrics, setMetrics] = useState(null);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const { data } = await axios.get('/api/admin/analytics');
        setMetrics(data.metrics);
        setTrends(data.trends || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) return <LoadingState message="Loading system analytics..." />;
  if (error) return <EmptyState icon={Activity} title="Analytics Error" description={error} />;
  if (!metrics) return null;

  const chartData = {
    labels: trends.map(t => t.month),
    datasets: [
      { label: 'Food', data: trends.map(t => t.food), backgroundColor: '#34d399' }, // Emerald 400
      { label: 'Clothes', data: trends.map(t => t.clothes), backgroundColor: '#60a5fa' }, // Blue 400
      { label: 'Blood', data: trends.map(t => t.blood), backgroundColor: '#f87171' } // Red 400
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { color: '#64748b' } }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
      y: { grid: { color: '#e2e8f0', borderDash: [5, 5] }, ticks: { color: '#94a3b8' } }
    }
  };

  const StatCard = ({ title, value, icon: Icon, colorClass, bgClass }) => (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex items-center gap-4">
      <div className={`p-4 rounded-xl ${bgClass}`}>
        <Icon className={`h-6 w-6 ${colorClass}`} />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <p className="text-2xl font-black text-slate-900 dark:text-white">{value}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-1">System Analytics</h1>
        <p className="text-slate-500 dark:text-slate-400">Overview of SUDS platform usage and donations.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total Users" value={metrics.totalUsers} icon={Users} 
          colorClass="text-indigo-600 dark:text-indigo-400" bgClass="bg-indigo-50 dark:bg-indigo-500/10" 
        />
        <StatCard 
          title="Food Packages" value={metrics.totalFood} icon={Heart} 
          colorClass="text-emerald-600 dark:text-emerald-400" bgClass="bg-emerald-50 dark:bg-emerald-500/10" 
        />
        <StatCard 
          title="Clothes Packages" value={metrics.totalClothes} icon={Shirt} 
          colorClass="text-blue-600 dark:text-blue-400" bgClass="bg-blue-50 dark:bg-blue-500/10" 
        />
        <StatCard 
          title="Blood Requests" value={metrics.totalBlood} icon={Droplet} 
          colorClass="text-red-600 dark:text-red-400" bgClass="bg-red-50 dark:bg-red-500/10" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Donation Trends</h3>
          <div className="h-72">
            {trends.length > 0 ? (
              <Bar data={chartData} options={chartOptions} />
            ) : (
              <EmptyState icon={Activity} title="No Data" description="Not enough trend data to display." />
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Detailed Demographics</h3>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Donors</span>
              <span className="font-bold dark:text-white">{metrics.totalDonors}</span>
            </div>
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Receivers</span>
              <span className="font-bold dark:text-white">{metrics.totalReceivers}</span>
            </div>
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400 font-medium">NGOs</span>
              <span className="font-bold dark:text-white">{metrics.totalNGOs}</span>
            </div>
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Hospitals</span>
              <span className="font-bold dark:text-white">{metrics.totalHospitals}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 dark:text-slate-400 font-medium">Blood Banks</span>
              <span className="font-bold dark:text-white">{metrics.totalBloodBanks}</span>
            </div>
          </div>
          
          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800">
            <a 
              href="/api/admin/export"
              target="_blank"
              rel="noopener noreferrer" 
              className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition"
            >
              <Package className="h-4 w-4" />
              Export Full Report (CSV)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
