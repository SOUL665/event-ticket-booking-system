import { NextFunction, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { bookingService } from '../services/bookingService';

function getParamId(req: AuthRequest): string {
  const raw = req.params.id;
  return Array.isArray(raw) ? raw[0] : raw;
}

export const bookingController = {
  async book(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const booking = await bookingService.bookTickets(
        req.user!.userId,
        getParamId(req),
        req.body?.tickets
      );
      res.status(201).json(booking);
    } catch (err) {
      next(err);
    }
  },

  async listMine(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const bookings = await bookingService.listUserBookings(req.user!.userId);
      res.status(200).json(bookings);
    } catch (err) {
      next(err);
    }
  },

  async cancel(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const booking = await bookingService.cancelBooking(
        req.user!.userId,
        getParamId(req)
      );
      res.status(200).json(booking);
    } catch (err) {
      next(err);
    }
  },
};
