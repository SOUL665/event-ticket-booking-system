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

cat << 'EOF' > src/routes/eventRoutes.ts
import { Router } from 'express';
import { eventController } from '../controllers/eventController';
import { authenticate, requireAdmin } from '../middleware/auth';

export const eventRouter = Router();

eventRouter.use(authenticate);

eventRouter.get('/', eventController.listUpcoming);
eventRouter.post('/', requireAdmin, eventController.create);
eventRouter.put('/:id', requireAdmin, eventController.update);
eventRouter.delete('/:id', requireAdmin, eventController.remove);
