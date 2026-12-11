import express from 'express';
import crypto from 'crypto';
import User from '../models/User.js';

const router = express.Router();

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, expectedHash) {
  const derived = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(expectedHash, 'hex');
  if (derived.length !== target.length) return false;
  return crypto.timingSafeEqual(derived, target);
}

function sanitizeUser(doc) {
  return {
    id: doc._id,
    name: doc.name,
    email: doc.email,
    homeCity: doc.homeCity,
    upiHandle: doc.upiHandle,
    travelStyle: doc.travelStyle
  };
}

// Register / Create Account
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, homeCity, upiHandle, travelStyle } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();

    if (!cleanName || !cleanEmail || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const { salt, hash } = hashPassword(String(password));
    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash: hash,
      passwordSalt: salt,
      homeCity: homeCity || 'Bengaluru',
      upiHandle: upiHandle || 'traveler@okaxis',
      travelStyle: travelStyle || 'Sunlit Explorer'
    });

    return res.status(201).json({ user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to register user.' });
  }
});

// Sign In
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanEmail || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user || !verifyPassword(String(password), user.passwordSalt, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to sign in.' });
  }
});

export default router;