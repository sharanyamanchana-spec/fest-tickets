'use client';
import { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import { Html5QrcodeScanner } from 'html5-qrcode';

const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

export default function Admin() {
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');

  async function call(options = {}) {
    const { data } = await supabase.auth.getSession();
    const res = await fetch('/api/admin', { ...options, headers: { authorization: `Bearer ${data.session?.access_token}` } });
    return res.json().catch(() => ({ error: `Server error ${res.status}` }));
  }
  async function load() {
    const result = await call();
    if (result.error) return setMessage(result.error);
    setBookings(result.bookings);
  }
  async function checkIn(id) {
    const result = await call({ method: 'POST', body: JSON.stringify({ id }) });
    setMessage(result.error || result.message);
    load();
  }

  useEffect(() => {
    load();
    let last = '';
    const scanner = new Html5QrcodeScanner('scanner', { fps: 5, qrbox: 220 }, false);
    scanner.render((text) => {
      if (text === last) return;
      last = text;
      checkIn(text);
    }, () => {});
    return () => { scanner.clear().catch(() => {}); };
  }, []);

  const paid = bookings.filter(b => b.status === 'paid');

  return (
    <main style={{ padding: 40 }}>
      <h1>Organizer</h1>
      <p>Paid: {paid.length} | Collected: ₹{paid.length * 199} | Checked in: {paid.filter(b => b.checked_in_at).length}</p>
      <div id="scanner" style={{ maxWidth: 400 }} />
      <p style={{ fontSize: 24 }}>{message}</p>
      <input placeholder="Search email" onChange={e => setSearch(e.target.value)} style={{ padding: 8, border: '1px solid gray' }} />
      {bookings.filter(b => b.email?.includes(search.toLowerCase())).map(b => (
        <p key={b.id}>
          {b.email} | {b.status} | {b.payment_id || 'no payment'} |{' '}
          {b.checked_in_at ? 'checked in' : b.status === 'paid' && <button onClick={() => checkIn(b.id)}>Check in</button>}
        </p>
      ))}
    </main>
  );
}