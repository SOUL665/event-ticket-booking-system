import { Router } from 'express';
import { bookingController } from '../controllers/bookingController';
import { authenticate } from '../middleware/auth';

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.get('/me', bookingController.listMine);
bookingRouter.post('/:id/cancel', bookingController.cancel);
