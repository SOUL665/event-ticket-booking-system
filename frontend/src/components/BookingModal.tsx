import { useState } from 'react';
import type { FormEvent } from 'react';
import type { EventItem } from '../types';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<void>;
}

export function BookingModal({ event, onClose, onConfirm }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const totalPrice = (tickets * event.ticketPrice).toFixed(2);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!Number.isInteger(tickets) || tickets < 1 || tickets > event.seatsAvailable) {
      setError(`Please enter a whole number between 1 and ${event.seatsAvailable}.`);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(tickets);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              {event.eventCode}
            </span>
            <h2 className="mt-0.5 text-xl font-bold text-slate-900">{event.name}</h2>
            <p className="mt-1 text-sm text-slate-500">{event.venue}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            aria-label="Close booking modal"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
          <span className="text-slate-600">Price per ticket</span>
          <span className="font-semibold text-slate-900">₹{event.ticketPrice.toFixed(2)}</span>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="ticket-count"
              className="block text-sm font-medium text-slate-700"
            >
              Number of Tickets (max {event.seatsAvailable})
            </label>
            <input
              id="ticket-count"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              required
              value={tickets}
              onChange={(e) => setTickets(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <span className="text-sm font-medium text-slate-600">Total Amount</span>
            <span className="text-xl font-bold text-indigo-600">₹{totalPrice}</span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}