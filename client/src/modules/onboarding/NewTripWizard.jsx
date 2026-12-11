import React, { useState } from 'react';
import { Users, User, Sparkles, ArrowRight, ArrowLeft, Plus, X, Check } from 'lucide-react';

const COVER_PRESETS = [
  {
    label: 'Coastal & Backwaters',
    url: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=900&q=80'
  },
  {
    label: 'Sunlit Beach',
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80'
  },
  {
    label: 'Hills & Valleys',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80'
  }
];

function generateInviteCode(title = '') {
  const prefix = (title.replace(/[^a-zA-Z]/g, '').slice(0, 3) || 'TRP').toUpperCase();
  const num = Math.floor(100 + Math.random() * 900);
  return `${prefix}${num}`;
}

export default function NewTripWizard({ defaultOrganizer = 'You (Organizer)', onCreate, onClose }) {
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-05');
  const [mode, setMode] = useState('GROUP');
  const [coverImage, setCoverImage] = useState(COVER_PRESETS[0].url);

  // Step 2: Budget & Squad
  const [totalBudget, setTotalBudget] = useState('25000');
  const [sharedKitty, setSharedKitty] = useState('5000');
  const [memberInput, setMemberInput] = useState('');
  const [members, setMembers] = useState(() => [defaultOrganizer || 'You (Organizer)']);
  const [errorMsg, setErrorMsg] = useState('');

  const handleStartDateChange = (val) => {
    setStartDate(val);
    if (endDate && val && endDate < val) {
      setEndDate(val);
    }
  };

  const handleEndDateChange = (val) => {
    if (startDate && val && val < startDate) {
      setEndDate(startDate);
    } else {
      setEndDate(val);
    }
  };

  const handleNextStep = () => {
    if (!title.trim() || !destination.trim()) {
      setErrorMsg('Please enter both a trip title and destination.');
      return;
    }
    setErrorMsg('');
    if (mode === 'SOLO') {
      handleLaunchTrip();
      return;
    }
    setStep(2);
  };

  const handleAddMember = () => {
    const clean = memberInput.trim();
    if (!clean) return;
    if (!members.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setMembers((prev) => [...prev, clean]);
    }
    setMemberInput('');
  };

  const handleRemoveMember = (nameToRemove) => {
    if (nameToRemove === members[0]) return;
    setMembers((prev) => prev.filter((m) => m !== nameToRemove));
  };

  const handleLaunchTrip = () => {
    if (!title.trim() || !destination.trim()) {
      setErrorMsg('Trip title and destination are required.');
      return;
    }

    const finalMembers =
      mode === 'SOLO'
        ? [members[0] || defaultOrganizer]
        : members.length > 0
          ? members
          : [defaultOrganizer];

    const payload = {
      title: title.trim(),
      destination: destination.trim(),
      startDate,
      endDate: endDate && endDate >= startDate ? endDate : startDate,
      mode,
      inviteCode: mode === 'GROUP' ? generateInviteCode(title) : '',
      totalBudget: Math.max(0, Number(totalBudget) || 0),
      sharedKitty: mode === 'GROUP' ? Math.max(0, Number(sharedKitty) || 0) : 0,
      coverImage,
      members: finalMembers,
      itinerary: [],
      routeStops: []
    };

    onCreate?.(payload);
  };

  return (
    <div
      className="wizard-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(31, 20, 17, 0.58)',
        backdropFilter: 'none',
        WebkitBackdropFilter: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
    >
      <div
        className="wizard-card"
        style={{
          width: '100%',
          maxWidth: '480px',
          background: '#fffdf9',
          borderRadius: '20px',
          padding: '1.5rem',
          border: '1px solid #ead8c5',
          boxShadow: '0 24px 48px rgba(31, 20, 17, 0.22)',
          transform: 'none',
          transition: 'none',
          animation: 'none'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
          <span className="mode-badge">
            <Sparkles size={12} /> Step {step} of {mode === 'GROUP' ? '2' : '1'}
          </span>
          <button
            type="button"
            className="ghost-btn"
            style={{ padding: '0.35rem 0.55rem' }}
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        {errorMsg && (
          <div
            style={{
              background: '#fef2f2',
              color: '#b91c1c',
              border: '1px solid #fecaca',
              borderRadius: '10px',
              padding: '0.55rem 0.75rem',
              fontSize: '0.84rem',
              marginBottom: '0.75rem'
            }}
          >
            {errorMsg}
          </div>
        )}

        {step === 1 ? (
          <div>
            <h3 style={{ margin: '0 0 0.25rem' }}>Create a New Trip</h3>
            <p className="subtitle" style={{ marginBottom: '0.9rem' }}>
              Set your destination, dates, and travel mode.
            </p>

            <input
              type="text"
              placeholder="Trip Name (e.g., Gokarna Weekend)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={{ marginBottom: '0.6rem' }}
            />

            <input
              type="text"
              placeholder="Destination (e.g., Gokarna, Karnataka)"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              style={{ marginBottom: '0.6rem' }}
            />

            <div className="row-2" style={{ marginBottom: '0.75rem' }}>
              <div>
                <small className="muted" style={{ display: 'block', marginBottom: '0.25rem' }}>
                  Start Date
                </small>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                />
              </div>
              <div>
                <small className="muted" style={{ display: 'block', marginBottom: '0.25rem' }}>
                  End Date
                </small>
                <input
                  type="date"
                  min={startDate}
                  value={endDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem', marginBottom: '0.85rem' }}>
              <button
                type="button"
                className={mode === 'GROUP' ? 'primary-btn-sm' : 'ghost-btn'}
                style={{ justifyContent: 'center', padding: '0.65rem' }}
                onClick={() => setMode('GROUP')}
              >
                <Users size={15} /> Group Mode
              </button>
              <button
                type="button"
                className={mode === 'SOLO' ? 'primary-btn-sm' : 'ghost-btn'}
                style={{ justifyContent: 'center', padding: '0.65rem' }}
                onClick={() => setMode('SOLO')}
              >
                <User size={15} /> Solo Mode
              </button>
            </div>

            <small className="muted" style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 600 }}>
              Cover Photo Preset
            </small>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              {COVER_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className={coverImage === preset.url ? 'primary-btn-sm' : 'ghost-btn'}
                  style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem' }}
                  onClick={() => setCoverImage(preset.url)}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <button type="button" className="primary-btn" onClick={handleNextStep}>
              {mode === 'GROUP' ? (
                <>
                  Continue to Budget & Squad <ArrowRight size={16} />
                </>
              ) : (
                <>
                  <Check size={16} /> Launch Solo Trip
                </>
              )}
            </button>
          </div>
        ) : (
          <div>
            <h3 style={{ margin: '0 0 0.25rem' }}>Budget & Squad Setup</h3>
            <p className="subtitle" style={{ marginBottom: '0.9rem' }}>
              Add your group members and optional Shared UPI Kitty pool.
            </p>

            <div className="row-2" style={{ marginBottom: '0.8rem' }}>
              <div>
                <small className="muted" style={{ display: 'block', marginBottom: '0.25rem' }}>
                  Total Trip Budget (₹)
                </small>
                <input
                  type="number"
                  min="0"
                  value={totalBudget}
                  onChange={(e) => setTotalBudget(e.target.value)}
                />
              </div>
              <div>
                <small className="muted" style={{ display: 'block', marginBottom: '0.25rem' }}>
                  Shared UPI Kitty (₹)
                </small>
                <input
                  type="number"
                  min="0"
                  value={sharedKitty}
                  onChange={(e) => setSharedKitty(e.target.value)}
                />
              </div>
            </div>

            <small className="muted" style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 600 }}>
              Squad Members ({members.length})
            </small>
            <div style={{ display: 'flex', gap: '0.45rem', marginBottom: '0.65rem' }}>
              <input
                type="text"
                placeholder="Add member name (e.g., Ananya)"
                value={memberInput}
                onChange={(e) => setMemberInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddMember();
                  }
                }}
                style={{ marginBottom: 0 }}
              />
              <button type="button" className="secondary-btn" onClick={handleAddMember}>
                <Plus size={15} /> Add
              </button>
            </div>

            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1.1rem' }}>
              {members.map((m, idx) => (
                <span
                  key={m}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.28rem 0.65rem',
                    borderRadius: '999px',
                    background: '#fff7ed',
                    border: '1px solid #fdba74',
                    color: '#9a3412',
                    fontSize: '0.8rem',
                    fontWeight: 600
                  }}
                >
                  {m}
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        color: '#9a3412',
                        display: 'inline-flex'
                      }}
                      aria-label={`Remove ${m}`}
                    >
                      <X size={13} />
                    </button>
                  )}
                </span>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.55rem' }}>
              <button type="button" className="ghost-btn" onClick={() => setStep(1)}>
                <ArrowLeft size={15} /> Back
              </button>
              <button type="button" className="primary-btn" style={{ flex: 1 }} onClick={handleLaunchTrip}>
                <Check size={16} /> Create Group Trip
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}