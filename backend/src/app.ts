import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/authRoutes';
import { eventRouter } from './routes/eventRoutes';
import { bookingRouter } from './routes/bookingRoutes';
import { errorHandler } from './middleware/errorHandler';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventRouter);
  app.use('/api/bookings', bookingRouter);

  app.use(errorHandler);

  return app;
}
