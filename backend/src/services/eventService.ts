import { prisma } from '../lib/prisma';
import { AppError } from '../errors/AppError';
import {
  parseDate,
  parseNonEmptyString,
  parseNonNegativeInt,
  parseOptionalDate,
  parseOptionalNumber,
  parsePositiveInt,
  parsePrice,
} from '../validators/eventValidator';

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

export interface SearchEventsQuery {
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  startDate?: unknown;
  endDate?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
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
      where: { dateTime: { gt: new Date() } },
      orderBy: { dateTime: 'asc' },
    });
  },

  async searchEvents(query: SearchEventsQuery) {
    const startDate = parseOptionalDate(query.startDate, 'startDate', false);
    const endDate = parseOptionalDate(query.endDate, 'endDate', true);
    const minPrice = parseOptionalNumber(query.minPrice, 'minPrice');
    const maxPrice = parseOptionalNumber(query.maxPrice, 'maxPrice');

    const dateFilter: Record<string, Date> = {};
    if (startDate) dateFilter.gte = startDate;
    if (endDate) dateFilter.lte = endDate;

    const priceFilter: Record<string, number> = {};
    if (minPrice !== undefined) priceFilter.gte = minPrice;
    if (maxPrice !== undefined) priceFilter.lte = maxPrice;

    const candidates = await prisma.event.findMany({
      where: {
        ...(Object.keys(dateFilter).length > 0 ? { dateTime: dateFilter } : {}),
        ...(Object.keys(priceFilter).length > 0 ? { ticketPrice: priceFilter } : {}),
      },
      orderBy: { dateTime: 'asc' },
    });

    const nameTerm = typeof query.name === 'string' ? query.name.trim().toLowerCase() : '';
    const venueTerm = typeof query.venue === 'string' ? query.venue.trim().toLowerCase() : '';
    const categoryTerm =
      typeof query.category === 'string' ? query.category.trim().toLowerCase() : '';

    return candidates.filter((ev) => {
      if (nameTerm && !ev.name.toLowerCase().includes(nameTerm)) return false;
      if (venueTerm && !ev.venue.toLowerCase().includes(venueTerm)) return false;
      if (categoryTerm && ev.category.toLowerCase() !== categoryTerm) return false;
      return true;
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

    if (input.name !== undefined) data.name = parseNonEmptyString(input.name, 'name');
    if (input.venue !== undefined) data.venue = parseNonEmptyString(input.venue, 'venue');
    if (input.category !== undefined) {
      data.category = parseNonEmptyString(input.category, 'category').toLowerCase();
    }
    if (input.dateTime !== undefined) data.dateTime = parseDate(input.dateTime, 'dateTime');
    if (input.ticketPrice !== undefined) data.ticketPrice = parsePrice(input.ticketPrice);
    if (input.seatsAvailable !== undefined) {
      data.seatsAvailable = parseNonNegativeInt(input.seatsAvailable, 'seatsAvailable');
    }

    return prisma.event.update({ where: { id }, data });
  },

  async deleteEvent(id: string) {
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    await prisma.event.delete({ where: { id } });
    return { message: 'Event deleted successfully' };
  },

  async addSeats(id: string, seatsInput: unknown) {
    const seats = parsePositiveInt(seatsInput, 'seats');
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    return prisma.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
  },
};
