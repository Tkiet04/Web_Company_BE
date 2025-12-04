import { Pool, QueryResult, QueryResultRow } from 'pg';
import config from './index';
import logger from './logger.config';

/**
 * NOTE: This file manages the raw connection pool for PostgreSQL.
 * It is considered legacy and is used only by the *.raw.db.ts data access files.
 * The primary data access method for this project is Prisma.
 */

const pool: Pool = new Pool({
  connectionString: config.db.url,
});

/**
 * A function to explicitly verify the raw database connection on startup.
 * @throws {Error} If the connection fails.
 */
export const verifyConnection = async (): Promise<void> => {
  try {
    await pool.query('SELECT NOW()');
    logger.info('Connected to the PostgreSQL database (raw pool)!');
  } catch (error) {
    logger.error('Failed to connect to the database (raw pool). Exiting...');
    logger.error(error);
    throw error;
  }
};

/**
 * Executes a raw SQL query against the database.
 * @param text - The SQL query string.
 * @param params - An array of parameters for the query.
 * @returns A Promise that resolves to the query result.
 */
export const query = <T extends QueryResultRow>(
  text: string,
  params: any[]
): Promise<QueryResult<T>> => {
  return pool.query<T>(text, params);
};

// Export the functions as a module-like object for clarity
const db = {
  query,
  verifyConnection,
};

export default db;
