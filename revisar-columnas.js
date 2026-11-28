require('dotenv').config();
const { Pool } = require('pg');

const ssl = process.env.PGSSL ?? process.env.DB_SSL;
const explicit = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']
  .every(k => process.env[k] !== undefined && process.env[k] !== '');

const config = explicit
  ? {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 5432),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: String(ssl).toLowerCase() === 'true'
        ? { rejectUnauthorized: false }
        : false
    }
  : process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: String(ssl).toLowerCase() === 'true'
          ? { rejectUnauthorized: false }
          : false
      }
    : {
        host: 'localhost',
        port: 5432,
        database: 'sidovi',
        user: 'postgres',
        password: '',
        ssl: false
      };

const pool = new Pool(config);

(async () => {
  try {
    const result = await pool.query(`
      SELECT table_name, column_name, data_type
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name IN ('postulacion', 'contrato')
      ORDER BY table_name, ordinal_position
    `);

    console.table(result.rows);
  } catch (error) {
    console.error('Error de conexión o consulta:', error.message);
  } finally {
    await pool.end();
  }
})();
