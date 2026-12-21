import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthContext.jsx';
import { getProtectedRouteDecision } from './accessPolicy.js';

export default function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  const decision = getProtectedRouteDecision({ isAuthenticated, user, allowedRoles });
  if (decision.type === 'login') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (decision.type === 'redirect') {
    return <Navigate to={decision.to} replace />;
  }
  return <Outlet />;
}
