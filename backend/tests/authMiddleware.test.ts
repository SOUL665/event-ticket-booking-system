import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { authenticate, AuthRequest, requireAdmin } from '../src/middleware/auth';
import { errorHandler } from '../src/middleware/errorHandler';

function buildTestApp() {
  const app = express();

  app.get('/protected', authenticate, (req: AuthRequest, res) => {
    res.status(200).json({ user: req.user });
  });

  app.get('/admin-only', authenticate, requireAdmin, (_req, res) => {
    res.status(200).json({ ok: true });
  });

  app.use(errorHandler);
  return app;
}

describe('Auth & Role Middleware', () => {
  const app = buildTestApp();
  const secret = process.env.JWT_SECRET || 'test-jwt-secret-key';

  it('returns 401 when Authorization header is missing', async () => {
    const res = await request(app).get('/protected');
    expect(res.status).toBe(401);
  });

  it('returns 401 when token is invalid', async () => {
    const res = await request(app)
      .get('/protected')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(res.status).toBe(401);
  });

  it('allows access and attaches user payload when token is valid', async () => {
    const token = jwt.sign(
      { userId: 'u1', email: 'user@example.com', role: 'USER' },
      secret
    );

    const res = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      userId: 'u1',
      email: 'user@example.com',
      role: 'USER',
    });
  });

  it('returns 403 when a regular user accesses an admin route', async () => {
    const token = jwt.sign(
      { userId: 'u1', email: 'user@example.com', role: 'USER' },
      secret
    );

    const res = await request(app)
      .get('/admin-only')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  it('allows an admin user to access an admin route', async () => {
    const token = jwt.sign(
      { userId: 'a1', email: 'admin@example.com', role: 'ADMIN' },
      secret
    );

    const res = await request(app)
      .get('/admin-only')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
