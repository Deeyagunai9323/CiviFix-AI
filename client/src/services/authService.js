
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


// ==========================================
// VALIDATION
// ==========================================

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

function ensureSameSession(token) {
  if (localStorage.getItem('token') !== token) {
    throw new Error(
      'Your session has changed. Please sign in again.'
    );
  }
}

function requireUser() {
  const user = getCurrentUser();

  if (!user) {
    throw new Error('Please sign in again.');
  }

  return user;
}

function mergeProfile(response, token) {
  ensureSameSession(token);

  const user = requireUser();
  const profile = response?.data;

  if (!profile || profile.id !== user.id) {
    throw new Error('Invalid profile response.');
  }

  return saveSession({
    ...user,
    ...profile
  });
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
  const userAddress = String(address ?? '').trim();

  if (
    contact &&
    !/^\+?[0-9 ()-]{7,20}$/.test(contact)
  ) {
    throw new Error('Enter a valid contact number.');
  }

  if (userAddress.length > 500) {
    throw new Error(
      'Address must not exceed 500 characters.'
    );
  }

  // Backend allows profile photos only after login.

  if (avatar) {
    throw new Error(
      'Please upload your profile photo after registration and login.'
    );
  }

  return api.post('/auth/register', {
    fullName: name,
    email: normalizedEmail,
    phone: contact || null,
    password,
    confirmPassword,
    address: userAddress || null,
    avatar: null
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
// GET PROFILE
// ==========================================

export async function getProfile() {
  requireUser();

  const token = localStorage.getItem('token');

  const response = await api.get('/profile');

  ensureSameSession(token);

  if (
    !response?.data ||
    response.data.id !== getCurrentUser()?.id
  ) {
    throw new Error('Invalid profile response.');
  }

  return response.data;
}


// ==========================================
// UPLOAD PROFILE PHOTOGRAPH
// ==========================================

export async function uploadProfilePhoto(avatar) {
  requireUser();

  const token = localStorage.getItem('token');

  if (!avatar) {
    throw new Error('Please select a photograph.');
  }

  let file;

  if (avatar instanceof Blob) {
    file = avatar;
  } else {
    checkedAvatar(avatar);

    file = await fetch(avatar)
      .then(response => response.blob());
  }

  const extensions = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };

  if (!extensions[file.type]) {
    throw new Error(
      'Please select JPG, PNG or WebP.'
    );
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image must be under 10 MB.');
  }

  const formData = new FormData();

  formData.append(
    'file',
    file,
    `profile.${extensions[file.type]}`
  );

  formData.append('purpose', 'PROFILE');

  ensureSameSession(token);

  const response = await api.upload(
    '/media',
    formData
  );

  ensureSameSession(token);

  if (!response.data?.mediaId) {
    throw new Error('Profile photo upload failed.');
  }

  return response.data;
}


// ==========================================
// ASSIGN PROFILE PHOTOGRAPH
// ==========================================

export async function updateProfileAvatar(mediaId) {
  requireUser();

  const token = localStorage.getItem('token');

  if (
    typeof mediaId !== 'string' ||
    !mediaId.trim()
  ) {
    throw new Error('Invalid profile media ID.');
  }

  const response = await api.patch(
    '/profile/avatar',
    { mediaId }
  );

  return mergeProfile(response, token);
}


// ==========================================
// REMOVE PROFILE PHOTOGRAPH
// ==========================================

export async function removeProfileAvatar() {
  requireUser();

  const token = localStorage.getItem('token');

  const response = await api.delete(
    '/profile/avatar'
  );

  return mergeProfile(response, token);
}


// ==========================================
// UPDATE PROFILE
// ==========================================

export async function updateProfile(details) {
  const user = requireUser();

  const token = localStorage.getItem('token');

  const payload = {};

  // Validate full name

  if (Object.hasOwn(details, 'fullName')) {
    const fullName = String(
      details.fullName ?? ''
    ).trim();

    if (
      fullName.length < 2 ||
      fullName.length > 80
    ) {
      throw new Error(
        'Enter a full name between 2 and 80 characters.'
      );
    }

    payload.fullName = fullName;
  }

  // Validate phone

  if (
    user.role !== 'officer' &&
    Object.hasOwn(details, 'phone')
  ) {
    const phone = String(
      details.phone ?? ''
    ).trim();

    if (
      phone &&
      !/^\+?[0-9 ()-]{7,20}$/.test(phone)
    ) {
      throw new Error(
        'Enter a valid contact number.'
      );
    }

    payload.phone = phone || null;
  }

  // Validate address

  if (Object.hasOwn(details, 'address')) {
    const address = String(
      details.address ?? ''
    ).trim();

    if (address.length > 500) {
      throw new Error(
        'Address must not exceed 500 characters.'
      );
    }

    payload.address = address || null;
  }

  // Detect profile photo changes

  const hasAvatar = Object.hasOwn(
    details,
    'avatar'
  );

  const avatar = hasAvatar
    ? details.avatar || ''
    : user.avatar || '';

  const avatarChanged =
    hasAvatar &&
    avatar !== (user.avatar || '');

  // Validate and upload new photo first

  let uploaded = null;

  if (avatarChanged && avatar) {
    uploaded = await uploadProfilePhoto(avatar);
  }

  ensureSameSession(token);

  let updated = user;
  let personalDetailsSaved = false;

  try {

    // Update personal information

    if (Object.keys(payload).length > 0) {
      const response = await api.patch(
        '/profile',
        payload
      );

      updated = mergeProfile(response, token);

      personalDetailsSaved = true;
    }

    ensureSameSession(token);

    // Save or remove profile photograph

    if (avatarChanged) {

      if (!avatar) {
        updated = await removeProfileAvatar();
      } else {
        updated = await updateProfileAvatar(
          uploaded.mediaId
        );
      }

    }

    ensureSameSession(token);

    return updated;

  } catch (error) {

    if (
      personalDetailsSaved &&
      localStorage.getItem('token') === token
    ) {
      throw new Error(
        'Personal information was saved, but the profile photo could not be updated. ' +
        error.message
      );
    }

    throw error;
  }
}


// ==========================================
// UPDATE LANGUAGE PREFERENCES
// ==========================================

export async function updateLanguage(language) {
  requireUser();

  const token = localStorage.getItem('token');

  if (!['en', 'hi', 'mr'].includes(language)) {
    throw new Error('Invalid language selection.');
  }

  const response = await api.patch(
    '/profile/preferences',
    { language }
  );

  return mergeProfile(response, token);
}


// ==========================================
// CHANGE PASSWORD
// ==========================================

export async function changePassword({
  currentPassword,
  newPassword,
  confirmPassword
}) {
  requireUser();

  const token = localStorage.getItem('token');

  if (
    typeof currentPassword !== 'string' ||
    !currentPassword ||
    new TextEncoder().encode(currentPassword).length > 72
  ) {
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

  // Backend revokes all existing sessions.

  if (localStorage.getItem('token') === token) {
    clearSession();
  }

  return true;
}


// ==========================================
// TEMPORARY COMPATIBILITY FUNCTIONS
// ==========================================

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


// ==========================================
// ADMIN MANAGEMENT — PENDING INTEGRATION
// ==========================================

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
