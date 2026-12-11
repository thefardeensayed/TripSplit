import React, { useMemo, useState } from 'react';
import {
  Smartphone,
  Copy,
  Check,
  CheckCircle2,
  X,
  QrCode,
  ExternalLink
} from 'lucide-react';

function buildUpiUri({ upiId, payeeName, amount, note }) {
  const cleanPa = encodeURIComponent(String(upiId || '').trim());
  const cleanPn = encodeURIComponent(String(payeeName || 'TripSplit Member').trim());
  const cleanAm = encodeURIComponent(Number(amount || 0).toFixed(2));
  const cleanTn = encodeURIComponent(String(note || 'TripSplit Settlement').trim());
  return `upi://pay?pa=${cleanPa}&pn=${cleanPn}&am=${cleanAm}&cu=INR&tn=${cleanTn}`;
}

export default function UpiSettlementModal({
  tx,
  tripTitle,
  defaultUpiHandle = 'traveler@okaxis',
  onMarkSettled,
  onClose
}) {
  const [upiId, setUpiId] = useState(defaultUpiHandle);
  const [copiedKey, setCopiedKey] = useState('');
  const [qrError, setQrError] = useState(false);

  const upiUri = useMemo(
    () =>
      buildUpiUri({
        upiId,
        payeeName: tx?.to,
        amount: tx?.amount,
        note: `${tripTitle || 'TripSplit'}: ${tx?.from} -> ${tx?.to}`
      }),
    [upiId, tx, tripTitle]
  );

  const qrUrl = useMemo(
    () =>
      `https://api.qrserver.com/v1/create-qr-code/?size=210x210&data=${encodeURIComponent(
        upiUri
      )}`,
    [upiUri]
  );

  if (!tx) return null;

  const copyValue = async (label, value) => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedKey(label);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleLaunchUpiApp = () => {
    if (!upiId.trim()) return;
    window.location.href = upiUri;
  };

  return (
    <div className="wizard-backdrop" onClick={onClose}>
      <div
        className="wizard-card card-3d"
        style={{ maxWidth: '460px', width: '100%' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.5rem'
          }}
        >
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Smartphone size={20} color="#ea580c" /> One-Tap UPI Settlement
          </h3>
          <button
            type="button"
            className="ghost-btn"
            style={{ padding: '0.3rem 0.5rem' }}
            onClick={onClose}
            aria-label="Close UPI modal"
          >
            <X size={16} />
          </button>
        </div>

        <p className="subtitle" style={{ marginBottom: '1rem' }}>
          <strong>{tx.from}</strong> pays <strong>{tx.to}</strong>{' '}
          <span className="amount-pill">₹{Number(tx.amount).toLocaleString()}</span>
        </p>

        {/* Receiver UPI Handle Input */}
        <div style={{ marginBottom: '0.85rem' }}>
          <label
            style={{
              display: 'block',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: '#7c2d12',
              marginBottom: '0.3rem'
            }}
          >
            {tx.to}&apos;s UPI ID
          </label>
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <input
              type="text"
              value={upiId}
              onChange={(e) => {
                setUpiId(e.target.value);
                setQrError(false);
              }}
              placeholder="name@okaxis"
              style={{ flex: 1 }}
            />
            <button
              type="button"
              className="ghost-btn"
              onClick={() => copyValue('upi', upiId)}
              title="Copy UPI ID"
            >
              {copiedKey === 'upi' ? <Check size={15} /> : <Copy size={15} />}
              {copiedKey === 'upi' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        {/* QR Code & Summary Box */}
        <div
          className="summary-box"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '1rem',
            padding: '0.9rem'
          }}
        >
          <div
            style={{
              width: '116px',
              height: '116px',
              flexShrink: 0,
              borderRadius: '12px',
              background: '#ffffff',
              border: '1px solid #fed7aa',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden'
            }}
          >
            {!qrError ? (
              <img
                src={qrUrl}
                alt={`UPI QR for ₹${tx.amount}`}
                style={{ width: '108px', height: '108px', objectFit: 'contain' }}
                onError={() => setQrError(true)}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: '0.4rem' }}>
                <QrCode size={28} color="#ea580c" style={{ margin: '0 auto 0.25rem' }} />
                <small className="muted" style={{ fontSize: '0.7rem', display: 'block' }}>
                  Scan in UPI app
                </small>
              </div>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: '0 0 0.25rem', fontSize: '0.84rem' }}>
              <strong>Payee:</strong> {tx.to}
            </p>
            <p style={{ margin: '0 0 0.25rem', fontSize: '0.84rem' }}>
              <strong>Amount:</strong> ₹{Number(tx.amount).toLocaleString()}
            </p>
            <p
              className="muted"
              style={{
                margin: 0,
                fontSize: '0.74rem',
                wordBreak: 'break-all'
              }}
            >
              {upiUri}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="primary-btn"
              style={{
                flex: 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem'
              }}
              onClick={handleLaunchUpiApp}
            >
              <ExternalLink size={15} /> Open UPI App
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => copyValue('amount', tx.amount)}
            >
              {copiedKey === 'amount' ? <Check size={15} /> : <Copy size={15} />}
              ₹{Number(tx.amount).toLocaleString()}
            </button>
          </div>

          <button
            type="button"
            className="secondary-btn"
            style={{
              width: '100%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem'
            }}
            onClick={() => {
              onMarkSettled(tx, upiId);
              onClose();
            }}
          >
            <CheckCircle2 size={15} /> Mark Payment as Settled
          </button>
        </div>
      </div>
    </div>
  );
}