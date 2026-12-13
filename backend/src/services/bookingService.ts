import { prisma } from '../lib/prisma';
import { AppError } from '../errors/AppError';
import { parsePositiveInt } from '../validators/eventValidator';

export const bookingService = {
  async bookTickets(userId: string, eventId: string, ticketsInput: unknown) {
    const tickets = parsePositiveInt(ticketsInput, 'tickets');

    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new AppError('Event not found', 404);
      }

      if (event.dateTime <= new Date()) {
        throw new AppError('Cannot book tickets for an event that has already started', 400);
      }

      const seatUpdate = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (seatUpdate.count === 0) {
        throw new AppError('Not enough seats available for this event', 400);
      }

      const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'CONFIRMED',
        },
        include: {
          event: true,
        },
      });
    });
  },

  async listUserBookings(userId: string) {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  },

  async cancelBooking(userId: string, bookingId: string) {
    return prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      if (booking.userId !== userId) {
        throw new AppError('You can only cancel your own bookings', 403);
      }

      if (booking.status === 'CANCELLED') {
        throw new AppError('Booking is already cancelled', 400);
      }

      if (booking.event.dateTime <= new Date()) {
        throw new AppError('Cannot cancel a booking after the event has started', 400);
      }

      const updated = await tx.booking.updateMany({
        where: {
          id: bookingId,
          status: 'CONFIRMED',
        },
        data: {
          status: 'CANCELLED',
        },
      });

      if (updated.count === 0) {
        throw new AppError('Booking is already cancelled', 400);
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          seatsAvailable: { increment: booking.tickets },
        },
      });

      return tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });
    });
  },
};
