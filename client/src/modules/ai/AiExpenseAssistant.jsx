import React, { useState } from 'react';
import { Sparkles, X, Send, Bot } from 'lucide-react';
import { calculateSettlements } from '../../utils/settlementEngine';

function buildTripInsights(trip, promptText) {
  const expenses = trip?.expenses || [];
  const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const budget = Number(trip?.totalBudget || 0);
  const remaining = budget - totalSpent;
  const q = promptText.toLowerCase();

  const byCategory = expenses.reduce((acc, exp) => {
    const cat = exp.category || 'Other';
    acc[cat] = (acc[cat] || 0) + Number(exp.amount || 0);
    return acc;
  }, {});

  const topCat = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
  const { transactions } = calculateSettlements(trip?.members || [], expenses);

  if (q.includes('settle') || q.includes('owe') || q.includes('split')) {
    if (trip?.mode !== 'GROUP') {
      return `This is a solo trip to ${trip?.destination}, so there are no squad splits to settle.`;
    }
    if (transactions.length === 0) {
      return `Everyone in "${trip.title}" is completely settled up.`;
    }
    return `Settlement plan (${transactions.length} transfer${transactions.length > 1 ? 's' : ''}): ${transactions
      .map((t) => `${t.from} → ${t.to} (₹${t.amount})`)
      .join(', ')}.`;
  }

  if (q.includes('category') || q.includes('food') || q.includes('stay') || q.includes('spend')) {
    if (!topCat) {
      return `No expenses logged yet for "${trip?.title}". Your full budget of ₹${budget.toLocaleString()} is untouched.`;
    }
    return `Total spent is ₹${totalSpent.toLocaleString()}. Highest category is ${topCat[0]} at ₹${topCat[1].toLocaleString()}.`;
  }

  const paceNote =
    budget > 0
      ? remaining >= 0
        ? `You have ₹${remaining.toLocaleString()} remaining out of ₹${budget.toLocaleString()}.`
        : `You are ₹${Math.abs(remaining).toLocaleString()} over your ₹${budget.toLocaleString()} budget.`
      : `Total logged so far is ₹${totalSpent.toLocaleString()}.`;

  return `${trip?.title || 'Trip'} (${trip?.destination || 'Destination'}): ${paceNote}${
    topCat ? ` Top spend: ${topCat[0]} (₹${topCat[1].toLocaleString()}).` : ''
  }`;
}

export default function AiExpenseAssistant({ trip }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Ask me about your remaining budget, top spending categories, or squad settlements.'
    }
  ]);

  if (!trip) return null;

  const askAssistant = (questionText) => {
    const clean = (questionText || '').trim();
    if (!clean) return;

    const reply = buildTripInsights(trip, clean);
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}_u`, role: 'user', text: clean },
      { id: `${Date.now()}_a`, role: 'assistant', text: reply }
    ]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    askAssistant(input);
    setInput('');
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          className="primary-btn-sm card-3d"
          onClick={() => setOpen(true)}
          style={{
            position: 'fixed',
            bottom: '1.25rem',
            right: '1.25rem',
            zIndex: 900,
            padding: '0.7rem 1rem',
            borderRadius: '999px',
            boxShadow: '0 14px 30px rgba(0, 0, 0, 0.65)'
          }}
        >
          <Sparkles size={16} /> Trip AI
        </button>
      )}

      {open && (
        <div
          className="card-3d"
          style={{
            position: 'fixed',
            bottom: '1.25rem',
            right: '1.25rem',
            width: 'min(360px, calc(100vw - 2rem))',
            zIndex: 950,
            padding: '1rem',
            border: '1px solid rgba(245, 158, 11, 0.4)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#fbbf24' }}>
              <Bot size={17} /> TripSplit AI Copilot
            </strong>
            <button type="button" className="ghost-btn" onClick={() => setOpen(false)} aria-label="Close AI assistant">
              <X size={16} />
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.65rem' }}>
            {['Budget status', 'Top category', 'Who owes whom?'].map((chip) => (
              <button
                key={chip}
                type="button"
                className="ghost-btn"
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.55rem' }}
                onClick={() => askAssistant(chip)}
              >
                {chip}
              </button>
            ))}
          </div>

          <div
            style={{
              maxHeight: '210px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
              marginBottom: '0.65rem'
            }}
          >
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                  padding: '0.5rem 0.7rem',
                  borderRadius: '12px',
                  fontSize: '0.84rem',
                  background:
                    m.role === 'user'
                      ? 'rgba(245, 158, 11, 0.2)'
                      : 'rgba(255, 255, 255, 0.06)',
                  border:
                    m.role === 'user'
                      ? '1px solid rgba(245, 158, 11, 0.35)'
                      : '1px solid rgba(255, 255, 255, 0.06)'
                }}
              >
                {m.text}
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.4rem' }}>
            <input
              type="text"
              placeholder="Ask about your trip..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              style={{ marginBottom: 0, fontSize: '0.85rem' }}
            />
            <button type="submit" className="primary-btn-sm">
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}