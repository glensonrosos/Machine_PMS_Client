import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from '../state/auth.jsx';

export function ProtectedRoute({ children }) {
  const { isAuthed, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;

  if (!isAuthed) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
