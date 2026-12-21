import { z } from 'zod';
import { Ticket } from '../models/Ticket.js';

const enumValues = (field) => Ticket.schema.path(field).enumValues;
export const ticketCategories = enumValues('category');
export const ticketPriorities = enumValues('priority');
export const ticketStatuses = enumValues('status');

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Must be a valid MongoDB ObjectId.');
const titleSchema = z.string().trim().min(3).max(120);
const descriptionSchema = z.string().trim().min(10).max(5000);
const categorySchema = z.enum(ticketCategories);
const prioritySchema = z.enum(ticketPriorities);

export const ticketIdParamsSchema = z.object({ id: objectIdSchema }).strict();

export const createTicketSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  category: categorySchema,
  priority: prioritySchema.optional(),
}).strict();

export const updateTicketSchema = z.object({
  title: titleSchema.optional(),
  description: descriptionSchema.optional(),
  category: categorySchema.optional(),
  priority: prioritySchema.optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one editable ticket field is required.');

export const assignmentSchema = z.object({
  assignedTo: z.union([objectIdSchema, z.null()]),
}).strict();

export const commentSchema = z.object({
  body: z.string().trim().min(1).max(3000),
}).strict();

export const updateTicketStatusSchema = z.object({
  status: z.enum(ticketStatuses),
}).strict();

const pageSchema = z.coerce.number().int().min(1).max(1_000);
const limitSchema = z.coerce.number().int().min(1).max(100);

export const listTicketsQuerySchema = z.object({
  page: pageSchema.optional(),
  limit: limitSchema.optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'ticketId', 'title', 'priority', 'status']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  status: z.enum(ticketStatuses).optional(),
  category: categorySchema.optional(),
  priority: prioritySchema.optional(),
  assignedTo: z.union([objectIdSchema, z.literal('unassigned')]).optional(),
  search: z.string().trim().min(1).max(100).optional(),
}).strict();
