import React, { useContext, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppContext, AppProvider } from './context/AppContext';
import { SocketProvider } from './context/SocketContext';

// Components
import Navbar from './components/Common/Navbar';
import Sidebar from './components/Common/Sidebar';

// Pages
import Home from './pages/Home';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import VerifyEmail from './pages/Auth/VerifyEmail';
import ResetPassword from './pages/Auth/ResetPassword';
import DashboardContainer from './pages/Dashboards/DashboardContainer';
import DonateFood from './pages/Donations/DonateFood';
import DonateClothes from './pages/Donations/DonateClothes';
import DonateBlood from './pages/Donations/DonateBlood';
import LiveTracking from './pages/Tracking/LiveTracking';
import ChatInterface from './pages/Chat/ChatInterface';
import UserProfile from './pages/Profile/UserProfile';
import CalendarView from './pages/Calendar/CalendarView';
import AdminLayout from './pages/Admin/AdminLayout';
import FindNearby from './pages/FindNearby';
import RequestRelief from './pages/Donations/RequestRelief';
import BloodBankPortal from './pages/BloodBank/BloodBankPortal';
import BloodEmergencyFeed from './pages/Blood/BloodEmergencyFeed';
import BloodRequestTracker from './pages/Blood/BloodRequestTracker';

// Protected Route Wrapper Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { token, user } = useContext(AppContext);

  if (token && !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-orange-600"></div>
        <p className="mt-4 text-sm font-medium text-slate-500">Restoring session...</p>
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Layout Wrapper
function Layout() {
  const { token } = useContext(AppContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
      
      <div className="flex flex-1 relative">
        {token && (
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        )}
        
        <main className="flex-1 w-full bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-100 min-w-0 transition-colors">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email/:verificationToken" element={<VerifyEmail />} />
            <Route path="/reset-password/:resetToken" element={<ResetPassword />} />

            {/* Protected Routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <DashboardContainer />
              </ProtectedRoute>
            } />

            <Route path="/donate/food" element={
              <ProtectedRoute allowedRoles={['donor']}>
                <DonateFood />
              </ProtectedRoute>
            } />

            <Route path="/donate/clothes" element={
              <ProtectedRoute allowedRoles={['donor']}>
                <DonateClothes />
              </ProtectedRoute>
            } />

            <Route path="/donate/blood" element={
              <ProtectedRoute allowedRoles={['donor']}>
                <DonateBlood />
              </ProtectedRoute>
            } />

            <Route path="/request/food" element={
              <ProtectedRoute allowedRoles={['receiver']}>
                <RequestRelief type="food" />
              </ProtectedRoute>
            } />

            <Route path="/request/clothes" element={
              <ProtectedRoute allowedRoles={['receiver']}>
                <RequestRelief type="clothes" />
              </ProtectedRoute>
            } />

            <Route path="/request/blood" element={
              <ProtectedRoute allowedRoles={['receiver', 'hospital']}>
                <DonateBlood />
              </ProtectedRoute>
            } />

            <Route path="/tracking/:id" element={
              <ProtectedRoute>
                <LiveTracking />
              </ProtectedRoute>
            } />

            <Route path="/chat" element={
              <ProtectedRoute>
                <ChatInterface />
              </ProtectedRoute>
            } />

            <Route path="/calendar" element={
              <ProtectedRoute>
                <CalendarView />
              </ProtectedRoute>
            } />

            <Route path="/profile" element={
              <ProtectedRoute>
                <UserProfile />
              </ProtectedRoute>
            } />

            <Route path="/find-nearby" element={
              <ProtectedRoute>
                <FindNearby />
              </ProtectedRoute>
            } />

            <Route path="/admin/*" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminLayout />
                </ProtectedRoute>
              } />

            <Route path="/blood-bank" element={
              <ProtectedRoute allowedRoles={['admin', 'hospital', 'blood_bank']}>
                <BloodBankPortal />
              </ProtectedRoute>
            } />

            <Route path="/blood/emergency-feed" element={
              <ProtectedRoute allowedRoles={['donor']}>
                <BloodEmergencyFeed />
              </ProtectedRoute>
            } />

            <Route path="/blood/tracker" element={
              <ProtectedRoute allowedRoles={['admin', 'hospital', 'receiver']}>
                <BloodRequestTracker />
              </ProtectedRoute>
            } />

            {/* Fallback to Home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {/* Global alert overlay toaster */}
      <AlertToaster />
    </div>
  );
}

// Alert Toaster Overlay Sub-Component
function AlertToaster() {
  const { alerts } = useContext(AppContext);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className={`rounded-xl px-4 py-3 shadow-lg border text-sm font-semibold pointer-events-auto transition-transform ${
            alert.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/20 dark:border-red-900/40'
              : alert.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/20 dark:border-amber-900/40'
              : alert.type === 'info'
              ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/20 dark:border-blue-900/40'
              : 'bg-green-50 border-green-200 text-green-700 dark:bg-green-950/20 dark:border-green-900/40'
          }`}
        >
          {alert.message}
        </div>
      ))}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <SocketProvider>
        <Router>
          <Layout />
        </Router>
      </SocketProvider>
    </AppProvider>
  );
}
