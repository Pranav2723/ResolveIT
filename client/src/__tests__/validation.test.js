import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCredentials, validateTicketInput, isValidObjectId } from '../utils/validation.js';

test('registration validates name, email, and minimum password length', () => {
  assert.deepEqual(validateCredentials({ name: 'A', email: 'bad', password: 'short' }, 'register'), {
    name: 'Name must be 2–80 characters.',
    email: 'Enter a valid email address.',
    password: 'Password must be at least 12 characters.',
  });
});

test('credential validation accepts valid login and registration input', () => {
  assert.deepEqual(validateCredentials({ email: 'person@example.com', password: 'correct horse battery staple' }), {});
  assert.deepEqual(validateCredentials({ name: 'A Person', email: 'person@example.com', password: 'correct horse battery staple' }, 'register'), {});
});

test('ticket form validation matches title, description, category, and priority rules', () => {
  assert.deepEqual(validateTicketInput({ title: 'Monitor', description: 'The display does not turn on.', category: 'Hardware', priority: 'High' }), {});
  assert.equal(validateTicketInput({ title: 'x', description: 'short', category: 'Other', priority: 'Urgent' }).title, 'Title must be 3–120 characters.');
  assert.equal(validateTicketInput({ title: 'x', description: 'short', category: 'Other', priority: 'Urgent' }).description, 'Description must be 10–5000 characters.');
  assert.equal(validateTicketInput({ title: 'x', description: 'long enough text', category: 'Other', priority: 'Urgent' }).priority, 'Choose a valid priority.');
});

test('ticket validation checks trimmed description boundaries and rejects whitespace-only input', () => {
  const base = { title: 'Monitor', category: 'Hardware', priority: 'Medium' };
  assert.deepEqual(validateTicketInput({ ...base, description: `  ${'a'.repeat(10)}  ` }), {});
  assert.deepEqual(validateTicketInput({ ...base, description: 'a'.repeat(5000) }), {});
  assert.equal(validateTicketInput({ ...base, description: 'a'.repeat(5001) }).description, 'Description must be 10–5000 characters.');
  assert.equal(validateTicketInput({ ...base, description: '          ' }).description, 'Description must be 10–5000 characters.');
});

test('password validation enforces the backend bcrypt UTF-8 byte limit', () => {
  assert.equal(validateCredentials({ email: 'person@example.com', password: 'é'.repeat(37) }).password, 'Password must not exceed 72 UTF-8 bytes.');
});

test('assignment IDs must be 24 hexadecimal characters', () => {
  assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
  assert.equal(isValidObjectId('not-an-id'), false);
});
