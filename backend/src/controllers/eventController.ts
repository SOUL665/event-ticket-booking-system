import { NextFunction, Request, Response } from 'express';
import { eventService } from '../services/eventService';

function getParamId(req: Request): string {
  const raw = req.params.id;
  return Array.isArray(raw) ? raw[0] : raw;
}

export const eventController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const event = await eventService.createEvent(req.body ?? {});
      res.status(201).json(event);
    } catch (err) {
      next(err);
    }
  },

  async listUpcoming(_req: Request, res: Response, next: NextFunction) {
    try {
      const events = await eventService.listUpcomingEvents();
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  },

  async search(req: Request, res: Response, next: NextFunction) {
    try {
      const events = await eventService.searchEvents(req.query);
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const event = await eventService.updateEvent(getParamId(req), req.body ?? {});
      res.status(200).json(event);
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await eventService.deleteEvent(getParamId(req));
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async addSeats(req: Request, res: Response, next: NextFunction) {
    try {
      const event = await eventService.addSeats(getParamId(req), req.body?.seats);
      res.status(200).json(event);
    } catch (err) {
      next(err);
    }
  },
};
