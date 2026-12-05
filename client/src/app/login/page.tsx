'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/api';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      router.push(`/dashboard/${user.role}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-beige-light px-4">
      <div className="w-full max-w-md rounded-2xl border border-navy/20 bg-surface p-8 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-navy/70 hover:text-navy">
          ← SwiftSpace
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-navy">Sign in to your account</h1>
        <p className="mt-1 text-sm text-navy/70">
          Access your customer, designer, or admin workspace.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-navy">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-gold-hover disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-navy/75">
          New to SwiftSpace?{' '}
          <Link href="/register" className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-4">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
