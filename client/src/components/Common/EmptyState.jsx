import React from 'react';
import { PackageOpen } from 'lucide-react';

export default function EmptyState({ 
  icon: Icon = PackageOpen, 
  title = "No data available", 
  description = "There is currently no data to display here.",
  action = null
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white dark:bg-slate-900 shadow-sm mb-4 text-slate-400">
        <Icon className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 mb-6 max-w-sm">{description}</p>
      {action && (
        <div>{action}</div>
      )}
    </div>
  );
}
