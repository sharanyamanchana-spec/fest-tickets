'use client';
import { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);
const box = { display: 'block', margin: '10px 0', padding: 8, border: '1px solid gray', borderRadius: 4 };

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  async function submit(action) {
    const { data, error } = await supabase.auth[action]({ email, password });
    setMessage(error ? error.message : '');
    if (!error) setUser(data.user);
  }

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
  }

  if (user) return (
    <main style={{ padding: 40 }}>
      <p>Logged in as {user.email}</p>
      <button style={box} onClick={logout}>Log out</button>
    </main>
  );

  return (
    <main style={{ padding: 40 }}>
      <h1>Log in or sign up</h1>
      <input style={box} type="email" placeholder="Email" onChange={e => setEmail(e.target.value)} />
      <input style={box} type="password" placeholder="Password" onChange={e => setPassword(e.target.value)} />
      <button style={box} onClick={() => submit('signInWithPassword')}>Log in</button>
      <button style={box} onClick={() => submit('signUp')}>Sign up</button>
      <p>{message}</p>
    </main>
  );
}