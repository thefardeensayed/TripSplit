import React, { useState } from 'react';
import { Sparkles, Calendar, Vote, Plus, ThumbsUp, Trash2 } from 'lucide-react';

const AI_TEMPLATE_SUGGESTIONS = {
  beach: [
    {
      day: 1,
      title: 'Coastal Arrival & Sunset Promenade',
      activities: ['Check-in & beach walk', 'Harbourfront seafood dinner', 'Night market stroll']
    },
    {
      day: 2,
      title: 'Island Hopping & Water Sports',
      activities: ['Morning ferry & kayaking', 'Cliffside cafe lunch', 'Golden hour viewpoint']
    },
    {
      day: 3,
      title: 'Heritage Fort & Local Spice Trail',
      activities: ['Historic sea fort tour', 'Spice & coffee tasting', 'Farewell group feast']
    }
  ],
  hills: [
    {
      day: 1,
      title: 'Highland Ascent & Mist Viewpoint',
      activities: ['Scenic ghat drive', 'Tea/coffee estate walk', 'Bonfire & local dinner']
    },
    {
      day: 2,
      title: 'Waterfall Trek & Valley Ridge',
      activities: ['Early sunrise ridge trek', 'Waterfall picnic lunch', 'Botanical garden visit']
    },
    {
      day: 3,
      title: 'Artisan Village & Return',
      activities: ['Handicraft market stop', 'Panoramic lookout brunch', 'Departure']
    }
  ]
};

export default function ItineraryPlanner({
  trip,
  currentUser = 'You (Organizer)',
  onUpdateTrip,
  onNotify
}) {
  const [dayTitle, setDayTitle] = useState('');
  const [activitiesText, setActivitiesText] = useState('');
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptionsText, setPollOptionsText] = useState('');

  const itinerary = trip?.itinerary || [];
  const votes = trip?.votes || [];
  const isGroup = trip?.mode === 'GROUP';

  const handleGenerateAiPlan = () => {
    const dest = (trip?.destination || '').toLowerCase();
    const isHillDest = /munnar|coorg|ooty|manali|shimla|wayanad|chikmagalur|hill|valley/.test(dest);
    const baseTemplate = isHillDest ? AI_TEMPLATE_SUGGESTIONS.hills : AI_TEMPLATE_SUGGESTIONS.beach;

    const generated = baseTemplate.map((item, idx) => ({
      day: itinerary.length + idx + 1,
      title: `${trip?.destination || 'Trip'}: ${item.title}`,
      activities: item.activities
    }));

    onUpdateTrip?.((prev) => ({
      ...prev,
      itinerary: [...(prev.itinerary || []), ...generated]
    }));
    onNotify?.(`Generated ${generated.length}-day itinerary for ${trip?.destination || 'your trip'}`);
  };

  const handleAddDay = (e) => {
    e.preventDefault();
    if (!dayTitle.trim()) return;

    const parsedActivities = activitiesText
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    const nextDay = {
      day: itinerary.length + 1,
      title: dayTitle.trim(),
      activities: parsedActivities.length > 0 ? parsedActivities : ['Flexible exploration']
    };

    onUpdateTrip?.((prev) => ({
      ...prev,
      itinerary: [...(prev.itinerary || []), nextDay]
    }));
    setDayTitle('');
    setActivitiesText('');
    onNotify?.(`Added Day ${nextDay.day}`);
  };

  const handleRemoveDay = (dayNumber) => {
    onUpdateTrip?.((prev) => {
      const filtered = (prev.itinerary || [])
        .filter((d) => d.day !== dayNumber)
        .map((d, idx) => ({ ...d, day: idx + 1 }));
      return { ...prev, itinerary: filtered };
    });
  };

  const handleCreatePoll = (e) => {
    e.preventDefault();
    if (!pollQuestion.trim()) return;

    const rawOptions = pollOptionsText
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);

    const options = (rawOptions.length >= 2 ? rawOptions : ['Yes, let’s do it', 'Skip / Alternative']).map(
      (label, idx) => ({
        id: `opt_${Date.now()}_${idx}`,
        label,
        voters: []
      })
    );

    const newPoll = {
      id: `poll_${Date.now()}`,
      question: pollQuestion.trim(),
      createdBy: currentUser,
      options
    };

    onUpdateTrip?.((prev) => ({
      ...prev,
      votes: [newPoll, ...(prev.votes || [])]
    }));
    setPollQuestion('');
    setPollOptionsText('');
    onNotify?.('Group poll created');
  };

  const handleCastVote = (pollId, optionId) => {
    onUpdateTrip?.((prev) => ({
      ...prev,
      votes: (prev.votes || []).map((poll) => {
        if (poll.id !== pollId) return poll;
        return {
          ...poll,
          options: (poll.options || []).map((opt) => {
            const withoutUser = (opt.voters || []).filter((v) => v !== currentUser);
            if (opt.id === optionId) {
              const alreadyVoted = (opt.voters || []).includes(currentUser);
              return {
                ...opt,
                voters: alreadyVoted ? withoutUser : [...withoutUser, currentUser]
              };
            }
            return { ...opt, voters: withoutUser };
          })
        };
      })
    }));
  };

  return (
    <div className="module-grid perspective-wrap">
      {/* Day-by-Day Itinerary */}
      <div className="card-box card-3d" style={{ gridColumn: isGroup ? 'auto' : '1 / -1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
          <h3 style={{ margin: 0 }}>
            <Calendar size={18} color="#ea580c" /> Day-by-Day Plan ({itinerary.length} Days)
          </h3>
          <button type="button" className="secondary-btn" onClick={handleGenerateAiPlan}>
            <Sparkles size={15} /> Auto-Build 3-Day Plan
          </button>
        </div>

        <form onSubmit={handleAddDay} style={{ marginBottom: '1rem' }}>
          <input
            type="text"
            placeholder={`Day ${itinerary.length + 1} headline (e.g., Fort Kochi & Spice Market)`}
            value={dayTitle}
            onChange={(e) => setDayTitle(e.target.value)}
            style={{ marginBottom: '0.55rem' }}
          />
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <input
              type="text"
              placeholder="Activities (comma-separated)"
              value={activitiesText}
              onChange={(e) => setActivitiesText(e.target.value)}
              style={{ marginBottom: 0 }}
            />
            <button type="submit" className="primary-btn-sm" style={{ whiteSpace: 'nowrap' }}>
              <Plus size={15} /> Add Day
            </button>
          </div>
        </form>

        {itinerary.length === 0 ? (
          <p className="muted">No days planned yet. Add a day above or click Auto-Build.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {itinerary.map((item) => (
              <div
                key={`day_${item.day}`}
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: '12px',
                  background: '#fffaf4',
                  border: '1px solid #eeddcc'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <div>
                    <span className="mode-badge" style={{ marginRight: '0.45rem' }}>
                      Day {item.day}
                    </span>
                    <strong>{item.title}</strong>
                  </div>
                  <button
                    type="button"
                    className="ghost-btn"
                    style={{ padding: '0.3rem 0.5rem' }}
                    onClick={() => handleRemoveDay(item.day)}
                    aria-label={`Remove Day ${item.day}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                {Array.isArray(item.activities) && item.activities.length > 0 && (
                  <ul style={{ margin: '0.5rem 0 0 1.15rem', padding: 0, color: '#57453a', fontSize: '0.86rem' }}>
                    {item.activities.map((act, i) => (
                      <li key={i} style={{ marginBottom: '0.2rem' }}>{act}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Group Activity Polls */}
      {isGroup && (
        <div className="card-box card-3d">
          <h3>
            <Vote size={18} color="#ea580c" /> Squad Activity Polls ({votes.length})
          </h3>
          <p className="muted" style={{ fontSize: '0.84rem', marginBottom: '0.75rem' }}>
            Let the squad vote on stays, routes, or dinner spots.
          </p>

          <form onSubmit={handleCreatePoll} style={{ marginBottom: '1rem' }}>
            <input
              type="text"
              placeholder="Poll question (e.g., Houseboat or Beach Resort on Day 3?)"
              value={pollQuestion}
              onChange={(e) => setPollQuestion(e.target.value)}
              style={{ marginBottom: '0.55rem' }}
            />
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <input
                type="text"
                placeholder="Options (comma-separated)"
                value={pollOptionsText}
                onChange={(e) => setPollOptionsText(e.target.value)}
                style={{ marginBottom: 0 }}
              />
              <button type="submit" className="primary-btn-sm" style={{ whiteSpace: 'nowrap' }}>
                <Plus size={15} /> Poll
              </button>
            </div>
          </form>

          {votes.length === 0 ? (
            <p className="muted">No active polls yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {votes.map((poll) => (
                <div
                  key={poll.id}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '12px',
                    background: '#fffaf4',
                    border: '1px solid #eeddcc'
                  }}
                >
                  <strong style={{ display: 'block', marginBottom: '0.5rem' }}>{poll.question}</strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {(poll.options || []).map((opt) => {
                      const voted = (opt.voters || []).includes(currentUser);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={voted ? 'secondary-btn' : 'ghost-btn'}
                          style={{ justifyContent: 'space-between', width: '100%' }}
                          onClick={() => handleCastVote(poll.id, opt.id)}
                        >
                          <span>{opt.label}</span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem' }}>
                            <ThumbsUp size={13} /> {(opt.voters || []).length}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}