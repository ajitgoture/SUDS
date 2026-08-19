import React from 'react';

export default function Card({ children, className = '', noPadding = false }) {
  return (
    <div className={`rounded-2xl border border-slate-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${noPadding ? '' : 'p-6'} ${className}`}>
      {children}
    </div>
  );
}
