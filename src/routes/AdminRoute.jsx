import React from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '../state/auth.jsx';

export function AdminRoute({ children }) {
  const { role, loading } = useAuth();

  if (loading) return null;

  if (role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}
