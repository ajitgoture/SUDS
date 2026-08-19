import React, { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { AppContext } from '../../context/AppContext';

export default function VerifyEmail() {
  const { verificationToken } = useParams();
  const [status, setStatus] = useState('verifying'); // verifying, success, error
  const [message, setMessage] = useState('');
  const { addAlert } = useContext(AppContext);

  useEffect(() => {
    const verify = async () => {
      try {
        const res = await axios.get(`/api/auth/verify-email/${verificationToken}`);
        setStatus('success');
        setMessage(res.data.message);
        addAlert('Email successfully verified!', 'success');
      } catch (err) {
        setStatus('error');
        setMessage(err.response?.data?.message || 'Verification failed');
      }
    };
    verify();
  }, [verificationToken, addAlert]);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-slate-50/60 dark:bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 shadow-xl text-center space-y-6">
        {status === 'verifying' && (
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-12 w-12 text-orange-500 animate-spin" />
            <h2 className="text-xl font-bold">Verifying your email...</h2>
          </div>
        )}
        
        {status === 'success' && (
          <div className="flex flex-col items-center gap-4">
            <CheckCircle2 className="h-16 w-16 text-emerald-500" />
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Verified!</h2>
            <p className="text-slate-500 dark:text-slate-400">{message}</p>
            <Link to="/login" className="w-full rounded-2xl bg-orange-600 py-3.5 px-6 font-bold text-white hover:bg-orange-700 transition">
              Continue to Login
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center gap-4">
            <XCircle className="h-16 w-16 text-red-500" />
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Verification Failed</h2>
            <p className="text-slate-500 dark:text-slate-400">{message}</p>
            <Link to="/register" className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 py-3.5 px-6 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition">
              Return to Registration
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
