import Reserve from './reserve';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
  const { data: event, error } = await supabase
    .from('events').select('*').single();

  if (error) return <p>Error: {error.message}</p>;

  return (
    <main style={{ padding: 40 }}>
      <h1 style={{ fontSize: 32 }}>{event.name}</h1>
      <p>Price: ₹{event.price / 100}</p>
      <p>Seats left: {event.total_seats - event.seats_taken} / {event.total_seats}</p>
      <Reserve eventId={event.id} />
    </main>
  );
}