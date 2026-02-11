import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import { CssBaseline, GlobalStyles } from '@mui/material';

import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { AdminRoute } from './routes/AdminRoute.jsx';
import { AppShell } from './components/AppShell.jsx';

import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import CategoryPage from './pages/CategoryPage.jsx';
import UsersPage from './pages/UsersPage.jsx';

export default function App() {
  return (
    <>
      <CssBaseline />
      <GlobalStyles
        styles={{
          body: {
            minHeight: '100vh',
            backgroundImage:
              'linear-gradient(rgba(12, 26, 42, 0.35), rgba(12, 26, 42, 0.35)), url(/assets/backgrounds/maintenance-team.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            backgroundAttachment: 'fixed',
          },
          '#root': {
            minHeight: '100vh',
          },
        }}
      />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="category/:category" element={<CategoryPage />} />
          <Route
            path="admin/users"
            element={
              <AdminRoute>
                <UsersPage />
              </AdminRoute>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
