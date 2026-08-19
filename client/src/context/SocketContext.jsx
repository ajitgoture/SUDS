import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { AppContext } from './AppContext';
import axios from 'axios';

export const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { token, user, addAlert } = useContext(AppContext);
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState({});
  const [connectionStatus, setConnectionStatus] = useState('offline'); // online, offline, reconnecting

  useEffect(() => {
    if (!token || !user) {
      setSocket((prevSocket) => {
        if (prevSocket) prevSocket.disconnect();
        return null;
      });
      setConnectionStatus('offline');
      return;
    }

    const newSocket = io({
      auth: { token },
      reconnectionAttempts: Infinity,
      timeout: 10000,
    });

    newSocket.on('connect', () => {
      console.log('Socket.IO Connected');
      setConnectionStatus('online');
    });

    newSocket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') {
        newSocket.connect();
      }
      setConnectionStatus('offline');
    });

    newSocket.on('connect_error', (err) => {
      setConnectionStatus('reconnecting');
    });

    // When successfully reconnected, sync important state via REST to catch up
    newSocket.io.on('reconnect', async () => {
      setConnectionStatus('online');
      // Trigger a global custom event so pages know to refetch
      window.dispatchEvent(new Event('socket_reconnected'));
    });

    // Real-time Chat
    newSocket.on('newChatAlert', ({ chatId, message }) => {
      addAlert(`New message from ${message?.sender?.name || 'someone'}`, 'info');
    });

    // Real-time Notifications
    newSocket.on('newNotification', (notification) => {
      addAlert(notification.title || 'New Notification', 'info');
      // Dispatched so NotificationCenter can listen and prepend it
      window.dispatchEvent(new CustomEvent('new_notification', { detail: notification }));
    });

    newSocket.on('userStatusChanged', ({ userId, status, lastSeen }) => {
      setOnlineUsers((prev) => ({
        ...prev,
        [userId]: { status, lastSeen }
      }));
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [token, user]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers, connectionStatus }}>
      {children}
    </SocketContext.Provider>
  );
};
