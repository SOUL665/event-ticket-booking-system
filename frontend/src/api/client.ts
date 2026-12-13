import type {
  AuthResponse,
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchParams,
} from '../types';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }

  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }) {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getUpcomingEvents(token: string) {
    return request<EventItem[]>('/events', {}, token);
  },

  searchEvents(params: EventSearchParams, token: string) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value.trim() !== '') {
        query.set(key, value.trim());
      }
    });
    const qs = query.toString();
    return request<EventItem[]>(
      qs ? `/events/search?${qs}` : '/events',
      {},
      token
    );
  },

  createEvent(payload: EventPayload, token: string) {
    return request<EventItem>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateEvent(id: string, payload: Partial<EventPayload>, token: string) {
    return request<EventItem>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteEvent(id: string, token: string) {
    return request<{ message: string }>(
      `/events/${id}`,
      { method: 'DELETE' },
      token
    );
  },

  addSeats(id: string, seats: number, token: string) {
    return request<EventItem>(
      `/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  bookTickets(eventId: string, tickets: number, token: string) {
    return request<BookingItem>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  },

  getMyBookings(token: string) {
    return request<BookingItem[]>('/bookings/me', {}, token);
  },

  cancelBooking(bookingId: string, token: string) {
    return request<BookingItem>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    );
  },
};