import api from './api.js';

export async function registerUser(details) {
  const response = await api.post('/auth/register', details);
  return response.data;
}

export async function loginUser(credentials) {
  const response = await api.post('/auth/login', credentials);
  return response.data;
}

export async function verifyOtp(details) {
  const response = await api.post('/auth/verify-otp', details);
  return response.data;
}
