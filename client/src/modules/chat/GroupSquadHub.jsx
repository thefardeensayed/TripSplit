import React, { useState } from 'react';
import { Users, Shield, Send, Copy, Check, KeyRound } from 'lucide-react';

export default function GroupSquadHub({ trip, messages = [], onSendMessage, onPromoteMember }) {
  const [draft, setDraft] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const inviteCode = trip?.inviteCode || '';
  const inviteUrl = inviteCode
    ? `${window.location.origin}/?join=${encodeURIComponent(inviteCode)}`
    : '';

  const handleCopyCode = async () => {
    if (!inviteCode) return;
    await navigator.clipboard?.writeText(inviteCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyLink = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard?.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendMessage?.(draft.trim());
    setDraft('');
  };

  return (
    <div className="module-grid perspective-wrap">
      {/* Squad Roster & Direct Invite Card */}
      <div className="card-box card-3d">
        <h3><Users size={18} color="#fbbf24" /> Squad Roster & Roles</h3>

        {inviteCode && (
          <div
            className="summary-box"
            style={{
              padding: '0.8rem',
              borderRadius: '12px',
              margin: '0.75rem 0 1rem',
              border: '1px solid rgba(245, 158, 11, 0.35)'
            }}
          >
            <small className="muted" style={{ display: 'block', marginBottom: '0.35rem' }}>
              Direct Squad Invite Code
            </small>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <span className="invite-pill">
                <KeyRound size={14} /> {inviteCode}
              </span>
              <button
                type="button"
                className="secondary-btn"
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                onClick={handleCopyCode}
              >
                {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                {copiedCode ? 'Copied' : 'Copy Code'}
              </button>
              <button
                type="button"
                className="ghost-btn"
                style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                onClick={handleCopyLink}
              >
                {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                {copiedLink ? 'Link Copied' : 'Copy Link'}
              </button>
            </div>
          </div>
        )}

        {(trip?.members || []).map((member, idx) => (
          <div key={idx} className="settle-row" style={{ alignItems: 'center' }}>
            <div>
              <strong>{member.name}</strong>
              <small className="muted" style={{ display: 'block' }}>
                {member.role || 'MEMBER'}
              </small>
            </div>

            {member.role === 'ORGANIZER' || member.role === 'CO_PLANNER' ? (
              <span className="gold-badge">
                <Shield size={12} /> {member.role}
              </span>
            ) : (
              <button
                type="button"
                className="ghost-btn"
                style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem' }}
                onClick={() => onPromoteMember?.(member.name)}
              >
                Promote to Co-Planner
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Live Squad Chat */}
      <div className="card-box card-3d" style={{ display: 'flex', flexDirection: 'column', minHeight: '340px' }}>
        <h3>Squad Feed & Chat</h3>

        <div
          style={{
            flex: 1,
            maxHeight: '260px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.55rem',
            margin: '0.75rem 0',
            paddingRight: '0.25rem'
          }}
        >
          {messages.length === 0 ? (
            <p className="muted">No messages yet. Say hello to the squad!</p>
          ) : (
            messages.map((msg) =>
              msg.isSystem ? (
                <div
                  key={msg.id}
                  style={{
                    fontSize: '0.8rem',
                    color: '#fbbf24',
                    background: 'rgba(245, 158, 11, 0.08)',
                    border: '1px solid rgba(245, 158, 11, 0.22)',
                    borderRadius: '10px',
                    padding: '0.45rem 0.7rem'
                  }}
                >
                  {msg.text}
                </div>
              ) : (
                <div
                  key={msg.id}
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    borderRadius: '12px',
                    padding: '0.55rem 0.8rem'
                  }}
                >
                  <small style={{ color: '#fbbf24', fontWeight: 600 }}>{msg.sender}</small>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.92rem' }}>{msg.text}</p>
                </div>
              )
            )
          )}
        </div>

        <form onSubmit={handleSend} style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
          <input
            type="text"
            placeholder="Message your squad..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            style={{ marginBottom: 0 }}
          />
          <button type="submit" className="primary-btn-sm">
            <Send size={15} /> Send
          </button>
        </form>
      </div>
    </div>
  );
}