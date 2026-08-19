import React, { useContext, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import axios from 'axios';
import { AppContext } from '../../context/AppContext';

export default function Login() {
  const { loginUser, addAlert } = useContext(AppContext);
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      return addAlert('Please fill all fields', 'warning');
    }
    setLoading(true);
    const res = await loginUser(email, password);
    setLoading(false);
    if (res.success) {
      if (res.user?.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/dashboard');
      }
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await axios.post('/api/auth/forgot-password', { email });
      addAlert(res.data.message, 'success');
      setShowForgot(false);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      addAlert(err.response?.data?.message || 'Error creating reset token', 'error');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-slate-50/60 dark:bg-slate-950 px-4 py-12 transition-colors">
      <div className="w-full max-w-md space-y-6">

        {/* Brand Badge & Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-100 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 text-xs font-bold">
            <Sparkles className="h-3.5 w-3.5" />
            Smart Unified Donation System
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {showForgot ? 'Reset Your Password' : 'Welcome Back'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {showForgot
              ? 'Enter your email address to generate a recovery link'
              : 'Sign in to access your donation tracking & requests dashboard'}
          </p>
        </div>

        {/* Auth Card Container */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 shadow-xl shadow-slate-200/50 dark:shadow-none space-y-6">

          {showForgot ? (
            <form className="space-y-5" onSubmit={handleForgotPassword}>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@organization.org"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 py-3.5 px-6 text-sm font-bold text-white shadow-lg shadow-orange-500/25 hover:from-orange-700 hover:to-amber-700 hover:shadow-xl transition-all duration-200"
              >
                {loading ? 'Sending Request...' : 'Send Recovery Link'}
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowForgot(false)}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 pt-2"
              >
                ← Back to Sign In
              </button>
            </form>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgot(true)}
                    className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 pl-10 pr-10 py-3 text-sm text-slate-900 dark:text-white outline-none focus:border-orange-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-orange-500/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 py-3.5 px-6 text-sm font-bold text-white shadow-lg shadow-orange-500/25 hover:from-orange-700 hover:to-amber-700 hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
              >
                {loading ? 'Authenticating...' : 'Sign In to Dashboard'}
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="relative flex items-center justify-center py-2">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200 dark:border-slate-800"></div></div>
                <div className="relative bg-white dark:bg-slate-900 px-4 text-xs font-semibold text-slate-400">OR</div>
              </div>

              <a
                href={`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/auth/google`}
                className="w-full flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 py-3.5 px-6 text-sm font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition shadow-sm"
              >
                <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="h-5 w-5" />
                Sign in with Google
              </a>

              <div className="pt-2 text-center text-xs text-slate-500 dark:text-slate-400">
                Don't have an account yet?{' '}
                <Link to="/register" className="text-orange-600 dark:text-orange-400 font-bold hover:underline">
                  Create an Account
                </Link>
              </div>

            </form>
          )}

        </div>

        {/* Security badge footer */}
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 dark:text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>256-bit Encrypted SSL Security & Audit Verification</span>
        </div>

      </div>
    </div>
  );
}
