-- SIDOVI: reparar caracteres dañados por una conversión incorrecta de UTF-8.
-- Ejecutar una sola vez contra la base de datos de SIDOVI.
-- La operación es idempotente: los textos que ya están bien no se modifican.

BEGIN;

CREATE OR REPLACE FUNCTION pg_temp.sidovi_reparar_mojibake(valor text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(valor, 'ÃƒÂ¡', 'á'), 'ÃƒÂ©', 'é'), 'ÃƒÂ­', 'í'), 'ÃƒÂ³', 'ó'), 'ÃƒÂº', 'ú'), 'ÃƒÂ±', 'ñ'), 'Ã¡', 'á'), 'Ã©', 'é'), 'Ã­', 'í'), 'Ã³', 'ó'), 'Ãº', 'ú'), 'Ã±', 'ñ'), 'Ã', 'Á'), 'Ã‰', 'É'), 'Ã', 'Í'), 'Ã“', 'Ó'), 'Ãš', 'Ú'), 'Ã‘', 'Ñ'), 'Â¿', '¿'), 'Â¡', '¡'), 'Â', ''), 'â€™', '’'), 'â€œ', '“'), 'â€', '”'), 'â€“', '–'), 'â€”', '—');
$$;

UPDATE cargo
SET nombre_cargo = pg_temp.sidovi_reparar_mojibake(nombre_cargo),
    descripcion_cargo = pg_temp.sidovi_reparar_mojibake(descripcion_cargo),
    turnos = pg_temp.sidovi_reparar_mojibake(turnos)
WHERE concat_ws(' ', nombre_cargo, descripcion_cargo, turnos) ~ '(Ã|Â|â€)';

UPDATE vacante
SET nombre_cargo = pg_temp.sidovi_reparar_mojibake(nombre_cargo),
    titulo = pg_temp.sidovi_reparar_mojibake(titulo),
    descripcion = pg_temp.sidovi_reparar_mojibake(descripcion),
    requisitos = pg_temp.sidovi_reparar_mojibake(requisitos)
WHERE concat_ws(' ', nombre_cargo, titulo, descripcion, requisitos) ~ '(Ã|Â|â€)';

UPDATE sede
SET nombre_sede = pg_temp.sidovi_reparar_mojibake(nombre_sede)
WHERE nombre_sede ~ '(Ã|Â|â€)';

COMMIT;
