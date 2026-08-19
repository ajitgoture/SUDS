import React, { useContext, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Sun, Moon, Globe, LogOut, Menu, User, Shield, Volume2, VolumeX, Heart } from 'lucide-react';
import { AppContext } from '../../context/AppContext';
import { SocketContext } from '../../context/SocketContext';
import NotificationCenter from '../Notifications/NotificationCenter';
import { speakText, stopSpeech } from '../../utils/speech';

export default function Navbar({ onMenuToggle }) {
  const { t, i18n } = useTranslation();
  const { user, logoutUser, darkMode, setDarkMode, token } = useContext(AppContext);
  const { connectionStatus } = useContext(SocketContext) || { connectionStatus: 'offline' };
  const navigate = useNavigate();
  const location = useLocation();
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const handleVoiceGuide = () => {
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
      return;
    }

    setSpeaking(true);
    const pageText = document.querySelector('h1')?.innerText || document.querySelector('h2')?.innerText || 'Welcome to SUDS Smart Unified Donation Platform.';
    speakText(`Voice Assistant Active. ${pageText}. Tap any button or image to hear instructions.`, i18n.language);
    
    setTimeout(() => {
      setSpeaking(false);
    }, 6000);
  };

  const handleLangChange = (lng) => {
    i18n.changeLanguage(lng);
    setShowLangDropdown(false);
    speakText(`Language changed.`, lng);
  };

  const languages = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिन्दी' },
    { code: 'kn', label: 'ಕನ್ನಡ' },
    { code: 'mr', label: 'मराठी' }
  ];

  const getStatusIndicator = () => {
    if (!user) return null;
    if (connectionStatus === 'online') return <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>Live</span>;
    if (connectionStatus === 'reconnecting') return <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full"><span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>Reconnecting</span>;
    return <span className="flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full"><span className="h-1.5 w-1.5 rounded-full bg-rose-500"></span>Offline</span>;
  };

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          
          <div className="flex items-center gap-4">
            {token && (
              <button
                onClick={onMenuToggle}
                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 lg:hidden"
              >
                <Menu className="h-6 w-6" />
              </button>
            )}
            
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-rose-600 text-white shadow-lg shadow-orange-500/20">
                <Heart className="h-6 w-6 fill-current" />
              </div>
              <div className="hidden sm:block">
                <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                  SUDS<span className="text-orange-600">.</span>
                </span>
              </div>
            </Link>

            <div className="ml-2 hidden sm:block">
              {getStatusIndicator()}
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            <div className="sm:hidden block">
              {getStatusIndicator()}
            </div>

            <div className="relative">
              <button
                onClick={() => setShowLangDropdown(!showLangDropdown)}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Globe className="h-4.5 w-4.5" />
                <span className="hidden sm:inline">
                  {languages.find(l => l.code === i18n.language)?.label || 'Language'}
                </span>
              </button>
              
              {showLangDropdown && (
                <div className="absolute right-0 mt-2 w-40 rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                  {languages.map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => handleLangChange(lang.code)}
                      className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                        i18n.language === lang.code
                          ? 'bg-orange-50 text-orange-600 font-semibold dark:bg-orange-950/30 dark:text-orange-400'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleVoiceGuide}
              title="Voice Assistant (Read Aloud)"
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all shadow-md ${
                speaking
                  ? 'bg-rose-600 text-white animate-bounce shadow-rose-500/30'
                  : 'bg-gradient-to-r from-amber-500 to-orange-600 text-white hover:from-amber-600 hover:to-orange-700 shadow-orange-500/20'
              }`}
            >
              {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span className="hidden sm:inline">{speaking ? 'Stop Voice' : '🔊 Listen'}</span>
            </button>

            <button
              onClick={() => setDarkMode(!darkMode)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {token && (
              <NotificationCenter />
            )}

            {token ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <User className="h-4 w-4" />
                  <span className="hidden md:inline">{user?.name}</span>
                </Link>
                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-orange-700"
                  >
                    <Shield className="h-4 w-4" />
                    <span className="hidden md:inline">Admin</span>
                  </Link>
                )}
                <button
                  onClick={() => {
                    logoutUser();
                    navigate('/login');
                  }}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-red-600 dark:text-slate-400 dark:hover:bg-slate-800"
                  title="Logout"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t('sign_in')}
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-orange-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-orange-700 shadow-md shadow-orange-500/10"
                >
                  {t('sign_up')}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
