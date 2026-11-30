(() => {
  const grid = document.getElementById('ofertasGrid');
  const sedeFiltro = document.getElementById('sedeFiltro');

  // Corrige caracteres que hayan quedado almacenados con codificación UTF-8 dañada.
  function repararTexto(value = '') {
    return String(value ?? '')
      .replace(/Ã¡/g, 'á').replace(/Ã©/g, 'é').replace(/Ã­/g, 'í')
      .replace(/Ã³/g, 'ó').replace(/Ãº/g, 'ú').replace(/Ã±/g, 'ñ')
      .replace(/Ã/g, 'Á').replace(/Ã‰/g, 'É').replace(/Ã/g, 'Í')
      .replace(/Ã“/g, 'Ó').replace(/Ãš/g, 'Ú').replace(/Ã‘/g, 'Ñ')
      .replace(/Â¿/g, '¿').replace(/Â¡/g, '¡').replace(/Â/g, '')
      .replace(/â€™/g, '’').replace(/â€œ/g, '“').replace(/â€/g, '”')
      .replace(/â€“/g, '–').replace(/â€”/g, '—');
  }

  const esc = (value = '') => {
    const div = document.createElement('div');
    div.textContent = repararTexto(value);
    return div.innerHTML;
  };

  const normalizar = (value = '') => String(value).trim().toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  let vacantes = [];

  function mostrarOfertas() {
    const sedeSeleccionada = sedeFiltro.value;
    const disponibles = vacantes.filter((v) => {
      const activa = ['abierta', 'activo', 'activa'].includes(normalizar(v.estado));
      return activa && (!sedeSeleccionada || String(v.id_sede) === sedeSeleccionada);
    });

    grid.innerHTML = disponibles.length
      ? disponibles.map((v) => `<article class="oferta-card">
          <div class="oferta-header">
            <span class="oferta-badge">Vacante</span>
            <span class="oferta-status activo">● Activa</span>
          </div>
          <h3>${esc(v.nombre_cargo || v.titulo || 'Cargo disponible')}</h3>
          <ul class="oferta-details">
            <li><strong>Sede:</strong> ${esc(v.nombre_sede || 'Sede no especificada')}</li>
            <li><strong>Turnos:</strong> ${esc(v.turnos || 'Según operación')}</li>
            <li><strong>Requisitos:</strong> ${esc(v.requisitos || 'No especificados')}</li>
            <li><strong>Descripción:</strong> ${esc(v.descripcion || v.descripcion_cargo || 'Descripción no disponible')}</li>
            <li><strong>Responsable:</strong> ${esc(v.responsable || 'Colviseg Ltda.')}</li>
          </ul>
          <a href="postulacion.html?id_vacante=${encodeURIComponent(v.id_vacante)}" class="btn btn-primary btn-sm">Postularme</a>
        </article>`).join('')
      : '<p class="form-alert">No hay vacantes activas para la sede seleccionada.</p>';
  }

  async function cargarSedes() {
    const response = await fetch('/api/sedes');
    if (!response.ok) throw new Error('No fue posible consultar las sedes.');
    const sedes = await response.json();
    sedeFiltro.innerHTML = '<option value="">Todas las sedes</option>';
    sedes.forEach((sede) => sedeFiltro.add(new Option(sede.nombre_sede, sede.id_sede)));
  }

  async function cargarVacantes() {
    const response = await fetch('/api/vacantes');
    if (!response.ok) throw new Error('No fue posible consultar las vacantes.');
    vacantes = await response.json();
    mostrarOfertas();
  }

  function completarSedesDesdeVacantes() {
    if (sedeFiltro.options.length > 1) return;
    const sedes = [...new Map(vacantes.filter((v) => v.id_sede && v.nombre_sede)
      .map((v) => [String(v.id_sede), v.nombre_sede])).entries()]
      .sort((a, b) => a[1].localeCompare(b[1], 'es'));
    sedes.forEach(([id, nombre]) => sedeFiltro.add(new Option(nombre, id)));
  }

  sedeFiltro.addEventListener('change', mostrarOfertas);
  Promise.all([cargarSedes(), cargarVacantes()])
    .then(completarSedesDesdeVacantes)
    .catch((error) => {
      grid.innerHTML = `<p class="form-alert error">${esc(error.message)}</p>`;
    });
})();
