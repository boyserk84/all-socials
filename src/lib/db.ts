import sql from 'mssql';

const config: sql.config = {
  user: process.env.AZURE_SQL_USERNAME,
  password: process.env.AZURE_SQL_PASSWORD,
  server: process.env.AZURE_SQL_SERVER || '',
  database: process.env.AZURE_SQL_DATABASE,
  options: {
    encrypt: true,
    trustServerCertificate: false,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

let pool: sql.ConnectionPool | null = null;

export const getPool = async (): Promise<sql.ConnectionPool> => {
  if (!pool) {
    try {
      pool = await new sql.ConnectionPool(config).connect();
      console.log('Connected to database successfully');
      
      pool.on('error', (err) => {
        console.error('Database pool error:', err);
        pool = null;
      });
    } catch (err) {
      console.error('Failed to create connection pool:', err);
      throw err;
    }
  }
  return pool;
};

export const closePool = async (): Promise<void> => {
  if (pool) {
    try {
      await pool.close();
      pool = null;
      console.log('Database pool closed successfully');
    } catch (err) {
      console.error('Error closing database pool:', err);
      throw err;
    }
  }
};
