import React from 'react';
import { Loader2 } from 'lucide-react';

const Button = ({
  children,
  type = 'button',
  variant = 'primary',
  className = '',
  loading = false,
  disabled = false,
  onClick,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold shadow transition-all focus:outline-none focus:ring-2 focus:ring-offset-2';
  
  const variants = {
    primary: 'bg-orange-600 text-white hover:bg-orange-700 hover:shadow-lg focus:ring-orange-500 disabled:bg-orange-600/50',
    secondary: 'bg-slate-800 text-white hover:bg-slate-900 focus:ring-slate-500 disabled:bg-slate-800/50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 disabled:bg-red-600/50',
    outline: 'border-2 border-slate-200 bg-transparent text-slate-700 hover:border-slate-300 hover:bg-slate-50 focus:ring-slate-200 disabled:border-slate-200/50 disabled:text-slate-400 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800'
  };

  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      className={`${baseStyles} ${variants[variant]} ${isDisabled ? 'opacity-70 cursor-not-allowed' : ''} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {!loading ? children : <span className="ml-2">Please wait...</span>}
    </button>
  );
};

export default Button;
