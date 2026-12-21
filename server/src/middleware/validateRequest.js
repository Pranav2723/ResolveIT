import { AppError } from './errorHandler.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.length > 0 ? issue.path.join('.') : 'body',
        message: issue.message,
      }));
      return next(new AppError('Request validation failed.', 400, { details }));
    }

    req.body = result.data;
    next();
  };
}

function validateRequestPart(part, schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.length > 0 ? issue.path.join('.') : part,
        message: issue.message,
      }));
      return next(new AppError('Request validation failed.', 400, { details }));
    }

    const validatedProperty = part === 'query' ? 'validatedQuery' : part === 'params' ? 'validatedParams' : part;
    req[validatedProperty] = result.data;
    next();
  };
}

export const validateQuery = (schema) => validateRequestPart('query', schema);
export const validateParams = (schema) => validateRequestPart('params', schema);
