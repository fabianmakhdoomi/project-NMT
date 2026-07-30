import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

interface ApiErrorShape extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export const errorHandler = (
  error: ApiErrorShape | ZodError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('Error:', error);

  // Handle Zod validation errors
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: error.errors.map(err => ({
        field: err.path.join('.'),
        message: err.message
      }))
    });
    return;
  }

  // Handle operational errors
  if (error.isOperational && error.statusCode) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
    return;
  }

  // Handle Prisma errors
  if (error.message.includes('Unique constraint failed')) {
    res.status(409).json({
      success: false,
      message: 'Resource already exists'
    });
    return;
  }

  if (error.message.includes('Record to update not found')) {
    res.status(404).json({
      success: false,
      message: 'Resource not found'
    });
    return;
  }

  // Default error response
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
};

export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
};

export class ApiError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}
