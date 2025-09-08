import { Request, Response, NextFunction } from 'express';
import { verifyToken, JWTPayload } from '../utils/jwt';
import logger from '../utils/logger';

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Log the request for debugging
  if (process.env.NODE_ENV === 'development') {
    logger.debug('Auth check:', {
      path: req.path,
      method: req.method,
      hasAuthHeader: !!req.headers.authorization,
      origin: req.headers.origin
    });
  }

  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    logger.warn('Missing authorization header', {
      path: req.path,
      method: req.method,
      ip: req.ip
    });
    
    res.status(401).json({
      success: false,
      message: 'Authorization header is required',
      code: 'MISSING_AUTH_HEADER'
    });
    return;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    logger.warn('Invalid authorization header format', {
      path: req.path,
      method: req.method,
      authHeader: authHeader.substring(0, 20) + '...',
      ip: req.ip
    });
    
    res.status(401).json({
      success: false,
      message: 'Authorization header must be in format: Bearer <token>',
      code: 'INVALID_AUTH_FORMAT'
    });
    return;
  }

  const token = parts[1];

  if (!token) {
    logger.warn('Empty token in authorization header', {
      path: req.path,
      method: req.method,
      ip: req.ip
    });
    
    res.status(401).json({
      success: false,
      message: 'Access token is required',
      code: 'EMPTY_TOKEN'
    });
    return;
  }

  try {
    const decoded = verifyToken(token);
    
    // Log successful authentication
    if (process.env.NODE_ENV === 'development') {
      logger.debug('Token verified successfully', {
        userId: decoded.id,
        email: decoded.email,
        role: decoded.role,
        path: req.path
      });
    }
    
    req.user = decoded;
    next();
  } catch (error) {
    logger.warn('Token verification failed', {
      path: req.path,
      method: req.method,
      error: (error as Error).message,
      tokenStart: token.substring(0, 20) + '...',
      ip: req.ip
    });

    let message = 'Invalid or expired token';
    let code = 'INVALID_TOKEN';

    if (error instanceof Error) {
      if (error.message.includes('expired')) {
        message = 'Token has expired';
        code = 'TOKEN_EXPIRED';
      } else if (error.message.includes('invalid')) {
        message = 'Token is invalid';
        code = 'TOKEN_INVALID';
      } else if (error.message.includes('malformed')) {
        message = 'Token is malformed';
        code = 'TOKEN_MALFORMED';
      }
    }
    
    res.status(403).json({
      success: false,
      message,
      code
    });
    return;
  }
};

// Optional middleware for routes that can work with or without auth
export const optionalAuth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    // No auth provided, continue without user
    return next();
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    // Invalid format, continue without user
    return next();
  }

  const token = parts[1];
  if (!token) {
    // Empty token, continue without user
    return next();
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
  } catch (error) {
    // Invalid token, continue without user (don't return error)
    logger.debug('Optional auth token verification failed:', (error as Error).message);
  }
  
  next();
};