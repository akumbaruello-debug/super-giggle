import type { TicketStatus, TicketPriority, TicketCategory } from '../ticketTypes';

export { VALID_STATUSES, VALID_PRIORITIES, VALID_CATEGORIES } from '../ticketTypes';
export type { TicketStatus as Status, TicketPriority as Priority, TicketCategory as Category };

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const VALID_ROLES = ['USER', 'ADMIN'] as const;

export type Role = typeof VALID_ROLES[number];

export function isValidUUID(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value);
}

export function isValidRole(value: string): value is Role {
  return VALID_ROLES.includes(value as Role);
}

export function isValidStatus(value: string): value is TicketStatus {
  return (['OPEN', 'PROCESS', 'DONE', 'REJECTED'] as TicketStatus[]).includes(value as TicketStatus);
}

export function isValidPriority(value: string): value is TicketPriority {
  return (['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as TicketPriority[]).includes(value as TicketPriority);
}

export function isValidCategory(value: string): value is TicketCategory {
  return (['GENERAL', 'IT', 'HR', 'FINANCE', 'ADMIN', 'OTHER'] as TicketCategory[]).includes(value as TicketCategory);
}

export function requireFields(body: Record<string, unknown>, fields: string[]): {
  missing: string[];
  errors: Record<string, string>;
} {
  const missing = fields.filter((field) => !body[field]);
  const errors: Record<string, string> = {};

  missing.forEach((field) => {
    errors[field] = `${field} is required`;
  });

  return { missing, errors };
}

export function isOneOf<T extends string>(
  value: T,
  allowed: readonly T[],
  fieldName?: string
): { valid: boolean; error?: string } {
  if (!allowed.includes(value)) {
    return {
      valid: false,
      error: `${fieldName || 'Value'} must be one of: ${allowed.join(', ')}`,
    };
  }
  return { valid: true };
}

export function parseSearchTerm(searchTerm?: string): string | null {
  if (!searchTerm || searchTerm.trim() === '') return null;
  return searchTerm.trim();
}

export function validatePagination(
  searchParams: URLSearchParams
): { page: number; limit: number } {
  return {
    page: Number(searchParams.get('page')) || 1,
    limit: Number(searchParams.get('limit')) || 10,
  };
}

export function createValidationErrorResponse(
  errors: Record<string, string>
): { error: string; details: Record<string, string>; status: number } {
  const message = 'Validation failed';
  return {
    error: message,
    details: errors,
    status: 400,
  };
}