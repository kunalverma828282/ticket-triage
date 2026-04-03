import React, { useState, useEffect, useCallback } from 'react';

const API = import.meta.env.VITE_API_URL || '';

// ── Priority metadata ──────────────────────────────────────────────────────────
const PRIORITY_META = {
  P0: { label: 'P0 Critical', color: 'var(--red)', bg: 'var(--red-dim)', dot: '#ff4d6d' },
  P1: { label: 'P1 High',     color: 'var(--orange)', bg: 'var(--orange-dim)', dot: '#ff8c42' },
  P2: { label: 'P2 Medium',   color: 'var(--yellow)', bg: 'var(--yellow-dim)', dot: '#ffd166' },
  P3: { label: 'P3 Low',      color: 'var(--blue)', bg: 'var(--blue-dim)', dot: '#6ec6f5' },
};

const CATEGORY_COLORS = {
  Billing: 'var(--accent)',
  Technical: 'var(--red)',
  Account: 'var(--blue)',
  'Feature Request': 'var(--purple)',
  Other: 'var(--text-muted)',
};

// ── Small components ───────────────────────────────────────────────────────────
function Badge({ children, color, bg }) {
  return (
    <span style={{
      fontFamily: 'var(--mono)', fontSize: '11px', fontWeight: 700,
      padding: '3px 8px', borderRadius: '4px',
      color, backgroundColor: bg, border: `1px solid ${color}22`,
      letterSpacing: '0.04em', whiteSpace: 'nowrap'
    }}>{children}</span>
  );
}

function PriorityBadge({ priority }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.P3;
  return <Badge color={meta.color} bg={meta.bg}>{meta.label}</Badge>;
}

function CategoryBadge({ category }) {
  const color = CATEGORY_COLORS[category] || 'var(--text-muted)';
  return <Badge color={color} bg={color + '18'}>{category}</Badge>;
}

function ConfidenceBar({ value }) {
  const pct = Math.round(value * 100);
  const color = pct >= 70 ? 'var(--accent)' : pct >= 40 ? 'var(--yellow)' : 'var(--text-muted)';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ flex: 1, height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, transition: 'width 0.5s ease', borderRadius: 2 }} />
      </div>
      <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color, minWidth: 36 }}>{pct}%</span>
    </div>
  );
}

function Keyword({ word }) {
  return (
    <span style={{
      fontFamily: 'var(--mono)', fontSize: '11px',
      padding: '2px 7px', borderRadius: 4,
      background: 'var(--surface2)', color: 'var(--accent)',
      border: '1px solid var(--border)', letterSpacing: '0.02em'
    }}>{word}</span>
  );
}

function SecurityAlert({ rule }) {
  if (!rule) return null;
  const isSecure = rule.tag === 'SECURITY_ESCALATION';
  return (
    <div style={{
      padding: '10px 14px', borderRadius: 'var(--radius)',
      background: isSecure ? 'var(--red-dim)' : 'var(--orange-dim)',
      border: `1px solid ${isSecure ? 'var(--red)' : 'var(--orange)'}44`,
      display: 'flex', alignItems: 'center', gap: 10
    }}>
      <span style={{ fontSize: 16 }}>{isSecure ? '🔴' : '🟠'}</span>
      <div>
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700,
          color: isSecure ? 'var(--red)' : 'var(--orange)', letterSpacing: '0.06em' }}>
          CUSTOM RULE: {rule.tag.replace(/_/g, ' ')}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
          {rule.name} — auto-escalated by classification engine
        </div>
      </div>
    </div>
  );
}

// ── Analysis result panel ──────────────────────────────────────────────────────
function ResultPanel({ result }) {
  if (!result) return null;
  return (
    <div style={{
      background: 'var(--surface)', border: '1px solid var(--border-bright)',
      borderRadius: 'var(--radius)', padding: 24,
      animation: 'fadeIn 0.3s ease', display: 'flex', flexDirection: 'column', gap: 18
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>
          ANALYSIS RESULT
        </span>
        <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)' }}>
          ID #{result.id}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Category</div>
          <CategoryBadge category={result.category} />
        </div>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Priority</div>
          <PriorityBadge priority={result.priority} />
        </div>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Urgency</div>
          <span style={{
            fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 700,
            color: result.isUrgent ? 'var(--red)' : 'var(--text-muted)',
          }}>
            {result.isUrgent ? '⚡ URGENT' : '— Normal'}
          </span>
        </div>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Confidence</div>
          <ConfidenceBar value={result.confidence} />
        </div>
      </div>

      {result.customRule && <SecurityAlert rule={result.customRule} />}

      {result.keywords?.length > 0 && (
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Detected Keywords</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {result.keywords.map((kw, i) => <Keyword key={i} word={kw} />)}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Ticket list row ────────────────────────────────────────────────────────────
function TicketRow({ ticket }) {
  const [expanded, setExpanded] = useState(false);
  const meta = PRIORITY_META[ticket.priority] || PRIORITY_META.P3;
  const date = new Date(ticket.createdAt + 'Z').toLocaleString();

  return (
    <div style={{
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius)', overflow: 'hidden',
      animation: 'slideIn 0.25s ease',
      transition: 'border-color 0.15s'
    }}
    onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-bright)'}
    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
    >
      <div
        onClick={() => setExpanded(v => !v)}
        style={{ padding: '12px 16px', cursor: 'pointer', display: 'grid',
          gridTemplateColumns: '14px 1fr auto auto auto', gap: 12, alignItems: 'center' }}
      >
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: meta.dot, flexShrink: 0 }} />
        <span style={{ fontSize: 13, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {ticket.message}
        </span>
        <CategoryBadge category={ticket.category} />
        <PriorityBadge priority={ticket.priority} />
        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)', whiteSpace: 'nowrap' }}>
          {date}
        </span>
      </div>

      {expanded && (
        <div style={{ padding: '0 16px 16px', borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 10, lineHeight: 1.6 }}>
            {ticket.message}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: ticket.customRule ? 10 : 0 }}>
            {ticket.keywords?.map((kw, i) => <Keyword key={i} word={kw} />)}
          </div>
          {ticket.customRule && <div style={{ marginTop: 10 }}><SecurityAlert rule={ticket.customRule} /></div>}
        </div>
      )}
    </div>
  );
}

// ── Main App ───────────────────────────────────────────────────────────────────
export default function App() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);

  const fetchTickets = useCallback(async () => {
    try {
      const res = await fetch(`${API}/tickets`);
      if (!res.ok) throw new Error('Failed to load tickets');
      setTickets(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setTicketsLoading(false);
    }
  }, []);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  async function handleSubmit() {
    if (!message.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`${API}/tickets/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      setResult(data);
      setTickets(prev => [data, ...prev]);
      setMessage('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit();
  }

  const charCount = message.length;
  const overLimit = charCount > 5000;

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '40px 24px 80px' }}>

      {/* Header */}
      <div style={{ marginBottom: 36 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: 'linear-gradient(135deg, var(--accent) 0%, #00b37d 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16
          }}>🎫</div>
          <h1 style={{ fontFamily: 'var(--mono)', fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em' }}>
            ticket<span style={{ color: 'var(--accent)' }}>triage</span>
          </h1>
        </div>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', paddingLeft: 44 }}>
          AI-powered support ticket classifier — no external APIs
        </p>
      </div>

      {/* Submit form */}
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 8, padding: 20, marginBottom: 24
      }}>
        <label style={{ fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--text-muted)',
          letterSpacing: '0.08em', display: 'block', marginBottom: 10 }}>
          NEW TICKET MESSAGE
        </label>
        <textarea
          value={message}
          onChange={e => setMessage(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Describe the issue... (⌘+Enter to submit)"
          rows={5}
          style={{
            width: '100%', background: 'var(--bg)', border: `1px solid ${overLimit ? 'var(--red)' : 'var(--border)'}`,
            borderRadius: 'var(--radius)', padding: '12px 14px',
            color: 'var(--text)', fontFamily: 'var(--sans)', fontSize: 14,
            resize: 'vertical', outline: 'none', lineHeight: 1.6,
            transition: 'border-color 0.15s'
          }}
          onFocus={e => { if (!overLimit) e.target.style.borderColor = 'var(--accent)'; }}
          onBlur={e => { e.target.style.borderColor = overLimit ? 'var(--red)' : 'var(--border)'; }}
        />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: overLimit ? 'var(--red)' : 'var(--text-dim)' }}>
            {charCount}/5000
          </span>
          <button
            onClick={handleSubmit}
            disabled={loading || !message.trim() || overLimit}
            style={{
              padding: '9px 22px', borderRadius: 'var(--radius)',
              background: loading ? 'var(--surface2)' : 'var(--accent)',
              color: loading ? 'var(--text-muted)' : '#000',
              border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700,
              letterSpacing: '0.06em', transition: 'all 0.15s',
              opacity: (!message.trim() || overLimit) ? 0.4 : 1
            }}
          >
            {loading ? '● ANALYZING...' : 'ANALYZE →'}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          padding: '12px 16px', borderRadius: 'var(--radius)', marginBottom: 20,
          background: 'var(--red-dim)', border: '1px solid var(--red)44',
          color: 'var(--red)', fontFamily: 'var(--mono)', fontSize: 12
        }}>
          ✕ {error}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 8, padding: 24, marginBottom: 24,
          display: 'flex', flexDirection: 'column', gap: 12
        }}>
          {[80, 55, 70].map((w, i) => (
            <div key={i} style={{
              height: 14, width: `${w}%`, borderRadius: 4,
              background: 'var(--surface2)', animation: 'pulse 1.2s infinite',
              animationDelay: `${i * 0.15}s`
            }} />
          ))}
        </div>
      )}

      {/* Result */}
      {result && !loading && <div style={{ marginBottom: 24 }}><ResultPanel result={result} /></div>}

      {/* Ticket list */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>
            RECENT TICKETS
          </span>
          <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          {!ticketsLoading && (
            <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)' }}>
              {tickets.length} total
            </span>
          )}
        </div>

        {ticketsLoading ? (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)',
            fontFamily: 'var(--mono)', fontSize: 12, animation: 'pulse 1.2s infinite' }}>
            Loading...
          </div>
        ) : tickets.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-dim)',
            fontFamily: 'var(--mono)', fontSize: 12, border: '1px dashed var(--border)', borderRadius: 8 }}>
            No tickets yet. Submit one above to get started.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {tickets.map(t => <TicketRow key={t.id} ticket={t} />)}
          </div>
        )}
      </div>
    </div>
  );
}
