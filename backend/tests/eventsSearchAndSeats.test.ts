import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { resetDatabase } from './helpers/db';
import { createUserWithToken } from './helpers/auth';

const app = createApp();

describe('Event Search & Add-Seats API', () => {
  let adminToken: string;
  let userToken: string;
  let concertId: string;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = (await createUserWithToken('ADMIN')).token;
    userToken = (await createUserWithToken('USER')).token;

    const c = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SRCH-01',
        name: 'Jazz Night Live',
        venue: 'Music Academy',
        category: 'concert',
        dateTime: '2027-02-10T18:00:00.000Z',
        ticketPrice: 800,
        seatsAvailable: 50,
      });
    concertId = c.body.id;

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SRCH-02',
        name: 'Tech Craft Summit',
        venue: 'Chennai Trade Centre',
        category: 'conference',
        dateTime: '2027-03-15T09:00:00.000Z',
        ticketPrice: 1500,
        seatsAvailable: 100,
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'SRCH-03',
        name: 'City Derby Match',
        venue: 'Nehru Stadium',
        category: 'sports',
        dateTime: '2027-04-20T16:00:00.000Z',
        ticketPrice: 400,
        seatsAvailable: 200,
      });
  });

  describe('GET /api/events/search', () => {
    it('filters by name, venue, and category (case-insensitive)', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body).toHaveLength(1);
      expect(byName.body[0].eventCode).toBe('SRCH-01');

      const byVenue = await request(app)
        .get('/api/events/search?venue=trade')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body).toHaveLength(1);
      expect(byVenue.body[0].eventCode).toBe('SRCH-02');

      const byCategory = await request(app)
        .get('/api/events/search?category=SPORTS')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body).toHaveLength(1);
      expect(byCategory.body[0].eventCode).toBe('SRCH-03');
    });

    it('filters by date range and price range', async () => {
      const byDate = await request(app)
        .get('/api/events/search?startDate=2027-02-01&endDate=2027-03-20')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SRCH-01',
        'SRCH-02',
      ]);

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=500&maxPrice=1000')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body).toHaveLength(1);
      expect(byPrice.body[0].eventCode).toBe('SRCH-01');
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats to an event', async () => {
      const res = await request(app)
        .post(`/api/events/${concertId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(100);
    });

    it('rejects non-admin users with 403', async () => {
      const res = await request(app)
        .post(`/api/events/${concertId}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });

      expect(res.status).toBe(403);
    });

    it('rejects zero, negative, or decimal seat counts with 400', async () => {
      for (const bad of [0, -5, 2.5, '10']) {
        const res = await request(app)
          .post(`/api/events/${concertId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: bad });
        expect(res.status).toBe(400);
      }
    });

    it('returns 404 when event does not exist', async () => {
      const res = await request(app)
        .post('/api/events/non-existent-id/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 20 });

      expect(res.status).toBe(404);
    });
  });
});
