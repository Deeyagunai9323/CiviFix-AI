
import {
  KEYS,
  readStorage,
  writeStorage,
  removeStorage
} from './storageService';

import { api } from './api';

// ==========================================
// USER ROLES
// ==========================================

export const ROLES = [
  { id: 'officer', label: 'Officer' },
  { id: 'admin', label: 'Admin' },
  { id: 'citizen', label: 'Citizen' },
];

const normalize = value =>
  String(value ?? '').trim().toLowerCase();

const validEmail = value =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function validatePassword(password) {
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    new TextEncoder().encode(password).length > 72
  ) {
    throw new Error(
      'Password must contain at least 8 characters and not exceed 72 bytes.'
    );
  }
}

function checkedAvatar(value) {
  if (
    typeof value !== 'string' ||
    (
      value !== '' &&
      (
        value.length > 180000 ||
        !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value)
      )
    )
  ) {
    throw new Error('Invalid profile photo.');
  }

  return value;
}

// ==========================================
// SESSION MANAGEMENT
// ==========================================

function clearSession() {
  localStorage.removeItem('token');
  removeStorage(KEYS.session);
}

function saveSession(user, token) {
  if (token) {
    localStorage.setItem('token', token);
  }

  writeStorage(KEYS.session, { user });

  return user;
}

export function getCurrentUser() {
  const token = localStorage.getItem('token');
  const session = readStorage(KEYS.session);

  if (!token || !session?.user) {
    return null;
  }

  return session.user;
}

export function isAuthenticated() {
  return Boolean(getCurrentUser());
}

// ==========================================
// ROLE-BASED DASHBOARD
// ==========================================

export function dashboardPath(role) {
  return ROLES.some(r => r.id === role)
    ? `/${role}/dashboard`
    : '/login';
}

// ==========================================
// REAL BACKEND LOGIN
// ==========================================

export async function loginUser({ email, password }) {
  const normalizedEmail = normalize(email);

  if (!validEmail(normalizedEmail)) {
    throw new Error('Enter a valid email address.');
  }

  if (
    typeof password !== 'string' ||
    !password ||
    new TextEncoder().encode(password).length > 72
  ) {
    throw new Error('Enter a valid password.');
  }

  clearSession();

  const result = await api.post('/auth/login', {
    email: normalizedEmail,
    password
  });

  if (!result?.token || !result?.user) {
    throw new Error('Invalid login response.');
  }

  if (!ROLES.some(r => r.id === result.user.role)) {
    throw new Error('Invalid account role.');
  }

  return saveSession(result.user, result.token);
}

// ==========================================
// REAL BACKEND CITIZEN REGISTRATION
// ==========================================

export async function registerUser(details) {
  const {
    fullName,
    email,
    phone,
    password,
    confirmPassword,
    address,
    avatar
  } = details;

  const name = String(fullName ?? '').trim();
  const normalizedEmail = normalize(email);

  if (name.length < 2 || name.length > 80) {
    throw new Error(
      'Enter a full name between 2 and 80 characters.'
    );
  }

  if (!validEmail(normalizedEmail)) {
    throw new Error('Enter a valid email address.');
  }

  validatePassword(password);

  if (password !== confirmPassword) {
    throw new Error('Passwords do not match.');
  }

  const contact = String(phone ?? '').trim();

  if (
    contact &&
    !/^[+\d][\d\s()-]{6,19}$/.test(contact)
  ) {
    throw new Error('Enter a valid contact number.');
  }

  return api.post('/auth/register', {
    fullName: name,
    email: normalizedEmail,
    phone: contact || null,
    password,
    confirmPassword,
    address: address || null,
    avatar: checkedAvatar(avatar ?? '') || null
  });
}

// ==========================================
// VERIFY SESSION WITH BACKEND
// ==========================================

export async function verifySession() {
  const token = localStorage.getItem('token');

  if (!token) {
    clearSession();
    return null;
  }

  try {
    const result = await api.get('/auth/me');

    // Ignore responses from an older session.
    if (localStorage.getItem('token') !== token) {
      return getCurrentUser();
    }

    if (
      !result?.user ||
      !ROLES.some(r => r.id === result.user.role)
    ) {
      clearSession();
      return null;
    }

    return saveSession(result.user);

  } catch {
    if (localStorage.getItem('token') === token) {
      clearSession();
    }

    return null;
  }
}

// ==========================================
// REAL BACKEND LOGOUT
// ==========================================

export async function logoutUser() {
  const token = localStorage.getItem('token');

  try {
    if (token) {
      await api.post('/auth/logout', {});
    }
  } finally {
    if (localStorage.getItem('token') === token) {
      clearSession();
    }
  }
}

// ==========================================
// CHANGE PASSWORD
// ==========================================

export async function changePassword({
  currentPassword,
  newPassword,
  confirmPassword
}) {
  if (!getCurrentUser()) {
    throw new Error('Please sign in again.');
  }

  if (!currentPassword) {
    throw new Error('Enter your current password.');
  }

  validatePassword(newPassword);

  if (newPassword !== confirmPassword) {
    throw new Error('New passwords do not match.');
  }

  if (currentPassword === newPassword) {
    throw new Error('Choose a different password.');
  }

  await api.patch('/auth/password', {
    currentPassword,
    newPassword
  });

  clearSession();

  return true;
}

// ==========================================
// TEMPORARY COMPATIBILITY FUNCTIONS
// ==========================================

// Returns only the currently authenticated user.
// Full user listing will be integrated later.

export function getUsers() {
  const user = getCurrentUser();
  return user ? [user] : [];
}

function requireOfficer() {
  const user = getCurrentUser();

  if (user?.role !== 'officer') {
    throw new Error(
      'Only the officer can manage admin accounts.'
    );
  }

  return user;
}

// Admin management integration is pending.

export function listAdmins() {
  requireOfficer();
  return [];
}

export async function createAdmin() {
  requireOfficer();

  throw new Error(
    'Admin account integration is pending.'
  );
}

export function setAdminActive() {
  requireOfficer();

  throw new Error(
    'Admin status integration is pending.'
  );
}

// Profile integration is pending.

export function updateProfile() {
  throw new Error(
    'Profile management integration is pending.'
  );
}
