import express from 'express';
import Trip from '../models/Trip.js';
import {
  buildAccessibleTripQuery,
  buildTripAccessQuery,
  getRequestUserIdentity,
  hasUserIdentity
} from '../utils/tripAccess.js';

const router = express.Router();

function normalizeTrip(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  return { ...obj, id: obj.id || String(obj._id) };
}

function emitTripUpdated(req, trip) {
  const io = req.app.get('io');
  if (!io || !trip) return;

  const ids = new Set([trip.id, trip.clientId, trip._id && String(trip._id)].filter(Boolean));
  for (const id of ids) {
    io.to(String(id)).emit('tripUpdated', normalizeTrip(trip));
  }
}

function normalizeMembers(members, indexOffset = 0) {
  if (!Array.isArray(members)) return [];
  return members
    .map((m, idx) => {
      if (typeof m === 'string') {
        const trimmed = m.trim();
        if (!trimmed) return null;
        return {
          name: trimmed,
          role: idx + indexOffset === 0 ? 'ORGANIZER' : 'MEMBER'
        };
      }
      if (m && typeof m === 'object' && m.name) {
        return {
          ...m,
          name: String(m.name).trim(),
          ...(m.userId ? { userId: String(m.userId).trim() } : {}),
          ...(m.email ? { email: String(m.email).trim().toLowerCase() } : {}),
          role: m.role || (idx + indexOffset === 0 ? 'ORGANIZER' : 'MEMBER')
        };
      }
      return null;
    })
    .filter(Boolean);
}

function requireUserIdentity(req, res) {
  const identity = getRequestUserIdentity(req);
  if (!hasUserIdentity(identity)) {
    res.status(401).json({ error: 'A user ID or email is required to access trips.' });
    return null;
  }
  return identity;
}

// GET /api/trips
router.get('/', async (req, res) => {
  const identity = requireUserIdentity(req, res);
  if (!identity) return;

  try {
    const docs = await Trip.find(buildTripAccessQuery(identity)).sort({ updatedAt: -1 });
    res.json(docs.map(normalizeTrip));
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch trips' });
  }
});

// POST /api/trips
router.post('/', async (req, res) => {
  const identity = requireUserIdentity(req, res);
  if (!identity) return;

  try {
    const payload = { ...req.body };
    delete payload._id;
    delete payload.userId;
    delete payload.email;
    payload.createdBy = identity.userId || undefined;
    payload.ownerEmail = identity.email || undefined;

    if (!payload.id) {
      payload.id = payload.clientId || `trip_${Date.now()}`;
    }
    if (payload.inviteCode) {
      payload.inviteCode = String(payload.inviteCode).trim().toUpperCase();
    }
    if ('members' in payload) {
      payload.members = normalizeMembers(payload.members);
    }

    const created = await Trip.create(payload);
    const normalized = normalizeTrip(created);

    emitTripUpdated(req, created);

    res.status(201).json(normalized);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to create trip' });
  }
});

// POST /api/trips/join
router.post('/join', async (req, res) => {
  const identity = requireUserIdentity(req, res);
  if (!identity) return;

  try {
    const code = String(req.body?.inviteCode || '').trim().toUpperCase();
    const name = String(req.body?.name || '').trim();

    if (!code || !name) {
      return res.status(400).json({ error: 'Invite code and member name are required.' });
    }

    const trip = await Trip.findOne({ inviteCode: code });
    if (!trip) {
      return res.status(404).json({ error: 'No trip found with that invite code.' });
    }

    const members = normalizeMembers(trip.members);
    const existingMember = members.find((member) =>
      (identity.userId && member.userId === identity.userId) ||
      (identity.email && member.email === identity.email)
    );

    if (existingMember) {
      existingMember.userId = identity.userId || existingMember.userId;
      existingMember.email = identity.email || existingMember.email;
      trip.members = members;
      await trip.save();
    } else {
      trip.members = [...members, {
        name,
        userId: identity.userId || undefined,
        email: identity.email || undefined,
        role: 'MEMBER'
      }];
      trip.messages = trip.messages || [];
      trip.messages.push({
        id: `join_${Date.now()}`,
        text: `${name} joined the squad via invite code ${code}.`,
        isSystem: true
      });
      await trip.save();
    }

    const normalized = normalizeTrip(trip);
    emitTripUpdated(req, trip);

    res.json(normalized);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to join trip' });
  }
});

// GET /api/trips/:id
router.get('/:id', async (req, res) => {
  const identity = requireUserIdentity(req, res);
  if (!identity) return;

  try {
    const trip = await Trip.findOne(buildAccessibleTripQuery(req.params.id, identity));
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    res.json(normalizeTrip(trip));
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch trip' });
  }
});

async function syncTrip(req, res) {
  const identity = requireUserIdentity(req, res);
  if (!identity) return;

  try {
    const { id } = req.params;
    const updates = { ...req.body };
    delete updates._id;
    delete updates.createdBy;
    delete updates.ownerEmail;
    delete updates.userId;
    delete updates.email;

    if ('members' in updates) {
      updates.members = normalizeMembers(updates.members);
      const current = await Trip.findOne(buildAccessibleTripQuery(id, identity));
      if (!current) {
        return res.status(404).json({ error: 'Trip not found' });
      }

      for (const member of current.members || []) {
        if (!member.userId && !member.email) continue;

        const matchingMember = updates.members.find((candidate) =>
          (member.userId && candidate.userId === member.userId) ||
          (member.email && candidate.email === member.email) ||
          candidate.name.toLowerCase() === String(member.name || '').toLowerCase()
        );
        if (matchingMember) {
          matchingMember.userId = member.userId || matchingMember.userId;
          matchingMember.email = member.email || matchingMember.email;
        } else {
          updates.members.push({
            name: member.name,
            userId: member.userId,
            email: member.email,
            role: member.role
          });
        }
      }
    }

    const updated = await Trip.findOneAndUpdate(
      buildAccessibleTripQuery(id, identity),
      { $set: updates },
      { new: true, runValidators: false, upsert: false }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    emitTripUpdated(req, updated);
    res.json(normalizeTrip(updated));
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to sync trip' });
  }
}

// PUT is retained for existing Socket.IO/client sync callers.
router.put('/:id', syncTrip);
router.patch('/:id', syncTrip);

router.delete('/:id', async (req, res) => {
  const identity = requireUserIdentity(req, res);
  if (!identity) return;

  try {
    const deleted = await Trip.findOneAndDelete(buildAccessibleTripQuery(req.params.id, identity));
    if (!deleted) return res.status(404).json({ error: 'Trip not found' });
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to delete trip' });
  }
});

export default router;