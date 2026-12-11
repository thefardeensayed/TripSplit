import React, { useState } from 'react';
import { Camera, PieChart, Plus } from 'lucide-react';

const SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80'
];

export default function TripMemoriesAndAnalytics({ trip, onAddMemory }) {
  const [caption, setCaption] = useState('');
  const [photoUrl, setPhotoUrl] = useState(SAMPLE_PHOTOS[0]);

  const expenses = trip?.expenses || [];
  const memories = trip?.memories || [];
  const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const categoryTotals = expenses.reduce((acc, exp) => {
    const cat = exp.category || 'Other';
    acc[cat] = (acc[cat] || 0) + Number(exp.amount || 0);
    return acc;
  }, {});

  const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);

  const handleMemorySubmit = (e) => {
    e.preventDefault();
    if (!caption.trim()) return;
    onAddMemory?.({
      id: `mem_${Date.now()}`,
      caption: caption.trim(),
      photoUrl: photoUrl.trim() || SAMPLE_PHOTOS[0],
      createdAt: new Date().toLocaleDateString()
    });
    setCaption('');
  };

  return (
    <div className="module-grid perspective-wrap">
      {/* Spending Analytics */}
      <div className="card-box card-3d">
        <h3><PieChart size={18} color="#fbbf24" /> Category Breakdown</h3>
        <p className="muted" style={{ fontSize: '0.85rem', margin: '0.35rem 0 1rem' }}>
          Total logged spend: <strong style={{ color: '#f8fafc' }}>₹{totalSpent.toLocaleString()}</strong>
        </p>

        {sortedCategories.length === 0 ? (
          <p className="muted">Log expenses to see category distribution.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {sortedCategories.map(([cat, amt]) => {
              const pct = totalSpent > 0 ? Math.round((amt / totalSpent) * 100) : 0;
              return (
                <div key={cat}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', marginBottom: '0.3rem' }}>
                    <strong>{cat}</strong>
                    <span>₹{amt.toLocaleString()} ({pct}%)</span>
                  </div>
                  <div
                    style={{
                      height: '8px',
                      borderRadius: '999px',
                      background: 'rgba(255, 255, 255, 0.08)',
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background: 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Trip Memories */}
      <div className="card-box card-3d">
        <h3><Camera size={18} color="#fbbf24" /> Trip Memories ({memories.length})</h3>

        <form onSubmit={handleMemorySubmit} style={{ marginTop: '0.65rem', marginBottom: '1rem' }}>
          <input
            type="text"
            placeholder="Memory caption (e.g., Sunset cliff view)"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            style={{ marginBottom: '0.55rem' }}
          />
          <input
            type="text"
            placeholder="Photo URL (optional)"
            value={photoUrl}
            onChange={(e) => setPhotoUrl(e.target.value)}
            style={{ marginBottom: '0.55rem' }}
          />
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
            {SAMPLE_PHOTOS.map((url, idx) => (
              <button
                key={url}
                type="button"
                className={photoUrl === url ? 'primary-btn-sm' : 'ghost-btn'}
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.55rem' }}
                onClick={() => setPhotoUrl(url)}
              >
                Preset #{idx + 1}
              </button>
            ))}
          </div>
          <button type="submit" className="primary-btn">
            <Plus size={16} /> Save Memory
          </button>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {memories.map((mem) => (
            <div
              key={mem.id}
              style={{
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '12px',
                padding: '0.65rem'
              }}
            >
              {mem.photoUrl && (
                <img
                  src={mem.photoUrl}
                  alt={mem.caption}
                  className="trip-cover-img"
                  style={{ height: '140px', marginBottom: '0.5rem' }}
                />
              )}
              <strong style={{ display: 'block', fontSize: '0.92rem' }}>{mem.caption}</strong>
              {mem.createdAt && <small className="muted">{mem.createdAt}</small>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}