import React, { useState } from 'react';
import { Users, User, Sparkles, X, Wallet } from 'lucide-react';

function generateInviteCode(title = 'TRIP') {
  const prefix = title.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 3).padEnd(3, 'T');
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${prefix}${suffix}`;
}

export default function NewTripWizard({ onCreateTrip, onCancel }) {
  const today = new Date().toISOString().split('T')[0];

  const [mode, setMode] = useState('GROUP');
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [totalBudget, setTotalBudget] = useState('25000');

  // Group mode options
  const [membersInput, setMembersInput] = useState('You (Organizer), Rohan, Ananya');
  const [enableKitty, setEnableKitty] = useState(true);
  const [kittyBalance, setKittyBalance] = useState('5000');
  const [dateWarning, setDateWarning] = useState('');
  const [formError, setFormError] = useState('');

  const handleStartDateChange = (nextStart) => {
    setStartDate(nextStart);
    if (nextStart && endDate && endDate < nextStart) {
      setEndDate(nextStart);
      setDateWarning('End date was adjusted to match start date so it does not come before start.');
    } else {
      setDateWarning('');
    }
  };

  const handleEndDateChange = (nextEnd) => {
    if (startDate && nextEnd && nextEnd < startDate) {
      setEndDate(startDate);
      setDateWarning('End date cannot be earlier than start date.');
      return;
    }
    setDateWarning('');
    setEndDate(nextEnd);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim() || !destination.trim()) {
      setFormError('Please enter both a trip title and destination.');
      return;
    }

    if (startDate && endDate && endDate < startDate) {
      setFormError('End date cannot be earlier than start date.');
      return;
    }

    const parsedMembers =
      mode === 'GROUP'
        ? membersInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .map((name, idx) => ({
              name,
              role: idx === 0 ? 'ORGANIZER' : 'MEMBER'
            }))
        : [{ name: 'You (Solo)', role: 'ORGANIZER' }];

    const newTrip = {
      id: `trip_${Date.now()}`,
      mode,
      title: title.trim(),
      destination: destination.trim(),
      startDate,
      endDate,
      totalBudget: Number(totalBudget) || 0,
      members: parsedMembers.length > 0 ? parsedMembers : [{ name: 'You (Organizer)', role: 'ORGANIZER' }],
      kittyBalance: mode === 'GROUP' && enableKitty ? Number(kittyBalance) || 0 : 0,
      inviteCode: mode === 'GROUP' ? generateInviteCode(title) : null,
      expenses: [],
      itinerary: [],
      checklists: [
        { id: 'c1', label: 'Government Photo ID / Passport' },
        { id: 'c2', label: 'Hotel & Transit Confirmations' },
        { id: 'c3', label: 'UPI Payment App & Backup Card' }
      ]
    };

    onCreateTrip(newTrip);
  };

  return (
    <div className="wizard-backdrop">
      <form className="wizard-card card-3d" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <span className="gold-badge"><Sparkles size={13} /> NEW TRIP WIZARD</span>
          <button type="button" className="ghost-btn" onClick={onCancel} aria-label="Close wizard">
            <X size={18} />
          </button>
        </div>

        <h3>Create a Trip</h3>
        <p className="subtitle">Choose solo or group mode, set valid dates, and configure your budget.</p>

        <div className="row-2" style={{ marginBottom: '0.85rem' }}>
          <button
            type="button"
            className={mode === 'GROUP' ? 'primary-btn-sm' : 'ghost-btn'}
            onClick={() => setMode('GROUP')}
          >
            <Users size={15} /> Group Trip
          </button>
          <button
            type="button"
            className={mode === 'PERSONAL' ? 'primary-btn-sm' : 'ghost-btn'}
            onClick={() => setMode('PERSONAL')}
          >
            <User size={15} /> Personal Trip
          </button>
        </div>

        <input
          type="text"
          placeholder="Trip Title (e.g., Coastal Getaway)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ marginBottom: '0.7rem' }}
        />

        <input
          type="text"
          placeholder="Destination (e.g., Gokarna & Yellapur)"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          style={{ marginBottom: '0.7rem' }}
        />

        <div className="row-2" style={{ marginBottom: '0.45rem' }}>
          <div>
            <small className="muted" style={{ display: 'block', marginBottom: '0.25rem' }}>Start Date</small>
            <input
              type="date"
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
            />
          </div>
          <div>
            <small className="muted" style={{ display: 'block', marginBottom: '0.25rem' }}>End Date</small>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => handleEndDateChange(e.target.value)}
            />
          </div>
        </div>
        {dateWarning && (
          <small className="text-danger" style={{ display: 'block', marginBottom: '0.6rem' }}>
            {dateWarning}
          </small>
        )}

        <div style={{ marginBottom: '0.75rem' }}>
          <small className="muted" style={{ display: 'block', marginBottom: '0.25rem' }}>Total Budget (₹)</small>
          <input
            type="number"
            min="0"
            value={totalBudget}
            onChange={(e) => setTotalBudget(e.target.value)}
          />
        </div>

        {mode === 'GROUP' && (
          <>
            <div style={{ marginBottom: '0.75rem' }}>
              <small className="muted" style={{ display: 'block', marginBottom: '0.25rem' }}>
                Squad Members (comma-separated)
              </small>
              <input
                type="text"
                value={membersInput}
                onChange={(e) => setMembersInput(e.target.value)}
              />
            </div>

            <div
              className="summary-box"
              style={{ padding: '0.75rem', borderRadius: '12px', marginBottom: '0.85rem', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <label className="checkbox-row" style={{ marginBottom: '0.35rem' }}>
                <input
                  type="checkbox"
                  checked={enableKitty}
                  onChange={(e) => setEnableKitty(e.target.checked)}
                />
                <span style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Wallet size={15} color="#fbbf24" /> Enable Shared UPI Kitty
                </span>
              </label>
              <p className="muted" style={{ fontSize: '0.8rem', margin: '0 0 0.55rem' }}>
                A pooled group pot collected via UPI for shared meals, cabs, or stays—expenses deducted from the kitty don't create extra member-to-member IOUs.
              </p>
              {enableKitty && (
                <input
                  type="number"
                  min="0"
                  placeholder="Initial Kitty Pool (₹)"
                  value={kittyBalance}
                  onChange={(e) => setKittyBalance(e.target.value)}
                />
              )}
            </div>
          </>
        )}

        {formError && (
          <p className="text-danger" style={{ fontSize: '0.85rem', marginBottom: '0.65rem' }}>
            {formError}
          </p>
        )}

        <button type="submit" className="primary-btn">Create Trip</button>
      </form>
    </div>
  );
}