import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { createTicketRouter } from '../src/routes/ticketRoutes.js';

function copyTicket(ticket) {
  if (!ticket) return null;
  return {
    ...ticket,
    id: String(ticket._id),
    comments: ticket.comments.map((comment) => ({ ...comment })),
  };
}

function referenceEquals(actual, expected) {
  if (expected === null) return actual === null || actual === undefined;
  return String(actual?._id ?? actual) === String(expected?._id ?? expected);
}

function matchesFilter(ticket, filter = {}) {
  for (const [field, expected] of Object.entries(filter)) {
    if (field === '$or') {
      const found = expected.some((clause) => {
        const [searchField, matcher] = Object.entries(clause)[0];
        return new RegExp(matcher.$regex, matcher.$options).test(String(ticket[searchField] ?? ''));
      });
      if (!found) return false;
    } else if (!referenceEquals(ticket[field], expected)) {
      return false;
    }
  }
  return true;
}

class FakeFindQuery {
  constructor(run) {
    this.run = run;
    this.sortOptions = {};
    this.offset = 0;
    this.limitValue = Infinity;
  }

  sort(value) { this.sortOptions = value; return this; }
  skip(value) { this.offset = value; return this; }
  limit(value) { this.limitValue = value; return this; }

  async execute() {
    const results = this.run();
    const [[field, direction] = []] = Object.entries(this.sortOptions);
    if (field) {
      results.sort((left, right) => {
        const a = left[field] instanceof Date ? left[field].getTime() : left[field];
        const b = right[field] instanceof Date ? right[field].getTime() : right[field];
        return (a < b ? -1 : a > b ? 1 : 0) * direction;
      });
    }
    return results.slice(this.offset, this.offset + this.limitValue).map(copyTicket);
  }

  then(resolve, reject) { return this.execute().then(resolve, reject); }
}

function createFakeTicketModel() {
  const tickets = new Map();
  return {
    tickets,
    async create(input) {
      const now = new Date();
      const ticket = {
        _id: new mongoose.Types.ObjectId(),
        ticketId: `RIT-${randomUUID().toUpperCase()}`,
        title: input.title,
        description: input.description,
        category: input.category,
        priority: input.priority ?? 'Medium',
        status: input.status ?? 'Open',
        createdBy: String(input.createdBy),
        assignedTo: input.assignedTo ?? null,
        comments: input.comments ?? [],
        createdAt: now,
        updatedAt: now,
      };
      tickets.set(String(ticket._id), ticket);
      return copyTicket(ticket);
    },
    async findById(id) { return copyTicket(tickets.get(String(id))); },
    find(filter) {
      return new FakeFindQuery(() => [...tickets.values()].filter((ticket) => matchesFilter(ticket, filter)));
    },
    async countDocuments(filter) {
      return [...tickets.values()].filter((ticket) => matchesFilter(ticket, filter)).length;
    },
    async findOneAndUpdate(filter, update) {
      const ticket = [...tickets.values()].find((candidate) => matchesFilter(candidate, filter));
      return this.applyUpdate(ticket, update);
    },
    async findByIdAndUpdate(id, update) {
      return this.applyUpdate(tickets.get(String(id)), update);
    },
    applyUpdate(ticket, update) {
      if (!ticket) return null;
      if (update.$set) Object.assign(ticket, update.$set);
      if (update.$push?.comments) {
        ticket.comments.push({
          _id: new mongoose.Types.ObjectId(),
          ...update.$push.comments,
          createdAt: new Date(),
        });
      }
      ticket.updatedAt = new Date();
      return copyTicket(ticket);
    },
    async findByIdAndDelete(id) {
      const ticket = tickets.get(String(id));
      if (ticket) tickets.delete(String(id));
      return copyTicket(ticket);
    },
  };
}

function createFakeUserModel() {
  const users = new Map();
  return {
    users,
    async findById(id) {
      const user = users.get(String(id));
      return user ? { ...user } : null;
    },
  };
}

function seedUser(UserModel, role, name) {
  const user = {
    _id: new mongoose.Types.ObjectId(),
    role,
    name,
    email: `${name.toLowerCase()}@example.test`,
  };
  UserModel.users.set(String(user._id), user);
  return user;
}

function signToken(user, secret) {
  return jwt.sign({ sub: String(user._id) }, secret, {
    algorithm: 'HS256',
    expiresIn: '20m',
    issuer: 'resolveit-api',
    audience: 'resolveit-client',
  });
}

async function startServer(app) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    async close() {
      server.closeAllConnections();
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    },
  };
}

async function requestJson(baseUrl, path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  return { status: response.status, body: await response.json() };
}

function createTicketTestContext() {
  const UserModel = createFakeUserModel();
  const TicketModel = createFakeTicketModel();
  const employee = seedUser(UserModel, 'employee', 'employee');
  const otherEmployee = seedUser(UserModel, 'employee', 'other');
  const admin = seedUser(UserModel, 'admin', 'admin');
  const jwtSecret = randomBytes(32).toString('hex');
  const app = createApp({
    ticketRouter: createTicketRouter({ TicketModel, UserModel, jwtSecret }),
  });
  return {
    UserModel,
    TicketModel,
    employee,
    otherEmployee,
    admin,
    employeeToken: signToken(employee, jwtSecret),
    otherToken: signToken(otherEmployee, jwtSecret),
    adminToken: signToken(admin, jwtSecret),
    app,
  };
}

async function seedTicket(context, owner = context.employee, overrides = {}) {
  return context.TicketModel.create({
    title: 'Cannot print documents',
    description: 'The office printer does not print documents from my workstation.',
    category: 'Hardware',
    createdBy: String(owner._id),
    assignedTo: null,
    comments: [],
    ...overrides,
  });
}

test('ticket creation uses authenticated ownership and returns only ticket fields', async () => {
  const context = createTicketTestContext();
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, '/api/tickets', {
      method: 'POST',
      token: context.employeeToken,
      body: {
        title: 'Cannot access shared drive',
        description: 'The shared drive stopped appearing after the workstation restart.',
        category: 'Network',
        priority: 'High',
      },
    });
    assert.equal(result.status, 201);
    assert.equal(result.body.ticket.createdBy, String(context.employee._id));
    assert.equal(result.body.ticket.status, 'Open');
    assert.equal(result.body.ticket.assignedTo, null);
    assert.equal(result.body.ticket.priority, 'High');
    assert.equal('passwordHash' in result.body.ticket, false);
    assert.equal(context.TicketModel.tickets.size, 1);
  } finally {
    await server.close();
  }
});

test('ticket creation rejects invalid values and mass-assignment fields', async () => {
  const context = createTicketTestContext();
  const server = await startServer(context.app);
  try {
    const invalid = await requestJson(server.baseUrl, '/api/tickets', {
      method: 'POST', token: context.employeeToken,
      body: { title: 'x', description: 'short', category: 'Unknown', priority: 'Urgent' },
    });
    const invalidPriority = await requestJson(server.baseUrl, '/api/tickets', {
      method: 'POST', token: context.employeeToken,
      body: {
        title: 'Cannot access shared drive',
        description: 'The shared drive stopped appearing after the workstation restart.',
        category: 'Network',
        priority: 'Urgent',
      },
    });
    const massAssignment = await requestJson(server.baseUrl, '/api/tickets', {
      method: 'POST', token: context.employeeToken,
      body: {
        title: 'Cannot access shared drive',
        description: 'The shared drive stopped appearing after the workstation restart.',
        category: 'Network',
        createdBy: String(context.admin._id),
        status: 'Resolved',
        assignedTo: String(context.admin._id),
      },
    });
    assert.equal(invalid.status, 400);
    assert.equal(invalidPriority.status, 400);
    assert.equal(massAssignment.status, 400);
    assert.equal(context.TicketModel.tickets.size, 0);
  } finally {
    await server.close();
  }
});

test('all ticket routes require a valid authentication token', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context);
  const server = await startServer(context.app);
  try {
    const missing = await requestJson(server.baseUrl, '/api/tickets');
    const malformed = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}`, { token: 'bad.token' });
    assert.equal(missing.status, 401);
    assert.equal(malformed.status, 401);
  } finally {
    await server.close();
  }
});

test('employees can retrieve only their own tickets; admins can retrieve any ticket', async () => {
  const context = createTicketTestContext();
  const own = await seedTicket(context, context.employee);
  const other = await seedTicket(context, context.otherEmployee, { title: 'Laptop battery issue' });
  const server = await startServer(context.app);
  try {
    assert.equal((await requestJson(server.baseUrl, `/api/tickets/${own.id}`, { token: context.employeeToken })).status, 200);
    assert.equal((await requestJson(server.baseUrl, `/api/tickets/${other.id}`, { token: context.employeeToken })).status, 403);
    assert.equal((await requestJson(server.baseUrl, `/api/tickets/${other.id}`, { token: context.adminToken })).status, 200);
  } finally {
    await server.close();
  }
});

test('ticket lists are scoped to employees and paginated, filterable, sortable for admins', async () => {
  const context = createTicketTestContext();
  await seedTicket(context, context.employee, { title: 'Printer queue stopped', priority: 'High', category: 'Hardware' });
  await seedTicket(context, context.employee, { title: 'VPN connection fails', priority: 'Low', category: 'Network' });
  await seedTicket(context, context.otherEmployee, { title: 'Shared drive unavailable', priority: 'High', category: 'Network' });
  const server = await startServer(context.app);
  try {
    const own = await requestJson(server.baseUrl, '/api/tickets?limit=1&page=1&sortBy=title&sortOrder=asc', { token: context.employeeToken });
    assert.equal(own.status, 200);
    assert.equal(own.body.tickets.length, 1);
    assert.equal(own.body.pagination.total, 2);
    assert.equal(own.body.pagination.totalPages, 2);

    const filtered = await requestJson(server.baseUrl, '/api/tickets?category=Network&priority=High&search=drive&assignedTo=unassigned', { token: context.adminToken });
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.pagination.total, 1);
    assert.equal(filtered.body.tickets[0].title, 'Shared drive unavailable');

    const invalid = await requestJson(server.baseUrl, '/api/tickets?limit=500&$where=1', { token: context.adminToken });
    assert.equal(invalid.status, 400);
  } finally {
    await server.close();
  }
});

test('search treats regex syntax as literal user text', async () => {
  const context = createTicketTestContext();
  await seedTicket(context, context.employee, { title: 'Issue .* literal' });
  await seedTicket(context, context.employee, { title: 'Another issue' });
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, '/api/tickets?search=.*', { token: context.employeeToken });
    assert.equal(result.status, 200);
    assert.equal(result.body.pagination.total, 1);
    assert.equal(result.body.tickets[0].title, 'Issue .* literal');
  } finally {
    await server.close();
  }
});

test('ticket list bounds pagination and rejects oversized search and NoSQL operator input', async () => {
  const context = createTicketTestContext();
  await seedTicket(context);
  const server = await startServer(context.app);
  try {
    const maximumPage = await requestJson(server.baseUrl, '/api/tickets?page=1000&limit=100', { token: context.adminToken });
    const excessivePage = await requestJson(server.baseUrl, '/api/tickets?page=1001', { token: context.adminToken });
    const oversizedSearch = await requestJson(server.baseUrl, `/api/tickets?search=${'a'.repeat(101)}`, { token: context.adminToken });
    const noSqlOperator = await requestJson(server.baseUrl, '/api/tickets?%24where=1', { token: context.adminToken });

    assert.equal(maximumPage.status, 200);
    assert.equal(maximumPage.body.pagination.page, 1000);
    assert.equal(maximumPage.body.pagination.limit, 100);
    assert.equal(excessivePage.status, 400);
    assert.equal(oversizedSearch.status, 400);
    assert.equal(noSqlOperator.status, 400);
  } finally {
    await server.close();
  }
});

test('employees update permitted fields only on their own open tickets', async () => {
  const context = createTicketTestContext();
  const own = await seedTicket(context);
  const other = await seedTicket(context, context.otherEmployee, { title: 'Other employee issue' });
  const closed = await seedTicket(context, context.employee, { status: 'In Progress' });
  const server = await startServer(context.app);
  try {
    const success = await requestJson(server.baseUrl, `/api/tickets/${own.id}`, {
      method: 'PATCH', token: context.employeeToken, body: { title: 'Printer outage in finance' },
    });
    const unauthorized = await requestJson(server.baseUrl, `/api/tickets/${other.id}`, {
      method: 'PATCH', token: context.employeeToken, body: { title: 'Changed by another user' },
    });
    const notOpen = await requestJson(server.baseUrl, `/api/tickets/${closed.id}`, {
      method: 'PATCH', token: context.employeeToken, body: { priority: 'High' },
    });
    assert.equal(success.status, 200);
    assert.equal(success.body.ticket.title, 'Printer outage in finance');
    assert.equal(unauthorized.status, 403);
    assert.equal(notOpen.status, 403);
  } finally {
    await server.close();
  }
});

test('employee edit loses an interleaving admin status update through the owner-and-open conditional write', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context);
  const originalFindOneAndUpdate = context.TicketModel.findOneAndUpdate.bind(context.TicketModel);
  let employeeWriteFilter;
  let adminTransition;
  let interleaved = false;
  context.TicketModel.findOneAndUpdate = async (filter, update, options) => {
    if (!interleaved && update.$set?.title) {
      interleaved = true;
      employeeWriteFilter = { ...filter };
      adminTransition = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}/status`, {
        method: 'PATCH', token: context.adminToken, body: { status: 'In Progress' },
      });
    }
    return originalFindOneAndUpdate(filter, update, options);
  };
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}`, {
      method: 'PATCH', token: context.employeeToken, body: { title: 'Employee edit races with transition' },
    });

    assert.equal(adminTransition.status, 200);
    assert.equal(result.status, 409);
    assert.equal(String(employeeWriteFilter.createdBy), String(context.employee._id));
    assert.equal(employeeWriteFilter.status, 'Open');
    const stored = await context.TicketModel.findById(ticket.id);
    assert.equal(stored.status, 'In Progress');
    assert.equal(stored.title, 'Cannot print documents');
  } finally {
    await server.close();
  }
});

test('ticket updates reject status, owner, assignment, comments, and empty patches', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context);
  const server = await startServer(context.app);
  try {
    const forbidden = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}`, {
      method: 'PATCH', token: context.employeeToken,
      body: { status: 'Resolved', createdBy: String(context.admin._id), assignedTo: String(context.admin._id) },
    });
    const empty = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}`, {
      method: 'PATCH', token: context.employeeToken, body: {},
    });
    assert.equal(forbidden.status, 400);
    assert.equal(empty.status, 400);
    assert.equal(context.TicketModel.tickets.get(String(ticket.id)).status, 'Open');
  } finally {
    await server.close();
  }
});

test('invalid ObjectIds and nonexistent tickets return safe 400 and 404 errors', async () => {
  const context = createTicketTestContext();
  const server = await startServer(context.app);
  try {
    const invalid = await requestJson(server.baseUrl, '/api/tickets/not-an-object-id', { token: context.employeeToken });
    const missing = await requestJson(server.baseUrl, `/api/tickets/${new mongoose.Types.ObjectId()}`, { token: context.employeeToken });
    assert.equal(invalid.status, 400);
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error.message, 'Ticket not found.');
  } finally {
    await server.close();
  }
});

test('administrators assign and clear assignees; unknown assignees are rejected', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context);
  const server = await startServer(context.app);
  try {
    const denied = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}/assignment`, {
      method: 'PATCH', token: context.employeeToken, body: { assignedTo: String(context.otherEmployee._id) },
    });
    const assigned = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}/assignment`, {
      method: 'PATCH', token: context.adminToken, body: { assignedTo: String(context.otherEmployee._id) },
    });
    const missing = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}/assignment`, {
      method: 'PATCH', token: context.adminToken, body: { assignedTo: String(new mongoose.Types.ObjectId()) },
    });
    const cleared = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}/assignment`, {
      method: 'PATCH', token: context.adminToken, body: { assignedTo: null },
    });
    assert.equal(denied.status, 403);
    assert.equal(assigned.status, 200);
    assert.equal(assigned.body.ticket.assignedTo, String(context.otherEmployee._id));
    assert.equal(missing.status, 404);
    assert.equal(cleared.status, 200);
    assert.equal(cleared.body.ticket.assignedTo, null);
  } finally {
    await server.close();
  }
});

test('employee comments require ownership and comment fields are strictly validated', async () => {
  const context = createTicketTestContext();
  const own = await seedTicket(context);
  const other = await seedTicket(context, context.otherEmployee);
  const server = await startServer(context.app);
  try {
    const created = await requestJson(server.baseUrl, `/api/tickets/${own.id}/comments`, {
      method: 'POST', token: context.employeeToken, body: { body: 'I have restarted the printer.' },
    });
    const denied = await requestJson(server.baseUrl, `/api/tickets/${other.id}/comments`, {
      method: 'POST', token: context.employeeToken, body: { body: 'Not my ticket.' },
    });
    const massAssignment = await requestJson(server.baseUrl, `/api/tickets/${own.id}/comments`, {
      method: 'POST', token: context.employeeToken, body: { body: 'Looks fine.', author: String(context.admin._id) },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.ticket.comments[0].author, String(context.employee._id));
    assert.equal(denied.status, 403);
    assert.equal(massAssignment.status, 400);
  } finally {
    await server.close();
  }
});

test('administrator comments and deletion are allowed; employee deletion is denied', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context);
  const server = await startServer(context.app);
  try {
    const comment = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}/comments`, {
      method: 'POST', token: context.adminToken, body: { body: 'We are investigating this request.' },
    });
    const denied = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}`, {
      method: 'DELETE', token: context.employeeToken,
    });
    const deleted = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}`, {
      method: 'DELETE', token: context.adminToken,
    });
    assert.equal(comment.status, 201);
    assert.equal(comment.body.ticket.comments[0].author, String(context.admin._id));
    assert.equal(denied.status, 403);
    assert.equal(deleted.status, 200);
    assert.equal(await context.TicketModel.findById(ticket.id), null);
  } finally {
    await server.close();
  }
});

test('administrator can update core ticket fields regardless of ticket status', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context, context.employee, { status: 'Resolved' });
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}`, {
      method: 'PATCH', token: context.adminToken, body: { priority: 'Critical' },
    });
    assert.equal(result.status, 200);
    assert.equal(result.body.ticket.priority, 'Critical');
  } finally {
    await server.close();
  }
});

test('administrators can perform every approved status transition', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context);
  const server = await startServer(context.app);
  try {
    const transitions = [
      ['Open', 'In Progress'],
      ['In Progress', 'Resolved'],
      ['Resolved', 'In Progress'],
      ['In Progress', 'Resolved'],
      ['Resolved', 'Closed'],
    ];
    for (const [from, to] of transitions) {
      const result = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}/status`, {
        method: 'PATCH', token: context.adminToken, body: { status: to },
      });
      assert.equal(result.status, 200, `${from} to ${to}`);
      assert.equal(result.body.ticket.status, to);
      assert.equal(result.body.statusChanged, true);
    }
    assert.equal((await context.TicketModel.findById(ticket.id)).status, 'Closed');
  } finally {
    await server.close();
  }
});

test('prohibited status transitions return 409 and do not change the ticket', async () => {
  const context = createTicketTestContext();
  const server = await startServer(context.app);
  try {
    const prohibited = [
      ['Open', 'Resolved'],
      ['Open', 'Closed'],
      ['In Progress', 'Open'],
      ['In Progress', 'Closed'],
      ['Resolved', 'Open'],
      ['Closed', 'Open'],
      ['Closed', 'In Progress'],
      ['Closed', 'Resolved'],
    ];
    for (const [from, to] of prohibited) {
      const ticket = await seedTicket(context, context.employee, { status: from });
      const result = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}/status`, {
        method: 'PATCH', token: context.adminToken, body: { status: to },
      });
      assert.equal(result.status, 409, `${from} to ${to}`);
      assert.equal((await context.TicketModel.findById(ticket.id)).status, from);
    }
  } finally {
    await server.close();
  }
});

test('employee status updates return 403 and leave status unchanged', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context);
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}/status`, {
      method: 'PATCH', token: context.employeeToken, body: { status: 'In Progress' },
    });
    assert.equal(result.status, 403);
    assert.equal((await context.TicketModel.findById(ticket.id)).status, 'Open');
  } finally {
    await server.close();
  }
});

test('invalid status values and ticket IDs return 400; nonexistent tickets return 404', async () => {
  const context = createTicketTestContext();
  const server = await startServer(context.app);
  try {
    const invalidStatus = await requestJson(server.baseUrl, `/api/tickets/${new mongoose.Types.ObjectId()}/status`, {
      method: 'PATCH', token: context.adminToken, body: { status: 'Waiting for Parts' },
    });
    const invalidId = await requestJson(server.baseUrl, '/api/tickets/not-an-object-id/status', {
      method: 'PATCH', token: context.adminToken, body: { status: 'In Progress' },
    });
    const missingTicket = await requestJson(server.baseUrl, `/api/tickets/${new mongoose.Types.ObjectId()}/status`, {
      method: 'PATCH', token: context.adminToken, body: { status: 'In Progress' },
    });
    assert.equal(invalidStatus.status, 400);
    assert.equal(invalidId.status, 400);
    assert.equal(missingTicket.status, 404);
  } finally {
    await server.close();
  }
});

test('repeated current-status updates are idempotent no-ops, including after Closed', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context, context.employee, { status: 'Closed' });
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}/status`, {
      method: 'PATCH', token: context.adminToken, body: { status: 'Closed' },
    });
    assert.equal(result.status, 200);
    assert.equal(result.body.statusChanged, false);
    assert.equal(result.body.ticket.status, 'Closed');
  } finally {
    await server.close();
  }
});

test('atomic status update rejects a stale concurrent writer with 409', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context);
  const originalFindOneAndUpdate = context.TicketModel.findOneAndUpdate.bind(context.TicketModel);
  context.TicketModel.findOneAndUpdate = async (filter, update, options) => {
    if (update.$set?.status) {
      const stored = context.TicketModel.tickets.get(String(filter._id));
      stored.status = 'Resolved';
    }
    return originalFindOneAndUpdate(filter, update, options);
  };
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}/status`, {
      method: 'PATCH', token: context.adminToken, body: { status: 'In Progress' },
    });
    assert.equal(result.status, 409);
    assert.equal((await context.TicketModel.findById(ticket.id)).status, 'Resolved');
  } finally {
    await server.close();
  }
});

test('simultaneous valid status transitions from Resolved allow one conditional write and reject the stale writer', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context, context.employee, { status: 'Resolved' });
  const originalFindById = context.TicketModel.findById.bind(context.TicketModel);
  let initialReads = 0;
  let releaseInitialReads;
  const bothReadsReady = new Promise((resolve) => { releaseInitialReads = resolve; });
  context.TicketModel.findById = async (id) => {
    const snapshot = await originalFindById(id);
    if (String(id) === String(ticket.id) && initialReads < 2) {
      initialReads += 1;
      if (initialReads === 2) releaseInitialReads();
      await bothReadsReady;
    }
    return snapshot;
  };
  const server = await startServer(context.app);
  try {
    const results = await Promise.all([
      requestJson(server.baseUrl, `/api/tickets/${ticket.id}/status`, {
        method: 'PATCH', token: context.adminToken, body: { status: 'Closed' },
      }),
      requestJson(server.baseUrl, `/api/tickets/${ticket.id}/status`, {
        method: 'PATCH', token: context.adminToken, body: { status: 'In Progress' },
      }),
    ]);

    assert.deepEqual(results.map(({ status }) => status).sort(), [200, 409]);
    assert.equal(results.filter(({ body }) => body.statusChanged === true).length, 1);
    const stored = await originalFindById(ticket.id);
    assert.ok(['Closed', 'In Progress'].includes(stored.status));
    const staleResult = results.find(({ status }) => status === 409);
    assert.match(staleResult.body.error.message, /changed before this update could be applied/);
  } finally {
    await server.close();
  }
});

test('ticket and comment response allowlists omit sensitive or internal model fields', async () => {
  const context = createTicketTestContext();
  const comment = {
    _id: new mongoose.Types.ObjectId(),
    author: String(context.employee._id),
    body: 'A user-visible update.',
    createdAt: new Date(),
    passwordHash: 'internal-comment-value',
  };
  const ticket = await seedTicket(context, context.employee, {
    passwordHash: 'internal-ticket-value',
    internalNotes: 'internal ticket value',
    comments: [comment],
  });
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}`, { token: context.employeeToken });
    assert.equal(result.status, 200);
    assert.deepEqual(Object.keys(result.body.ticket).sort(), [
      'assignedTo', 'category', 'comments', 'createdAt', 'createdBy', 'description', 'id', 'priority', 'status', 'ticketId', 'title', 'updatedAt',
    ]);
    assert.deepEqual(Object.keys(result.body.ticket.comments[0]).sort(), ['author', 'body', 'createdAt', 'id']);
    assert.equal(JSON.stringify(result.body).includes('internal-ticket-value'), false);
    assert.equal(JSON.stringify(result.body).includes('internal-comment-value'), false);
    assert.equal(JSON.stringify(result.body).includes('internal ticket value'), false);
  } finally {
    await server.close();
  }
});

test('unexpected ticket model errors return a generic response without database details', async () => {
  const context = createTicketTestContext();
  const ticket = await seedTicket(context);
  context.TicketModel.findById = async () => {
    throw new Error('internal database diagnostic sentinel');
  };
  const server = await startServer(context.app);
  try {
    const result = await requestJson(server.baseUrl, `/api/tickets/${ticket.id}`, { token: context.employeeToken });
    assert.equal(result.status, 500);
    assert.deepEqual(result.body, { error: { message: 'An unexpected server error occurred.' } });
    assert.equal(JSON.stringify(result.body).includes('internal database diagnostic sentinel'), false);
  } finally {
    await server.close();
  }
});
