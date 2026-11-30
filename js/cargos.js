const form = document.getElementById('cargoForm');
const body = document.getElementById('cargosBody');
const alertBox = document.getElementById('cargoAlert');
const cargoId = document.getElementById('cargoId');
const nombre = document.getElementById('nombreCargo');
const sede = document.getElementById('sedeCargo');
const turnos = document.getElementById('turnosCargo');
const descripcion = document.getElementById('descripcionCargo');
const guardar = document.getElementById('guardarCargo');
const cancelar = document.getElementById('cancelarEdicion');

let cargos = [];
let descripcionEditada = false;

// Repara texto UTF-8 que quedó almacenado como Windows-1252/Latin-1.
function repararTexto(value = '') {
  return String(value ?? '')
    .replace(/ÃƒÂ¡/g, 'á').replace(/ÃƒÂ©/g, 'é').replace(/ÃƒÂ­/g, 'í')
    .replace(/ÃƒÂ³/g, 'ó').replace(/ÃƒÂº/g, 'ú').replace(/ÃƒÂ±/g, 'ñ')
    .replace(/Ã¡/g, 'á').replace(/Ã©/g, 'é').replace(/Ã­/g, 'í')
    .replace(/Ã³/g, 'ó').replace(/Ãº/g, 'ú').replace(/Ã±/g, 'ñ')
    .replace(/Ã/g, 'Á').replace(/Ã/g, 'É').replace(/Ã/g, 'Í')
    .replace(/Ã/g, 'Ó').replace(/Ã/g, 'Ú').replace(/Ã/g, 'Ñ')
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

function showAlert(message, type = 'error') {
  alertBox.textContent = message;
  alertBox.className = `form-alert ${type}`;
  alertBox.hidden = false;
}

function resetForm() {
  form.reset();
  cargoId.value = '';
  descripcionEditada = false;
  turnos.querySelectorAll('option[data-legacy="true"]').forEach((option) => option.remove());
  guardar.textContent = 'Crear cargo';
  cancelar.hidden = true;
}

async function api(url, options = {}) {
  const response = await fetch(url, options);
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.error || 'No fue posible completar la operación.');
  return data;
}

async function cargarSedes() {
  const sedes = await api('/api/sedes');
  sede.innerHTML = '<option value="">Selecciona una sede</option>';
  sedes.forEach((item) => sede.add(new Option(item.nombre_sede, item.id_sede)));
}

function cargarOpcionesCargos() {
  const seleccionActual = nombre.value;
  const lista = [...new Map(
    cargos.filter((item) => item.nombre_cargo)
      .map((item) => [normalizar(item.nombre_cargo), item.nombre_cargo])
  ).values()].sort((a, b) => a.localeCompare(b, 'es'));

  nombre.innerHTML = '<option value="">Selecciona un cargo</option>';
  lista.forEach((cargo) => nombre.add(new Option(cargo, cargo)));
  if (seleccionActual && lista.some((cargo) => normalizar(cargo) === normalizar(seleccionActual))) {
    nombre.value = seleccionActual;
  }
}

function buscarCargoSeleccionado() {
  const coincidencias = cargos.filter(
    (item) => normalizar(item.nombre_cargo) === normalizar(nombre.value)
  );
  return coincidencias.find((item) => String(item.id_sede) === String(sede.value))
    || coincidencias.find((item) => item.descripcion_cargo)
    || coincidencias[0];
}

function completarDescripcionCargo() {
  if (!nombre.value) {
    descripcion.value = '';
    return;
  }
  const cargo = buscarCargoSeleccionado();
  descripcion.value = cargo?.descripcion_cargo || '';
}

function pintarCargos() {
  body.innerHTML = cargos.length ? cargos.map((item) => `
    <tr>
      <td>${esc(item.nombre_cargo)}</td>
      <td>${esc(item.nombre_sede)}</td>
      <td>${esc(item.turnos || 'No definido')}</td>
      <td>${esc(item.descripcion_cargo || 'Sin descripción')}</td>
      <td>
        <button class="btn-xs btn-xs-blue" data-action="edit" data-id="${item.id_cargo}">Editar</button>
        <button class="btn-xs btn-xs-red" data-action="delete" data-id="${item.id_cargo}">Eliminar</button>
      </td>
    </tr>
  `).join('') : '<tr><td colspan="5">No hay cargos registrados.</td></tr>';
}

async function cargarCargos() {
  try {
    cargos = (await api('/api/cargos')).map((item) => ({
      ...item,
      nombre_cargo: repararTexto(item.nombre_cargo),
      nombre_sede: repararTexto(item.nombre_sede),
      descripcion_cargo: repararTexto(item.descripcion_cargo),
      turnos: repararTexto(item.turnos)
    }));
    cargarOpcionesCargos();
    pintarCargos();
  } catch (error) {
    body.innerHTML = `<tr><td colspan="5">${esc(error.message)}</td></tr>`;
    showAlert(error.message);
  }
}

nombre.addEventListener('change', () => {
  descripcionEditada = false;
  completarDescripcionCargo();
});

sede.addEventListener('change', () => {
  if (nombre.value && !descripcionEditada) completarDescripcionCargo();
});

descripcion.addEventListener('input', () => {
  descripcionEditada = true;
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const id = cargoId.value;
  const payload = {
    nombreCargo: nombre.value.trim(),
    idSede: Number(sede.value),
    turnos: turnos.value,
    descripcionCargo: descripcion.value.trim()
  };

  if (!payload.nombreCargo || !payload.idSede) {
    showAlert('El nombre del cargo y la sede son obligatorios.');
    return;
  }

  try {
    guardar.disabled = true;
    await api(id ? `/api/cargos/${id}` : '/api/cargos', {
      method: id ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    showAlert(id ? 'Cargo actualizado correctamente.' : 'Cargo creado correctamente.', 'success');
    resetForm();
    await cargarCargos();
  } catch (error) {
    showAlert(error.message);
  } finally {
    guardar.disabled = false;
  }
});

body.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const item = cargos.find((cargo) => String(cargo.id_cargo) === button.dataset.id);
  if (!item) return;

  if (button.dataset.action === 'edit') {
    cargoId.value = item.id_cargo;
    nombre.value = item.nombre_cargo || '';
    sede.value = item.id_sede || '';

    turnos.querySelectorAll('option[data-legacy="true"]').forEach((option) => option.remove());
    const turnoActual = item.turnos || '';
    if (turnoActual && ![...turnos.options].some((option) => option.value === turnoActual)) {
      const opcionAnterior = new Option(turnoActual, turnoActual);
      opcionAnterior.dataset.legacy = 'true';
      turnos.add(opcionAnterior);
    }
    turnos.value = turnoActual;
    descripcion.value = item.descripcion_cargo || '';
    descripcionEditada = false;

    guardar.textContent = 'Guardar cambios';
    cancelar.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (button.dataset.action === 'delete' && confirm(`¿Eliminar el cargo “${item.nombre_cargo}” de ${item.nombre_sede}?`)) {
    try {
      await api(`/api/cargos/${item.id_cargo}`, { method: 'DELETE' });
      showAlert('Cargo eliminado correctamente.', 'success');
      await cargarCargos();
    } catch (error) {
      showAlert(error.message);
    }
  }
});

cancelar.addEventListener('click', resetForm);

Promise.all([cargarSedes(), cargarCargos()])
  .catch((error) => showAlert(error.message));
