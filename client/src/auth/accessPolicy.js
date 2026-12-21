export function getProtectedRouteDecision({ isAuthenticated, user, allowedRoles }) {
  if (!isAuthenticated || !user) return { type: 'login' };
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return { type: 'redirect', to: user.role === 'admin' ? '/admin' : '/dashboard' };
  }
  return { type: 'allow' };
}
