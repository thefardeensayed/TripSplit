import mongoose from 'mongoose';

function firstValue(...values) {
  const value = values.find((candidate) => candidate !== undefined && candidate !== null && String(candidate).trim());
  return value === undefined ? '' : String(value).trim();
}

export function normalizeUserIdentity(identity = {}) {
  return {
    userId: firstValue(identity.userId, identity.id, identity._id),
    email: firstValue(identity.email).toLowerCase()
  };
}

export function getRequestUserIdentity(req) {
  const authIdentity = normalizeUserIdentity(req.user || req.auth?.user || req.auth || {});
  const queryIdentity = normalizeUserIdentity(req.query || {});
  const bodyIdentity = normalizeUserIdentity(req.body || {});

  return {
    userId: authIdentity.userId || queryIdentity.userId || bodyIdentity.userId || firstValue(req.get?.('x-user-id')),
    email: authIdentity.email || queryIdentity.email || bodyIdentity.email || firstValue(req.get?.('x-user-email')).toLowerCase()
  };
}

export function getSocketUserIdentity(socket) {
  return normalizeUserIdentity(socket.handshake?.auth || {});
}

export function hasUserIdentity(identity) {
  return Boolean(identity?.userId || identity?.email);
}

export function buildTripAccessQuery(identity) {
  const normalized = normalizeUserIdentity(identity);
  const conditions = [];

  if (normalized.userId) {
    conditions.push({ createdBy: normalized.userId }, { 'members.userId': normalized.userId });
  }
  if (normalized.email) {
    conditions.push(
      { ownerEmail: normalized.email },
      { organizerEmail: normalized.email },
      { createdByEmail: normalized.email },
      { 'members.email': normalized.email }
    );
  }

  return { $or: conditions };
}

export function buildTripIdentifierQuery(id) {
  const conditions = [{ id: String(id) }, { clientId: String(id) }];
  if (mongoose.Types.ObjectId.isValid(id)) {
    conditions.push({ _id: id });
  }
  return { $or: conditions };
}

export function buildAccessibleTripQuery(id, identity) {
  return {
    $and: [buildTripIdentifierQuery(id), buildTripAccessQuery(identity)]
  };
}
