import express from 'express';
import mongoose from 'mongoose';
import Trip from '../models/Trip.js';

const router = express.Router();

function buildTripQuery(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    return { $or: [{ _id: id }, { id }] };
  }
  return { id };
}

function normalizeTrip(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  return { ...obj, id: obj.id || String(obj._id) };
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
          role: m.role || (idx + indexOffset === 0 ? 'ORGANIZER' : 'MEMBER')
        };
      }
      return null;
    })
    .filter(Boolean);
}

// GET /api/trips
router.get('/', async (_req, res) => {
  try {
    const docs = await Trip.find().sort({ updatedAt: -1 });
    res.json(docs.map(normalizeTrip));
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch trips' });
  }
});

// POST /api/trips
router.post('/', async (req, res) => {
  try {
    const payload = { ...req.body };
    delete payload._id;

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

    const io = req.app.get('io');
    if (io) {
      io.to(normalized.id).emit('tripUpdated', normalized);
      if (payload.clientId) {
        io.to(String(payload.clientId)).emit('tripUpdated', normalized);
      }
    }

    res.status(201).json(normalized);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to create trip' });
  }
});

// POST /api/trips/join
router.post('/join', async (req, res) => {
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

    const alreadyMember = (trip.members || []).some(
      (m) => String((typeof m === 'string' ? m : m?.name) || '').toLowerCase() === name.toLowerCase()
    );

    if (!alreadyMember) {
      trip.members = [...normalizeMembers(trip.members), { name, role: 'MEMBER' }];
      trip.messages = trip.messages || [];
      trip.messages.push({
        id: `join_${Date.now()}`,
        text: `${name} joined the squad via invite code ${code}.`,
        isSystem: true
      });
      await trip.save();
    }

    const normalized = normalizeTrip(trip);
    const io = req.app.get('io');
    if (io) {
      io.to(normalized.id).emit('tripUpdated', normalized);
    }

    res.json(normalized);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to join trip' });
  }
});

// PUT /api/trips/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    delete updates._id;

    if ('members' in updates) {
      updates.members = normalizeMembers(updates.members);
    }

    const updated = await Trip.findOneAndUpdate(
      buildTripQuery(id),
      { $set: updates },
      { new: true, runValidators: false }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const normalized = normalizeTrip(updated);
    const io = req.app.get('io');
    if (io) {
      io.to(normalized.id).emit('tripUpdated', normalized);
    }

    res.json(normalized);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to sync trip' });
  }
});

export default router;