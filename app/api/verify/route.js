import crypto from 'crypto';
import Razorpay from 'razorpay';
import { createClient } from '@supabase/supabase-js';

export async function POST(request) {
  const { razorpay_order_id: order, razorpay_payment_id: id, razorpay_signature: signature } = await request.json();
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${order}|${id}`).digest('hex');
  if (signature !== expected) return Response.json({ error: 'Invalid payment' }, { status: 400 });

  const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  let payment = await razorpay.payments.fetch(id);
  if (payment.status === 'authorized') payment = await razorpay.payments.capture(id, payment.amount, 'INR');
  if (payment.status !== 'captured') return Response.json({ error: 'Payment not completed' }, { status: 400 });

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
  const { data, error } = await db.rpc('confirm_payment', { p_order: order, p_payment: id });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (data === 'refund') {
    await razorpay.payments.refund(id, {});
    return Response.json({ error: 'Seat unavailable, payment refunded' }, { status: 409 });
  }
  if (data !== 'ok') return Response.json({ error: 'Booking not found' }, { status: 404 });
  return Response.json({ ok: true });
}