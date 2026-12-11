import React, { useState } from 'react';
import { MessageSquare, Send, ShieldCheck, UserPlus } from 'lucide-react';
import { InviteCodeBar } from '../../components/RoyalModals';

const DEFAULT_ROLES = ['Navigator', 'Treasurer', 'Photographers', 'Foodie Scout'];

export default function GroupSquadHub({
  trip,
  currentUser = 'You (Organizer)',
  onUpdateTrip,
  onNotify
}) {
  const [chatText, setChatText] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [selectedMember, setSelectedMember] = useState('');
  const [selectedRole, setSelectedRole] = useState(DEFAULT_ROLES[0]);

  const rawMembers = trip?.members || [];
  const memberNames = rawMembers
    .map((m) => (typeof m === 'string' ? m : m?.name))
    .filter(Boolean);

  const rolesMap = trip?.memberRoles || {};
  const messages = trip?.messages || [];

  const activeTargetMember =
    selectedMember && memberNames.includes(selectedMember)
      ? selectedMember
      : memberNames[0] || '';

  const handleSendMessage = (e) => {
    e.preventDefault();
    const clean = chatText.trim();
    if (!clean) return;

    const nextMessage = {
      id: `msg_${Date.now()}`,
      sender: currentUser,
      text: clean,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    onUpdateTrip?.((prev) => ({
      ...prev,
      messages: [...(prev.messages || []), nextMessage]
    }));
    setChatText('');
  };

  const handleAddMember = (e) => {
    e.preventDefault();
    const clean = newMemberName.trim();
    if (!clean) return;

    if (memberNames.some((n) => n.toLowerCase() === clean.toLowerCase())) {
      onNotify?.(`${clean} is already in the squad`);
      return;
    }

    onUpdateTrip?.((prev) => ({
      ...prev,
      members: [...(prev.members || []), clean]
    }));
    setNewMemberName('');
    onNotify?.(`Added ${clean} to ${trip?.title || 'the trip'}`);
  };

  const handleAssignRole = (e) => {
    e.preventDefault();
    if (!activeTargetMember) return;

    onUpdateTrip?.((prev) => ({
      ...prev,
      memberRoles: {
        ...(prev.memberRoles || {}),
        [activeTargetMember]: selectedRole
      }
    }));
    onNotify?.(`Assigned ${selectedRole} to ${activeTargetMember}`);
  };

  return (
    <div className="module-grid perspective-wrap">
      {/* Squad Members, Invite & Roles */}
      <div className="card-box card-3d">
        <h3>
          <ShieldCheck size={18} color="#ea580c" /> Squad Members & Roles ({memberNames.length})
        </h3>
        <p className="muted" style={{ fontSize: '0.84rem', marginBottom: '0.65rem' }}>
          Share your invite code or assign trip responsibilities.
        </p>

        <InviteCodeBar
          inviteCode={trip?.inviteCode}
          tripTitle={trip?.title}
          onNotify={onNotify}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', margin: '0.9rem 0' }}>
          {memberNames.map((name) => (
            <div key={name} className="settle-row" style={{ marginBottom: 0 }}>
              <strong>{name}</strong>
              <span className="mode-badge">{rolesMap[name] || 'Explorer'}</span>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddMember} style={{ display: 'flex', gap: '0.45rem', marginBottom: '0.85rem' }}>
          <input
            type="text"
            placeholder="Add squad member name..."
            value={newMemberName}
            onChange={(e) => setNewMemberName(e.target.value)}
            style={{ marginBottom: 0 }}
          />
          <button type="submit" className="secondary-btn" style={{ whiteSpace: 'nowrap' }}>
            <UserPlus size={15} /> Add
          </button>
        </form>

        {memberNames.length > 0 && (
          <form onSubmit={handleAssignRole} className="row-2" style={{ margin: 0 }}>
            <select
              value={activeTargetMember}
              onChange={(e) => setSelectedMember(e.target.value)}
            >
              {memberNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
              >
                {DEFAULT_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
              <button type="submit" className="primary-btn-sm">
                Set
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Squad Chat */}
      <div className="card-box card-3d">
        <h3>
          <MessageSquare size={18} color="#ea580c" /> Squad Chat
        </h3>

        <div
          style={{
            maxHeight: '280px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            margin: '0.65rem 0 0.85rem'
          }}
        >
          {messages.length === 0 ? (
            <p className="muted">No messages yet. Kick off the group thread below.</p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                style={{
                  padding: '0.6rem 0.75rem',
                  borderRadius: '12px',
                  background: '#fffaf4',
                  border: '1px solid #eeddcc'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.2rem' }}>
                  <strong style={{ color: '#c2410c' }}>{m.sender}</strong>
                  <span className="muted">{m.time}</span>
                </div>
                <p style={{ fontSize: '0.88rem' }}>{m.text}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '0.45rem' }}>
          <input
            type="text"
            placeholder="Message your squad..."
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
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