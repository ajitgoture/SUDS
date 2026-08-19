import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { Bell, Check, CheckCircle2, Trash2, X, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../../context/AppContext';
import Button from '../Common/Button';
import EmptyState from '../Common/EmptyState';

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pushStatus, setPushStatus] = useState('default');
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    try {
      const res = await axios.get('/api/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.notifications?.filter(n => !n.isRead).length || 0);
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  useEffect(() => {
    fetchNotifications();

    const handleNewNotification = (e) => {
      const newNotif = e.detail;
      setNotifications(prev => [newNotif, ...prev]);
      setUnreadCount(prev => prev + 1);
    };

    window.addEventListener('new_notification', handleNewNotification);
    window.addEventListener('socket_reconnected', fetchNotifications);

    if (typeof Notification !== 'undefined') {
      setPushStatus(Notification.permission);
    }

    return () => {
      window.removeEventListener('new_notification', handleNewNotification);
      window.removeEventListener('socket_reconnected', fetchNotifications);
    };
  }, []);

  const markAsRead = async (id) => {
    try {
      await axios.patch(`/api/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await axios.patch(`/api/notifications/read-all`);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  const requestPushPermission = async () => {
    try {
      const permission = await Notification.requestPermission();
      setPushStatus(permission);
      if (permission === 'granted') {
        // Ideally register service worker and FCM token here if FCM is used
        console.log('Push notifications enabled by user.');
      }
    } catch (error) {
      console.error('Error requesting push permission:', error);
    }
  };

  const handleNotificationClick = (n) => {
    if (!n.isRead) markAsRead(n._id);
    setIsOpen(false);
    
    // Navigation logic based on category
    if (n.category === 'blood') {
      navigate('/blood/tracker');
    } else if (n.category === 'food' || n.category === 'clothes') {
      navigate('/dashboard');
    } else if (n.category === 'chat') {
      navigate('/chat');
    }
  };

  return (
    <div className="relative z-50">
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="relative p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        aria-label="Toggle notifications"
      >
        <Bell className="h-6 w-6 text-slate-600 dark:text-slate-300" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-rose-600 text-[10px] font-bold text-white flex items-center justify-center border-2 border-white dark:border-slate-900">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute -right-2 sm:right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm rounded-3xl bg-white shadow-2xl border border-slate-100 dark:bg-slate-900 dark:border-slate-800 flex flex-col max-h-[85vh] overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
            <h3 className="font-black text-lg">Notifications</h3>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button onClick={markAllAsRead} className="text-xs font-bold text-blue-600 hover:text-blue-800 dark:text-blue-400">
                  Mark all read
                </button>
              )}
              <button onClick={() => setIsOpen(false)} className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          
          {pushStatus === 'default' && (
            <div className="px-4 py-3 bg-amber-50 dark:bg-amber-900/20 border-b border-amber-100 dark:border-amber-900/30 flex justify-between items-center">
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-500">Don't miss real-time alerts.</span>
              <button 
                onClick={requestPushPermission}
                className="text-xs px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-full font-bold transition"
              >
                Enable Push
              </button>
            </div>
          )}

          <div className="overflow-y-auto flex-1">
            {notifications.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={<Bell className="w-8 h-8 text-slate-300"/>} title="No notifications" description="You're all caught up!" />
              </div>
            ) : (
              <div className="divide-y divide-slate-50 dark:divide-slate-800">
                {notifications.map((n) => (
                  <div 
                    key={n._id} 
                    className={`p-4 transition-colors cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 ${n.isRead ? 'bg-white dark:bg-slate-900' : 'bg-blue-50/50 dark:bg-slate-800'}`}
                    onClick={() => handleNotificationClick(n)}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex-1">
                        <h4 className={`text-sm ${n.isRead ? 'font-medium text-slate-700 dark:text-slate-300' : 'font-bold text-slate-900 dark:text-white'}`}>{n.title}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{n.message}</p>
                        <span className="text-[10px] font-medium text-slate-400 mt-2 block">
                          {new Date(n.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                        </span>
                      </div>
                      {!n.isRead && (
                        <div className="h-2.5 w-2.5 rounded-full bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.6)] mt-1 flex-shrink-0"></div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
