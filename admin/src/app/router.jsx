import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Spinner } from '@futurexy/shared';
import { useAuth } from './providers/AuthProvider.jsx';
import { AdminLayout } from '../components/layout/AdminLayout.jsx';
import { LoginPage } from '../pages/LoginPage.jsx';
import { DashboardPage } from '../pages/DashboardPage.jsx';
import { MessagesPage } from '../pages/MessagesPage.jsx';
import { NewsletterPage } from '../pages/NewsletterPage.jsx';
import { ServicesPage } from '../pages/ServicesPage.jsx';
import { ProductsPage } from '../pages/ProductsPage.jsx';
import { OrdersPage } from '../pages/OrdersPage.jsx';
import { OffersPage } from '../pages/OffersPage.jsx';
import { SettingsPage } from '../pages/SettingsPage.jsx';
import { AnalyticsPage } from '../pages/AnalyticsPage.jsx';
import { AnalyticsSettingsPage } from '../pages/AnalyticsSettingsPage.jsx';
import { SecurityCenterPage } from '../pages/SecurityCenterPage.jsx';
import { SecurityIPPage } from '../pages/SecurityIPPage.jsx';
import { SecuritySessionsPage } from '../pages/SecuritySessionsPage.jsx';
import { SecuritySettingsPage } from '../pages/SecuritySettingsPage.jsx';
import { NotFoundPage } from '../pages/NotFoundPage.jsx';

/** Blocks the dashboard until the session cookie has been verified by the API. */
function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <Spinner label="Checking session…" />
      </div>
    );
  }

  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}

function LoginRoute() {
  const { status } = useAuth();
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <LoginPage />;
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginRoute /> },
  {
    element: <RequireAuth />,
    children: [
      {
        path: '/',
        element: <AdminLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'services', element: <ServicesPage /> },
          { path: 'products', element: <ProductsPage /> },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'offers', element: <OffersPage /> },
          { path: 'messages', element: <MessagesPage /> },
          { path: 'newsletter', element: <NewsletterPage /> },
          { path: 'analytics', element: <AnalyticsPage /> },
          { path: 'analytics/settings', element: <AnalyticsSettingsPage /> },
          { path: 'security', element: <SecurityCenterPage /> },
          { path: 'security/ip', element: <SecurityIPPage /> },
          { path: 'security/sessions', element: <SecuritySessionsPage /> },
          { path: 'security/settings', element: <SecuritySettingsPage /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
