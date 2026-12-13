import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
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

describe('Events CRUD API', () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = (await createUserWithToken('ADMIN')).token;
    userToken = (await createUserWithToken('USER')).token;
  });

  it('rejects unauthenticated requests to /api/events with 401', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  describe('POST /api/events', () => {
    it('allows an admin to create a new event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONC-101',
          name: 'Rock Night',
          venue: 'City Arena',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 500,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        eventCode: 'CONC-101',
        name: 'Rock Night',
        venue: 'City Arena',
        category: 'concert',
        ticketPrice: 500,
        seatsAvailable: 100,
      });
      expect(res.body.id).toEqual(expect.any(String));
    });

    it('rejects non-admin users with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CONC-102',
          name: 'Unauthorized Show',
          venue: 'Hall A',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 200,
          seatsAvailable: 50,
        });

      expect(res.status).toBe(403);
    });

    it('rejects duplicate eventCode with 409', async () => {
      const payload = {
        eventCode: 'DUP-01',
        name: 'First Event',
        venue: 'Hall A',
        category: 'conference',
        dateTime: futureDate(5),
        ticketPrice: 300,
        seatsAvailable: 40,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Second Event' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });

    it('rejects invalid price or seats with 400', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-01',
          name: 'Broken Event',
          venue: 'Hall B',
          category: 'sports',
          dateTime: futureDate(5),
          ticketPrice: -50,
          seatsAvailable: 10.5,
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events sorted chronologically', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-01',
          name: 'Past Event',
          venue: 'Old Hall',
          category: 'theatre',
          dateTime: pastDate(3),
          ticketPrice: 100,
          seatsAvailable: 20,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-02',
          name: 'Later Event',
          venue: 'Hall 2',
          category: 'concert',
          dateTime: futureDate(15),
          ticketPrice: 400,
          seatsAvailable: 50,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FUT-01',
          name: 'Sooner Event',
          venue: 'Hall 1',
          category: 'sports',
          dateTime: futureDate(5),
          ticketPrice: 250,
          seatsAvailable: 30,
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'FUT-01',
        'FUT-02',
      ]);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows admin to update an event and rejects duplicate eventCode', async () => {
      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-01',
          name: 'Original Name',
          venue: 'Venue 1',
          category: 'theatre',
          dateTime: futureDate(8),
          ticketPrice: 300,
          seatsAvailable: 40,
        });

      const second = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-02',
          name: 'Other Event',
          venue: 'Venue 2',
          category: 'concert',
          dateTime: futureDate(12),
          ticketPrice: 500,
          seatsAvailable: 60,
        });

      const updated = await request(app)
        .put(`/api/events/${first.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-01',
          name: 'Updated Name',
          ticketPrice: 350,
        });

      expect(updated.status).toBe(200);
      expect(updated.body.name).toBe('Updated Name');
      expect(updated.body.ticketPrice).toBe(350);

      const conflict = await request(app)
        .put(`/api/events/${second.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'UPD-01' });

      expect(conflict.status).toBe(409);
      expect(conflict.body.error).toMatch(/event code/i);
    });

    it('allows admin to delete an event and returns 404 for unknown id', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-01',
          name: 'Delete Me',
          venue: 'Hall X',
          category: 'conference',
          dateTime: futureDate(6),
          ticketPrice: 200,
          seatsAvailable: 10,
        });

      const delRes = await request(app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(delRes.status).toBe(200);

      const missingRes = await request(app)
        .delete(`/api/events/${created.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(missingRes.status).toBe(404);
    });
  });
});
