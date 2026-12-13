import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { BookingItem } from '../types';

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.getMyBookings(token);
      setBookings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (booking: BookingItem) => {
    if (!token) return;
    setError('');
    setNotice('');
    setCancellingId(booking.id);
    try {
      await api.cancelBooking(booking.id, token);
      setNotice(
        `Cancelled booking for "${booking.event.name}" and returned ${booking.tickets} seat${booking.tickets > 1 ? 's' : ''}.`
      );
      await loadBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pt-8">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">
        My Bookings
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        View your ticket receipts and cancel eligible bookings before the event starts.
      </p>

      {notice && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-medium text-slate-700">
            You haven&apos;t booked any events yet.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Head to the Events page to reserve tickets.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {bookings.map((b) => {
            const eventHasStarted = new Date(b.event.dateTime) <= new Date();
            const canCancel = b.status === 'CONFIRMED' && !eventHasStarted;

            return (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        b.status === 'CONFIRMED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      {b.event.eventCode}
                    </span>
                  </div>

                  <h2 className="mt-2 text-lg font-bold text-slate-900">
                    {b.event.name}
                  </h2>
                  <p className="text-sm text-slate-600">{b.event.venue}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Event:{' '}
                    {new Date(b.event.dateTime).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                    {' · '}Booked:{' '}
                    {new Date(b.bookedAt).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
                  <div className="text-left sm:text-right">
                    <p className="text-lg font-bold text-slate-900">
                      ₹{b.totalPrice.toFixed(2)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {b.tickets} ticket{b.tickets > 1 ? 's' : ''}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === b.id}
                      onClick={() => handleCancel(b)}
                      className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                    >
                      {cancellingId === b.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}