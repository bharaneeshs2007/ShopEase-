import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'shopease_auth_token';

/** Returns the per-tab auth token so customer and admin portals never collide across tabs. */
export function getAuthToken() {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

/** Stores the JWT in this tab's sessionStorage and clears any legacy shared localStorage token. */
export function setAuthToken(token) {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
}

/** Clears this tab's auth token. */
export function clearAuthToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
}

const baseURL = import.meta.env.VITE_API_URL || '/api';

const apiClient = axios.create({
  baseURL,
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (!error?.response && (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error')) {
    return 'Cannot reach the ShopEase backend server (port 5000). Make sure the backend is running (`cd backend && npm run dev`).';
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}

export default apiClient;
