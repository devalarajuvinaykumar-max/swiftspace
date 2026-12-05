'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/ui/DashboardShell';
import { api, getErrorMessage } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import {
  getBookingStatusClass,
  getPartySummary,
  getSlaCountdownText,
} from '@/lib/bookingHelpers';
import type { ApiSuccessResponse, Booking, BookingStatus, DesignerProfile } from '@/types';

export default function DesignerDashboardPage() {
  const [profile, setProfile] = useState<DesignerProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [kycDocumentUrl, setKycDocumentUrl] = useState('');
  const [portfolioInput, setPortfolioInput] = useState('');
  const [specialtiesInput, setSpecialtiesInput] = useState('');
  const [experienceYears, setExperienceYears] = useState('2');
  const [city, setCity] = useState('Bengaluru');
  const [serviceRadiusKm, setServiceRadiusKm] = useState('5');
  const [isAvailable, setIsAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const loadBookings = useCallback(async () => {
    try {
      const res = await api.get<ApiSuccessResponse<{ bookings: Booking[] }>>('/bookings/my');
      setBookings(res.data.data.bookings);
    } catch {
      // Ignore if not yet loaded
    }
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const [profileRes] = await Promise.all([
          api.get<ApiSuccessResponse<{ profile: DesignerProfile }>>('/designers/profile/me'),
          loadBookings(),
        ]);
        const p = profileRes.data.data.profile;
        setProfile(p);
        setKycDocumentUrl(p.kycDocumentUrl);
        setPortfolioInput(p.portfolioUrls.join(', '));
        setSpecialtiesInput(p.specialties.join(', '));
        setExperienceYears(String(p.experienceYears));
        setCity(p.city);
        setServiceRadiusKm(String(p.serviceRadiusKm));
        setIsAvailable(p.isAvailable);
      } catch {
        // Profile may not exist yet for newly registered designer
      } finally {
        setLoading(false);
      }
    })();
  }, [loadBookings]);

  useEffect(() => {
    const initial = setTimeout(() => setNowMs(Date.now()), 0);
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleBookingEvent = () => {
      void loadBookings();
    };

    socket.on('booking:created', handleBookingEvent);
    socket.on('booking:status_updated', handleBookingEvent);

    return () => {
      socket.off('booking:created', handleBookingEvent);
      socket.off('booking:status_updated', handleBookingEvent);
    };
  }, [loadBookings]);

  const handleStatusChange = async (bookingId: string, status: BookingStatus) => {
    setError(null);
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      await loadBookings();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update consultation status'));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const portfolioUrls = portfolioInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const specialties = specialtiesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.post<ApiSuccessResponse<{ profile: DesignerProfile }>>(
        '/designers/profile',
        {
          kycDocumentUrl,
          portfolioUrls,
          specialties,
          experienceYears: Number(experienceYears),
          city,
          serviceRadiusKm: Number(serviceRadiusKm),
          isAvailable,
        }
      );
      setProfile(res.data.data.profile);
      setIsAvailable(res.data.data.profile.isAvailable);
      setMessage('Designer profile saved successfully.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save designer profile'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      allowedRole="designer"
      title="Designer Onboarding & Consultations"
      subtitle="Respond to 10-minute consultation requests in real time and manage your profile."
    >
      {profile && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-navy/20 bg-surface p-4">
          <div>
            <p className="text-sm font-semibold text-navy">KYC Verification Status</p>
            <p className="text-xs text-navy/65">
              Admin approval is required before customers can book you.
            </p>
          </div>
          <span className="rounded-full bg-gold px-3 py-1 text-xs font-bold text-navy">
            {profile.verificationStatus}
          </span>
        </div>
      )}

      {message && (
        <div className="mb-4 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-semibold text-navy">
          Consultation Requests & Active Sessions ({bookings.length})
        </h2>
        {bookings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-navy/25 bg-surface p-6 text-center text-sm text-navy/65">
            No consultation requests yet. Keep your availability online to receive bookings.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {bookings.map((b) => {
              const customer = getPartySummary(b.customerId);
              const sla = getSlaCountdownText(b, nowMs);
              return (
                <div key={b._id} className="rounded-xl border border-navy/20 bg-surface p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-navy/60">{b.bookingCode}</p>
                      <h3 className="font-semibold text-navy">
                        {customer?.fullName || 'Customer'}
                      </h3>
                      <p className="text-xs text-navy/70">
                        {customer?.phone} · {b.city} · Fee ₹{b.consultationFeeInr}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${getBookingStatusClass(
                        b.status
                      )}`}
                    >
                      {b.status}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-navy/75">{b.siteAddress}</p>
                  <p className="mt-1 text-xs text-navy/65">
                    Rooms: {b.roomsSelected.join(', ')} · Style: {b.stylePreference}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-3">
                    <span
                      className={`text-xs font-semibold ${
                        sla.breached ? 'text-red-700' : 'text-navy'
                      }`}
                    >
                      {sla.label}
                    </span>

                    <div className="flex flex-wrap gap-2">
                      {b.status === 'REQUESTED' && (
                        <>
                          <button
                            onClick={() => void handleStatusChange(b._id, 'ASSIGNED')}
                            className="rounded-md bg-gold px-3 py-1.5 text-xs font-semibold text-navy hover:bg-gold-hover"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => void handleStatusChange(b._id, 'CANCELLED')}
                            className="rounded-md border border-red-300 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            Decline
                          </button>
                        </>
                      )}

                      {(b.status === 'ASSIGNED' ||
                        b.status === 'EN_ROUTE' ||
                        b.status === 'ARRIVED') && (
                        <button
                          onClick={() => void handleStatusChange(b._id, 'IN_CONSULTATION')}
                          className="rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy/90"
                        >
                          Start 10-Min Session
                        </button>
                      )}

                      {b.status === 'IN_CONSULTATION' && (
                        <button
                          onClick={() => void handleStatusChange(b._id, 'COMPLETED')}
                          className="rounded-md bg-gold px-3 py-1.5 text-xs font-semibold text-navy hover:bg-gold-hover"
                        >
                          Complete Consultation
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {loading ? (
        <p className="text-sm text-navy/65">Loading profile...</p>
      ) : (
        <form
          onSubmit={handleSave}
          className="grid gap-4 rounded-xl border border-navy/20 bg-surface p-6 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">
            <h2 className="text-base font-semibold text-navy">Onboarding & Availability</h2>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold text-navy">KYC Document URL</label>
            <input
              type="url"
              required
              value={kycDocumentUrl}
              onChange={(e) => setKycDocumentUrl(e.target.value)}
              placeholder="https://example.com/kyc/aadhaar-pan.pdf"
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy">City</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy">Experience (Years)</label>
            <input
              type="number"
              min={0}
              max={70}
              required
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy">
              Service Radius (1–25 km)
            </label>
            <input
              type="number"
              min={1}
              max={25}
              required
              value={serviceRadiusKm}
              onChange={(e) => setServiceRadiusKm(e.target.value)}
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-navy">
              Specialties (comma-separated)
            </label>
            <input
              type="text"
              value={specialtiesInput}
              onChange={(e) => setSpecialtiesInput(e.target.value)}
              placeholder="Modular Kitchen, Minimalist Living"
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold text-navy">
              Portfolio URLs (comma-separated)
            </label>
            <input
              type="text"
              value={portfolioInput}
              onChange={(e) => setPortfolioInput(e.target.value)}
              placeholder="https://example.com/p1, https://example.com/p2"
              className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>

          <div className="sm:col-span-2 flex items-center justify-between rounded-lg bg-beige/50 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-navy">Available for 10-min dispatch</p>
              <p className="text-xs text-navy/65">
                Only active once your KYC is APPROVED by an admin.
              </p>
            </div>
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-navy/30 accent-navy"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-navy transition hover:bg-gold-hover disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Designer Profile'}
            </button>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}
