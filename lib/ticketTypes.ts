export type TicketStatus = 'OPEN' | 'PROCESS' | 'DONE' | 'REJECTED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TicketCategory = 'GENERAL' | 'IT' | 'HR' | 'FINANCE' | 'ADMIN' | 'OTHER';

export const VALID_STATUSES: TicketStatus[] = ['OPEN', 'PROCESS', 'DONE', 'REJECTED'];
export const VALID_PRIORITIES: TicketPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
export const VALID_CATEGORIES: TicketCategory[] = ['GENERAL', 'IT', 'HR', 'FINANCE', 'ADMIN', 'OTHER'];
