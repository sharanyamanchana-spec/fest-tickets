'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import Pay from './pay';
import Ticket from './ticket';

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);
const button = { padding: 8, marginTop: 12, border: '1px solid gray', borderRadius: 4 };

export default function Reserve({ eventId }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [booking, setBooking] = useState(null);
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(Date.now());

  async function load() {
    const { data } = await supabase.auth.getUser();
    setUser(data.user);
    if (!data.user) return;
    const res = await supabase.from('reservations').select('*')
      .eq('user_id', data.user.id).eq('event_id', eventId)
      .in('status', ['held', 'paid']).maybeSingle();
    setBooking(res.data);
  }

  useEffect(() => {
    load();
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  async function reserve() {
    const { error } = await supabase.rpc('reserve_seat', { p_event: eventId });
    setMessage(error ? error.message : '');
    await load();
    router.refresh();
  }

  if (!user) return <p><Link href="/login">Log in to reserve a seat</Link></p>;
  if (booking?.status === 'paid') return <Ticket booking={booking} />;

  const left = booking ? Math.floor((new Date(booking.expires_at) - now) / 1000) : 0;

    if (left > 0) return (
    <div>
      <p>Seat held for you. Time left: {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
      <Pay supabase={supabase} onDone={async () => { await load(); router.refresh(); }} />
    </div>
  );
  return (
    <div>
      <button style={button} onClick={reserve}>Reserve seat</button>
      <p>{message}</p>
    </div>
  );
}