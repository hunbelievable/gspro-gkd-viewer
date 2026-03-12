import { useState } from 'react';
import type { RoundData } from '../types/shots';
import { parseSGTText } from '../utils/shotParser';
import { STANDARD_TEES } from '../types/gkd';

interface Props {
  roundData: RoundData | null;
  onLoad: (data: RoundData) => void;
  onClear: () => void;
}

export function ShotLoader({ roundData, onLoad, onClear }: Props) {
  const [open, setOpen]     = useState(false);
  const [text, setText]     = useState('');
  const [player, setPlayer] = useState('');
  const [teeType, setTeeType] = useState('White');
  const [error, setError]   = useState('');

  const handleSubmit = () => {
    try {
      const data = parseSGTText(text.trim(), player.trim() || 'Player', teeType);
      onLoad(data);
      setOpen(false);
      setText('');
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Parse error');
    }
  };

  const handleClose = () => { setOpen(false); setError(''); };

  /* ── Loaded state ── */
  if (roundData) {
    return (
      <div className="shot-badge">
        <span className="shot-badge__icon">🏌️</span>
        <span className="shot-badge__player">{roundData.player}</span>
        <span className="shot-badge__sep">·</span>
        <span className="shot-badge__tee">{roundData.teeType} tees</span>
        <span className="shot-badge__sep">·</span>
        <span className="shot-badge__count">{roundData.holes.length} holes</span>
        <button className="shot-badge__clear" onClick={onClear} title="Clear shot data">✕</button>
      </div>
    );
  }

  /* ── Modal open ── */
  if (open) {
    return (
      <div className="shot-modal-overlay" onClick={handleClose}>
        <div className="shot-modal" onClick={e => e.stopPropagation()}>
          <div className="shot-modal__header">
            <h3>Load Shot Data</h3>
            <button className="shot-modal__close" onClick={handleClose}>✕</button>
          </div>
          <p className="shot-modal__hint">
            Open the SGT portal scorecard, click the <strong>Shot Data</strong> tab,
            select all text (⌘A), copy, and paste below.
          </p>
          <div className="shot-modal__fields">
            <input
              className="shot-modal__input"
              placeholder="Player name (optional)"
              value={player}
              onChange={e => setPlayer(e.target.value)}
            />
            <select
              className="shot-modal__select"
              value={teeType}
              onChange={e => setTeeType(e.target.value)}
            >
              {STANDARD_TEES.map(t => (
                <option key={t} value={t}>{t} tees</option>
              ))}
            </select>
          </div>
          <textarea
            className="shot-modal__textarea"
            placeholder="Paste SGT shot data here…"
            value={text}
            onChange={e => setText(e.target.value)}
            rows={10}
            autoFocus
          />
          {error && <p className="shot-modal__error">⚠ {error}</p>}
          <div className="shot-modal__actions">
            <button className="shot-modal__cancel" onClick={handleClose}>Cancel</button>
            <button
              className="shot-modal__submit"
              onClick={handleSubmit}
              disabled={!text.trim()}
            >
              Load Shots
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ── Default button ── */
  return (
    <button className="shot-load-btn" onClick={() => setOpen(true)}>
      📊 Load Shot Data
    </button>
  );
}
