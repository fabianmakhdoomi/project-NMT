import winston from 'winston';
import config from '../config/config';

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Define colors for each log level
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

// Tell winston that you want to link the colors
winston.addColors(colors);

// Define which log level to show
const level = () => {
  const env = config.nodeEnv || 'development';
  const isDevelopment = env === 'development';
  return isDevelopment ? 'debug' : 'warn';
};

// Define format for console logging
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}`
  )
);

// Define format for file logging
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Define transports
const transports = [
  // Console transport
  new winston.transports.Console({
    format: consoleFormat,
  }),
  
  // Error log file
  new winston.transports.File({
    filename: 'logs/error.log',
    level: 'error',
    format: fileFormat,
    maxsize: 5242880, // 5MB
    maxFiles: 5,
  }),
  
  // Combined log file
  new winston.transports.File({
    filename: 'logs/combined.log',
    format: fileFormat,
    maxsize: 5242880, // 5MB
    maxFiles: 5,
  }),
];

type AppLogger = winston.Logger & {
  monitor: (message: string, ...meta: unknown[]) => winston.Logger;
  job: (message: string, ...meta: unknown[]) => winston.Logger;
  auth: (message: string, ...meta: unknown[]) => winston.Logger;
};

// Create the logger
const logger = winston.createLogger({
  level: level(),
  levels,
  transports,
  // Exit on handled exceptions
  exitOnError: false,
}) as AppLogger;

// Additional method for HTTP request logging
logger.http = ((message: unknown, ...meta: unknown[]): winston.Logger => {
  return logger.log('http', String(message), meta[0]);
}) as winston.LeveledLogMethod;

// Additional method for monitoring logs
logger.monitor = (message: string, ...meta: unknown[]): winston.Logger => {
  return logger.info(`[MONITOR] ${message}`, ...meta);
};

// Additional method for job logs
logger.job = (message: string, ...meta: unknown[]): winston.Logger => {
  return logger.info(`[JOB] ${message}`, ...meta);
};

// Additional method for authentication logs
logger.auth = (message: string, ...meta: unknown[]): winston.Logger => {
  return logger.info(`[AUTH] ${message}`, ...meta);
};

export default logger;
