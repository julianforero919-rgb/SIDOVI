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
        ? { rejectUnauthorized: false } : false
    }
  : process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: String(ssl).toLowerCase() === 'true'
          ? { rejectUnauthorized: false } : false
      }
    : {
        host: 'localhost', port: 5432, database: 'sidovi',
        user: 'postgres', password: '', ssl: false
      };

const pool = new Pool(config);

(async () => {
  try {
    const result = await pool.query(`
      SELECT
        p.id_postulacion,
        p.estado,
        p.fecha_firma_programada AS fecha_postulacion,
        p.hora_firma AS hora_postulacion,
        p.lugar_firma AS lugar_postulacion,
        p.direccion_firma AS direccion_postulacion,
        p.observaciones_firma,
        c.id_contrato,
        c.fecha_firma_programada AS fecha_contrato,
        c.hora_firma AS hora_contrato,
        c.lugar_firma AS lugar_contrato,
        c.direccion_firma AS direccion_contrato,
        c.responsable_firma AS responsable_contrato,
        c.estado AS estado_contrato
      FROM postulacion p
      JOIN contrato c ON c.id_postulacion = p.id_postulacion
      WHERE p.fecha_firma_programada IS NOT NULL
      ORDER BY p.id_postulacion
    `);

    console.table(result.rows);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
})();
