import React, { useEffect, useState } from 'react';
import {
  Crown,
  Compass,
  Sparkles,
  MapPin,
  Wallet,
  Users,
  ArrowRight,
  Plane,
  Eye,
  EyeOff
} from 'lucide-react';
import { loginUser, registerUser } from '../services/tripApi';

const TRAVEL_QUOTES = [
  {
    quote: '“Jobs fill your pockets, but adventures fill your soul.”',
    author: 'Jaime Lyn Beatty',
    tag: 'Wanderlust'
  },
  {
    quote: '“The best journeys are measured in friends, not miles—and zero awkward math at the end.”',
    author: 'TripSplit Travel OS',
    tag: 'Squad Goals'
  },
  {
    quote: '“Travel is the only thing you buy that makes you richer.”',
    author: 'Anonymous',
    tag: 'Explore More'
  },
  {
    quote: '“To travel is to live—especially when the shared kitty covers the sunset coffee.”',
    author: 'Coastal Chronicles',
    tag: 'Sunlit Roads'
  }
];

export default function AuthGate({ onAuthenticated, defaultProfile }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [quoteIndex, setQuoteIndex] = useState(0);

  const [name, setName] = useState(defaultProfile?.name || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [homeCity, setHomeCity] = useState(defaultProfile?.homeCity || 'Bengaluru');
  const [upiHandle, setUpiHandle] = useState(defaultProfile?.upiHandle || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % TRAVEL_QUOTES.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const resolvedName =
      name.trim() ||
      cleanEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    setSubmitting(true);
    try {
      const savedUser =
        mode === 'signup'
          ? await registerUser({
              name: resolvedName,
              email: cleanEmail,
              password,
              homeCity: homeCity.trim() || 'Bengaluru',
              upiHandle: upiHandle.trim() || `${cleanEmail.split('@')[0]}@okaxis`,
              travelStyle: 'Sunlit Explorer'
            })
          : await loginUser({
              email: cleanEmail,
              password
            });

      onAuthenticated({
        id: savedUser.id || savedUser._id,
        name: savedUser.name || resolvedName,
        email: savedUser.email || cleanEmail,
        homeCity: savedUser.homeCity || homeCity.trim() || 'Bengaluru',
        upiHandle: savedUser.upiHandle || upiHandle.trim() || `${cleanEmail.split('@')[0]}@okaxis`,
        travelStyle: savedUser.travelStyle || 'Sunlit Explorer'
      });
    } catch (err) {
      const isNetworkError =
        err instanceof TypeError || /failed to fetch|networkerror/i.test(err?.message || '');

      if (isNetworkError) {
        // Offline / server-down fallback so local demo still works
        onAuthenticated({
          name: resolvedName,
          email: cleanEmail,
          homeCity: homeCity.trim() || 'Bengaluru',
          upiHandle: upiHandle.trim() || `${cleanEmail.split('@')[0]}@okaxis`,
          travelStyle: 'Sunlit Explorer'
        });
      } else {
        setError(err.message || 'Authentication failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const activeQuote = TRAVEL_QUOTES[quoteIndex];

  return (
    <div className="auth-shell">
      {/* Decorative Ambient Orbs */}
      <div className="auth-orb auth-orb-1" />
      <div className="auth-orb auth-orb-2" />

      <div className="auth-card-wrapper">
        {/* LEFT PANEL: Graphics & Travel Quotes */}
        <div className="auth-visual-panel">
          <div className="auth-brand-pill">
            <Crown size={15} /> TripSplit Sunlit Travel OS
          </div>

          <div className="auth-hero-copy">
            <h2>
              Split Expenses, Not Friendships.
            </h2>
            <p>
              Plan routes, pool a shared UPI kitty, scan bills with AI, and settle group debts in one tap.
            </p>
          </div>

          {/* Custom Scenic Vector Illustration */}
          <div className="auth-graphic-box">
            <svg viewBox="0 0 420 190" className="auth-scenic-svg" aria-hidden="true">
              <defs>
                <linearGradient id="sunGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="100%" stopColor="#f97316" />
                </linearGradient>
                <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fb923c" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#ea580c" stopOpacity="0.95" />
                </linearGradient>
                <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c2d12" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#431407" stopOpacity="0.98" />
                </linearGradient>
              </defs>

              {/* Glowing Sun */}
              <circle cx="315" cy="52" r="30" fill="url(#sunGrad)" />
              <circle cx="315" cy="52" r="44" fill="#fde047" opacity="0.22" />

              {/* Dashed Flight Path */}
              <path
                d="M 42 115 Q 165 25, 290 58"
                fill="none"
                stroke="#fff7ed"
                strokeWidth="2.2"
                strokeDasharray="6 6"
                opacity="0.85"
              />
              <circle cx="42" cy="115" r="5" fill="#fde047" />
              <circle cx="290" cy="58" r="5" fill="#fde047" />

              {/* Distant Mountains */}
              <path
                d="M 0 155 L 85 88 L 175 142 L 265 78 L 365 138 L 420 105 L 420 190 L 0 190 Z"
                fill="url(#hillBack)"
              />
              {/* Foreground Ridge */}
              <path
                d="M 0 168 Q 115 118, 225 155 T 420 135 L 420 190 L 0 190 Z"
                fill="url(#hillFront)"
              />
            </svg>

            {/* Floating Feature Badges */}
            <div className="auth-float-chip chip-top">
              <Wallet size={14} /> Shared UPI Kitty
            </div>
            <div className="auth-float-chip chip-bottom">
              <Users size={14} /> Live Squad Sync
            </div>
          </div>

          {/* Rotating Travel Quote */}
          <div className="auth-quote-card">
            <div className="auth-quote-header">
              <span className="auth-quote-tag">
                <Sparkles size={12} /> {activeQuote.tag}
              </span>
              <div className="auth-quote-dots">
                {TRAVEL_QUOTES.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Quote ${idx + 1}`}
                    className={idx === quoteIndex ? 'active' : ''}
                    onClick={() => setQuoteIndex(idx)}
                  />
                ))}
              </div>
            </div>
            <blockquote>{activeQuote.quote}</blockquote>
            <cite>— {activeQuote.author}</cite>
          </div>
        </div>

        {/* RIGHT PANEL: Sign In / Sign Up Form */}
        <div className="auth-form-panel">
          <div className="auth-mode-tabs">
            <button
              type="button"
              className={mode === 'signin' ? 'active' : ''}
              onClick={() => {
                setMode('signin');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => {
                setMode('signup');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          <h3>{mode === 'signin' ? 'Welcome back, Explorer' : 'Start your travel ledger'}</h3>
          <p className="muted" style={{ fontSize: '0.88rem', marginBottom: '1.2rem' }}>
            {mode === 'signin'
              ? 'Sign in to access your saved trips, live expenses, and squad rooms.'
              : 'Set up your profile once and sync across all your group expeditions.'}
          </p>

          {error && <div className="auth-error-banner">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'signup' && (
              <div className="auth-field">
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="e.g., Fardeen Sayed"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div className="auth-field">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="auth-field">
              <label>Password</label>
              <div className="password-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div className="row-2" style={{ marginTop: 0 }}>
                <div className="auth-field">
                  <label>Home Base</label>
                  <input
                    type="text"
                    placeholder="Bengaluru"
                    value={homeCity}
                    onChange={(e) => setHomeCity(e.target.value)}
                  />
                </div>
                <div className="auth-field">
                  <label>UPI ID (for settlements)</label>
                  <input
                    type="text"
                    placeholder="name@okaxis"
                    value={upiHandle}
                    onChange={(e) => setUpiHandle(e.target.value)}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="primary-btn auth-submit-btn"
              disabled={submitting}
            >
              <span>
                {submitting
                  ? mode === 'signin'
                    ? 'Signing In...'
                    : 'Creating Account...'
                  : mode === 'signin'
                  ? 'Enter Travel OS'
                  : 'Create Account & Launch'}
              </span>
              <ArrowRight size={17} />
            </button>
          </form>

          <div className="auth-footer-hints">
            <span><Compass size={14} /> Instant Invite Codes</span>
            <span><MapPin size={14} /> Route Maps</span>
            <span><Plane size={14} /> Smart Splits</span>
          </div>
        </div>
      </div>
    </div>
  );
}