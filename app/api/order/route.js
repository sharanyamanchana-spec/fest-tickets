import Razorpay from 'razorpay';
import { createClient } from '@supabase/supabase-js';

export async function POST(request) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
   const { data: { user }, error: authError } = await db.auth.getUser(token);
  if (!user) return Response.json({ error: 'Login check failed: ' + authError?.message }, { status: 401 });
  const { data: booking } = await db.from('reservations').select('*, events(price)')
    .eq('user_id', user.id).eq('status', 'held')
    .gt('expires_at', new Date().toISOString()).maybeSingle();
  if (!booking) return Response.json({ error: 'Your hold has expired' }, { status: 400 });

  let orderId = booking.order_id;
  if (!orderId) {
    const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    const order = await razorpay.orders.create({ amount: booking.events.price, currency: 'INR' });
    const { error } = await db.from('reservations').update({ order_id: order.id }).eq('id', booking.id);
    if (error) return Response.json({ error: 'Could not save the order' }, { status: 500 });
    orderId = order.id;
  }
  return Response.json({ orderId, key: process.env.RAZORPAY_KEY_ID });
}