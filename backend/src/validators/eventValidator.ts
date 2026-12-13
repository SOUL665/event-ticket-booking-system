import { AppError } from '../errors/AppError';

export function parseNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(`${field} is required`, 400);
  }
  return value.trim();
}

export function parseDate(value: unknown, field: string): Date {
  if (typeof value !== 'string' && !(value instanceof Date)) {
    throw new AppError(`${field} must be a valid date`, 400);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${field} must be a valid date`, 400);
  }
  return date;
}

export function parsePrice(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new AppError('ticketPrice must be a non-negative number', 400);
  }
  return value;
}

export function parseNonNegativeInt(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new AppError(`${field} must be a non-negative whole number`, 400);
  }
  return value;
}

export function parsePositiveInt(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new AppError(`${field} must be a whole number of at least 1`, 400);
  }
  return value;
}

export function parseOptionalNumber(value: unknown, field: string): number | undefined {
  if (value === undefined || value === '') return undefined;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError(`${field} must be a valid non-negative number`, 400);
  }
  return num;
}

export function parseOptionalDate(
  value: unknown,
  field: string,
  endOfDay = false
): Date | undefined {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string') {
    throw new AppError(`${field} must be a valid date`, 400);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${field} must be a valid date`, 400);
  }
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
}
