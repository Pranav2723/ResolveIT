import { AppError } from './errorHandler.js';

export function requireRole(...allowedRoles) {
  if (allowedRoles.length === 0 || allowedRoles.some((role) => typeof role !== 'string')) {
    throw new TypeError('At least one valid role is required.');
  }

  return (req, _res, next) => {
    if (!req.user) return next(new AppError('Authentication is required.', 401));
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    next();
  };
}

export function isOwnerOrAdmin(user, ownerId) {
  if (!user || ownerId === undefined || ownerId === null) return false;
  const userId = user._id ?? user.id;
  return user.role === 'admin' || (userId !== undefined && String(userId) === String(ownerId));
}

export function assertOwnerOrAdmin(user, ownerId) {
  if (!isOwnerOrAdmin(user, ownerId)) {
    throw new AppError('You do not have permission to access this resource.', 403);
  }
}

export function requireOwnerOrAdmin(getOwnerId) {
  if (typeof getOwnerId !== 'function') {
    throw new TypeError('getOwnerId must be a function.');
  }

  return (req, _res, next) => {
    try {
      assertOwnerOrAdmin(req.user, getOwnerId(req));
      next();
    } catch (error) {
      next(error);
    }
  };
}
