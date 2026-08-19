import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import i18n from '../locales/i18n';

// Synchronous Axios Setup
const savedToken = localStorage.getItem('suds_token');
if (savedToken) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
}

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [user, setUserState] = useState(() => {
    const savedUser = localStorage.getItem('suds_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  
  const [token, setToken] = useState(() => {
    return localStorage.getItem('suds_token') || null;
  });

  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('suds_theme');
    return savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);

  // Wrap setUser to also persist to localStorage
  const setUser = (userData) => {
    setUserState(userData);
    if (userData) {
      localStorage.setItem('suds_user', JSON.stringify(userData));
    } else {
      localStorage.removeItem('suds_user');
    }
  };

  // Set Axios headers & interceptors on startup/change
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      localStorage.setItem('suds_token', token);
    } else {
      delete axios.defaults.headers.common['Authorization'];
      localStorage.removeItem('suds_token');
    }
  }, [token]);

  // Handle OAuth Token from URL
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const urlToken = queryParams.get('token');
    if (urlToken) {
      setToken(urlToken);
      window.history.replaceState({}, document.title, window.location.pathname);
      axios.get('/api/auth/me', { headers: { Authorization: `Bearer ${urlToken}` } })
        .then(res => {
          setUser(res.data.user);
          addAlert('Google Login successful!', 'success');
        })
        .catch(err => {
          console.error(err);
          addAlert('Failed to fetch user profile after Google login', 'error');
        });
    }
  }, []);

  // Intercept 401/404 stale session errors
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        // Only trigger global logout if the 401 did not come from an authentication endpoint
        if (error.response && error.response.status === 401 && !error.config.url.includes('/auth/login') && !error.config.url.includes('/auth/register')) {
          setToken(null);
          setUser(null);
          delete axios.defaults.headers.common['Authorization'];
          addAlert('Your session has expired. Please sign in again.', 'error');
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        } else if (error.response && error.response.status === 404 && (error.response.data?.message === 'User not found' || error.response.data?.message?.includes('Not authorized'))) {
          setToken(null);
          setUser(null);
          addAlert('User profile not found. Please sign in again.', 'error');
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );

    return () => axios.interceptors.response.eject(interceptor);
  }, []);

  // Synchronize Dark Mode Theme Class
  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark');
      localStorage.setItem('suds_theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('suds_theme', 'light');
    }
  }, [darkMode]);

  const addAlert = (message, type = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setAlerts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    }, 4000);
  };

  const loginUser = async (email, password) => {
    setLoading(true);
    try {
      const res = await axios.post('/api/auth/login', { email, password });
      
      // Immediately set the axios header before React processes the state update
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      
      setToken(res.data.token);
      setUser(res.data.user);
      addAlert('Logged in successfully', 'success');
      setLoading(false);
      return { success: true, user: res.data.user };
    } catch (err) {
      setLoading(false);
      const msg = err.response?.data?.message || 'Login failed. Please verify credentials.';
      addAlert(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const registerUser = async (userData) => {
    setLoading(true);
    try {
      const res = await axios.post('/api/auth/register', userData);
      
      // Immediately set the axios header before React processes the state update
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      
      setToken(res.data.token);
      setUser(res.data.user);
      addAlert('Account created successfully!', 'success');
      setLoading(false);
      return { success: true, user: res.data.user };
    } catch (err) {
      setLoading(false);
      const msg = err.response?.data?.message || (err.code === 'ERR_NETWORK' || !err.response ? 'Cannot connect to Server API or Database. Please start local MongoDB.' : 'Registration failed. Please check your details.');
      addAlert(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const logoutUser = () => {
    setToken(null);
    setUser(null);
    addAlert('Signed out', 'info');
  };

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        token,
        darkMode,
        setDarkMode,
        alerts,
        addAlert,
        loading,
        setLoading,
        loginUser,
        registerUser,
        logoutUser,
        changeLanguage
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
