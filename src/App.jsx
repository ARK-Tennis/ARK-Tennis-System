import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiGet, apiPost } from './api.js';
import WeatherBanner from './WeatherBanner.jsx';
import CancelledBanner from './CancelledBanner.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PAYMENT_METHODS = [
  { id: 'venmo', label: 'Venmo' },
  { id: 'zelle', label: 'Zelle' },
  { id: 'other', label: 'Other' },
];

export default function App() {
  const navigate = useNavigate();
  const [category, setCategory] = useState('Junior'); // 'Junior' | 'Adult' | 'Packs'
  const [clinics, setClinics] = useState([]);
  const [loadingClinics, setLoadingClinics] = useState(true);
  const [grips, setGrips] = useState([]);
  const [selected, setSelected] = useState(null);
  const [unlockedClinics, setUnlockedClinics] = useState([]); // clinicIds unlocked this session

  useEffect(() => {
    if (category === 'Packs') return;
    setLoadingClinics(true);
    apiGet('clinics', { category }).then((data) => {
      setClinics(Array.isArray(data) ? data : []);
      setLoadingClinics(false);
    });
  }, [category]);

  useEffect(() => {
    apiGet('grips').then((data) => setGrips(Array.isArray(data) ? data : []));
  }, []);

  return (
    <div className="page">
      <header className="site-header">
        <img src="/logo.png" alt="ARK Tennis" className="brand-logo" />
        <p>Book a clinic, string a racket, get on court.</p>
        <div className="net-cord" />
      </header>

      <WeatherBanner />
      <CancelledBanner />

      <div className="category-toggle">
        <button
          className={category === 'Junior' ? 'active' : ''}
          onClick={() => { setCategory('Junior'); setSelected(null); }}
        >
          Junior
        </button>
        <button
          className={category === 'Adult' ? 'active' : ''}
          onClick={() => { setCategory('Adult'); setSelected(null); }}
        >
          Adult
        </button>
        <button
          className={category === 'Packs' ? 'active' : ''}
          onClick={() => { setCategory('Packs'); setSelected(null); }}
        >
          Packs
        </button>
        <button onClick={() => navigate('/stringing')}>Stringing</button>
        <button onClick={() => navigate('/gift-certificates')}>Gifts</button>
        <button onClick={() => navigate('/lessons')}>Lessons</button>
      </div>

      {category === 'Packs' ? (
        <PacksTab />
      ) : (
        <>
          <div className="clinic-list">
            {loadingClinics && <div className="loading-state">Loading clinics…</div>}
            {!loadingClinics && clinics.length === 0 && (
              <div className="empty-state">No {category.toLowerCase()} clinics are open for booking right now.</div>
            )}
            {clinics.map((c) => (
              <div
                key={c.clinicId}
                className={`clinic-card ${selected?.clinicId === c.clinicId ? 'selected' : ''}`}
                onClick={() => setSelected(c)}
              >
                <div className="info">
                  <span className="clinic-day">{c.dayOfWeek}</span>
                  <h3>{c.locked && '🔒 '}{c.name}</h3>
                  <span className="time">{c.startTime} – {c.endTime}</span>
                </div>
                <div className="price">${c.sessionPrice}</div>
              </div>
            ))}
          </div>

          {selected && selected.locked && !unlockedClinics.includes(selected.clinicId) && (
            <PasswordGate
              clinic={selected}
              onUnlock={() => setUnlockedClinics((prev) => [...prev, selected.clinicId])}
            />
          )}

          {selected && (!selected.locked || unlockedClinics.includes(selected.clinicId)) && (
            <div className="booking-form" style={{ paddingBottom: 0 }}>
              {selected.description && <p style={{ color: 'var(--muted)', fontSize: 14, margin: '0 0 4px' }}>{selected.description}</p>}
            </div>
          )}
          {selected && (!selected.locked || unlockedClinics.includes(selected.clinicId)) && (
            <BookingForm clinic={selected} grips={grips} />
          )}
        </>
      )}

    </div>
  );
}

function PasswordGate({ clinic, onUnlock }) {
  const [password, setPassword] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(false);

  async function submit() {
    setChecking(true);
    setError(false);
    const res = await apiPost('unlockClinic', { clinicId: clinic.clinicId, password });
    setChecking(false);
    if (res.success) {
      onUnlock();
    } else {
      setError(true);
    }
  }

  return (
    <div className="booking-form">
      <div className="empty-state" style={{ padding: '8px 0' }}>
        🔒 This clinic is private. Enter the password to book.
      </div>
      <div className="field">
        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setError(false); }}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
        {error && <div style={{ color: 'var(--error)', fontSize: 13, marginTop: 6 }}>Incorrect password.</div>}
      </div>
      <button className="submit-btn" disabled={!password || checking} onClick={submit}>
        {checking ? 'Checking…' : 'Unlock'}
      </button>
    </div>
  );
}

function PacksTab() {
  const [tiers, setTiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTier, setSelectedTier] = useState(null);

  useEffect(() => {
    apiGet('packTiers').then((data) => {
      setTiers(Array.isArray(data) ? data : []);
      setLoading(false);
    });
  }, []);

  return (
    <>
      <div className="booking-form" style={{ paddingBottom: 0 }}>
        <p style={{ color: 'var(--muted)', fontSize: 14, margin: '0 0 4px' }}>
          Each pack applies only to clinics priced at the rate shown — a pack bought for $27 clinics
          works at any $27 clinic, but not at a $35 or $30 clinic. Pick the pack that matches the
          clinic(s) you plan to attend.
        </p>
      </div>
      <div className="clinic-list">
        {loading && <div className="loading-state">Loading packs…</div>}
        {!loading && tiers.length === 0 && (
          <div className="empty-state">No packs are available right now.</div>
        )}
        {tiers.map((t) => (
          <div
            key={`${t.packGroup}-${t.packSize}`}
            className={`clinic-card ${selectedTier?.packGroup === t.packGroup && selectedTier?.packSize === t.packSize ? 'selected' : ''}`}
            onClick={() => setSelectedTier(t)}
          >
            <div className="info">
              <span className="clinic-day">{t.category}</span>
              <h3>{t.packSize}-Session Pack</h3>
              <span className="time">${t.sessionPrice}/session clinics · valid {t.packExpiryDays} days</span>
            </div>
            <div className="price">${t.packPrice}</div>
          </div>
        ))}
      </div>
      {selectedTier && <StandalonePackForm tier={selectedTier} />}
    </>
  );
}

/**
 * Only ever renders for a client who hasn't accepted the waiver yet — checks live as a
 * valid email is typed, and reports readiness (accepted-already OR checked-now) via
 * onReadyChange so the parent form's submit button can gate on it.
 */
function WaiverGate({ contactValue, checked, onCheckedChange, onReadyChange }) {
  const [status, setStatus] = useState(null); // null = not checked yet, else {accepted}
  const requestId = useRef(0);

  useEffect(() => {
    const id = ++requestId.current;
    if (EMAIL_PATTERN.test(contactValue)) {
      apiGet('waiverStatus', { contactValue }).then((res) => {
        if (id !== requestId.current) return;
        setStatus(res);
      });
    } else {
      setStatus(null);
    }
  }, [contactValue]);

  useEffect(() => {
    const needsWaiver = !!(status && !status.accepted);
    onReadyChange(!needsWaiver || checked);
  }, [status, checked]); // eslint-disable-line

  if (!status || status.accepted) return null;

  return (
    <div className="field">
      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontWeight: 400 }}>
        <input type="checkbox" checked={checked} onChange={(e) => onCheckedChange(e.target.checked)} style={{ marginTop: 3 }} />
        <span style={{ fontSize: 13 }}>
          I acknowledge that tennis involves physical risk of injury, and I assume that risk for myself (or my child)
          participating in ARK Tennis programs. I agree to ARK Tennis's full{' '}
          <a href="/waiver" target="_blank" rel="noreferrer">waiver and release of liability</a>.
        </span>
      </label>
    </div>
  );
}

function StandalonePackForm({ tier }) {
  const [clientName, setClientName] = useState('');
  const [childName, setChildName] = useState('');
  const [contactValue, setContactValue] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [waiverReady, setWaiverReady] = useState(true);
  const [waiverChecked, setWaiverChecked] = useState(false);

  const isJunior = tier.category === 'Junior';
  const validEmail = EMAIL_PATTERN.test(contactValue);
  const canSubmit = clientName && validEmail && paymentMethod && waiverReady && (!isJunior || childName);

  async function submit() {
    setSubmitting(true);
    try {
      const res = await apiPost('buyPack', {
        packGroup: tier.packGroup,
        packSize: tier.packSize,
        clientName,
        childName,
        contactMethod: 'email',
        contactValue,
        paymentMethod,
        waiverAccepted: waiverChecked,
      });
      if (res.error) setResult({ error: true, message: res.error });
      else setResult(res);
    } catch (err) {
      setResult({ error: true });
    }
    setSubmitting(false);
  }

  if (result && !result.error) {
    return <Confirmation result={{ type: 'pack', ...result }} />;
  }

  return (
    <div className="booking-form">
      <div className="field">
        <label>{isJunior ? 'Parent / Guardian Name' : 'Your Name'}</label>
        <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Full name" />
      </div>
      {isJunior && (
        <div className="field">
          <label>Child's Name</label>
          <input value={childName} onChange={(e) => setChildName(e.target.value)} placeholder="Player's name" />
        </div>
      )}
      <div className="field">
        <label>Email Address</label>
        <input type="email" value={contactValue} onChange={(e) => setContactValue(e.target.value)} placeholder="you@example.com" />
      </div>
      <WaiverGate contactValue={contactValue} checked={waiverChecked} onCheckedChange={setWaiverChecked} onReadyChange={setWaiverReady} />
      <div className="field">
        <label>Payment Method</label>
        <div className="option-row">
          {PAYMENT_METHODS.map((m) => (
            <div key={m.id} className={`option-pill ${paymentMethod === m.id ? 'active' : ''}`} onClick={() => setPaymentMethod(m.id)}>
              {m.label}
            </div>
          ))}
        </div>
      </div>
      {result?.error && <div className="empty-state" style={{ color: 'var(--error)' }}>{result.message || 'Something went wrong — please try again.'}</div>}
      <button className="submit-btn" disabled={!canSubmit || submitting} onClick={submit}>
        {submitting ? 'Buying…' : 'Buy Pack'}
      </button>
    </div>
  );
}

function BookingForm({ clinic, grips }) {
  const [mode, setMode] = useState('single'); // 'single' | 'pack'
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedDates, setSelectedDates] = useState([]); // for multi-date pack redemption
  const [gripAddOn, setGripAddOn] = useState('');
  const [clientName, setClientName] = useState('');
  const [childName, setChildName] = useState('');
  const [contactMethod, setContactMethod] = useState('email');
  const [contactValue, setContactValue] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [packLookup, setPackLookup] = useState(null); // null = not checked, {found:false} or {found:true,...}
  const [checkingPack, setCheckingPack] = useState(false);
  const [packOptions, setPackOptions] = useState([]); // array of { packSize, packPrice, packExpiryDays } — this clinic's tier may offer more than one size
  const [selectedPackSize, setSelectedPackSize] = useState(null);
  const [availablePack, setAvailablePack] = useState(null); // silently-detected pack usable during single-session checkout
  const [waiverReady, setWaiverReady] = useState(true);
  const [waiverChecked, setWaiverChecked] = useState(false);

  const availablePackRequestId = useRef(0);

  useEffect(() => {
    const requestId = ++availablePackRequestId.current;
    if (mode === 'single' && EMAIL_PATTERN.test(contactValue)) {
      apiGet('myPack', { packGroup: clinic.packGroup, contactValue, childName }).then((res) => {
        if (requestId !== availablePackRequestId.current) return; // a newer request already superseded this one
        setAvailablePack(res?.found ? res : null);
      });
    } else {
      setAvailablePack(null);
    }
  }, [mode, contactValue, childName, clinic]);

  useEffect(() => {
    setSelectedDate('');
    setSelectedDates([]);
    setResult(null);
    setPackLookup(null);
    if (mode === 'single') {
      setLoadingSlots(true);
      apiGet('slots', { clinicId: clinic.clinicId, weeks: 6 }).then((data) => {
        setSlots(Array.isArray(data) ? data : []);
        setLoadingSlots(false);
      });
    }
  }, [mode, clinic]);

  useEffect(() => {
    apiGet('packSettings', { packGroup: clinic.packGroup }).then((options) => {
      const list = Array.isArray(options) ? options : [];
      setPackOptions(list);
      setSelectedPackSize(list.length > 0 ? list[list.length - 1].packSize : null); // default to the largest size
    });
  }, [clinic]);

  // Once we know we're using an existing pack, we still need open slots to pick a date from.
  useEffect(() => {
    if (packLookup?.found) {
      setLoadingSlots(true);
      apiGet('slots', { clinicId: clinic.clinicId, weeks: 6 }).then((data) => {
        setSlots(Array.isArray(data) ? data : []);
        setLoadingSlots(false);
      });
    }
  }, [packLookup, clinic]);

  function toggleDate(date) {
    setSelectedDates((prev) => prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date]);
  }

  async function checkForExistingPack() {
    if (!contactValue) return;
    setCheckingPack(true);
    const res = await apiGet('myPack', { packGroup: clinic.packGroup, contactValue, childName });
    setPackLookup(res);
    setCheckingPack(false);
  }

  const buyingNewPack = mode === 'pack' && packLookup?.found === false;
  const usingExistingPack = mode === 'pack' && packLookup?.found === true;

  const isJunior = clinic.category === 'Junior';
  const selectedSlot = slots.find((s) => s.date === selectedDate);
  const isFullSelected = mode === 'single' && !!selectedSlot && selectedSlot.spotsLeft <= 0;

  const validEmail = EMAIL_PATTERN.test(contactValue);

  const canSubmit =
    mode === 'single'
      ? clientName && validEmail && paymentMethod &&
        (paymentMethod !== 'pack' || !!availablePack) &&
        waiverReady && selectedDate && (!isJunior || childName)
      : usingExistingPack
      ? selectedDates.length > 0 && waiverReady && (!isJunior || childName)
      : buyingNewPack
      ? clientName && validEmail && paymentMethod && waiverReady && !!selectedPackSize && (!isJunior || childName)
      : false;

  async function handleSubmit() {
    setSubmitting(true);
    try {
      if (usingExistingPack) {
        const succeeded = [];
        const failed = [];
        for (const date of selectedDates) {
          try {
            const res = await apiPost('signup', {
              clinicId: clinic.clinicId,
              clientName,
              childName,
              contactMethod,
              contactValue,
              planType: 'pack',
              packId: packLookup.packId,
              sessionDate: date,
              waiverAccepted: waiverChecked,
            });
            if (res.error) failed.push({ date, message: res.error });
            else succeeded.push({ date, ...res });
          } catch (err) {
            failed.push({ date, message: 'Failed to book' });
          }
        }
        setResult({ type: 'multi', succeeded, failed });
      } else if (buyingNewPack) {
        const res = await apiPost('buyPack', {
          packGroup: clinic.packGroup,
          packSize: selectedPackSize,
          clientName,
          childName,
          contactMethod,
          contactValue,
          paymentMethod,
          waiverAccepted: waiverChecked,
        });
        if (res.error) setResult({ type: 'error', message: res.error });
        else setResult({ type: 'pack', ...res });
      } else if (paymentMethod === 'pack' && availablePack) {
        const res = await apiPost('signup', {
          clinicId: clinic.clinicId,
          clientName,
          childName,
          contactMethod,
          contactValue,
          planType: 'pack',
          packId: availablePack.packId,
          sessionDate: selectedDate,
          waiverAccepted: waiverChecked,
        });
        if (res.error) setResult({ type: 'error', message: res.error });
        else setResult({ type: 'single', ...res });
      } else {
        const res = await apiPost('signup', {
          clinicId: clinic.clinicId,
          clientName,
          childName,
          contactMethod,
          contactValue,
          planType: 'single',
          sessionDate: selectedDate,
          paymentMethod,
          gripAddOn,
          waiverAccepted: waiverChecked,
        });
        if (res.error) setResult({ type: 'error', message: res.error });
        else setResult({ type: 'single', ...res });
      }
    } catch (err) {
      setResult({ type: 'error', message: 'Something went wrong — please try again.' });
    }
    setSubmitting(false);
  }

  if (result && result.type !== 'error') {
    return <Confirmation result={result} />;
  }

  return (
    <div className="booking-form">
      <div className="field">
        <label>Plan</label>
        <div className="option-row">
          <div className={`option-pill ${mode === 'single' ? 'active' : ''}`} onClick={() => setMode('single')}>
            Single Session
            <span className="sub">${clinic.sessionPrice}</span>
          </div>
          <div className={`option-pill ${mode === 'pack' ? 'active' : ''}`} onClick={() => setMode('pack')}>
            Purchase or Use Pack Session
            {packOptions.length > 0 && (
              <span className="sub">
                {packOptions.map((o) => `${o.packSize}-pack $${o.packPrice}`).join(' · ')} · usable at ${clinic.packGroup.split('-')[1]} {clinic.category.toLowerCase()} clinics
              </span>
            )}
          </div>
        </div>
      </div>

      {mode === 'single' && (
        <div className="field">
          <label>Date</label>
          {loadingSlots && <div className="loading-state">Loading open dates…</div>}
          {!loadingSlots && (
            <select value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}>
              <option value="">Choose a date</option>
              {slots.map((s) => (
                <option key={s.date} value={s.date}>
                  {s.date} — {s.spotsLeft > 0 ? `${s.spotsLeft} spots left` : 'Full — join waitlist'}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {mode === 'single' && isFullSelected && (
        <WaitlistForm clinic={clinic} date={selectedDate} />
      )}

      {mode === 'single' && !isFullSelected && paymentMethod !== 'pack' && grips.length > 0 && (
        <div className="field">
          <label>Add a grip? (optional)</label>
          <select value={gripAddOn} onChange={(e) => setGripAddOn(e.target.value)}>
            <option value="">No grip</option>
            {grips.map((g) => (
              <option key={g.gripId} value={g.gripId}>{g.name} — ${g.price}</option>
            ))}
          </select>
        </div>
      )}

      {mode === 'single' && !isFullSelected && (
        <>
          <div className="field">
            <label>{isJunior ? "Parent / Guardian Name" : "Your Name"}</label>
            <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Full name" />
          </div>

          {isJunior && (
            <div className="field">
              <label>Child's Name</label>
              <input value={childName} onChange={(e) => setChildName(e.target.value)} placeholder="Player's name" />
            </div>
          )}

          <div className="field">
            <label>Email Address</label>
            <input
              type="email"
              value={contactValue}
              onChange={(e) => setContactValue(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <WaiverGate contactValue={contactValue} checked={waiverChecked} onCheckedChange={setWaiverChecked} onReadyChange={setWaiverReady} />

          {paymentMethod === 'pack' && (
            <div className="confirmation" style={{ margin: '4px 0' }}>
              {!EMAIL_PATTERN.test(contactValue) ? (
                <p style={{ margin: 0 }}>Enter your email above so we can check for an available pack.</p>
              ) : availablePack ? (
                <p style={{ margin: 0 }}>
                  🎾 You have <strong>{availablePack.sessionsRemaining}</strong> pack session{availablePack.sessionsRemaining === 1 ? '' : 's'} available for this clinic.
                </p>
              ) : (
                <p style={{ margin: 0, color: 'var(--error)' }}>No active pack found for this email at this clinic's price.</p>
              )}
            </div>
          )}

          <div className="field">
            <label>Payment Method</label>
            <div className="option-row">
              <div
                className={`option-pill ${paymentMethod === 'pack' ? 'active' : ''}`}
                onClick={() => setPaymentMethod('pack')}
              >
                Use Pack
              </div>
              {PAYMENT_METHODS.map((m) => (
                <div
                  key={m.id}
                  className={`option-pill ${paymentMethod === m.id ? 'active' : ''}`}
                  onClick={() => setPaymentMethod(m.id)}
                >
                  {m.label}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {mode === 'pack' && packLookup === null && (
        <>
          <div className="field">
            <label>{isJunior ? "Parent / Guardian Name" : "Your Name"}</label>
            <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Full name" />
          </div>

          {isJunior && (
            <div className="field">
              <label>Child's Name</label>
              <input value={childName} onChange={(e) => setChildName(e.target.value)} placeholder="Player's name" />
            </div>
          )}

          <div className="field">
            <label>Email Address</label>
            <input
              type="email"
              value={contactValue}
              onChange={(e) => setContactValue(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <button className="submit-btn" disabled={!EMAIL_PATTERN.test(contactValue) || checkingPack} onClick={checkForExistingPack}>
            {checkingPack ? 'Checking…' : 'Continue'}
          </button>
        </>
      )}

      {usingExistingPack && (
        <>
          <div className="confirmation" style={{ margin: 0 }}>
            <p style={{ margin: 0 }}>
              You have <strong>{packLookup.sessionsRemaining}</strong> session{packLookup.sessionsRemaining === 1 ? '' : 's'} left,
              valid until <strong>{packLookup.expiryDate}</strong>. Pick up to {packLookup.sessionsRemaining} dates below.
            </p>
          </div>
          <div className="field">
            <label>Dates ({selectedDates.length} selected)</label>
            {loadingSlots && <div className="loading-state">Loading open dates…</div>}
            {!loadingSlots && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {slots.map((s) => {
                  const checked = selectedDates.includes(s.date);
                  const atLimit = !checked && selectedDates.length >= packLookup.sessionsRemaining;
                  const full = s.spotsLeft <= 0;
                  return (
                    <label
                      key={s.date}
                      className={`option-pill ${checked ? 'active' : ''}`}
                      style={{ display: 'flex', justifyContent: 'space-between', textAlign: 'left', opacity: full || atLimit ? 0.5 : 1, cursor: full || atLimit ? 'not-allowed' : 'pointer' }}
                    >
                      <span>
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={full || atLimit}
                          onChange={() => toggleDate(s.date)}
                          style={{ marginRight: 8 }}
                        />
                        {s.date}
                      </span>
                      <span>{full ? 'Full' : `${s.spotsLeft} left`}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <WaiverGate contactValue={contactValue} checked={waiverChecked} onCheckedChange={setWaiverChecked} onReadyChange={setWaiverReady} />
        </>
      )}

      {buyingNewPack && (
        <>
          <div className="empty-state" style={{ padding: '8px 0' }}>
            No active pack found for that contact — pick a size below to buy one (usable at ${clinic.packGroup.split('-')[1]} {clinic.category.toLowerCase()} clinics).
          </div>

          {packOptions.length > 0 && (
            <div className="field">
              <label>Pack Size</label>
              <div className="option-row">
                {packOptions.map((o) => (
                  <div
                    key={o.packSize}
                    className={`option-pill ${selectedPackSize === o.packSize ? 'active' : ''}`}
                    onClick={() => setSelectedPackSize(o.packSize)}
                  >
                    {o.packSize}-Pack
                    <span className="sub">${o.packPrice}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <WaiverGate contactValue={contactValue} checked={waiverChecked} onCheckedChange={setWaiverChecked} onReadyChange={setWaiverReady} />

          <div className="field">
            <label>Payment Method</label>
            <div className="option-row">
              {PAYMENT_METHODS.map((m) => (
                <div
                  key={m.id}
                  className={`option-pill ${paymentMethod === m.id ? 'active' : ''}`}
                  onClick={() => setPaymentMethod(m.id)}
                >
                  {m.label}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {result?.type === 'error' && <div className="empty-state" style={{ color: 'var(--error)' }}>{result.message}</div>}

      {((mode === 'single' && !isFullSelected) || usingExistingPack || buyingNewPack) && (
        <button className="submit-btn" disabled={!canSubmit || submitting} onClick={handleSubmit}>
          {submitting ? 'Booking…' : usingExistingPack ? `Book ${selectedDates.length || ''} Date${selectedDates.length === 1 ? '' : 's'}` : buyingNewPack ? 'Buy Pack' : 'Confirm Booking'}
        </button>
      )}
    </div>
  );
}

function WaitlistForm({ clinic, date }) {
  const [clientName, setClientName] = useState('');
  const [contactValue, setContactValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [joined, setJoined] = useState(false);

  async function submit() {
    setSubmitting(true);
    await apiPost('joinWaitlist', { clinicId: clinic.clinicId, date, clientName, contactValue });
    setSubmitting(false);
    setJoined(true);
  }

  if (joined) {
    return (
      <div className="confirmation">
        <h3>You're on the list</h3>
        <p>We'll email you the moment a spot opens up for {date}.</p>
      </div>
    );
  }

  return (
    <div className="booking-form" style={{ paddingTop: 0 }}>
      <div className="empty-state" style={{ padding: '8px 0' }}>
        That date is full — join the waitlist and we'll email you if a spot opens.
      </div>
      <div className="field">
        <label>Your Name</label>
        <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Full name" />
      </div>
      <div className="field">
        <label>Email Address</label>
        <input type="email" value={contactValue} onChange={(e) => setContactValue(e.target.value)} placeholder="you@example.com" />
      </div>
      <button className="submit-btn" disabled={!clientName || !EMAIL_PATTERN.test(contactValue) || submitting} onClick={submit}>
        {submitting ? 'Joining…' : 'Join Waitlist'}
      </button>
    </div>
  );
}

function Confirmation({ result }) {
  const link = result.paymentLink;

  useEffect(() => {
    if (typeof link === 'string') {
      // New tab, not full navigation — keeps this confirmation page (and the status link) visible.
      // Falls back to the visible "Pay on Venmo" button below if the browser blocks the auto-open.
      window.open(link, '_blank');
    }
  }, [link]);

  if (result.type === 'multi') {
    return (
      <div className="confirmation">
        <h3>{result.succeeded.length} of {result.succeeded.length + result.failed.length} dates booked</h3>
        {result.succeeded.length > 0 && (
          <p>Booked: {result.succeeded.map((s) => s.date).join(', ')} — all covered by your pack, nothing more to pay.</p>
        )}
        {result.failed.length > 0 && (
          <div style={{ color: 'var(--error)' }}>
            {result.failed.map((f) => (
              <p key={f.date} style={{ margin: '0 0 6px' }}>Couldn't book {f.date}: {f.message || 'something went wrong'}</p>
            ))}
            <p style={{ margin: 0 }}>Contact us if you'd still like these.</p>
          </div>
        )}
        {result.succeeded[0]?.statusLink && (
          <p style={{ fontSize: 13, marginTop: 12 }}>
            Check any of these bookings anytime via the confirmation emails sent for each.
          </p>
        )}
      </div>
    );
  }

  const isPackPurchase = result.type === 'pack';

  return (
    <div className="confirmation">
      <h3>{isPackPurchase ? "Pack purchase received!" : "You're booked!"}</h3>
      {!link ? (
        <p>This session is covered by your pack — nothing more to pay.</p>
      ) : typeof link === 'string' ? (
        <>
          <p>Complete payment via Venmo to finish your booking.</p>
          <a className="pay-link" href={link} target="_blank" rel="noreferrer">Pay on Venmo</a>
          {isPackPurchase && <p style={{ fontSize: 13, marginTop: 10 }}>Your pack will be ready to use once we've confirmed the payment — usually within 30 minutes.</p>}
        </>
      ) : link?.type === 'zelle-info' ? (
        <>
          <p>Send <strong>${link.amount}</strong> via Zelle to <strong>{link.info}</strong>.</p>
          {isPackPurchase && <p style={{ fontSize: 13, marginTop: 10 }}>Your pack will be ready to use once we've confirmed the payment — usually within 30 minutes.</p>}
        </>
      ) : (
        <>
          <p>We'll follow up about payment for <strong>${link?.amount}</strong> — cash, check, or another method, whatever works best.</p>
          {isPackPurchase && <p style={{ fontSize: 13, marginTop: 10 }}><strong>Since this isn't Venmo/Zelle, we'll need to manually confirm your payment before the pack is ready to use</strong> — we'll be in touch.</p>}
        </>
      )}
      {result.statusLink && (
        <p style={{ fontSize: 13, marginTop: 12 }}>
          Save this link to check your booking status anytime:<br />
          <code>{window.location.origin}/status/{result.statusLink}</code>
        </p>
      )}
    </div>
  );
}
