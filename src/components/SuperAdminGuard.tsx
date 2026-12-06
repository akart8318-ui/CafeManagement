import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const SuperAdminGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isSuperAdminAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0F281E] flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-4 border-[#173A2C] border-t-[#D4A13E] animate-spin mx-auto" />
          <p className="text-sm font-semibold text-[#D4A13E]">Verifying Super Admin session...</p>
        </div>
      </div>
    );
  }

  if (!isSuperAdminAuthenticated) {
    return (
      <Navigate
        to={`/super-admin/login?redirect=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  return <>{children}</>;
};
