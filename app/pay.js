'use client';
import { useState } from 'react';

export default function Pay({ supabase, onDone }) {
  const [message, setMessage] = useState('');

  async function pay() {
    try {
      setMessage('Starting payment...');
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.onload = resolve;
          script.onerror = () => reject(new Error('Razorpay script was blocked'));
          document.body.appendChild(script);
        });
      }
      const { data } = await supabase.auth.getSession();
      const res = await fetch('/api/order', {
        method: 'POST',
        headers: { authorization: `Bearer ${data.session.access_token}` },
      });
      if (!res.headers.get('content-type')?.includes('json')) {
        throw new Error(`Server error ${res.status} at /api/order`);
      }
      const order = await res.json();
      if (order.error) throw new Error(order.error);

      new window.Razorpay({
        key: order.key,
        order_id: order.orderId,
        name: 'College Fest',
        handler: async (response) => {
          const check = await fetch('/api/verify', { method: 'POST', body: JSON.stringify(response) });
          const result = await check.json().catch(() => ({ error: `Server error ${check.status} at /api/verify` }));
          setMessage(result.error || '');
          onDone();
        },
      }).open();
      setMessage('');
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div>
      <button style={{ padding: 8, border: '1px solid gray', borderRadius: 4 }} onClick={pay}>Pay ₹199</button>
      <p>{message}</p>
    </div>
  );
}