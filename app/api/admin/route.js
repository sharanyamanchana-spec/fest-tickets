import { createClient } from '@supabase/supabase-js';

async function organizer(request) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return null;
  const { data } = await db.from('profiles').select('role').eq('id', user.id).maybeSingle();
  return data?.role === 'organizer' ? db : null;
}
const denied = () => Response.json({ error: 'Organizers only' }, { status: 403 });

export async function GET(request) {
  const db = await organizer(request);
  if (!db) return denied();
  const { data: bookings, error } = await db.from('reservations').select('*');
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const { data: { users } } = await db.auth.admin.listUsers({ perPage: 1000 });
  return Response.json({ bookings: bookings.map(b => ({ ...b, email: users.find(u => u.id === b.user_id)?.email })) });
}

export async function POST(request) {
  const db = await organizer(request);
  if (!db) return denied();
  const { id } = await request.json();
  const { data } = await db.from('reservations').update({ checked_in_at: new Date().toISOString() })
    .eq('id', id).eq('status', 'paid').is('checked_in_at', null).select();
  return Response.json({ message: data?.length ? 'Checked in' : 'Invalid, unpaid or already used' });
}