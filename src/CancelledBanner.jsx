import React, { useEffect, useState } from 'react';
import { apiGet } from './api.js';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// yyyy-MM-dd -> "Tue, Nov 25" without any time-zone shifting
function pretty(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${MONTHS[m - 1]} ${d}`;
}

/** Notice at the top of the booking page listing upcoming classes that have been cancelled. */
export default function CancelledBanner() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let off = false;
    apiGet('cancelledClasses').then((r) => { if (!off && Array.isArray(r)) setItems(r); }).catch(() => {});
    return () => { off = true; };
  }, []);

  if (items.length === 0) return null; // fail quiet: never block the page

  return (
    <div role="status" style={{ margin: '12px 20px 0', padding: '12px 16px', background: '#FBF1D9', border: '1px solid #D9B25E', borderRadius: 14, color: '#5A4210', fontSize: 14 }}>
      <strong style={{ display: 'block', marginBottom: 4 }}>Class cancelled</strong>
      {items.map((c) => (
        <div key={c.clinicId + c.date}>{c.name} &mdash; {pretty(c.date)}</div>
      ))}
    </div>
  );
}
