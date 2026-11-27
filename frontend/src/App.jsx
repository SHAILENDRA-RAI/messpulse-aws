import { useCallback, useEffect, useMemo, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const MEALS = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];
const LOCATIONS = ['Main Mess', 'Boys Hostel Mess', 'Girls Hostel Mess', 'Other'];

function Stars({ value, onChange, label }) {
  return (
    <div className="rating-row">
      <span className="rating-label">{label}</span>
      <div className="stars" role="group" aria-label={`${label} rating`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className={star <= value ? 'star selected' : 'star'}
            aria-label={`${star} out of 5`}
            onClick={() => onChange(star)}
          >★</button>
        ))}
      </div>
    </div>
  );
}

function Metric({ label, value, hint }) {
  return <div className="metric-card"><span>{label}</span><strong>{value}</strong><small>{hint}</small></div>;
}

function App() {
  const [form, setForm] = useState({
    meal: 'Lunch', location: 'Main Mess', rating: 5,
    taste: 5, hygiene: 5, freshness: 5, comment: ''
  });
  const [feedback, setFeedback] = useState([]);
  const [stats, setStats] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const apiReady = Boolean(API_BASE);

  const refresh = useCallback(async () => {
    if (!API_BASE) return;
    setLoading(true);
    try {
      const [feedbackResponse, statsResponse] = await Promise.all([
        fetch(`${API_BASE}/feedback`), fetch(`${API_BASE}/stats`)
      ]);
      if (!feedbackResponse.ok || !statsResponse.ok) throw new Error('Could not load live data from AWS.');
      const feedbackData = await feedbackResponse.json();
      const statsData = await statsResponse.json();
      setFeedback(feedbackData.feedback || []);
      setStats(statsData);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not connect to the AWS API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    if (!API_BASE) return undefined;
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, [refresh]);

  const mealRows = useMemo(() => MEALS.map((meal) => ({
    meal,
    ...(stats?.mealBreakdown?.[meal] || { count: 0, averageRating: 0 })
  })), [stats]);

  function updateRating(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submitFeedback(event) {
    event.preventDefault();
    setNotice('');
    setError('');
    if (!API_BASE) {
      setError('Connect the deployed AWS API first. Add VITE_API_URL to frontend/.env before submitting real feedback.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await fetch(`${API_BASE}/feedback`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await result.json();
      if (!result.ok) throw new Error(data.error || 'Submission failed.');
      setNotice('Your feedback has been saved to AWS. Thank you.');
      setForm({ meal: 'Lunch', location: 'Main Mess', rating: 5, taste: 5, hygiene: 5, freshness: 5, comment: '' });
      await refresh();
    } catch (err) {
      setError(err.message || 'Could not submit feedback.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="MessPulse home"><span className="brand-mark">M</span><span>Mess<span className="brand-accent">Pulse</span></span></a>
        <div className="topbar-right"><span className="live-dot" /> LIVE CAMPUS FEEDBACK</div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">CAMPUS FOOD, BETTER EVERY DAY</div>
            <h1>Your mess.<br /><em>Your voice.</em></h1>
            <p>Share quick, anonymous feedback about every meal. See what students think and help the mess team focus on what needs to improve.</p>
            <a className="hero-link" href="#feedback-form">Rate your latest meal <span>↘</span></a>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <div className="plate"><div className="plate-inner"><span className="food food-one"/><span className="food food-two"/><span className="food food-three"/><span className="food food-four"/><span className="food food-five"/></div></div>
            <div className="floating-note note-top">✦ Student powered</div>
            <div className="floating-note note-bottom"><b>100%</b><small>Anonymous</small></div>
          </div>
        </section>

        {!apiReady && <div className="setup-banner"><b>Setup mode:</b> the interface is ready, but the AWS API is not connected. Deploy the backend and set <code>VITE_API_URL</code> to enable live submissions.</div>}
        {error && <div className="alert error-alert">{error}</div>}
        {notice && <div className="alert success-alert">{notice}</div>}

        <section className="dashboard-section">
          <div className="section-heading"><div><div className="eyebrow">THE CAMPUS PULSE</div><h2>What students are saying</h2></div><button className="refresh-button" onClick={refresh} disabled={!apiReady || loading}>{loading ? 'Updating…' : '↻ Refresh'}</button></div>
          <div className="metrics-grid">
            <Metric label="FEEDBACK RECEIVED" value={stats?.total ?? '—'} hint="Student responses" />
            <Metric label="OVERALL RATING" value={stats ? `${stats.averageRating}/5` : '—'} hint="Average meal score" />
            <Metric label="NEEDS ATTENTION" value={stats?.lowRatingCount ?? '—'} hint="Ratings of 1 or 2" />
          </div>
          <div className="insights-grid">
            <div className="panel meal-panel"><div className="panel-title"><h3>Meal-wise ratings</h3><span>AVERAGE / 5</span></div>
              {mealRows.map((row) => <div className="meal-row" key={row.meal}><div className="meal-meta"><span>{row.meal}</span><b>{row.averageRating ? `${row.averageRating} / 5` : 'No ratings'}</b></div><div className="bar-track"><div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, row.averageRating * 20))}%` }} /></div><small>{row.count} responses</small></div>)}
            </div>
            <div className="panel location-panel"><div className="panel-title"><h3>Feedback by location</h3><span>RESPONSES</span></div>
              {LOCATIONS.map((location) => <div className="location-row" key={location}><span>{location}</span><b>{stats?.locationBreakdown?.[location] ?? '—'}</b></div>)}
              <p className="privacy-note">Individual student identities are not collected.</p>
            </div>
          </div>
        </section>

        <section className="feedback-grid" id="feedback-form">
          <div className="form-intro"><div className="eyebrow">TAKES LESS THAN A MINUTE</div><h2>How was your<br /><em>last meal?</em></h2><p>Your honest feedback helps identify recurring issues with taste, hygiene, freshness and meal quality.</p><div className="privacy-card"><span>◉</span><div><b>Private by design</b><small>No name, phone number or student ID is requested.</small></div></div></div>
          <form className="panel feedback-form" onSubmit={submitFeedback}>
            <div className="form-top"><h3>Share feedback</h3><span>01 / 01</span></div>
            <div className="form-pair"><label>Meal<select value={form.meal} onChange={(e) => setForm({ ...form, meal: e.target.value })}>{MEALS.map((meal) => <option key={meal}>{meal}</option>)}</select></label><label>Mess / location<select value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>{LOCATIONS.map((location) => <option key={location}>{location}</option>)}</select></label></div>
            <div className="rating-block"><div className="rating-header"><b>Overall experience</b><span>Required</span></div><Stars label="Overall" value={form.rating} onChange={(v) => updateRating('rating', v)} /></div>
            <div className="rating-block compact-ratings"><div className="rating-header"><b>Rate the details</b><span>1 = Poor · 5 = Great</span></div><Stars label="Taste" value={form.taste} onChange={(v) => updateRating('taste', v)} /><Stars label="Hygiene" value={form.hygiene} onChange={(v) => updateRating('hygiene', v)} /><Stars label="Freshness" value={form.freshness} onChange={(v) => updateRating('freshness', v)} /></div>
            <label className="comment-label">Anything to add? <span>Optional</span><textarea maxLength={250} rows={3} placeholder="Tell us what worked well or what should improve…" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} /></label>
            <div className="form-footer"><small>{form.comment.length}/250 characters</small><button className="submit-button" disabled={submitting || !apiReady}>{submitting ? 'Submitting…' : 'Submit feedback ↗'}</button></div>
          </form>
        </section>

        <section className="recent-section"><div className="section-heading"><div><div className="eyebrow">COMMUNITY VOICE</div><h2>Recent feedback</h2></div><span className="auto-label">AUTO-REFRESHES EVERY 30 SEC</span></div>
          <div className="recent-list">{feedback.length ? feedback.slice(0, 8).map((item) => <article className="recent-item" key={item.feedbackId}><div className="recent-score">{item.rating}<small>/5</small></div><div className="recent-content"><div className="recent-meta"><b>{item.meal}</b><span>{item.location}</span><time>{new Date(item.createdAt).toLocaleString()}</time></div><p>{item.comment || 'Rating submitted without a comment.'}</p></div></article>) : <div className="empty-state">{apiReady ? 'No feedback has been submitted yet. Be the first to share yours.' : 'Recent student feedback will appear here once the AWS API is connected.'}</div>}</div>
        </section>
      </main>
      <footer><span className="footer-brand">MessPulse</span><span>Built to make campus dining better, one response at a time.</span><span>Powered by AWS serverless services</span></footer>
    </div>
  );
}

export default App;
