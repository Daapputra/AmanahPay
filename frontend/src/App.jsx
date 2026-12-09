import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminDashboard from './pages/AdminDashboard';
import MuzakkiDashboard from './pages/MuzakkiDashboard';
import MustahikDashboard from './pages/MustahikDashboard';
import TransactionsPage from './pages/TransactionsPage';
import AssistancePage from './pages/AssistancePage';
import PrivacyDashboard from './pages/PrivacyDashboard';
import ProfileSettingsPage from './pages/ProfileSettingsPage';
import AuditLogPage from './pages/AuditLogPage';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-sm font-semibold text-slate-600">
        Memuat sesi aman AmanahZIS...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const homeByRole =
      user.role === 'admin'
        ? '/admin/dashboard'
        : user.role === 'muzakki'
        ? '/muzakki/dashboard'
        : '/mustahik/dashboard';
    return <Navigate to={homeByRole} replace />;
  }

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/muzakki/dashboard"
            element={
              <ProtectedRoute allowedRoles={['muzakki']}>
                <MuzakkiDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mustahik/dashboard"
            element={
              <ProtectedRoute allowedRoles={['mustahik']}>
                <MustahikDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/transactions"
            element={
              <ProtectedRoute allowedRoles={['admin', 'muzakki']}>
                <TransactionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/assistance"
            element={
              <ProtectedRoute allowedRoles={['admin', 'mustahik']}>
                <AssistancePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/privacy"
            element={
              <ProtectedRoute allowedRoles={['admin', 'muzakki', 'mustahik']}>
                <PrivacyDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings/profile"
            element={
              <ProtectedRoute allowedRoles={['admin', 'muzakki', 'mustahik']}>
                <ProfileSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audit-logs"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AuditLogPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
