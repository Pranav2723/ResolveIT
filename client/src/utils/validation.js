import { ticketCategories, ticketPriorities } from '../api/tickets.js';

export function validateCredentials({ name = '', email = '', password = '' }, mode = 'login') {
  const errors = {};
  const trimmedEmail = email.trim();
  if (mode === 'register' && (name.trim().length < 2 || name.trim().length > 80)) {
    errors.name = 'Name must be 2–80 characters.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) || trimmedEmail.length > 254) {
    errors.email = 'Enter a valid email address.';
  }
  const passwordBytes = new TextEncoder().encode(password).length;
  if ((mode === 'register' && password.length < 12) || (mode === 'login' && password.length < 1)) {
    errors.password = mode === 'register' ? 'Password must be at least 12 characters.' : 'Password is required.';
  } else if (passwordBytes > 72) {
    errors.password = 'Password must not exceed 72 UTF-8 bytes.';
  }
  return errors;
}

export function validateTicketInput({ title = '', description = '', category = '', priority = 'Medium' }) {
  const errors = {};
  const cleanTitle = title.trim();
  const cleanDescription = description.trim();
  if (cleanTitle.length < 3 || cleanTitle.length > 120) errors.title = 'Title must be 3–120 characters.';
  if (cleanDescription.length < 10 || cleanDescription.length > 5000) {
    errors.description = 'Description must be 10–5000 characters.';
  }
  if (!ticketCategories.includes(category)) errors.category = 'Choose a valid category.';
  if (!ticketPriorities.includes(priority)) errors.priority = 'Choose a valid priority.';
  return errors;
}

export function isValidObjectId(value) {
  return /^[a-f\d]{24}$/i.test(value);
}
