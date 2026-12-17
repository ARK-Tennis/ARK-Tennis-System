// Serves the Skylight calendar feed from a clean .ics address on book.ark-tennis.com.
// Apps Script's own link redirects and doesn't end in .ics, which some calendar apps reject.
// This function fetches the feed from Apps Script (following the redirect) and hands it back as a plain calendar file.
export default async function handler(req, res) {
  const key = String((req.query && req.query.key) || '').replace(/\.ics$/i, '');
  const base = process.env.VITE_API_BASE_URL || process.env.API_BASE_URL || '';
  if (!/^[A-Za-z0-9]{16,128}$/.test(key) || !base) {
    res.status(404).setHeader('Content-Type', 'text/plain; charset=utf-8').send('Not found');
    return;
  }
  try {
    const r = await fetch(`${base}?action=calFeed&key=${encodeURIComponent(key)}`, { redirect: 'follow' });
    const text = await r.text();
    if (!r.ok || !text.startsWith('BEGIN:VCALENDAR')) {
      res.status(404).setHeader('Content-Type', 'text/plain; charset=utf-8').send('Not found');
      return;
    }
    res.status(200);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="ark-household.ics"');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.send(text);
  } catch (e) {
    res.status(502).setHeader('Content-Type', 'text/plain; charset=utf-8').send('Calendar temporarily unavailable');
  }
}
