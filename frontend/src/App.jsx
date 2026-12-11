import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import Login from './pages/Login';
import Register from './pages/Register';
import CitizenDashboard from './pages/citizen/CitizenDashboard';
import ReportIssue from './pages/citizen/ReportIssue';
import OfficerDashboard from './pages/officer/OfficerDashboard';
import IssueResolution from './pages/officer/IssueResolution';
import AdminDashboard from './pages/admin/AdminDashboard';
import VolunteerRequests from './pages/admin/VolunteerRequests';

const getDefaultRouteForRole = (role) => {
  if (role === 'ADMIN') return '/admin';
  if (role === 'DEPT_OFFICER') return '/officer';
  return '/dashboard';
};

const FullPageLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-700 gap-3">
    <div className="w-9 h-9 rounded-full border-[3px] border-slate-200 border-t-teal-700 animate-spin" />
    <p className="text-sm font-medium text-slate-500">Loading CivicSeva...</p>
  </div>
);

const RoleProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return children;
};

const PublicOnlyRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (user) return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  return children;
};

const App = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <Router>
          <Routes>
            {/* Public Authentication routes */}
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <Login />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <Register />
                </PublicOnlyRoute>
              }
            />

            {/* CITIZEN PROTECTED ROUTES */}
            <Route
              path="/dashboard"
              element={
                <RoleProtectedRoute allowedRoles={['CITIZEN']}>
                  <CitizenDashboard />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/report"
              element={
                <RoleProtectedRoute allowedRoles={['CITIZEN']}>
                  <ReportIssue />
                </RoleProtectedRoute>
              }
            />

            {/* DEPT_OFFICER PROTECTED ROUTES */}
            <Route
              path="/officer"
              element={
                <RoleProtectedRoute allowedRoles={['DEPT_OFFICER']}>
                  <OfficerDashboard />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/officer/resolve/:issueId"
              element={
                <RoleProtectedRoute allowedRoles={['DEPT_OFFICER']}>
                  <IssueResolution />
                </RoleProtectedRoute>
              }
            />

            {/* ADMIN PROTECTED ROUTES */}
            <Route
              path="/admin"
              element={
                <RoleProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboard />
                </RoleProtectedRoute>
              }
            />
            <Route
              path="/admin/volunteers"
              element={
                <RoleProtectedRoute allowedRoles={['ADMIN']}>
                  <VolunteerRequests />
                </RoleProtectedRoute>
              }
            />

            {/* Fallback route */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
