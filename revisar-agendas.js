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
    const db = await pool.query(`
      SELECT current_database() AS base,
             inet_server_addr()::text AS servidor
    `);
    console.log('BASE DE DATOS CONSULTADA:');
    console.table(db.rows);

    const resumen = await pool.query(`
      SELECT
        COUNT(*) FILTER (
          WHERE p.fecha_firma_programada IS NOT NULL
        ) AS agendas_en_postulacion,
        COUNT(*) FILTER (
          WHERE p.fecha_firma_programada IS NOT NULL
            AND c.id_contrato IS NULL
        ) AS agendas_sin_contrato,
        COUNT(*) FILTER (
          WHERE p.fecha_firma_programada IS NOT NULL
            AND c.id_contrato IS NOT NULL
        ) AS agendas_con_contrato,
        COUNT(*) FILTER (
          WHERE p.fecha_firma_programada IS NOT NULL
            AND c.id_contrato IS NOT NULL
            AND (
              p.fecha_firma_programada IS DISTINCT FROM c.fecha_firma_programada
              OR p.hora_firma IS DISTINCT FROM c.hora_firma
              OR p.lugar_firma IS DISTINCT FROM c.lugar_firma
              OR p.direccion_firma IS DISTINCT FROM c.direccion_firma
            )
        ) AS agendas_con_diferencias
      FROM postulacion p
      LEFT JOIN contrato c ON c.id_postulacion = p.id_postulacion
    `);
    console.log('RESUMEN DE AGENDAS:');
    console.table(resumen.rows);

    const detalle = await pool.query(`
      SELECT
        p.id_postulacion,
        p.estado,
        p.fecha_firma_programada AS fecha_postulacion,
        p.hora_firma AS hora_postulacion,
        c.id_contrato,
        c.fecha_firma_programada AS fecha_contrato,
        c.hora_firma AS hora_contrato
      FROM postulacion p
      LEFT JOIN contrato c ON c.id_postulacion = p.id_postulacion
      WHERE p.fecha_firma_programada IS NOT NULL
         OR c.fecha_firma_programada IS NOT NULL
      ORDER BY p.fecha_firma_programada DESC NULLS LAST
      LIMIT 30
    `);
    console.log('DETALLE DE AGENDAS (máximo 30):');
    console.table(detalle.rows);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
})();
