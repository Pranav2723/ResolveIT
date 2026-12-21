export const ticketCategories = ['Hardware', 'Software', 'Network', 'Account Access', 'Other'];
export const ticketPriorities = ['Low', 'Medium', 'High', 'Critical'];
export const ticketStatuses = ['Open', 'In Progress', 'Resolved', 'Closed'];

export function buildTicketQuery({ page = 1, limit = 20, search = '', status = '', category = '', priority = '' } = {}) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (search.trim()) params.set('search', search.trim());
  if (status) params.set('status', status);
  if (category) params.set('category', category);
  if (priority) params.set('priority', priority);
  return params.toString();
}

export function getAllowedNextStatuses(status) {
  return {
    Open: ['In Progress'],
    'In Progress': ['Resolved'],
    Resolved: ['Closed', 'In Progress'],
    Closed: [],
  }[status] || [];
}
