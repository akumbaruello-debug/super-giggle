import { createClient } from '@supabase/supabase-js';
import { supabaseServerClient } from '../supabase/server';
import { notifyAdminOnTicketCreation, notifyTicketOwnerOnStatusUpdate } from './notificationService';

export type TicketStatus = 'OPEN' | 'PROCESS' | 'DONE' | 'REJECTED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TicketCategory = 'GENERAL' | 'IT' | 'HR' | 'FINANCE' | 'ADMIN' | 'OTHER';

export type Ticket = {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  creator_id: string;
  division_id: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  resolution_notes?: string;
  admin_notes?: string;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  creator_name?: string;
  creator_email?: string;
  division_name?: string;
};

export type CreateTicketDTO = Omit<Ticket, 'id' | 'ticket_number' | 'created_at' | 'updated_at' | 'creator_id' | 'status' | 'completed_at'>;

export type UpdateTicketDTO = {
  status?: TicketStatus;
  resolution_notes?: string;
  admin_notes?: string;
};

const supabase = supabaseServerClient;

export const createTicket = async (ticket: CreateTicketDTO, files?: string[]): Promise<Ticket | null> => {
  const { data: newTicket, error: ticketError } = await supabase.from('tickets').insert(ticket).select().single();
  if (ticketError) {
    console.error('Error creating ticket:', ticketError);
    throw new Error('Failed to create ticket.');
  }

  if (files && files.length > 0) {
    const attachments = files.map((file) => ({
      ticket_id: newTicket.id,
      file_url: file,
    }));

    const { error: attachmentError } = await supabase.from('attachments').insert(attachments);
    if (attachmentError) {
      console.error('Error attaching files to ticket:', attachmentError);
      throw new Error('Failed to attach files to ticket.');
    }
  }

  await notifyAdminOnTicketCreation(newTicket);

  return newTicket;
};

export const getTickets = async (): Promise<Ticket[]> => {
  const { data, error } = await supabase.from('tickets').select('*');
  if (error) {
    console.error('Error fetching tickets:', error);
    throw new Error('Failed to fetch tickets.');
  }
  return data as Ticket[];
};

export const getUserTickets = async (userId: string): Promise<Ticket[]> => {
  const { data, error } = await supabase.from('tickets').select('*').eq('creator_id', userId);
  if (error) {
    console.error('Error fetching user tickets:', error);
    throw new Error('Failed to fetch tickets.');
  }
  return data as Ticket[];
};

export const getTicketById = async (id: string): Promise<Ticket | null> => {
  const { data, error } = await supabase.from('tickets').select('*').eq('id', id).single();
  if (error) {
    console.error('Error fetching ticket by ID:', error);
    throw new Error('Failed to fetch ticket.');
  }
  return data as Ticket;
};

export const getTicketWithDetails = async (id: string): Promise<Ticket | null> => {
  const { data, error } = await supabase.from('tickets')
    .select(`
      *,
      profiles!creator_id(full_name, email),
      divisions!division_id(name)
    `)
    .eq('id', id)
    .single();
  
  if (error) {
    console.error('Error fetching ticket with details:', error);
    throw new Error('Failed to fetch ticket.');
  }
  return data as Ticket;
};

export const updateTicketStatus = async (id: string, update: UpdateTicketDTO): Promise<Ticket | null> => {
  const { data: oldTicket, error: oldError } = await supabase.from('tickets').select('status').eq('id', id).single();
  if (oldError || !oldTicket) {
    console.error('Error fetching ticket for status update:', oldError);
    throw new Error('Failed to fetch ticket before status update.');
  }

  const { data, error } = await supabase.from('tickets').update(update).eq('id', id).select().single();
  if (error) {
    console.error('Error updating ticket:', error);
    throw new Error('Failed to update ticket.');
  }

  if (update.status && update.status !== oldTicket.status) {
    await notifyTicketOwnerOnStatusUpdate(data, oldTicket.status as TicketStatus);
  }

  return data as Ticket;
};

export const deleteTicket = async (id: string): Promise<void> => {
  const { error } = await supabase.from('tickets').delete().eq('id', id);
  if (error) {
    console.error('Error deleting ticket:', error);
    throw new Error('Failed to delete ticket.');
  }
};

export const getTicketsByStatus = async (status: TicketStatus): Promise<Ticket[]> => {
  const { data, error } = await supabase.from('tickets').select('*').eq('status', status);
  if (error) {
    console.error('Error fetching tickets by status:', error);
    throw new Error('Failed to fetch tickets.');
  }
  return data as Ticket[];
};

export const getTicketsByPriority = async (priority: TicketPriority): Promise<Ticket[]> => {
  const { data, error } = await supabase.from('tickets').select('*').eq('priority', priority);
  if (error) {
    console.error('Error fetching tickets by priority:', error);
    throw new Error('Failed to fetch tickets.');
  }
  return data as Ticket[];
};

export const getTicketsByCategory = async (category: TicketCategory): Promise<Ticket[]> => {
  const { data, error } = await supabase.from('tickets').select('*').eq('category', category);
  if (error) {
    console.error('Error fetching tickets by category:', error);
    throw new Error('Failed to fetch tickets.');
  }
  return data as Ticket[];
};

export const searchTickets = async (searchTerm: string): Promise<Ticket[]> => {
  const { data, error } = await supabase.from('tickets')
    .select('*')
    .or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);
  
  if (error) {
    console.error('Error searching tickets:', error);
    throw new Error('Failed to search tickets.');
  }
  return data as Ticket[];
};
