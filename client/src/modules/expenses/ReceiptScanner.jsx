import React, { useRef, useState } from 'react';
import { Camera, Sparkles, Loader2 } from 'lucide-react';

function parseReceiptText(rawText = '', fallbackName = 'Scanned Bill') {
  const cleanedLines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const amountMatches = [...rawText.matchAll(/(?:₹|rs\.?|inr|\$)?\s*(\d{1,6}(?:,\d{3})*(?:\.\d{1,2})?)/gi)];
  let extractedAmount = null;

  if (amountMatches.length > 0) {
    const nums = amountMatches
      .map((m) => parseFloat(m[1].replace(/,/g, '')))
      .filter((n) => Number.isFinite(n) && n > 0 && n < 500000);
    if (nums.length > 0) {
      extractedAmount = Math.max(...nums);
    }
  }

  const candidateTitle =
    cleanedLines.find((line) => /[a-zA-Z]{3,}/.test(line) && !/total|tax|gst|amount|date|receipt/i.test(line)) ||
    fallbackName.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');

  return {
    title: candidateTitle.slice(0, 60),
    amount: extractedAmount
  };
}

export default function ReceiptScanner({ onExtracted }) {
  const fileInputRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanning(true);
    setStatus('Reading receipt...');

    try {
      const tesseractModule = await import('tesseract.js').catch(() => null);
      if (tesseractModule?.recognize) {
        const result = await tesseractModule.recognize(file, 'eng');
        const text = result?.data?.text || '';
        const parsed = parseReceiptText(`${text}\n${note}`, file.name);
        onExtracted?.(parsed);
        setStatus(
          parsed.amount
            ? `Extracted "${parsed.title}" • ₹${parsed.amount}`
            : `Extracted "${parsed.title}"`
        );
      } else {
        const parsed = parseReceiptText(note, file.name);
        onExtracted?.(parsed);
        setStatus(`Attached "${parsed.title}" — confirm amount below`);
      }
    } catch {
      const parsed = parseReceiptText(note, file.name);
      onExtracted?.(parsed);
      setStatus(`Attached "${parsed.title}"`);
    } finally {
      setScanning(false);
      e.target.value = '';
    }
  };

  const handleQuickNoteScan = () => {
    if (!note.trim()) return;
    const parsed = parseReceiptText(note, 'Bill Note');
    onExtracted?.(parsed);
    setStatus(
      parsed.amount
        ? `Parsed "${parsed.title}" • ₹${parsed.amount}`
        : `Parsed "${parsed.title}"`
    );
  };

  return (
    <div
      style={{
        background: 'rgba(245, 158, 11, 0.07)',
        border: '1px dashed rgba(245, 158, 11, 0.35)',
        borderRadius: '12px',
        padding: '0.7rem',
        marginBottom: '0.75rem'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
        <small style={{ color: '#fbbf24', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <Sparkles size={14} /> Smart Receipt / Bill Fill
        </small>
        <button
          type="button"
          className="ghost-btn"
          style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}
          disabled={scanning}
          onClick={() => fileInputRef.current?.click()}
        >
          {scanning ? <Loader2 size={14} /> : <Camera size={14} />}
          {scanning ? 'Scanning...' : 'Upload Receipt'}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
      </div>

      <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.5rem' }}>
        <input
          type="text"
          placeholder="Paste bill text or note (e.g., Ferry & Dinner ₹1250)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          style={{ marginBottom: 0, fontSize: '0.85rem' }}
        />
        <button
          type="button"
          className="secondary-btn"
          style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem', whiteSpace: 'nowrap' }}
          onClick={handleQuickNoteScan}
        >
          Parse
        </button>
      </div>

      {status && (
        <small className="muted" style={{ display: 'block', marginTop: '0.4rem' }}>
          {status}
        </small>
      )}
    </div>
  );
}