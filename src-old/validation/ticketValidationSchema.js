import { z } from 'zod';

export const ticketValidationSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  category: z.enum(['bug', 'feature', 'task'], {
    required_error: 'Category is required',
  }),
  priority: z.enum(['low', 'medium', 'high'], {
    required_error: 'Priority is required',
  }),
  attachment: z
    .instanceof(File)
    .optional()
    .refine((file) => file?.size <= 5 * 1024 * 1024, {
      message: 'File size must be under 5MB',
    }),
});