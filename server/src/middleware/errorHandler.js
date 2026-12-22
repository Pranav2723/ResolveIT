export class AppError extends Error {
  constructor(message, statusCode = 500, { details } = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route ${req.method} ${req.path} was not found.`, 404));
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);

  let statusCode = 500;
  let message = 'An unexpected server error occurred.';

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error?.name === 'ValidationError' || error?.name === 'CastError') {
    statusCode = 400;
    message = 'The request contains invalid data.';
  } else if (error?.code === 11000) {
    statusCode = 409;
    message = 'A record with one of these values already exists.';
  } else if (error?.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large.';
  } else if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    statusCode = 400;
    message = 'The request body must contain valid JSON.';
  }

  if (statusCode >= 500) {
    // Keep internal errors, database details, and credentials out of API responses/logs.
    console.error('Unhandled API error.');
  }

  const response = { error: { message } };
  if (statusCode < 500 && Array.isArray(error?.details) && error.details.length > 0) {
    response.error.details = error.details;
  }

  res.status(statusCode).json(response);
}
