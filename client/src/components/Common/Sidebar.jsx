import React, { useContext, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, MessageSquare, User, Calendar, Map, ClipboardList, Gift, HeartHandshake, ShieldAlert, Activity } from 'lucide-react';
import { AppContext } from '../../context/AppContext';

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useContext(AppContext);

  const getLinksByRole = () => {
    const commonLinks = [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/find-nearby', label: 'Find Nearby', icon: Map },
      { to: '/chat', label: 'Messages', icon: MessageSquare },
      { to: '/calendar', label: 'Calendar', icon: Calendar },
      { to: '/profile', label: 'My Profile', icon: User }
    ];

    if (user?.role === 'donor') {
      return [
        ...commonLinks,
        { to: '/donate/food', label: 'Donate Food', icon: Gift },
        { to: '/donate/clothes', label: 'Donate Clothes', icon: Gift },
        { to: '/donate/blood', label: 'Donate Blood', icon: HeartHandshake },
        { to: '/blood/emergency-feed', label: 'Blood Emergencies', icon: ShieldAlert }
      ];
    } else if (user?.role === 'receiver') {
      return [
        ...commonLinks,
        { to: '/request/food', label: 'Request Food', icon: ClipboardList },
        { to: '/request/clothes', label: 'Request Clothes', icon: ClipboardList },
        { to: '/request/blood', label: 'Request Blood', icon: HeartHandshake },
        { to: '/blood/tracker', label: 'Track Requests', icon: Activity }
      ];
    } else if (user?.role === 'ngo') {
      return [
        ...commonLinks
      ];
    } else if (user?.role === 'hospital') {
      return [
        ...commonLinks,
        { to: '/request/blood', label: 'Request Blood Units', icon: HeartHandshake },
        { to: '/blood/tracker', label: 'Track Requests', icon: Activity },
        { to: '/blood-bank', label: 'Blood Bank Portal', icon: ClipboardList }
      ];
    } else if (user?.role === 'blood_bank') {
      return [
        ...commonLinks,
        { to: '/blood-bank', label: 'Blood Bank Portal', icon: ClipboardList }
      ];
    } else if (user?.role === 'admin') {
      return [
        ...commonLinks,
        { to: '/admin', label: 'Admin Metrics', icon: ShieldAlert },
        { to: '/blood-bank', label: 'Blood Bank Portal', icon: ClipboardList }
      ];
    }

    return commonLinks;
  };

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', handleEscape);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  const links = getLinksByRole();

  const activeStyle = "flex items-center gap-3 rounded-xl bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-600 dark:bg-orange-950/20 dark:text-orange-400";
  const inactiveStyle = "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/50";

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-sm md:hidden"
        ></div>
      )}

      <aside
        className={`fixed top-16 bottom-0 left-0 z-30 w-64 border-r border-slate-200 bg-white p-4 transition-transform duration-300 dark:border-slate-800 dark:bg-slate-950 md:sticky md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <nav className="flex flex-col gap-1">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={onClose}
                className={({ isActive }) => (isActive ? activeStyle : inactiveStyle)}
              >
                <Icon className="h-4.5 w-4.5" />
                {link.label}
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
