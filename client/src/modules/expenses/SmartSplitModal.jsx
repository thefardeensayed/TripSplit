import React, { useState } from 'react';
import { Split, X, BookmarkPlus } from 'lucide-react';

export default function SmartSplitModal({
  members = [],
  splitRules = [],
  onSaveRule,
  onConfirmSplit,
  onClose
}) {
  const memberNames = (members || []).map((m) => (typeof m === 'string' ? m : m?.name)).filter(Boolean);
  const safeMembers = memberNames.length > 0 ? memberNames : ['You (Organizer)'];

  const [title, setTitle] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [paidBy, setPaidBy] = useState(safeMembers[0]);
  const [paidViaPool, setPaidViaPool] = useState(false);
  const [splitMode, setSplitMode] = useState('EQUAL'); // EQUAL | CUSTOM
  const [selectedNames, setSelectedNames] = useState(safeMembers);
  const [customShares, setCustomShares] = useState(() =>
    Object.fromEntries(safeMembers.map((name) => [name, '']))
  );
  const [ruleName, setRuleName] = useState('');
  const [error, setError] = useState('');

  const numericTotal = Number(totalAmount) || 0;

  const toggleMember = (name) => {
    setSelectedNames((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const applySavedRule = (rule) => {
    const validTargets = (rule.targets || []).filter((n) => safeMembers.includes(n));
    if (validTargets.length > 0) {
      setSelectedNames(validTargets);
      setSplitMode('EQUAL');
      setError('');
    }
  };

  const handleSavePreset = () => {
    const cleanRule = ruleName.trim();
    if (!cleanRule || selectedNames.length === 0) return;
    onSaveRule?.({
      id: `rule_${Date.now()}`,
      name: cleanRule,
      targets: selectedNames
    });
    setRuleName('');
  };

  const buildSplits = () => {
    if (splitMode === 'CUSTOM') {
      return safeMembers.map((name) => ({
        name,
        amountOwed: Number(customShares[name]) || 0
      }));
    }

    const targets = selectedNames.length > 0 ? selectedNames : safeMembers;
    const each = Math.round((numericTotal / targets.length) * 100) / 100;
    return targets.map((name) => ({
      name,
      amountOwed: each
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || numericTotal <= 0) {
      setError('Enter an expense title and a valid positive amount.');
      return;
    }

    const splits = buildSplits();
    if (splits.length === 0) {
      setError('Select at least one member to split with.');
      return;
    }

    onConfirmSplit?.({
      title: title.trim(),
      amount: numericTotal,
      category,
      paidBy,
      paidViaPool,
      splits
    });
    onClose?.();
  };

  return (
    <div className="wizard-backdrop">
      <form className="wizard-card card-3d" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0 }}>
            <Split size={18} color="#fbbf24" /> Smart Group Split
          </h3>
          <button type="button" className="ghost-btn" onClick={onClose} aria-label="Close split modal">
            <X size={18} />
          </button>
        </div>

        <p className="subtitle">Split equally among a sub-group or enter custom amounts per person.</p>

        {splitRules.length > 0 && (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            {splitRules.map((rule) => (
              <button
                key={rule.id}
                type="button"
                className="ghost-btn"
                style={{ fontSize: '0.78rem', padding: '0.3rem 0.6rem' }}
                onClick={() => applySavedRule(rule)}
              >
                Preset: {rule.name}
              </button>
            ))}
          </div>
        )}

        <input
          type="text"
          placeholder="Bill / Expense Title (e.g., Seafood Dinner)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ marginBottom: '0.65rem' }}
        />

        <div className="row-2" style={{ marginBottom: '0.65rem' }}>
          <input
            type="number"
            min="1"
            step="any"
            placeholder="Total Amount (₹)"
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
          />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option>Food</option>
            <option>Stay</option>
            <option>Transit</option>
            <option>Activities</option>
          </select>
        </div>

        <select
          value={paidBy}
          onChange={(e) => setPaidBy(e.target.value)}
          style={{ marginBottom: '0.65rem' }}
        >
          {safeMembers.map((name) => (
            <option key={name} value={name}>Paid by: {name}</option>
          ))}
        </select>

        <label className="checkbox-row" style={{ marginBottom: '0.75rem' }}>
          <input
            type="checkbox"
            checked={paidViaPool}
            onChange={(e) => setPaidViaPool(e.target.checked)}
          />
          <span>Paid from Shared UPI Kitty</span>
        </label>

        <div className="row-2" style={{ marginBottom: '0.75rem' }}>
          <button
            type="button"
            className={splitMode === 'EQUAL' ? 'primary-btn-sm' : 'ghost-btn'}
            onClick={() => setSplitMode('EQUAL')}
          >
            Equal Sub-Group
          </button>
          <button
            type="button"
            className={splitMode === 'CUSTOM' ? 'primary-btn-sm' : 'ghost-btn'}
            onClick={() => setSplitMode('CUSTOM')}
          >
            Custom Amounts
          </button>
        </div>

        {splitMode === 'EQUAL' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '0.75rem' }}>
            {safeMembers.map((name) => (
              <label key={name} className="checkbox-row">
                <input
                  type="checkbox"
                  checked={selectedNames.includes(name)}
                  onChange={() => toggleMember(name)}
                />
                <span>{name}</span>
              </label>
            ))}

            <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.35rem' }}>
              <input
                type="text"
                placeholder="Save sub-group preset (e.g., Bike Squad)"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                style={{ marginBottom: 0 }}
              />
              <button type="button" className="secondary-btn" onClick={handleSavePreset}>
                <BookmarkPlus size={15} /> Save
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '0.75rem' }}>
            {safeMembers.map((name) => (
              <div key={name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.9rem' }}>{name}</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="₹ 0"
                  value={customShares[name] ?? ''}
                  onChange={(e) =>
                    setCustomShares((prev) => ({ ...prev, [name]: e.target.value }))
                  }
                  style={{ maxWidth: '120px', marginBottom: 0 }}
                />
              </div>
            ))}
          </div>
        )}

        {error && (
          <p className="text-danger" style={{ fontSize: '0.85rem', marginBottom: '0.6rem' }}>
            {error}
          </p>
        )}

        <button type="submit" className="primary-btn">Apply Split & Log Expense</button>
      </form>
    </div>
  );
}