import { KEYS, readStorage, writeStorage, removeStorage, makeId } from './storageService';

export const ROLES = [
  { id: 'officer', label: 'Officer' },
  { id: 'admin', label: 'Admin' },
  { id: 'citizen', label: 'Citizen' },
];
const ITERATIONS = 600000;
const normalize = value => String(value ?? '').trim().toLowerCase();
const validEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
const unhex = value => Uint8Array.from(value.match(/.{2}/g), n => parseInt(n, 16));
const validVerifier = value => value?.iterations === ITERATIONS && /^[a-f0-9]{32}$/.test(value.salt ?? '') && /^[a-f0-9]{64}$/.test(value.hash ?? '');
const validAvatar = value => typeof value === 'string' && (value === '' || (value.length <= 180000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value)));
function checkedAvatar(value) { if (!validAvatar(value)) throw new Error('Invalid profile photo.'); return value; }
const publicUser = ({ verifier, ...user }) => user;
const officerConfig = import.meta.env ?? {};

function officerAccount() {
  const email = normalize(officerConfig.VITE_OFFICER_EMAIL);
  const verifier = { salt: officerConfig.VITE_OFFICER_SALT, hash: officerConfig.VITE_OFFICER_HASH, iterations: ITERATIONS };
  if (!validEmail(email) || !validVerifier(verifier)) return null;
  return { id: 'civifix-officer', fullName: 'Municipal Officer', email, role: 'officer', active: true, verifier };
}
function records() {
  const saved = readStorage(KEYS.users, []);
  const officer = officerAccount();
  // Ignore previous shared-code accounts; keep valid accounts and unrelated complaint data.
  const users = Array.isArray(saved) ? saved.filter(u => u && ['citizen','admin'].includes(u.role) && validVerifier(u.verifier) && validEmail(normalize(u.email)) && normalize(u.email) !== officer?.email) : [];
  const profile = readStorage(KEYS.settings, {})?.officerProfile;
  if (officer && profile?.email === officer.email) {
    if (typeof profile.fullName === 'string') officer.fullName = profile.fullName;
    if (validAvatar(profile.avatar)) officer.avatar = profile.avatar;
    if (profile.configSalt === officer.verifier.salt && validVerifier(profile.verifier)) officer.verifier = profile.verifier;
  }
  return officer ? [officer, ...users] : users;
}
function persist(users) { writeStorage(KEYS.users, users.filter(u => u.role !== 'officer')); }
export function getUsers() { return records().map(publicUser); }
export function dashboardPath(role) { return ROLES.some(r => r.id === role) ? `/${role}/dashboard` : '/login'; }
function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) throw new Error('Password must contain 8–128 characters.');
}
async function derive(password, salt) {
  if (!globalThis.crypto?.subtle) throw new Error('Password processing requires localhost or HTTPS. Open the application in a secure browser context.');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const result = await crypto.subtle.deriveBits({name:'PBKDF2', salt:unhex(salt), iterations:ITERATIONS, hash:'SHA-256'}, key, 256);
  return hex(new Uint8Array(result));
}
async function makeVerifier(password) {
  validatePassword(password);
  if (!globalThis.crypto?.subtle) throw new Error('Open the site on localhost or HTTPS to create an account.');
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash:await derive(password,salt), iterations:ITERATIONS };
}
export function getCurrentUser() {
  const session = readStorage(KEYS.session);
  const user = session?.userId ? records().find(u => u.id === session.userId && u.active && u.email === session.email) : null;
  return user ? publicUser(user) : null;
}
export function isAuthenticated() { return Boolean(getCurrentUser()); }
export async function loginUser({ email, password }) {
  const user = records().find(u => normalize(u.email) === normalize(email) && u.active);
  if (!user || typeof password !== 'string' || password.length > 128 || await derive(password,user.verifier.salt) !== user.verifier.hash) throw new Error('Incorrect email or password, or account is inactive.');
  writeStorage(KEYS.session, { userId:user.id, email:user.email });
  return publicUser(user);
}
function validateIdentity({fullName,email,password,confirmPassword}) {
  const name = String(fullName ?? '').trim();
  const address = normalize(email);
  if (name.length < 2 || name.length > 80) throw new Error('Enter a full name between 2 and 80 characters.');
  if (!validEmail(address)) throw new Error('Enter a valid email address.');
  validatePassword(password);
  if (password !== confirmPassword) throw new Error('Passwords do not match.');
  if (address === normalize(officerConfig.VITE_OFFICER_EMAIL) || records().some(u => normalize(u.email) === address)) throw new Error('This email is already registered or reserved.');
  return { name,address };
}
async function createAccount(details,role) {
  const {name,address} = validateIdentity(details);
  const verifier = await makeVerifier(details.password);
  // Re-check after asynchronous password processing.
  validateIdentity(details);
  if (role === 'admin') requireOfficer();
  const phone = String(details.phone ?? '').trim();
  if (phone && !/^[+\d][\d\s()-]{6,19}$/.test(phone)) throw new Error('Enter a valid contact number or leave it blank.');
  const user = {id:makeId(), fullName:name, email:address, phone, role, active:true, createdAt:new Date().toISOString(), avatar:checkedAvatar(details.avatar ?? ''), verifier};
  persist([...records(),user]);
  return publicUser(user);
}
// Public registration never accepts a role from the caller.
export async function registerUser(details) { return createAccount(details,'citizen'); }
function requireOfficer() {
  const user = getCurrentUser();
  if (user?.role !== 'officer') throw new Error('Only the officer can manage admin accounts.');
  return user;
}
export function listAdmins() { requireOfficer(); return getUsers().filter(u => u.role === 'admin'); }
export async function createAdmin(details) { requireOfficer(); return createAccount(details,'admin'); }
export function setAdminActive(id,active) {
  requireOfficer();
  const users = records();
  if (!users.some(u => u.id === id && u.role === 'admin')) throw new Error('Admin account not found.');
  persist(users.map(u => u.id === id && u.role === 'admin' ? {...u,active:Boolean(active)} : u));
  return listAdmins();
}
export function logoutUser() { removeStorage(KEYS.session); }
export function updateProfile({fullName,phone,avatar}) {
  const user = getCurrentUser();
  const name = String(fullName ?? '').trim();
  if (!user) throw new Error('Please sign in again.');
  if (name.length < 2 || name.length > 80) throw new Error('Enter a name between 2 and 80 characters.');
  const photo = checkedAvatar(avatar ?? user.avatar ?? '');
  if (user.role === 'officer') {
    const settings=readStorage(KEYS.settings,{}) ?? {};
    const old=settings.officerProfile?.email === user.email ? settings.officerProfile : {};
    writeStorage(KEYS.settings,{...settings,officerProfile:{...old,email:user.email,fullName:name,avatar:photo}});
  } else {
    const contact = String(phone ?? user.phone ?? '').trim();
    if (contact && !/^[+\d][\d\s()-]{6,19}$/.test(contact)) throw new Error('Enter a valid contact number or leave it blank.');
    persist(records().map(u => u.id === user.id ? {...u,fullName:name,phone:contact,avatar:photo} : u));
  }
  return getCurrentUser();
}

// Prototype: change only the authenticated account, with current-password verification.
export async function changePassword({currentPassword,newPassword,confirmPassword}) {
  const session = getCurrentUser();
  if (!session) throw new Error('Please sign in again.');
  const account = records().find(u=>u.id===session.id && u.email===session.email && u.active);
  if (!account || typeof currentPassword !== 'string' || currentPassword.length>128 || await derive(currentPassword,account.verifier.salt)!==account.verifier.hash) throw new Error('Current password is incorrect.');
  validatePassword(newPassword);
  if (newPassword!==confirmPassword) throw new Error('New passwords do not match.');
  if (newPassword===currentPassword) throw new Error('Choose a different password.');
  const verifier=await makeVerifier(newPassword);
  const latest=getCurrentUser();
  const current=records().find(u=>u.id===session.id && u.email===session.email && u.active);
  if (latest?.id!==session.id || latest.email!==session.email || !current || current.verifier.hash!==account.verifier.hash) throw new Error('Account changed. Please sign in again.');
  if (session.role==='officer') {
    const settings=readStorage(KEYS.settings,{}) ?? {};
    const old=settings.officerProfile?.email===session.email?settings.officerProfile:{};
    writeStorage(KEYS.settings,{...settings,officerProfile:{...old,email:session.email,configSalt:officerConfig.VITE_OFFICER_SALT,verifier}});
  } else persist(records().map(u=>u.id===session.id?{...u,verifier}:u));
  return true;
}
