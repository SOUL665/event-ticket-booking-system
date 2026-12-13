import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api/client';
import { BookingModal } from '../components/BookingModal';
import { useAuth } from '../context/AuthContext';
import type { EventItem, EventSearchParams } from '../types';

const CATEGORY_COLORS: Record<string, string> = {
  concert: 'bg-purple-100 text-purple-800',
  conference: 'bg-blue-100 text-blue-800',
  sports: 'bg-emerald-100 text-emerald-800',
  theatre: 'bg-rose-100 text-rose-800',
};

const EMPTY_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function EventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(
    async (activeFilters: EventSearchParams = EMPTY_FILTERS) => {
      if (!token) return;
      setLoading(true);
      setError('');
      try {
        const hasFilters = Object.values(activeFilters).some(
          (val) => val && val.trim() !== ''
        );
        const data = hasFilters
          ? await api.searchEvents(activeFilters, token)
          : await api.getUpcomingEvents(token);
        setEvents(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load events');
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setNotice('');
    loadEvents(filters);
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setNotice('');
    loadEvents(EMPTY_FILTERS);
  };

  const handleConfirmBooking = async (tickets: number) => {
    if (!token || !selectedEvent) return;
    await api.bookTickets(selectedEvent.id, tickets, token);
    setNotice(
      `Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for "${selectedEvent.name}".`
    );
    await loadEvents(filters);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Search concerts, conferences, sports, and theatre shows and reserve your seats.
          </p>
        </div>
        <span className="text-sm font-medium text-slate-500">
          {events.length} event{events.length === 1 ? '' : 's'} shown
        </span>
      </div>

      {/* Search & Filter Panel */}
      <form
        onSubmit={handleSearch}
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            placeholder="Search by event name..."
            value={filters.name}
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <input
            type="text"
            placeholder="Filter by venue..."
            value={filters.venue}
            onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="">All Categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              placeholder="Min ₹"
              value={filters.minPrice}
              onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <input
              type="number"
              min={0}
              placeholder="Max ₹"
              value={filters.maxPrice}
              onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
              className="w-1/2 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <label className="flex items-center gap-1.5">
              <span>From:</span>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) =>
                  setFilters({ ...filters, startDate: e.target.value })
                }
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span>To:</span>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) =>
                  setFilters({ ...filters, endDate: e.target.value })
                }
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              />
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Search
            </button>
          </div>
        </div>
      </form>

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

      {/* Event Cards Grid */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-medium text-slate-700">No events found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting or resetting your search filters.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => {
            const isPast = new Date(ev.dateTime) <= new Date();
            const isSoldOut = ev.seatsAvailable <= 0;
            const isDisabled = isPast || isSoldOut;
            const badgeClass =
              CATEGORY_COLORS[ev.category.toLowerCase()] ||
              'bg-slate-100 text-slate-700';

            return (
              <article
                key={ev.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeClass}`}
                    >
                      {ev.category}
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      {ev.eventCode}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-slate-900">
                    {ev.name}
                  </h2>

                  <dl className="mt-3 space-y-1.5 text-sm text-slate-600">
                    <div>
                      <dt className="sr-only">Venue</dt>
                      <dd>{ev.venue}</dd>
                    </div>
                    <div>
                      <dt className="sr-only">Date and time</dt>
                      <dd className="text-slate-500">
                        {new Date(ev.dateTime).toLocaleString(undefined, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-lg font-bold text-slate-900">
                      ₹{ev.ticketPrice.toFixed(2)}
                    </p>
                    <p
                      className={`text-xs font-medium ${
                        isSoldOut ? 'text-red-600' : 'text-slate-500'
                      }`}
                    >
                      {isSoldOut
                        ? 'Sold out'
                        : `${ev.seatsAvailable} seat${ev.seatsAvailable === 1 ? '' : 's'} left`}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => setSelectedEvent(ev)}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                      isDisabled
                        ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                        : 'cursor-pointer bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
        />
      )}
    </div>
  );
}