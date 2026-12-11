import { io } from 'socket.io-client';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_BASE;

let socketInstance = null;

function getSocket() {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect: true,
      reconnectionAttempts: 3,
      transports: ['websocket', 'polling']
    });
  }
  return socketInstance;
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error || errBody?.message) {
        message = errBody.error || errBody.message;
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }

  return res.json();
}

export async function registerUser(userData) {
  const data = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData)
  });
  return data?.user || data;
}

export async function loginUser(credentials) {
  const data = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials)
  });
  return data?.user || data;
}

export const tripApi = {
  getTrips: () => request('/api/trips'),

  createTrip: (tripData) =>
    request('/api/trips', {
      method: 'POST',
      body: JSON.stringify(tripData)
    }),

  syncTrip: (tripId, tripData) =>
    request(`/api/trips/${encodeURIComponent(tripId)}`, {
      method: 'PUT',
      body: JSON.stringify(tripData)
    }),

  joinByCode: (inviteCode, name) =>
    request('/api/trips/join', {
      method: 'POST',
      body: JSON.stringify({ inviteCode, name })
    })
};

export function subscribeToTrip(tripId, onTripUpdated) {
  if (!tripId || typeof onTripUpdated !== 'function') return () => {};

  const socket = getSocket();
  socket.emit('subscribeToTrip', tripId);

  const handleUpdate = (payload) => {
    const incoming = payload?.trip || payload;
    if (!incoming) return;
    const incomingId = incoming.id || incoming._id;
    const matchesRoom =
      incomingId === tripId ||
      incoming._id === tripId ||
      incoming.clientId === tripId;

    if (matchesRoom) {
      onTripUpdated({ ...incoming, id: incomingId || incoming.clientId });
    }
  };

  socket.on('tripUpdated', handleUpdate);
  socket.on('trip:updated', handleUpdate);

  return () => {
    socket.off('tripUpdated', handleUpdate);
    socket.off('trip:updated', handleUpdate);
    socket.emit('unsubscribeFromTrip', tripId);
  };
}