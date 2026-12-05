'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/api';
import type { UserRole } from '@/types';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('customer');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await register({ fullName, email, phone, password, role });
      router.push(`/dashboard/${user.role}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-beige-light px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-navy/20 bg-surface p-8 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-navy/70 hover:text-navy">
          ← SwiftSpace
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-navy">Create your account</h1>
        <p className="mt-1 text-sm text-navy/70">
          Join SwiftSpace as a homeowner, interior designer, or platform admin.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-navy">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Mehta"
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@example.com"
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy">Phone</label>
            <input
              type="tel"
              required
              minLength={7}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy">Account Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            >
              <option value="customer" className="bg-white text-[#1F2A44]">
                Customer (Book a Designer)
              </option>
              <option value="designer" className="bg-white text-[#1F2A44]">
                Designer (Onboard & Consult)
              </option>
              <option value="admin" className="bg-white text-[#1F2A44]">
                Admin (KYC & Rate Cards)
              </option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-gold px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-gold-hover disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-navy/75">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
