import React, { useState } from 'react';
import { Copy, Share2, Check, UserCheck, X, KeyRound } from 'lucide-react';

export function InviteCodeBar({ inviteCode, tripTitle, onNotify }) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!inviteCode) return null;

  const inviteUrl = `${window.location.origin}/?join=${encodeURIComponent(inviteCode)}`;

  const copyCode = async () => {
    try {
      await navigator.clipboard?.writeText(inviteCode);
      setCopiedCode(true);
      onNotify?.(`Invite code ${inviteCode} copied`);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      onNotify?.(`Invite code: ${inviteCode}`);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard?.writeText(inviteUrl);
      setCopiedLink(true);
      onNotify?.('Invite link copied to clipboard');
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      onNotify?.(inviteUrl);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join ${tripTitle} on TripSplit`,
          text: `Join my trip "${tripTitle}" using invite code ${inviteCode}:`,
          url: inviteUrl
        });
        return;
      } catch {
        // User cancelled or share sheet unavailable
      }
    }
    copyLink();
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.55rem' }}>
      <span className="invite-pill" title="Direct Trip Invite Code">
        <KeyRound size={14} /> {inviteCode}
      </span>
      <button
        type="button"
        className="secondary-btn"
        style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
        onClick={copyCode}
      >
        {copiedCode ? <Check size={14} /> : <Copy size={14} />}
        {copiedCode ? 'Copied' : 'Copy Code'}
      </button>
      <button
        type="button"
        className="ghost-btn"
        style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
        onClick={copyLink}
      >
        {copiedLink ? <Check size={14} /> : <Copy size={14} />}
        {copiedLink ? 'Link Copied' : 'Copy Link'}
      </button>
      <button
        type="button"
        className="ghost-btn"
        style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
        onClick={handleShare}
      >
        <Share2 size={14} /> Share
      </button>
    </div>
  );
}

export function ProfileModal({ profile, tripCount, totalSpend, onSave, onClose }) {
  const [name, setName] = useState(profile?.name || 'You (Organizer)');
  const [homeCity, setHomeCity] = useState(profile?.homeCity || 'Bengaluru');
  const [upiHandle, setUpiHandle] = useState(profile?.upiHandle || 'traveler@okaxis');
  const [travelStyle, setTravelStyle] = useState(profile?.travelStyle || 'Sunlit Explorer');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave?.({
      name: name.trim() || 'You (Organizer)',
      homeCity: homeCity.trim() || 'Bengaluru',
      upiHandle: upiHandle.trim(),
      travelStyle
    });
    onClose?.();
  };

  return (
    <div className="wizard-backdrop">
      <form className="wizard-card card-3d" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
            <UserCheck size={20} color="#ea580c" /> Traveler Profile
          </h3>
          <button type="button" className="ghost-btn" onClick={onClose} aria-label="Close profile modal">
            <X size={18} />
          </button>
        </div>

        <div className="stats-grid" style={{ margin: '1rem 0' }}>
          <div className="stat-card card-3d">
            <small>Trips Planned</small>
            <h3>{tripCount ?? 0}</h3>
          </div>
          <div className="stat-card card-3d">
            <small>Total Logged</small>
            <h3>₹{Number(totalSpend || 0).toLocaleString()}</h3>
          </div>
        </div>

        <label className="muted" style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>
          Display Name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ marginBottom: '0.7rem' }}
        />

        <label className="muted" style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>
          Home Base / Origin City
        </label>
        <input
          type="text"
          value={homeCity}
          onChange={(e) => setHomeCity(e.target.value)}
          style={{ marginBottom: '0.7rem' }}
        />

        <label className="muted" style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>
          UPI ID (for settlements & kitty)
        </label>
        <input
          type="text"
          value={upiHandle}
          onChange={(e) => setUpiHandle(e.target.value)}
          style={{ marginBottom: '0.7rem' }}
        />

        <label className="muted" style={{ fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>
          Travel Style
        </label>
        <select
          value={travelStyle}
          onChange={(e) => setTravelStyle(e.target.value)}
          style={{ marginBottom: '1rem' }}
        >
          <option>Sunlit Explorer</option>
          <option>Coastal & Heritage Wanderer</option>
          <option>Food & Culture Curator</option>
          <option>Adventure Seeker</option>
        </select>

        <button type="submit" className="primary-btn">Save Profile</button>
      </form>
    </div>
  );
}