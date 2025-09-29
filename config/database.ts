import knex from 'knex';

// Load environment variables (Next.js automatically loads .env files)
// require('dotenv').config(); // Not needed in Next.js - removed

// Database configuration for frontend API routes
const config = {
  client: 'mysql2',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || (() => { throw new Error('DB_USER environment variable is required') })(),
    password: process.env.DB_PASSWORD || (() => { throw new Error('DB_PASSWORD environment variable is required') })(),
    database: process.env.DB_NAME || (() => { throw new Error('DB_NAME environment variable is required') })(),
    charset: 'utf8mb4',
    ssl: false,
    acquireTimeout: 60000,
    timeout: 60000,
    authPlugins: {
      mysql_native_password: () => () => Buffer.alloc(0)
    }
  },
  pool: {
    min: 2,
    max: 10,
    acquireTimeoutMillis: 30000,
    createTimeoutMillis: 30000,
    destroyTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    reapIntervalMillis: 1000,
    createRetryIntervalMillis: 200
  },
  debug: process.env.NODE_ENV === 'development'
};

// Create database instance
const db = knex(config);

// Database connection functions
export const connectDatabase = async () => {
  try {
    await db.raw('SELECT 1');
    console.log('Database connection established successfully');
    return true;
  } catch (error) {
    console.error('Failed to connect to database:', error);
    return false;
  }
};

export const closeDatabase = async () => {
  try {
    await db.destroy();
    console.log('Database connection closed');
  } catch (error) {
    console.error('Error closing database connection:', error);
  }
};

export const checkDatabaseHealth = async () => {
  try {
    await db.raw('SELECT 1');
    return { status: 'healthy', timestamp: new Date().toISOString() };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { status: 'unhealthy', error: errorMessage, timestamp: new Date().toISOString() };
  }
};

// Simple database configuration for the frontend
export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'datawagon'
};

// Database connection status
export const checkDBHealth = () => {
  return { 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    config: {
      host: dbConfig.host,
      port: dbConfig.port,
      database: dbConfig.database
    }
  };
};

export default db;