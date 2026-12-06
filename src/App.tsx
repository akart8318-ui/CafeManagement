import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { CafeProvider } from './context/CafeContext';
import { AuthProvider } from './context/AuthContext';
import { HomePage } from './pages/HomePage';
import { OrderPage } from './pages/OrderPage';
import { CardPage } from './pages/CardPage';
import { RewardPage } from './pages/RewardPage';
import { OwnerLoginPage } from './pages/owner/OwnerLoginPage';
import { DashboardPage } from './pages/owner/DashboardPage';
import { ComebackPage } from './pages/owner/ComebackPage';
import { SettingsPage } from './pages/owner/SettingsPage';
import { QrCodesPage } from './pages/owner/QrCodesPage';
import { OwnerGuard } from './components/OwnerGuard';
import { SuperAdminGuard } from './components/SuperAdminGuard';
import { SuperAdminLoginPage } from './pages/superadmin/SuperAdminLoginPage';
import { SuperAdminPage } from './pages/superadmin/SuperAdminPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <CafeProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/order" element={<OrderPage />} />
            <Route path="/card" element={<CardPage />} />
            <Route path="/reward" element={<RewardPage />} />
            <Route path="/owner/login" element={<OwnerLoginPage />} />
            <Route
              path="/owner/dashboard"
              element={
                <OwnerGuard>
                  <DashboardPage />
                </OwnerGuard>
              }
            />
            <Route
              path="/owner/orders"
              element={
                <OwnerGuard>
                  <DashboardPage />
                </OwnerGuard>
              }
            />
            <Route
              path="/owner/comeback"
              element={
                <OwnerGuard>
                  <ComebackPage />
                </OwnerGuard>
              }
            />
            <Route
              path="/owner/settings"
              element={
                <OwnerGuard>
                  <SettingsPage />
                </OwnerGuard>
              }
            />
            <Route
              path="/owner/qr"
              element={
                <OwnerGuard>
                  <QrCodesPage />
                </OwnerGuard>
              }
            />

            {/* Super Admin Portal */}
            <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
            <Route
              path="/super-admin"
              element={
                <SuperAdminGuard>
                  <SuperAdminPage />
                </SuperAdminGuard>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CafeProvider>
    </AuthProvider>
  );
};

export default App;
