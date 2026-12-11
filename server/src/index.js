import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import Trip from '../models/Trip.js';
import Expense from '../models/Expense.js';

dotenv.config();
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tripsplit')
  .then(() => console.log('MongoDB Connected'))
  .catch((err) => console.error(err));

async function findTripByAnyId(tripId) {
  if (mongoose.Types.ObjectId.isValid(tripId)) {
    const byObjectId = await Trip.findById(tripId);
    if (byObjectId) return byObjectId;
  }
  return Trip.findOne({ $or: [{ id: tripId }, { clientId: tripId }] });
}

// Create Trip (Personal or Group)
app.post('/api/trips', async (req, res) => {
  try {
    const trip = await Trip.create({
      ...req.body,
      isCompleted: Boolean(req.body.isCompleted),
      completedAt: req.body.isCompleted ? new Date() : null
    });
    res.status(201).json(trip);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Mark Trip Completed or Reopen (Organizer lock)
app.patch('/api/trips/:tripId/complete', async (req, res) => {
  try {
    const { tripId } = req.params;
    const trip = await findTripByAnyId(tripId);
    if (!trip) {
      return res.status(404).json({ error: 'Trip not found' });
    }

    const completed = req.body?.isCompleted !== undefined ? Boolean(req.body.isCompleted) : true;
    trip.isCompleted = completed;
    trip.completedAt = completed ? new Date() : null;
    trip.completedBy = completed ? req.body?.completedBy || null : null;
    await trip.save();

    io.to(String(trip._id)).emit('trip:completed', {
      tripId: trip._id,
      isCompleted: trip.isCompleted,
      completedAt: trip.completedAt
    });

    res.json(trip);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Log Expense / UPI Booking Sync + Broadcast Live Alert (blocked once completed)
app.post('/api/trips/:tripId/expenses', async (req, res) => {
  try {
    const { tripId } = req.params;
    const trip = await findTripByAnyId(tripId);
    if (trip?.isCompleted) {
      return res.status(403).json({
        error: 'This trip has been marked completed and is locked against further changes.'
      });
    }

    const expense = await Expense.create({ ...req.body, tripId });

    if (req.body.paidViaPool && trip) {
      await Trip.findByIdAndUpdate(trip._id, { $inc: { kittyBalance: -req.body.amount } });
    }

    io.to(tripId).emit('trip:alert', {
      type: 'EXPENSE',
      message: `${req.body.paidBy?.name || 'Someone'} logged ₹${req.body.amount} for ${req.body.title}`
    });

    res.status(201).json(expense);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Socket.IO Real-Time Room Sync
io.on('connection', (socket) => {
  socket.on('join:trip', (tripId) => socket.join(tripId));
  socket.on('chat:send', async ({ tripId, msg }) => {
    const trip = await findTripByAnyId(tripId);
    if (trip?.isCompleted) {
      socket.emit('trip:error', { error: 'Trip is completed and locked.' });
      return;
    }
    io.to(tripId).emit('chat:receive', msg);
  });
});

server.listen(5000, () => console.log('TripSplit Server running on port 5000'));