'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types';

interface DashboardShellProps {
  allowedRole: UserRole;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function DashboardShell({
  allowedRole,
  title,
  subtitle,
  children,
}: DashboardShellProps) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    } else if (!isLoading && user && user.role !== allowedRole) {
      router.replace(`/dashboard/${user.role}`);
    }
  }, [user, isLoading, allowedRole, router]);

  if (isLoading || !user || user.role !== allowedRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-beige-light">
        <p className="text-sm font-medium text-navy/70">Loading your workspace...</p>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-beige-light text-navy">
      <header className="border-b border-navy/15 bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-lg font-bold tracking-tight text-navy">
              SwiftSpace
            </Link>
            <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-navy">
              {user.role}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right text-sm">
              <p className="font-semibold text-navy">{user.fullName}</p>
              <p className="text-xs text-navy/65">{user.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-navy/25 px-3 py-1.5 text-sm font-medium text-navy transition hover:bg-beige/60"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-8 border-b border-navy/10 pb-5">
          <h1 className="text-2xl font-bold tracking-tight text-navy">{title}</h1>
          <p className="mt-1 text-sm text-navy/70">{subtitle}</p>
        </div>
        {children}
      </main>
    </div>
  );
}
