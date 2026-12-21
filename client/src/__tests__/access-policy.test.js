import test from 'node:test';
import assert from 'node:assert/strict';
import { getProtectedRouteDecision } from '../auth/accessPolicy.js';

test('protected route sends missing sessions to login', () => {
  assert.deepEqual(getProtectedRouteDecision({ isAuthenticated: false, user: null }), { type: 'login' });
});

test('employee can enter employee routes and is redirected from admin routes', () => {
  const user = { role: 'employee' };
  assert.deepEqual(getProtectedRouteDecision({ isAuthenticated: true, user, allowedRoles: ['employee'] }), { type: 'allow' });
  assert.deepEqual(getProtectedRouteDecision({ isAuthenticated: true, user, allowedRoles: ['admin'] }), { type: 'redirect', to: '/dashboard' });
});

test('admin can enter admin routes and is redirected from employee-only routes', () => {
  const user = { role: 'admin' };
  assert.deepEqual(getProtectedRouteDecision({ isAuthenticated: true, user, allowedRoles: ['admin'] }), { type: 'allow' });
  assert.deepEqual(getProtectedRouteDecision({ isAuthenticated: true, user, allowedRoles: ['employee'] }), { type: 'redirect', to: '/admin' });
});

test('authenticated routes without a role restriction allow either role', () => {
  assert.deepEqual(getProtectedRouteDecision({ isAuthenticated: true, user: { role: 'employee' } }), { type: 'allow' });
});
