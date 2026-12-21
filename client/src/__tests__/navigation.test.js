import test from 'node:test';
import assert from 'node:assert/strict';
import { navigationItemsForRole } from '../layout/navigation.js';

test('employee navigation uses personal ticket language and excludes admin dashboard', () => {
  assert.deepEqual(navigationItemsForRole('employee').map(({ to, label }) => [to, label]), [
    ['/dashboard', 'Overview'], ['/tickets', 'My tickets'], ['/account', 'Account'],
  ]);
});

test('admin navigation exposes global ticket queue and admin dashboard', () => {
  assert.deepEqual(navigationItemsForRole('admin').map(({ to, label }) => [to, label]), [
    ['/admin', 'Overview'], ['/tickets', 'Ticket queue'], ['/account', 'Account'],
  ]);
});
