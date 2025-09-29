import { Request, Response, NextFunction } from 'express';
import { logger } from '@/utils/logger';
import db from '@/config/database';

export async function apiLogger(req: Request, res: Response, next: NextFunction) {
  const startTime = Date.now();
  const originalSend = res.send;

  // Capture response data
  res.send = function(data) {
    const responseTime = Date.now() - startTime;
    
    // Log to database asynchronously (don't block response)
    logToDatabase(req, res, data, responseTime).catch(error => {
      logger.error('Failed to log API request to database:', error);
    });

    // Call original send
    return originalSend.call(this, data);
  };

  next();
}

async function logToDatabase(req: Request, res: Response, responseData: any, responseTime: number) {
  try {
    const logData = {
      user_id: req.user?.id || null,
      ip_address: req.ip || req.connection.remoteAddress || 'unknown',
      user_agent: req.get('User-Agent') || null,
      method: req.method,
      endpoint: req.originalUrl,
      request_headers: JSON.stringify(req.headers),
      request_body: req.method !== 'GET' ? JSON.stringify(req.body) : null,
      response_status: res.statusCode,
      response_body: res.statusCode >= 400 ? JSON.stringify(responseData) : null,
      response_time_ms: responseTime,
      error_message: res.statusCode >= 400 ? (typeof responseData === 'string' ? responseData : JSON.stringify(responseData)) : null,
      created_at: new Date()
    };

    await db('api_logs').insert(logData);
  } catch (error) {
    logger.error('Error logging API request:', error);
  }
}
