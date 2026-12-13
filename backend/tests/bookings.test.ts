import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { resetDatabase } from './helpers/db';
import { createUserWithToken } from './helpers/auth';

const app = createApp();

function futureDate(daysAhead: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString();
}

function pastDate(daysAgo: number) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

describe('Bookings & Cancellation API', () => {
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;
  let upcomingEventId: string;
  let pastEventId: string;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = (await createUserWithToken('ADMIN')).token;
    userToken = (await createUserWithToken('USER', 'alice@example.com')).token;
    otherUserToken = (await createUserWithToken('USER', 'bob@example.com')).token;

    const upcoming = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'BOOK-01',
        name: 'Symphony Live',
        venue: 'Music Academy',
        category: 'concert',
        dateTime: futureDate(10),
        ticketPrice: 500,
        seatsAvailable: 10,
      });
    upcomingEventId = upcoming.body.id;

    const past = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-01',
        name: 'Old Concert',
        venue: 'Old Hall',
        category: 'concert',
        dateTime: pastDate(2),
        ticketPrice: 300,
        seatsAvailable: 20,
      });
    pastEventId = past.body.id;
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, locks totalPrice at booking time, and decrements seatsAvailable', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 1500,
        status: 'CONFIRMED',
      });
      expect(res.body.bookedAt).toBeTruthy();

      const updatedEvent = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      // Updating event ticketPrice later must not change the recorded totalPrice
      await request(app)
        .put(`/api/events/${upcomingEventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 900 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);
      expect(myBookings.body[0].totalPrice).toBe(1500);
    });

    it('rejects invalid ticket counts (0, negative, decimal, string) without changing seats', async () => {
      for (const badTickets of [0, -2, 1.5, '2', null]) {
        const res = await request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
      }

      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seatsAvailable without changing seats', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 11 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/seats/i);

      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(10);
    });

    it('rejects booking a past event', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      await prisma.event.update({
        where: { id: upcomingEventId },
        data: { seatsAvailable: 4 },
      });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 3 }),
        request(app)
          .post(`/api/events/${upcomingEventId}/book`)
          .set('Authorization', `Bearer ${otherUserToken}`)
          .send({ tickets: 3 }),
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses).toEqual([201, 400]);

      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(1);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].tickets).toBe(2);
      expect(res.body[0].event.eventCode).toBe('BOOK-01');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('allows the booking owner to cancel before event start and restores seats', async () => {
      const bookingRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('CANCELLED');

      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(10);
    });

    it('rejects cancellation by a different user with 403', async () => {
      const bookingRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      const res = await request(app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(res.status).toBe(403);

      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(8);
    });

    it('rejects cancelling a booking twice so seats are never double-restored', async () => {
      const bookingRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      const first = await request(app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(first.status).toBe(200);

      const second = await request(app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(second.status).toBe(400);
      expect(second.body.error).toMatch(/already cancelled/i);

      const event = await prisma.event.findUnique({ where: { id: upcomingEventId } });
      expect(event?.seatsAvailable).toBe(10);
    });

    it('rejects cancellation after the event has started', async () => {
      const bookingRes = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      // Simulate time passing so the event is now in the past
      await prisma.event.update({
        where: { id: upcomingEventId },
        data: { dateTime: new Date(pastDate(1)) },
      });

      const res = await request(app)
        .post(`/api/bookings/${bookingRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/started|past/i);
    });
  });
});
