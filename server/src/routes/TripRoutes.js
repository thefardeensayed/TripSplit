import express from 'express';
import Trip from '../models/Trip.js';
import {
  buildAccessibleTripQuery,
  buildTripAccessQuery,
  getRequestUserIdentity,
  hasUserIdentity
} from '../../utils/tripAccess.js';

const router = express.Router();

// GET all trips
router.get('/', async (req, res) => {
  const identity = getRequestUserIdentity(req);
  if (!hasUserIdentity(identity)) {
    return res.status(401).json({ error: 'A user ID or email is required to access trips.' });
  }

  try {
    const trips = await Trip.find(buildTripAccessQuery(identity)).sort({ createdAt: -1 });
    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create new trip
router.post('/', async (req, res) => {
  const identity = getRequestUserIdentity(req);
  if (!hasUserIdentity(identity)) {
    return res.status(401).json({ error: 'A user ID or email is required to create a trip.' });
  }

  try {
    const payload = { ...req.body };
    delete payload.userId;
    delete payload.email;
    const trip = new Trip({
      ...payload,
      createdBy: identity.userId || undefined,
      ownerEmail: identity.email || undefined
    });
    await trip.save();
    res.status(201).json(trip);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT sync trip updates & broadcast via Socket.IO
router.get('/:id', async (req, res) => {
  const identity = getRequestUserIdentity(req);
  if (!hasUserIdentity(identity)) {
    return res.status(401).json({ error: 'A user ID or email is required to access trips.' });
  }

  try {
    const trip = await Trip.findOne(buildAccessibleTripQuery(req.params.id, identity));
    if (!trip) return res.status(404).json({ error: 'Trip not found' });
    res.json(trip);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function syncTrip(req, res) {
  const identity = getRequestUserIdentity(req);
  if (!hasUserIdentity(identity)) {
    return res.status(401).json({ error: 'A user ID or email is required to access trips.' });
  }

  try {
    const updates = { ...req.body };
    delete updates._id;
    delete updates.createdBy;
    delete updates.ownerEmail;
    delete updates.userId;
    delete updates.email;
    if ('members' in updates) {
      const current = await Trip.findOne(buildAccessibleTripQuery(req.params.id, identity));
      if (!current) return res.status(404).json({ error: 'Trip not found' });

      const members = Array.isArray(updates.members) ? updates.members : [];
      for (const member of current.members || []) {
        if (!member.userId && !member.email) continue;

        const matchingMember = members.find((candidate) =>
          candidate &&
          typeof candidate === 'object' &&
          ((member.userId && candidate.userId === member.userId) ||
            (member.email && String(candidate.email || '').trim().toLowerCase() === member.email) ||
            String(candidate.name || '').trim().toLowerCase() === String(member.name || '').toLowerCase())
        );
        if (matchingMember) {
          matchingMember.userId = member.userId || matchingMember.userId;
          matchingMember.email = member.email || matchingMember.email;
        } else {
          members.push({
            name: member.name,
            userId: member.userId,
            email: member.email,
            role: member.role
          });
        }
      }
      updates.members = members;
    }
    const updated = await Trip.findOneAndUpdate(
      buildAccessibleTripQuery(req.params.id, identity),
      { $set: updates },
      { new: true, upsert: false }
    );
    if (!updated) return res.status(404).json({ error: 'Trip not found' });

    const io = req.app.get('io');
    if (io) {
      io.to(updated.id || updated._id.toString()).emit('trip_updated', updated);
    }

    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

router.put('/:id', syncTrip);
router.patch('/:id', syncTrip);

router.delete('/:id', async (req, res) => {
  const identity = getRequestUserIdentity(req);
  if (!hasUserIdentity(identity)) {
    return res.status(401).json({ error: 'A user ID or email is required to access trips.' });
  }

  try {
    const deleted = await Trip.findOneAndDelete(buildAccessibleTripQuery(req.params.id, identity));
    if (!deleted) return res.status(404).json({ error: 'Trip not found' });
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST join trip via invite code
router.post('/join/:inviteCode', async (req, res) => {
  const identity = getRequestUserIdentity(req);
  if (!hasUserIdentity(identity)) {
    return res.status(401).json({ error: 'A user ID or email is required to join a trip.' });
  }

  try {
    const trip = await Trip.findOne({ inviteCode: req.params.inviteCode.toUpperCase() });
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    const memberName = String(req.body.name || '').trim();
    const exists = trip.members.find(
      (m) => (identity.userId && m.userId === identity.userId) ||
        (identity.email && m.email === identity.email)
    );
    if (exists) {
      exists.userId = identity.userId || exists.userId;
      exists.email = identity.email || exists.email;
      await trip.save();
    } else if (memberName) {
      trip.members.push({
        name: memberName,
        userId: identity.userId || undefined,
        email: identity.email || undefined,
        role: 'MEMBER'
      });
      await trip.save();
    }

    const io = req.app.get('io');
    if (io) {
      io.to(trip.id || trip._id.toString()).emit('trip_updated', trip);
    }

    res.json(trip);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;