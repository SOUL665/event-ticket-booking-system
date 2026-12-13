import { Router } from 'express';
import { eventController } from '../controllers/eventController';
import { bookingController } from '../controllers/bookingController';
import { authenticate, requireAdmin } from '../middleware/auth';

export const eventRouter = Router();

eventRouter.use(authenticate);

eventRouter.get('/', eventController.listUpcoming);
eventRouter.get('/search', eventController.search);
eventRouter.post('/', requireAdmin, eventController.create);
eventRouter.put('/:id', requireAdmin, eventController.update);
eventRouter.delete('/:id', requireAdmin, eventController.remove);
eventRouter.post('/:id/add-seats', requireAdmin, eventController.addSeats);
eventRouter.post('/:id/book', bookingController.book);
