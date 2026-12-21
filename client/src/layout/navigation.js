export function navigationItemsForRole(role) {
  return role === 'admin'
    ? [{ to: '/admin', label: 'Overview', icon: '▦' }, { to: '/tickets', label: 'Ticket queue', icon: '▤' }, { to: '/account', label: 'Account', icon: '◉' }]
    : [{ to: '/dashboard', label: 'Overview', icon: '▦' }, { to: '/tickets', label: 'My tickets', icon: '▤' }, { to: '/account', label: 'Account', icon: '◉' }];
}
