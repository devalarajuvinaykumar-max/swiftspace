'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/ui/DashboardShell';
import { api, getErrorMessage } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { getBookingStatusClass, getPartySummary } from '@/lib/bookingHelpers';
import type {
  ApiSuccessResponse,
  Booking,
  BookingStatus,
  BookingSummary,
  DesignerProfile,
  DesignerUserSummary,
  RateCard,
  VerificationStatus,
} from '@/types';

export default function AdminDashboardPage() {
  const [designers, setDesigners] = useState<DesignerProfile[]>([]);
  const [rateCards, setRateCards] = useState<RateCard[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingSummary, setBookingSummary] = useState<BookingSummary>({
    total: 0,
    active: 0,
    completed: 0,
    slaBreached: 0,
  });
  const [bookingCityFilter, setBookingCityFilter] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<BookingStatus | ''>('');
  const [slaFilter, setSlaFilter] = useState<'' | 'true' | 'false'>('');
  const [error, setError] = useState<string | null>(null);
  const [city, setCity] = useState('Bengaluru');
  const [category, setCategory] = useState('Modular Kitchen');
  const [description, setDescription] = useState('Per sq ft modular cabinetry & hardware');
  const [unit, setUnit] = useState('sq.ft');
  const [essentialRateInr, setEssentialRateInr] = useState('1400');
  const [premiumRateInr, setPremiumRateInr] = useState('2100');
  const [luxuryRateInr, setLuxuryRateInr] = useState('3200');
  const [estimatedDaysPer100Units, setEstimatedDaysPer100Units] = useState('12');
  const [submitting, setSubmitting] = useState(false);

  const loadAdminData = useCallback(async () => {
    setError(null);
    try {
      const [designerRes, rateCardRes, bookingRes] = await Promise.all([
        api.get<ApiSuccessResponse<{ designers: DesignerProfile[] }>>('/admin/designers'),
        api.get<ApiSuccessResponse<{ rateCards: RateCard[] }>>('/rate-cards', {
          params: { includeInactive: 'true' },
        }),
        api.get<ApiSuccessResponse<{ bookings: Booking[]; summary: BookingSummary }>>(
          '/admin/bookings',
          {
            params: {
              ...(bookingCityFilter.trim() ? { city: bookingCityFilter.trim() } : {}),
              ...(bookingStatusFilter ? { status: bookingStatusFilter } : {}),
              ...(slaFilter ? { slaBreached: slaFilter } : {}),
            },
          }
        ),
      ]);
      setDesigners(designerRes.data.data.designers);
      setRateCards(rateCardRes.data.data.rateCards);
      setBookings(bookingRes.data.data.bookings);
      setBookingSummary(bookingRes.data.data.summary);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load admin data'));
    }
  }, [bookingCityFilter, bookingStatusFilter, slaFilter]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleLiveBooking = () => {
      void loadAdminData();
    };

    socket.on('booking:created', handleLiveBooking);
    socket.on('booking:status_updated', handleLiveBooking);

    return () => {
      socket.off('booking:created', handleLiveBooking);
      socket.off('booking:status_updated', handleLiveBooking);
    };
  }, [loadAdminData]);

  const updateDesignerStatus = async (
    id: string,
    payload: { verificationStatus?: VerificationStatus; isVerified?: boolean; isActive?: boolean }
  ) => {
    try {
      await api.patch(`/admin/designers/${id}/status`, payload);
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update designer status'));
    }
  };

  const handleCreateRateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.post('/rate-cards', {
        city,
        category,
        description,
        unit,
        essentialRateInr: Number(essentialRateInr),
        premiumRateInr: Number(premiumRateInr),
        luxuryRateInr: Number(luxuryRateInr),
        estimatedDaysPer100Units: Number(estimatedDaysPer100Units),
      });
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create rate card'));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleRateCardActive = async (rc: RateCard) => {
    try {
      await api.patch(`/rate-cards/${rc._id}`, { isActive: !rc.isActive });
      await loadAdminData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update rate card'));
    }
  };

  return (
    <DashboardShell
      allowedRole="admin"
      title="Admin Operations & Live SLA Monitor"
      subtitle="Monitor live 10-minute consultations, verify designer KYC, and configure city rate cards."
    >
      {error && (
        <div className="mb-6 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-semibold text-navy">
          Live Bookings & SLA Monitor
        </h2>

        <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-navy/20 bg-surface p-4">
            <p className="text-xs font-medium text-navy/65">Total Bookings</p>
            <p className="mt-1 text-2xl font-bold text-navy">{bookingSummary.total}</p>
          </div>
          <div className="rounded-xl border border-navy/20 bg-surface p-4">
            <p className="text-xs font-medium text-navy/65">Active Sessions</p>
            <p className="mt-1 text-2xl font-bold text-navy">{bookingSummary.active}</p>
          </div>
          <div className="rounded-xl border border-navy/20 bg-surface p-4">
            <p className="text-xs font-medium text-navy/65">Completed</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{bookingSummary.completed}</p>
          </div>
          <div className="rounded-xl border border-navy/20 bg-surface p-4">
            <p className="text-xs font-medium text-navy/65">SLA Breached</p>
            <p className="mt-1 text-2xl font-bold text-red-700">{bookingSummary.slaBreached}</p>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-3 rounded-xl border border-navy/20 bg-surface p-3">
          <input
            type="text"
            value={bookingCityFilter}
            onChange={(e) => setBookingCityFilter(e.target.value)}
            placeholder="Filter city..."
            className="rounded-lg border border-navy/25 bg-surface px-3 py-1.5 text-sm text-navy placeholder:text-slate-500 focus:border-navy focus:outline-none"
          />
          <select
            value={bookingStatusFilter}
            onChange={(e) => setBookingStatusFilter(e.target.value as BookingStatus | '')}
            className="rounded-lg border border-navy/25 bg-surface px-3 py-1.5 text-sm text-navy focus:border-navy focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="REQUESTED">REQUESTED</option>
            <option value="ASSIGNED">ASSIGNED</option>
            <option value="IN_CONSULTATION">IN_CONSULTATION</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          <select
            value={slaFilter}
            onChange={(e) => setSlaFilter(e.target.value as '' | 'true' | 'false')}
            className="rounded-lg border border-navy/25 bg-surface px-3 py-1.5 text-sm text-navy focus:border-navy focus:outline-none"
          >
            <option value="">All SLA States</option>
            <option value="true">SLA Breached Only</option>
            <option value="false">On Track Only</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-xl border border-navy/20 bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy/15 bg-beige/60 text-xs uppercase text-navy/80">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Designer</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Fee</th>
                <th className="px-4 py-3">SLA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {bookings.map((b) => {
                const customer = getPartySummary(b.customerId);
                const designer = getPartySummary(b.designerId);
                return (
                  <tr key={b._id}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-navy">
                      {b.bookingCode}
                    </td>
                    <td className="px-4 py-3 text-navy/85">{customer?.fullName || 'Customer'}</td>
                    <td className="px-4 py-3 text-navy/85">{designer?.fullName || 'Unassigned'}</td>
                    <td className="px-4 py-3 text-navy/70">{b.city}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-medium ${getBookingStatusClass(
                          b.status
                        )}`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">₹{b.consultationFeeInr}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          b.slaMetrics?.slaBreached
                            ? 'bg-red-100 text-red-800'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {b.slaMetrics?.slaBreached ? 'BREACHED' : 'On Track'}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-navy/65">
                    No bookings match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-semibold text-navy">
          Designer KYC & Account Management ({designers.length})
        </h2>
        <div className="overflow-x-auto rounded-xl border border-navy/20 bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy/15 bg-beige/60 text-xs uppercase text-navy/80">
              <tr>
                <th className="px-4 py-3">Designer</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">KYC Doc</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {designers.map((d) => {
                const u = typeof d.userId === 'object' ? (d.userId as DesignerUserSummary) : null;
                return (
                  <tr key={d._id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy">{u?.fullName || 'Unknown'}</p>
                      <p className="text-xs text-navy/65">{u?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-navy/85">{d.city}</td>
                    <td className="px-4 py-3">
                      <a
                        href={d.kycDocumentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-navy underline decoration-gold decoration-2"
                      >
                        View KYC
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-beige px-2.5 py-0.5 text-xs font-semibold text-navy">
                        {d.verificationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() =>
                            void updateDesignerStatus(d._id, {
                              isVerified: true,
                              isActive: true,
                            })
                          }
                          className="rounded-md bg-gold px-2.5 py-1 text-xs font-semibold text-navy hover:bg-gold-hover"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() =>
                            void updateDesignerStatus(d._id, {
                              verificationStatus: 'SUSPENDED',
                              isActive: false,
                            })
                          }
                          className="rounded-md border border-navy/25 bg-beige-light px-2.5 py-1 text-xs font-semibold text-navy hover:bg-beige"
                        >
                          Suspend
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {designers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-navy/65">
                    No designer profiles submitted yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleCreateRateCard}
          className="space-y-3 rounded-xl border border-navy/20 bg-surface p-5"
        >
          <h2 className="text-base font-semibold text-navy">Add City Rate Card</h2>
          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            className="w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500"
          />
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category"
            className="w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500"
          />
          <input
            type="text"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            className="w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500"
          />
          <input
            type="text"
            required
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="Unit (e.g. sq.ft)"
            className="w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              required
              min={0}
              value={essentialRateInr}
              onChange={(e) => setEssentialRateInr(e.target.value)}
              placeholder="Essential"
              className="rounded-lg border border-navy/25 bg-surface px-2.5 py-2 text-sm text-navy placeholder:text-slate-500"
            />
            <input
              type="number"
              required
              min={0}
              value={premiumRateInr}
              onChange={(e) => setPremiumRateInr(e.target.value)}
              placeholder="Premium"
              className="rounded-lg border border-navy/25 bg-surface px-2.5 py-2 text-sm text-navy placeholder:text-slate-500"
            />
            <input
              type="number"
              required
              min={0}
              value={luxuryRateInr}
              onChange={(e) => setLuxuryRateInr(e.target.value)}
              placeholder="Luxury"
              className="rounded-lg border border-navy/25 bg-surface px-2.5 py-2 text-sm text-navy placeholder:text-slate-500"
            />
          </div>
          <input
            type="number"
            required
            min={0.1}
            step={0.1}
            value={estimatedDaysPer100Units}
            onChange={(e) => setEstimatedDaysPer100Units(e.target.value)}
            placeholder="SLA Days / 100 Units"
            className="w-full rounded-lg border border-navy/25 bg-surface px-3 py-2 text-sm text-navy placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-navy transition hover:bg-gold-hover disabled:opacity-60"
          >
            {submitting ? 'Creating...' : 'Create Rate Card'}
          </button>
        </form>

        <div className="lg:col-span-2 overflow-x-auto rounded-xl border border-navy/20 bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy/15 bg-beige/60 text-xs uppercase text-navy/80">
              <tr>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Tiers (INR)</th>
                <th className="px-4 py-3">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {rateCards.map((rc) => (
                <tr key={rc._id}>
                  <td className="px-4 py-3 font-semibold text-navy">{rc.city}</td>
                  <td className="px-4 py-3 text-navy/85">
                    {rc.category} ({rc.unit})
                  </td>
                  <td className="px-4 py-3 text-xs text-navy/70">
                    ₹{rc.essentialRateInr} / ₹{rc.premiumRateInr} / ₹{rc.luxuryRateInr}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => void toggleRateCardActive(rc)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                        rc.isActive
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-beige text-navy/70'
                      }`}
                    >
                      {rc.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                </tr>
              ))}
              {rateCards.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-navy/65">
                    No rate cards configured yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </DashboardShell>
  );
}
