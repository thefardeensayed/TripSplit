import { io } from 'socket.io-client';

const API_BASE = 'http://localhost:5000/api';
export const socket = io('http://localhost:5000');

async function parseJsonResponse(res, fallbackMessage) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || fallbackMessage);
  }
  return data;
}

export async function saveTripToDB(tripData) {
  const res = await fetch(`${API_BASE}/trips`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tripData)
  });
  return parseJsonResponse(res, 'Failed to save trip to database');
}

export async function logExpenseToDB(tripId, expenseData) {
  const res = await fetch(`${API_BASE}/trips/${tripId}/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(expenseData)
  });
  return parseJsonResponse(res, 'Failed to log expense to database');
}

export async function registerUser(userData) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData)
  });
  const data = await parseJsonResponse(res, 'Failed to register account');
  return data.user ?? data;
}

export async function loginUser(credentials) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });
  const data = await parseJsonResponse(res, 'Failed to sign in');
  return data.user ?? data;
}