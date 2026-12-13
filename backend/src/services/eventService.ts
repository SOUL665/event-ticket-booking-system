import { prisma } from '../lib/prisma';
import { AppError } from '../errors/AppError';

export interface CreateEventInput {
  eventCode: unknown;
  name: unknown;
  venue: unknown;
  category: unknown;
  dateTime: unknown;
  ticketPrice: unknown;
  seatsAvailable: unknown;
}

export interface UpdateEventInput {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  dateTime?: unknown;
  ticketPrice?: unknown;
  seatsAvailable?: unknown;
}

function parseNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(`${field} is required`, 400);
  }
  return value.trim();
}

function parseDate(value: unknown, field: string): Date {
  if (typeof value !== 'string' && !(value instanceof Date)) {
    throw new AppError(`${field} must be a valid date`, 400);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${field} must be a valid date`, 400);
  }
  return date;
}

function parsePrice(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new AppError('ticketPrice must be a non-negative number', 400);
  }
  return value;
}

function parseNonNegativeInt(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new AppError(`${field} must be a non-negative whole number`, 400);
  }
  return value;
}

export const eventService = {
  async createEvent(input: CreateEventInput) {
    const eventCode = parseNonEmptyString(input.eventCode, 'eventCode');
    const name = parseNonEmptyString(input.name, 'name');
    const venue = parseNonEmptyString(input.venue, 'venue');
    const category = parseNonEmptyString(input.category, 'category').toLowerCase();
    const dateTime = parseDate(input.dateTime, 'dateTime');
    const ticketPrice = parsePrice(input.ticketPrice);
    const seatsAvailable = parseNonNegativeInt(input.seatsAvailable, 'seatsAvailable');

    const existing = await prisma.event.findUnique({ where: { eventCode } });
    if (existing) {
      throw new AppError(`An event with event code "${eventCode}" already exists`, 409);
    }

    return prisma.event.create({
      data: {
        eventCode,
        name,
        venue,
        category,
        dateTime,
        ticketPrice,
        seatsAvailable,
      },
    });
  },

  async listUpcomingEvents() {
    return prisma.event.findMany({
      where: {
        dateTime: { gt: new Date() },
      },
      orderBy: { dateTime: 'asc' },
    });
  },

  async updateEvent(id: string, input: UpdateEventInput) {
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    const data: Record<string, unknown> = {};

    if (input.eventCode !== undefined) {
      const nextCode = parseNonEmptyString(input.eventCode, 'eventCode');
      if (nextCode !== existing.eventCode) {
        const conflict = await prisma.event.findUnique({
          where: { eventCode: nextCode },
        });
        if (conflict) {
          throw new AppError(`An event with event code "${nextCode}" already exists`, 409);
        }
      }
      data.eventCode = nextCode;
    }

    if (input.name !== undefined) {
      data.name = parseNonEmptyString(input.name, 'name');
    }
    if (input.venue !== undefined) {
      data.venue = parseNonEmptyString(input.venue, 'venue');
    }
    if (input.category !== undefined) {
      data.category = parseNonEmptyString(input.category, 'category').toLowerCase();
    }
    if (input.dateTime !== undefined) {
      data.dateTime = parseDate(input.dateTime, 'dateTime');
    }
    if (input.ticketPrice !== undefined) {
      data.ticketPrice = parsePrice(input.ticketPrice);
    }
    if (input.seatsAvailable !== undefined) {
      data.seatsAvailable = parseNonNegativeInt(input.seatsAvailable, 'seatsAvailable');
    }

    return prisma.event.update({
      where: { id },
      data,
    });
  },

  async deleteEvent(id: string) {
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    await prisma.event.delete({ where: { id } });
    return { message: 'Event deleted successfully' };
  },
};
