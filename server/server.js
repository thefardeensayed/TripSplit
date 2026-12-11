import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import mongoose from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import tripRoutes from './routes/tripRoutes.js';
import authRoutes from './routes/auth.js';

const app = express();
const server = http.createServer(app);

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || '*';
const PORT = process.env.PORT || 5000;
const MONGO_URI =
  process.env.MONGO_URI ||
  process.env.MONGODB_URI ||
  'mongodb://127.0.0.1:27017/tripsplit';

const io = new SocketIOServer(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
  }
});

app.set('io', io);

app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    mongoConnected: mongoose.connection.readyState === 1
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);

io.on('connection', (socket) => {
  socket.on('subscribeToTrip', (tripId) => {
    if (tripId) {
      socket.join(String(tripId));
    }
  });

  socket.on('unsubscribeFromTrip', (tripId) => {
    if (tripId) {
      socket.leave(String(tripId));
    }
  });
});

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((err) => {
    console.warn('MongoDB connection warning (offline/local fallback active):', err.message);
  });

server.listen(PORT, () => {
  console.log(`TripSplit server listening on http://localhost:${PORT}`);
});