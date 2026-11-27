import { api } from "./api";


// ========================================
// REGISTER USER
// ========================================

export async function registerUser(userData) {

  return await api.post(
    "/auth/register",
    userData
  );

}


// ========================================
// LOGIN USER
// ========================================

export async function loginUser(credentials) {

  return await api.post(
    "/auth/login",
    credentials
  );

}


// ========================================
// LOGOUT
// ========================================

export function logoutUser() {

  localStorage.removeItem("token");

  localStorage.removeItem("user");

  localStorage.removeItem("isLoggedIn");

  localStorage.removeItem("userRole");

}


// ========================================
// CURRENT USER
// ========================================

export function getCurrentUser() {

  const user =
    localStorage.getItem("user");

  if (!user) {
    return null;
  }

  try {

    return JSON.parse(user);

  } catch {

    return null;

  }

}


// ========================================
// AUTH CHECK
// ========================================

export function isAuthenticated() {

  return !!localStorage.getItem(
    "token"
  );

}