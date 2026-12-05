'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DashboardShell } from '@/components/ui/DashboardShell';
import { api, getErrorMessage } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import {
  getBookingStatusClass,
  getPartySummary,
  getSlaCountdownText,
} from '@/lib/bookingHelpers';
import type {
  ApiSuccessResponse,
  Booking,
  DesignerProfile,
  DesignerUserSummary,
  RateCard,
} from '@/types';

const ROOM_OPTIONS = ['Living Room', 'Modular Kitchen', 'Master Bedroom', 'Bathroom', 'Balcony'];
const CANCELLABLE_STATUSES = new Set([
  'REQUESTED',
  'DISPATCHING',
  'ASSIGNED',
  'EN_ROUTE',
  'ARRIVED',
]);

export default function CustomerDashboardPage() {
  const [city, setCity] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [designers, setDesigners] = useState<DesignerProfile[]>([]);
  const [rateCards, setRateCards] = useState<RateCard[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const [selectedDesigner, setSelectedDesigner] = useState<DesignerProfile | null>(null);
  const [siteAddress, setSiteAddress] = useState('');
  const [stylePreference, setStylePreference] = useState('Modern Minimalist');
  const [roomsSelected, setRoomsSelected] = useState<string[]>(['Living Room']);
  const [indicativeBudget, setIndicativeBudget] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [designerRes, rateCardRes, bookingRes] = await Promise.all([
        api.get<ApiSuccessResponse<{ designers: DesignerProfile[] }>>('/designers', {
          params: {
            ...(city.trim() ? { city: city.trim() } : {}),
            verified: 'true',
            ...(onlyAvailable ? { available: 'true' } : {}),
          },
        }),
        api.get<ApiSuccessResponse<{ rateCards: RateCard[] }>>('/rate-cards', {
          params: city.trim() ? { city: city.trim() } : undefined,
        }),
        api.get<ApiSuccessResponse<{ bookings: Booking[] }>>('/bookings/my'),
      ]);
      setDesigners(designerRes.data.data.designers);
      setRateCards(rateCardRes.data.data.rateCards);
      setBookings(bookingRes.data.data.bookings);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data'));
    } finally {
      setLoading(false);
    }
  }, [city, onlyAvailable]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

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

    const handleBookingUpdate = () => {
      void loadData();
    };

    socket.on('booking:created', handleBookingUpdate);
    socket.on('booking:status_updated', handleBookingUpdate);

    return () => {
      socket.off('booking:created', handleBookingUpdate);
      socket.off('booking:status_updated', handleBookingUpdate);
    };
  }, [loadData]);

  const selectedCityFee = useMemo(() => {
    if (!selectedDesigner) return 499;
    const cityCards = rateCards.filter(
      (rc) => rc.city.toLowerCase() === selectedDesigner.city.toLowerCase() && rc.isActive
    );
    const consultCard = cityCards.find((rc) => /consult/i.test(rc.category));
    return consultCard?.essentialRateInr ?? 499;
  }, [selectedDesigner, rateCards]);

  const toggleRoom = (room: string) => {
    setRoomsSelected((prev) =>
      prev.includes(room) ? prev.filter((r) => r !== room) : [...prev, room]
    );
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDesigner) return;
    if (roomsSelected.length === 0) {
      setError('Select at least one room for the consultation.');
      return;
    }

    const designerUserId =
      typeof selectedDesigner.userId === 'object'
        ? selectedDesigner.userId._id
        : selectedDesigner.userId;

    setSubmittingBooking(true);
    setError(null);
    try {
      await api.post('/bookings', {
        designerId: designerUserId,
        city: selectedDesigner.city,
        siteAddress,
        roomsSelected,
        stylePreference,
        ...(indicativeBudget ? { indicativeBudget: Number(indicativeBudget) } : {}),
      });
      setSelectedDesigner(null);
      setSiteAddress('');
      setIndicativeBudget('');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create consultation booking'));
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    setError(null);
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status: 'CANCELLED' });
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to cancel booking'));
    }
  };

  return (
    <DashboardShell
      allowedRole="customer"
      title="Customer Workspace"
      subtitle="Book a 10-minute on-demand interior consultation and track your sessions live."
    >
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-navy/20 bg-surface p-4">
        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Filter by city (e.g. Bengaluru, Mumbai)"
          className="min-w-[240px] flex-1 rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
        />
        <label className="flex items-center gap-2 text-sm font-medium text-navy">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
            className="h-4 w-4 rounded border-navy/30 accent-navy"
          />
          Available now
        </label>
        <button
          onClick={() => void loadData()}
          disabled={loading}
          className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-navy transition hover:bg-gold-hover disabled:opacity-60"
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-semibold text-navy">
          My Consultations ({bookings.length})
        </h2>
        {bookings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-navy/25 bg-surface p-6 text-center text-sm text-navy/65">
            No consultations booked yet. Pick an online designer below to start a 10-minute
            rapid consultation.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {bookings.map((b) => {
              const designer = getPartySummary(b.designerId);
              const sla = getSlaCountdownText(b, nowMs);
              return (
                <div key={b._id} className="rounded-xl border border-navy/20 bg-surface p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-navy/60">{b.bookingCode}</p>
                      <h3 className="font-semibold text-navy">
                        {designer?.fullName || 'Assigned Designer'}
                      </h3>
                      <p className="text-xs text-navy/70">
                        {b.city} · {b.stylePreference} · Fee ₹{b.consultationFeeInr}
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

                  <p className="mt-3 text-xs text-navy/75">{b.siteAddress}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {b.roomsSelected.map((r) => (
                      <span
                        key={r}
                        className="rounded bg-beige px-2 py-0.5 text-xs font-medium text-navy"
                      >
                        {r}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-navy/10 pt-3">
                    <div className="flex items-center gap-3 text-xs">
                      <span
                        className={`font-semibold ${
                          sla.breached ? 'text-red-700' : 'text-navy'
                        }`}
                      >
                        {sla.label}
                      </span>
                      <span className="text-navy/60">OTP: {b.checkinOtp}</span>
                    </div>
                    {CANCELLABLE_STATUSES.has(b.status) && (
                      <button
                        onClick={() => void handleCancelBooking(b._id)}
                        className="rounded-md border border-red-300 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-semibold text-navy">
          Verified Designers ({designers.length})
        </h2>
        {designers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-navy/25 bg-surface p-8 text-center text-sm text-navy/65">
            No matching verified designers found. Try clearing the city filter or unchecking
            &ldquo;Available now&rdquo;.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {designers.map((d) => {
              const designerUser =
                typeof d.userId === 'object' ? (d.userId as DesignerUserSummary) : null;
              return (
                <div
                  key={d._id}
                  className="flex flex-col justify-between rounded-xl border border-navy/20 bg-surface p-5"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-navy">
                          {designerUser?.fullName || 'Verified Designer'}
                        </h3>
                        <p className="text-xs text-navy/70">
                          {d.city} · {d.experienceYears} yrs exp · {d.serviceRadiusKm} km radius
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          d.isAvailable
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-beige text-navy/70'
                        }`}
                      >
                        {d.isAvailable ? 'Online' : 'Offline'}
                      </span>
                    </div>
                    {d.specialties.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {d.specialties.map((s) => (
                          <span
                            key={s}
                            className="rounded-md bg-beige px-2 py-0.5 text-xs font-medium text-navy"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    disabled={!d.isAvailable}
                    onClick={() => setSelectedDesigner(d)}
                    className="mt-4 w-full rounded-lg bg-gold px-3 py-2 text-xs font-semibold text-navy transition hover:bg-gold-hover disabled:cursor-not-allowed disabled:bg-beige disabled:text-navy/50"
                  >
                    {d.isAvailable ? 'Book 10-Min Consultation' : 'Currently Offline'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-navy">
          City Rate Cards ({rateCards.length})
        </h2>
        {rateCards.length === 0 ? (
          <div className="rounded-xl border border-dashed border-navy/25 bg-surface p-8 text-center text-sm text-navy/65">
            No active rate cards found for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-navy/20 bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-navy/15 bg-beige/60 text-xs uppercase text-navy/80">
                <tr>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3">Essential (INR)</th>
                  <th className="px-4 py-3">Premium (INR)</th>
                  <th className="px-4 py-3">Luxury (INR)</th>
                  <th className="px-4 py-3">SLA (days / 100 units)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {rateCards.map((rc) => (
                  <tr key={rc._id}>
                    <td className="px-4 py-3 font-semibold text-navy">{rc.city}</td>
                    <td className="px-4 py-3 text-navy/85">{rc.category}</td>
                    <td className="px-4 py-3 text-navy/65">{rc.unit}</td>
                    <td className="px-4 py-3">₹{rc.essentialRateInr}</td>
                    <td className="px-4 py-3">₹{rc.premiumRateInr}</td>
                    <td className="px-4 py-3">₹{rc.luxuryRateInr}</td>
                    <td className="px-4 py-3">{rc.estimatedDaysPer100Units}d</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedDesigner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-navy/20 bg-surface p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-navy">
                  Book 10-Min Rapid Consultation
                </h3>
                <p className="text-xs text-navy/70">
                  City: {selectedDesigner.city} · Consultation Fee: ₹{selectedCityFee}
                </p>
              </div>
              <button
                onClick={() => setSelectedDesigner(null)}
                className="text-sm font-semibold text-navy/60 hover:text-navy"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleBookSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-navy">Site Address</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={siteAddress}
                  onChange={(e) => setSiteAddress(e.target.value)}
                  placeholder="Flat 402, Indiranagar 100ft Rd, Bengaluru"
                  className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-navy">Rooms / Scope</label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {ROOM_OPTIONS.map((room) => (
                    <button
                      type="button"
                      key={room}
                      onClick={() => toggleRoom(room)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        roomsSelected.includes(room)
                          ? 'border-navy bg-navy text-white'
                          : 'border-navy/25 bg-beige-light text-navy hover:bg-beige'
                      }`}
                    >
                      {room}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-navy">Style Preference</label>
                  <input
                    type="text"
                    required
                    value={stylePreference}
                    onChange={(e) => setStylePreference(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-navy">
                    Indicative Budget (INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={indicativeBudget}
                    onChange={(e) => setIndicativeBudget(e.target.value)}
                    placeholder="e.g. 250000"
                    className="mt-1 w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedDesigner(null)}
                  className="rounded-lg border border-navy/25 px-4 py-2 text-sm font-medium text-navy hover:bg-beige/50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingBooking}
                  className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-navy transition hover:bg-gold-hover disabled:opacity-60"
                >
                  {submittingBooking ? 'Booking...' : `Confirm (₹${selectedCityFee})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
