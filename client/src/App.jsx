import { Navigate, Route, Routes } from 'react-router';
import ProtectedRoute from './auth/ProtectedRoute.jsx';
import { useAuth } from './auth/AuthContext.jsx';
import AppLayout from './layout/AppLayout.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import TicketDetailsPage from './pages/TicketDetailsPage.jsx';
import TicketFormPage from './pages/TicketFormPage.jsx';
import TicketListPage from './pages/TicketListPage.jsx';
import AccountPage from './pages/AccountPage.jsx';

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate replace to={user.role === 'admin' ? '/admin' : '/dashboard'} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<HomeRedirect />} />
          <Route element={<ProtectedRoute allowedRoles={['employee']} />}>
            <Route path="dashboard" element={<DashboardPage role="employee" />} />
          </Route>
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="admin" element={<DashboardPage role="admin" />} />
          </Route>
          <Route path="tickets" element={<TicketListPage />} />
          <Route path="tickets/new" element={<TicketFormPage />} />
          <Route path="tickets/:id" element={<TicketDetailsPage />} />
          <Route path="account" element={<AccountPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
