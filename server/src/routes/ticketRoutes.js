import { Router } from 'express';
import { Ticket } from '../models/Ticket.js';
import { User } from '../models/User.js';
import { createTicketController } from '../controllers/ticketController.js';
import { createAuthenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/authorize.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validateRequest.js';
import {
  assignmentSchema,
  commentSchema,
  createTicketSchema,
  listTicketsQuerySchema,
  ticketIdParamsSchema,
  updateTicketSchema,
  updateTicketStatusSchema,
} from '../validation/ticketValidation.js';

export function createTicketRouter({ TicketModel = Ticket, UserModel = User, jwtSecret }) {
  const authenticate = createAuthenticate({ UserModel, jwtSecret });
  const controller = createTicketController({ TicketModel, UserModel });
  const router = Router();

  router.use(authenticate);
  router.post('/', validateBody(createTicketSchema), controller.createTicket);
  router.get('/', validateQuery(listTicketsQuerySchema), controller.listTickets);
  router.patch('/:id/status', validateParams(ticketIdParamsSchema), validateBody(updateTicketStatusSchema), requireRole('admin'), controller.updateTicketStatus);
  router.get('/:id', validateParams(ticketIdParamsSchema), controller.getTicket);
  router.patch('/:id', validateParams(ticketIdParamsSchema), validateBody(updateTicketSchema), controller.updateTicket);
  router.patch('/:id/assignment', requireRole('admin'), validateParams(ticketIdParamsSchema), validateBody(assignmentSchema), controller.assignTicket);
  router.post('/:id/comments', validateParams(ticketIdParamsSchema), validateBody(commentSchema), controller.addComment);
  router.delete('/:id', requireRole('admin'), validateParams(ticketIdParamsSchema), controller.deleteTicket);

  return router;
}
