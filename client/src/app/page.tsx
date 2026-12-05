'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function HomePage() {
  const { user, isLoading } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-beige-light text-navy">
      <header className="border-b border-navy/15 bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-xl font-bold tracking-tight text-navy">SwiftSpace</span>
          <div className="flex items-center gap-3">
            {!isLoading && user ? (
              <Link
                href={`/dashboard/${user.role}`}
                className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-navy transition hover:bg-gold-hover"
              >
                Open {user.role} dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg border border-navy/25 px-4 py-2 text-sm font-medium text-navy transition hover:bg-beige/50"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-navy transition hover:bg-gold-hover"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <span className="rounded-full border border-navy/20 bg-beige px-3.5 py-1 text-xs font-semibold tracking-wide text-navy">
          On-Demand 10-Minute Interior Design
        </span>
        <h1 className="mt-6 text-4xl font-bold tracking-tight text-navy sm:text-5xl">
          Verified interior designers at your doorstep in 10 minutes.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-navy/75">
          Book rapid site measurements, explore transparent city-level rate cards, and collaborate
          with KYC-verified designers in real time.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/register"
            className="rounded-xl bg-gold px-6 py-3 text-sm font-semibold text-navy shadow-sm transition hover:bg-gold-hover"
          >
            Create free account
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-navy/25 bg-surface px-6 py-3 text-sm font-semibold text-navy transition hover:bg-beige/50"
          >
            Sign in to dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}
