import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { EventItem } from '../types';

function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

const INITIAL_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

export function AdminPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await api.getUpcomingEvents(token);
      setEvents(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError('');
    setNotice('');
    setSaving(true);

    const payload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      if (editingId) {
        await api.updateEvent(editingId, payload, token);
        setNotice(`Updated event "${payload.name}".`);
      } else {
        await api.createEvent(payload, token);
        setNotice(`Created event "${payload.name}".`);
      }
      setForm(INITIAL_FORM);
      setEditingId(null);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (ev: EventItem) => {
    setEditingId(ev.id);
    setError('');
    setNotice('');
    setForm({
      eventCode: ev.eventCode,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      dateTime: toDateTimeLocal(ev.dateTime),
      ticketPrice: String(ev.ticketPrice),
      seatsAvailable: String(ev.seatsAvailable),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
  };

  const handleDelete = async (ev: EventItem) => {
    if (!token) return;
    if (!window.confirm(`Delete "${ev.name}" (${ev.eventCode})?`)) return;
    setError('');
    setNotice('');
    try {
      await api.deleteEvent(ev.id, token);
      setNotice(`Deleted event "${ev.name}".`);
      if (editingId === ev.id) cancelEdit();
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleAddSeats = async (ev: EventItem) => {
    if (!token) return;
    const raw = seatInputs[ev.id];
    const seats = Number(raw);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of at least 1 seat to add.');
      return;
    }
    setError('');
    setNotice('');
    try {
      await api.addSeats(ev.id, seats, token);
      setSeatInputs((prev) => ({ ...prev, [ev.id]: '' }));
      setNotice(`Added ${seats} seats to "${ev.name}".`);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">
        Admin Event Management
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Create new events, update event details, add seat capacity, or remove events.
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

      {/* Create / Edit Event Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {editingId ? 'Edit Event' : 'Add New Event'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="text-sm font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel editing
            </button>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Event Code
            </label>
            <input
              type="text"
              required
              placeholder="EVT-CONC-10"
              value={form.eventCode}
              onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Event Name
            </label>
            <input
              type="text"
              required
              placeholder="Summer Music Fest"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Venue
            </label>
            <input
              type="text"
              required
              placeholder="Music Academy Auditorium"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Category
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Date &amp; Time
            </label>
            <input
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Price (₹)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                placeholder="500"
                value={form.ticketPrice}
                onChange={(e) =>
                  setForm({ ...form, ticketPrice: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Seats
              </label>
              <input
                type="number"
                min={0}
                step={1}
                required
                placeholder="100"
                value={form.seatsAvailable}
                onChange={(e) =>
                  setForm({ ...form, seatsAvailable: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            {saving
              ? 'Saving...'
              : editingId
              ? 'Update Event'
              : 'Create Event'}
          </button>
        </div>
      </form>

      {/* Manage Existing Events */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            Upcoming Events ({events.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading events...</div>
        ) : events.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No upcoming events yet.</div>
        ) : (
          <div className="divide-y divide-slate-200">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-indigo-600">
                      {ev.eventCode}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs capitalize text-slate-600">
                      {ev.category}
                    </span>
                  </div>
                  <p className="mt-1 font-bold text-slate-900">{ev.name}</p>
                  <p className="text-sm text-slate-500">
                    {ev.venue} ·{' '}
                    {new Date(ev.dateTime).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    · ₹{ev.ticketPrice.toFixed(2)} ·{' '}
                    <span className="font-semibold text-slate-700">
                      {ev.seatsAvailable} seats
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      step={1}
                      placeholder="+Seats"
                      value={seatInputs[ev.id] || ''}
                      onChange={(e) =>
                        setSeatInputs((prev) => ({
                          ...prev,
                          [ev.id]: e.target.value,
                        }))
                      }
                      className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSeats(ev)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Add Seats
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => startEdit(ev)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ev)}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}