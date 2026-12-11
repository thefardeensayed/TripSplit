import express from 'express';
import Trip from '../models/Trip.js';

const router = express.Router();

// GET all trips
router.get('/', async (req, res) => {
  try {
    const trips = await Trip.find().sort({ createdAt: -1 });
    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create new trip
router.post('/', async (req, res) => {
  try {
    const trip = new Trip(req.body);
    await trip.save();
    res.status(201).json(trip);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT sync trip updates & broadcast via Socket.IO
router.put('/:id', async (req, res) => {
  try {
    const updated = await Trip.findOneAndUpdate(
      { $or: [{ _id: req.params.id }, { id: req.params.id }] },
      { $set: req.body },
      { new: true, upsert: true }
    );

    const io = req.app.get('io');
    if (io) {
      io.to(updated.id || updated._id.toString()).emit('trip_updated', updated);
    }

    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST join trip via invite code
router.post('/join/:inviteCode', async (req, res) => {
  try {
    const trip = await Trip.findOne({ inviteCode: req.params.inviteCode.toUpperCase() });
    if (!trip) return res.status(404).json({ error: 'Trip not found' });

    const exists = trip.members.some(
      (m) => m.name.toLowerCase() === (req.body.name || '').toLowerCase()
    );
    if (!exists && req.body.name) {
      trip.members.push({ name: req.body.name, role: 'MEMBER' });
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