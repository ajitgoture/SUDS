import React from 'react';

const getStatusConfig = (status, entityType) => {
  // Common mappings
  if (status === 'VERIFICATION_PENDING') return { label: 'Verification Pending', color: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800' };
  if (status === 'VERIFIED') return { label: 'Verified', color: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800' };
  if (status === 'REJECTED') return { label: 'Rejected', color: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800' };
  
  if (entityType === 'BloodRequest') {
    if (status === 'DONOR_MATCHING') return { label: 'Finding Potential Donors', color: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800' };
    if (status === 'FULFILLED_PARTIAL') return { label: 'Partially Fulfilled', color: 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800' };
    if (status === 'REQUEST_COMPLETED') return { label: 'Completed', color: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800' };
  }

  // Logistics / General
  if (status === 'MATCHING') return { label: 'Matching NGO/Receiver', color: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800' };
  if (status === 'ASSIGNED') return { label: 'Assigned for Pickup', color: 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-800' };
  if (status === 'ACCEPTED') return { label: 'Accepted by NGO', color: 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400 dark:border-teal-800' };
  if (status === 'DONATION_COLLECTED') return { label: 'Donation Collected', color: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800' };
  if (status === 'AVAILABLE') return { label: 'Available', color: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800' };
  if (status === 'USED') return { label: 'Used', color: 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700' };

  // Phase 14 Direct Match statuses
  if (status === 'PROPOSED') return { label: 'Waiting for Receiver Response', color: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800' };
  
  // Default fallback
  return { label: status, color: 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700' };
};

export default function StatusBadge({ status, entityType, className = '' }) {
  const config = getStatusConfig(status, entityType);
  
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${config.color} ${className}`}>
      {config.label}
    </span>
  );
}
