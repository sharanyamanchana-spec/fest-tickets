import crypto from 'crypto';
import Razorpay from 'razorpay';
import { createClient } from '@supabase/supabase-js';

export async function POST(request) {
  const body = await request.text();
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(body).digest('hex');
  if (request.headers.get('x-razorpay-signature') !== expected) {
    return new Response('Invalid signature', { status: 400 });
  }

  const id = JSON.parse(body).payload?.payment?.entity?.id;
  if (!id) return new Response('Ignored');

  const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  let payment = await razorpay.payments.fetch(id);
  if (payment.amount !== 19900 || payment.currency !== 'INR') return new Response('Ignored');
  if (payment.status === 'authorized') payment = await razorpay.payments.capture(id, 19900, 'INR');
  if (payment.status !== 'captured') return new Response('Ignored');

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY);
  const { data, error } = await db.rpc('confirm_payment', { p_order: payment.order_id, p_payment: id });
  if (error) return new Response('Database error', { status: 500 });
  if (data === 'refund') await razorpay.payments.refund(id, {});
  return new Response('OK');
}
