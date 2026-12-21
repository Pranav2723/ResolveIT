import { AppError } from '../middleware/errorHandler.js';
import { assertOwnerOrAdmin } from '../middleware/authorize.js';

const ticketNotFound = () => new AppError('Ticket not found.', 404);
const userId = (user) => String(user?._id ?? user?.id);

export const allowedTicketStatusTransitions = Object.freeze({
  Open: Object.freeze(['In Progress']),
  'In Progress': Object.freeze(['Resolved']),
  Resolved: Object.freeze(['Closed', 'In Progress']),
  Closed: Object.freeze([]),
});

function referenceId(value) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'object') {
    if (value._id !== undefined) return String(value._id);
    if (value.id !== undefined) return String(value.id);
  }
  return String(value);
}

export function toPublicComment(comment) {
  return {
    id: referenceId(comment?._id ?? comment?.id),
    author: referenceId(comment?.author),
    body: comment?.body,
    ...(comment?.createdAt ? { createdAt: comment.createdAt } : {}),
  };
}

export function toPublicTicket(ticket) {
  return {
    id: referenceId(ticket?._id ?? ticket?.id),
    ticketId: ticket.ticketId,
    title: ticket.title,
    description: ticket.description,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
    createdBy: referenceId(ticket.createdBy),
    assignedTo: referenceId(ticket.assignedTo),
    comments: Array.isArray(ticket.comments) ? ticket.comments.map(toPublicComment) : [],
    ...(ticket.createdAt ? { createdAt: ticket.createdAt } : {}),
    ...(ticket.updatedAt ? { updatedAt: ticket.updatedAt } : {}),
  };
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTicketFilter(query, user) {
  const filter = {};
  if (user.role !== 'admin') filter.createdBy = userId(user);
  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  if (query.priority) filter.priority = query.priority;
  if (query.assignedTo === 'unassigned') filter.assignedTo = null;
  else if (query.assignedTo) filter.assignedTo = query.assignedTo;
  if (query.search) {
    const safeSearch = escapeRegExp(query.search);
    filter.$or = [
      { ticketId: { $regex: safeSearch, $options: 'i' } },
      { title: { $regex: safeSearch, $options: 'i' } },
      { description: { $regex: safeSearch, $options: 'i' } },
    ];
  }
  return filter;
}

function ensureOwnerOrAdmin(user, ticket) {
  assertOwnerOrAdmin(user, ticket.createdBy);
}

export function createTicketController({ TicketModel, UserModel }) {
  if (!TicketModel || !UserModel) {
    throw new TypeError('TicketModel and UserModel are required to create the ticket controller.');
  }

  async function createTicket(req, res, next) {
    try {
      const { title, description, category, priority } = req.body;
      const ticket = await TicketModel.create({
        title,
        description,
        category,
        ...(priority ? { priority } : {}),
        createdBy: userId(req.user),
        assignedTo: null,
        comments: [],
      });
      res.status(201).json({ ticket: toPublicTicket(ticket) });
    } catch (error) {
      if (error?.code === 11000) return next(new AppError('A ticket identifier conflict occurred. Please retry.', 409));
      next(error);
    }
  }

  async function listTickets(req, res, next) {
    try {
      const query = req.validatedQuery;
      const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = query;
      const filter = buildTicketFilter(query, req.user);
      const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
      const offset = (page - 1) * limit;
      const ticketQuery = TicketModel.find(filter).sort(sort).skip(offset).limit(limit);
      const [tickets, total] = await Promise.all([ticketQuery, TicketModel.countDocuments(filter)]);
      res.status(200).json({
        tickets: tickets.map(toPublicTicket),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    } catch (error) {
      next(error);
    }
  }

  async function getTicket(req, res, next) {
    try {
      const ticket = await TicketModel.findById(req.validatedParams.id);
      if (!ticket) throw ticketNotFound();
      ensureOwnerOrAdmin(req.user, ticket);
      res.status(200).json({ ticket: toPublicTicket(ticket) });
    } catch (error) {
      next(error);
    }
  }

  async function updateTicket(req, res, next) {
    try {
      const current = await TicketModel.findById(req.validatedParams.id);
      if (!current) throw ticketNotFound();
      ensureOwnerOrAdmin(req.user, current);

      const isAdmin = req.user.role === 'admin';
      if (!isAdmin && current.status !== 'Open') {
        throw new AppError('Only open tickets can be edited by their owner.', 403);
      }

      const updates = {};
      for (const field of ['title', 'description', 'category', 'priority']) {
        if (req.body[field] !== undefined) updates[field] = req.body[field];
      }

      const filter = isAdmin
        ? { _id: req.validatedParams.id }
        : { _id: req.validatedParams.id, createdBy: userId(req.user), status: 'Open' };
      const ticket = await TicketModel.findOneAndUpdate(
        filter,
        { $set: updates },
        { new: true, runValidators: true },
      );
      if (!ticket) throw new AppError('Ticket changed while the update was being applied. Reload and try again.', 409);
      res.status(200).json({ ticket: toPublicTicket(ticket) });
    } catch (error) {
      next(error);
    }
  }

  async function assignTicket(req, res, next) {
    try {
      const current = await TicketModel.findById(req.validatedParams.id);
      if (!current) throw ticketNotFound();

      if (req.body.assignedTo !== null) {
        const assignee = await UserModel.findById(req.body.assignedTo);
        if (!assignee) throw new AppError('Assignee not found.', 404);
      }

      const ticket = await TicketModel.findByIdAndUpdate(
        req.validatedParams.id,
        { $set: { assignedTo: req.body.assignedTo } },
        { new: true, runValidators: true },
      );
      if (!ticket) throw ticketNotFound();
      res.status(200).json({ ticket: toPublicTicket(ticket) });
    } catch (error) {
      next(error);
    }
  }

  async function updateTicketStatus(req, res, next) {
    try {
      const id = req.validatedParams.id;
      const requestedStatus = req.body.status;
      const current = await TicketModel.findById(id);
      if (!current) throw ticketNotFound();

      if (current.status === requestedStatus) {
        res.status(200).json({ ticket: toPublicTicket(current), statusChanged: false });
        return;
      }

      if (!allowedTicketStatusTransitions[current.status]?.includes(requestedStatus)) {
        throw new AppError(`Ticket status cannot transition from ${current.status} to ${requestedStatus}.`, 409);
      }

      // The status predicate makes validation and mutation atomic with respect to
      // other status updates: stale writers cannot apply a transition they did
      // not validate against the latest stored status.
      const updated = await TicketModel.findOneAndUpdate(
        { _id: id, status: current.status },
        { $set: { status: requestedStatus } },
        { new: true, runValidators: true },
      );
      if (updated) {
        res.status(200).json({ ticket: toPublicTicket(updated), statusChanged: true });
        return;
      }

      const latest = await TicketModel.findById(id);
      if (!latest) throw ticketNotFound();
      if (latest.status === requestedStatus) {
        res.status(200).json({ ticket: toPublicTicket(latest), statusChanged: false });
        return;
      }
      throw new AppError('Ticket status changed before this update could be applied. Reload and retry.', 409);
    } catch (error) {
      next(error);
    }
  }

  async function addComment(req, res, next) {
    try {
      const current = await TicketModel.findById(req.validatedParams.id);
      if (!current) throw ticketNotFound();
      ensureOwnerOrAdmin(req.user, current);

      const filter = req.user.role === 'admin'
        ? { _id: req.validatedParams.id }
        : { _id: req.validatedParams.id, createdBy: userId(req.user) };
      const ticket = await TicketModel.findOneAndUpdate(
        filter,
        { $push: { comments: { author: userId(req.user), body: req.body.body } } },
        { new: true, runValidators: true },
      );
      if (!ticket) throw new AppError('Ticket changed while the comment was being added. Reload and try again.', 409);
      res.status(201).json({ ticket: toPublicTicket(ticket) });
    } catch (error) {
      next(error);
    }
  }

  async function deleteTicket(req, res, next) {
    try {
      const ticket = await TicketModel.findByIdAndDelete(req.validatedParams.id);
      if (!ticket) throw ticketNotFound();
      res.status(200).json({ message: 'Ticket deleted.' });
    } catch (error) {
      next(error);
    }
  }

  return { createTicket, listTickets, getTicket, updateTicket, updateTicketStatus, assignTicket, addComment, deleteTicket };
}
