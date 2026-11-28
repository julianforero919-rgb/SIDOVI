-- SIDOVI: agregar nuevos cargos y vacantes sin modificar los existentes.
-- Actualizar nombres de exámenes.
-- Migración idempotente y transaccional.

BEGIN;

-- Validaciones de seguridad.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM usuario WHERE id_usuario = 2
    ) THEN
        RAISE EXCEPTION 'No existe el usuario 2. Migración cancelada.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM sede WHERE COALESCE(activa, true)
    ) THEN
        RAISE EXCEPTION 'No hay sedes activas. Migración cancelada.';
    END IF;
END $$;

-- 1. Lista de nuevos cargos.
CREATE TEMP TABLE cargos_nuevos (
    nombre text PRIMARY KEY,
    descripcion text NOT NULL,
    requisitos text NOT NULL DEFAULT '',
    publicar boolean NOT NULL
) ON COMMIT DROP;

INSERT INTO cargos_nuevos (nombre, descripcion, requisitos, publicar) VALUES
('Guardas', 'Vigilancia y control de acceso en instalaciones de clientes.', 'Curso de vigilancia vigente', true),
('Guardas motorizados', 'Vigilancia y rondas motorizadas en zonas asignadas.', 'Curso de vigilancia vigente y licencia de moto', true),
('Operador de medios tecnológicos', 'Monitoreo de cámaras, alarmas y sistemas electrónicos de seguridad.', '', true),
('Supervisores motorizados', 'Supervisión motorizada de puestos y del personal operativo.', 'Experiencia en supervisión de seguridad y licencia de moto', true),
('Escoltas', 'Protección y acompañamiento de personas, vehículos y mercancías.', '', true),
('Manejador canino', 'Vigilancia y control con apoyo de binomio canino.', '', true),
('Coordinadores de seguridad', 'Coordinación de turnos, puestos y personal de seguridad.', 'Experiencia en coordinación de seguridad', true),
('Administradores', 'Administración de operaciones y recursos asignados.', '', false),
('Gestores de contrato', 'Seguimiento y gestión de contratos con clientes.', '', false),
('Jefes de área', 'Dirección y control de un área de la empresa.', '', false),
('Gerentes', 'Gerencia y dirección general de la operación.', '', false),
('Gerentes regionales', 'Gerencia de la operación en una región.', '', false),
('Gerente de zona', 'Gerencia de la operación en una zona.', '', false),
('Coordinadores administrativos', 'Coordinación de procesos y personal administrativo.', '', false),
('Asistentes administrativos', 'Apoyo administrativo y documental.', '', false);

-- 2. Agregar cargos nuevos. Nunca actualizar cargos existentes.
INSERT INTO cargo (nombre_cargo, descripcion_cargo, turnos, id_sede)
SELECT n.nombre, n.descripcion, 'Según operación', s.id_sede
FROM cargos_nuevos n
CROSS JOIN sede s
WHERE COALESCE(s.activa, true)
  AND NOT EXISTS (
      SELECT 1
      FROM cargo c
      WHERE LOWER(TRIM(c.nombre_cargo)) = LOWER(TRIM(n.nombre))
        AND c.id_sede = s.id_sede
  )
ON CONFLICT (nombre_cargo, id_sede) DO NOTHING;

-- 3. Publicar nuevas vacantes sin tocar las anteriores.
INSERT INTO vacante (
    titulo,
    nombre_cargo,
    descripcion,
    requisitos,
    fecha_publicacion,
    estado,
    id_usuario,
    id_sede,
    id_cargo
)
SELECT
    c.nombre_cargo,
    c.nombre_cargo,
    c.descripcion_cargo,
    n.requisitos,
    CURRENT_DATE,
    'ABIERTA',
    2,
    c.id_sede,
    c.id_cargo
FROM cargo c
JOIN cargos_nuevos n
  ON LOWER(TRIM(n.nombre)) = LOWER(TRIM(c.nombre_cargo))
JOIN sede s
  ON s.id_sede = c.id_sede
WHERE n.publicar
  AND c.activo
  AND COALESCE(s.activa, true)
  AND NOT EXISTS (
      SELECT 1
      FROM vacante v
      WHERE v.id_cargo = c.id_cargo
  );

-- 4. Actualizar nombres de exámenes conservando los demás valores.
UPDATE examen_programado
SET tipos = (
    SELECT array_agg(DISTINCT CASE t
        WHEN 'Examen médico ocupacional' THEN 'Examen general'
        WHEN 'Examen visual' THEN 'Optometría'
        WHEN 'Examen auditivo' THEN 'Audiometría'
        WHEN 'Examen de laboratorio' THEN 'Examen de sangre'
        WHEN 'Otros exámenes requeridos' THEN 'Examen general'
        ELSE t
    END)
    FROM unnest(tipos) AS t
)
WHERE tipos && ARRAY[
    'Examen médico ocupacional',
    'Examen visual',
    'Examen auditivo',
    'Examen de laboratorio',
    'Otros exámenes requeridos'
];

-- 5. Resumen de resultados.
SELECT
    (SELECT COUNT(*) FROM cargo) AS total_cargos,
    (SELECT COUNT(*) FROM vacante) AS total_vacantes,
    (SELECT COUNT(*) FROM examen_programado) AS total_examenes;

SELECT
    v.id_vacante,
    v.nombre_cargo,
    s.nombre_sede,
    v.estado,
    v.id_usuario
FROM vacante v
LEFT JOIN sede s ON s.id_sede = v.id_sede
ORDER BY v.id_vacante;

COMMIT;
