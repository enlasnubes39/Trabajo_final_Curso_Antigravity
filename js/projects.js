/**
 * @fileoverview Lógica de gestión de proyectos para MediaFlow
 * @description Controla la creación, edición, cambio de fase y renderizado
 * de los proyectos en el panel principal del profesional.
 * @module projects
 */

// ─────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────

/** Orden secuencial de fases */
const FASES_ORDEN = ['solicitado', 'en_realizacion', 'realizado', 'en_edicion', 'editado'];

/** Configuración visual de cada fase */
const FASES_CONFIG = {
  solicitado:     { label: 'Solicitado',      emoji: '📥', color: '#f59e0b', clase: 'fase--solicitado' },
  en_realizacion: { label: 'En Realización',  emoji: '🎬', color: '#3b82f6', clase: 'fase--realizacion' },
  realizado:      { label: 'Realizado',       emoji: '✅', color: '#10b981', clase: 'fase--realizado' },
  en_edicion:     { label: 'En Edición',      emoji: '🎞️', color: '#8b5cf6', clase: 'fase--edicion' },
  editado:        { label: 'Editado ✓',       emoji: '🏁', color: '#ec4899', clase: 'fase--editado' },
};

/** Tipos de proyecto con etiqueta e icono */
const TIPOS_CONFIG = {
  rueda_prensa: { label: 'Rueda de Prensa', icono: '🎙️' },
  evento:       { label: 'Evento',          icono: '🎪' },
  noticia:      { label: 'Noticia',         icono: '📰' },
  otro:         { label: 'Otro',            icono: '📌' },
};

// ─────────────────────────────────────────────
// RENDERIZADO DE TARJETAS
// ─────────────────────────────────────────────

/**
 * Genera el HTML de una tarjeta de proyecto
 * @param {Object} proyecto - Datos del proyecto
 * @returns {string} HTML de la tarjeta
 */
function renderizarTarjeta(proyecto) {
  const fase = FASES_CONFIG[proyecto.fase] || FASES_CONFIG.solicitado;
  const tipo = TIPOS_CONFIG[proyecto.tipo] || TIPOS_CONFIG.otro;
  const idxFase = FASES_ORDEN.indexOf(proyecto.fase);
  const esUltima = idxFase === FASES_ORDEN.length - 1;

  const fechaFormateada = proyecto.fecha
    ? new Date(proyecto.fecha + 'T12:00:00').toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Sin fecha';

  const tieneCambiosCliente = proyecto.cambiosCliente && proyecto.cambiosCliente.length > 0;

  return `
    <article class="tarjeta-proyecto ${fase.clase}" data-id="${proyecto.id}">
      <header class="tarjeta__header">
        <div class="tarjeta__tipo">
          <span class="tarjeta__tipo-icono">${tipo.icono}</span>
          <span class="tarjeta__tipo-label">${tipo.label}</span>
        </div>
        <span class="tarjeta__fase-badge" style="background:${fase.color}20; color:${fase.color}; border-color:${fase.color}40">
          ${fase.emoji} ${fase.label}
        </span>
      </header>

      <h3 class="tarjeta__titulo">${proyecto.titulo}</h3>
      <p class="tarjeta__cliente">👤 ${proyecto.clienteNombre || 'Sin cliente'}</p>

      <div class="tarjeta__meta">
        <span class="tarjeta__meta-item">📅 ${fechaFormateada}</span>
        ${proyecto.hora ? `<span class="tarjeta__meta-item">🕐 ${proyecto.hora}</span>` : ''}
      </div>

      ${proyecto.localizacion ? `<p class="tarjeta__loc">📍 ${proyecto.localizacion}</p>` : ''}

      ${tieneCambiosCliente ? `<div class="tarjeta__alerta">⚠️ El cliente ha realizado cambios</div>` : ''}

      <!-- Pipeline de fases mini -->
      <div class="tarjeta__pipeline">
        ${FASES_ORDEN.map((f, i) => `
          <div class="pipeline__punto ${i <= idxFase ? 'pipeline__punto--activo' : ''}"
               title="${FASES_CONFIG[f].label}"
               style="${i <= idxFase ? `background:${FASES_CONFIG[f].color}` : ''}">
          </div>
        `).join('<div class="pipeline__linea"></div>')}
      </div>

      <footer class="tarjeta__acciones">
        <button class="btn btn--ghost btn--sm" onclick="abrirDetalle('${proyecto.id}')">
          Ver detalle
        </button>
        <button class="btn btn--ghost btn--sm" onclick="copiarEnlaceCliente('${proyecto.id}')">
          🔗 Enlace cliente
        </button>
        ${!esUltima ? `
          <button class="btn btn--primary btn--sm" onclick="cambiarFaseUI('${proyecto.id}')">
            ${FASES_CONFIG[FASES_ORDEN[idxFase + 1]].emoji} Avanzar fase
          </button>
        ` : `
          <span class="tarjeta__completado">🏁 Completado</span>
        `}
      </footer>
    </article>
  `;
}

/**
 * Renderiza el pipeline completo de fases para la vista de detalle
 * @param {Object} proyecto - Datos del proyecto
 * @returns {string} HTML del pipeline detallado
 */
function renderizarPipelineDetalle(proyecto) {
  const idxActual = FASES_ORDEN.indexOf(proyecto.fase);

  return `
    <div class="pipeline-detalle">
      ${FASES_ORDEN.map((fase, i) => {
        const config = FASES_CONFIG[fase];
        const esPasado = i < idxActual;
        const esActual = i === idxActual;
        const entradaHistorial = proyecto.historial?.find(h => h.fase === fase);
        const fecha = entradaHistorial
          ? new Date(entradaHistorial.timestamp).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
          : null;

        return `
          <div class="pipeline-paso ${esActual ? 'pipeline-paso--actual' : ''} ${esPasado ? 'pipeline-paso--pasado' : ''}">
            <div class="pipeline-paso__icono" style="${(esActual || esPasado) ? `background:${config.color}; border-color:${config.color}` : ''}">
              ${config.emoji}
            </div>
            <div class="pipeline-paso__info">
              <span class="pipeline-paso__label">${config.label}</span>
              ${fecha ? `<span class="pipeline-paso__fecha">${fecha}</span>` : ''}
            </div>
          </div>
          ${i < FASES_ORDEN.length - 1 ? `<div class="pipeline-conector ${esPasado ? 'pipeline-conector--activo' : ''}"></div>` : ''}
        `;
      }).join('')}
    </div>
  `;
}

// ─────────────────────────────────────────────
// ACCIONES DE PROYECTOS
// ─────────────────────────────────────────────

/**
 * Cambia la fase de un proyecto al siguiente estado y dispara notificaciones
 * @param {string} id - ID del proyecto
 */
async function cambiarFaseUI(id) {
  const proyecto = avanzarFase(id, '');
  if (!proyecto) return;

  await notificarCambioFase(proyecto);
  renderizarVista();
  actualizarEstadisticas();
}

/**
 * Abre el modal de detalle de un proyecto
 * @param {string} id - ID del proyecto
 */
function abrirDetalle(id) {
  const proyecto = obtenerProyectoPorId(id);
  if (!proyecto) return;

  const fase = FASES_CONFIG[proyecto.fase];
  const tipo = TIPOS_CONFIG[proyecto.tipo] || TIPOS_CONFIG.otro;
  const config = obtenerConfig();
  const enlaceCliente = `${config.appUrl}client.html?token=${proyecto.tokenCliente}`;
  const idxFase = FASES_ORDEN.indexOf(proyecto.fase);
  const esUltima = idxFase === FASES_ORDEN.length - 1;

  const fechaFormateada = proyecto.fecha
    ? new Date(proyecto.fecha + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
    : 'Sin fecha';

  document.getElementById('modal-detalle-content').innerHTML = `
    <div class="detalle">
      <div class="detalle__header">
        <div>
          <div class="detalle__tipo">${tipo.icono} ${tipo.label}</div>
          <h2 class="detalle__titulo">${proyecto.titulo}</h2>
        </div>
        <span class="tarjeta__fase-badge detalle__fase" style="background:${fase.color}20; color:${fase.color}; border-color:${fase.color}40">
          ${fase.emoji} ${fase.label}
        </span>
      </div>

      ${renderizarPipelineDetalle(proyecto)}

      <div class="detalle__grid">
        <div class="detalle__bloque">
          <h4>📋 Información del encargo</h4>
          <p class="detalle__desc">${proyecto.descripcion || 'Sin descripción.'}</p>
        </div>
        <div class="detalle__bloque">
          <h4>👤 Cliente</h4>
          <p>${proyecto.clienteNombre || '—'}</p>
          ${proyecto.clienteEmail ? `<p>✉️ <a href="mailto:${proyecto.clienteEmail}">${proyecto.clienteEmail}</a></p>` : ''}
          ${proyecto.clienteTelefono ? `<p>📞 <a href="tel:${proyecto.clienteTelefono}">${proyecto.clienteTelefono}</a></p>` : ''}
        </div>
        <div class="detalle__bloque">
          <h4>📅 Fecha y hora</h4>
          <p>${fechaFormateada}</p>
          ${proyecto.hora ? `<p>🕐 ${proyecto.hora}</p>` : ''}
        </div>
        <div class="detalle__bloque">
          <h4>📍 Localización</h4>
          <p>${proyecto.localizacion || 'Sin especificar'}</p>
        </div>
      </div>

      ${proyecto.notas ? `
        <div class="detalle__bloque detalle__bloque--full">
          <h4>📝 Notas internas</h4>
          <p>${proyecto.notas}</p>
        </div>
      ` : ''}

      ${proyecto.cambiosCliente && proyecto.cambiosCliente.length > 0 ? `
        <div class="detalle__bloque detalle__bloque--full detalle__cambios">
          <h4>⚠️ Cambios realizados por el cliente</h4>
          <table class="tabla-cambios">
            <thead><tr><th>Campo</th><th>Anterior</th><th>Nuevo</th><th>Fecha</th></tr></thead>
            <tbody>
              ${proyecto.cambiosCliente.map(c => `
                <tr>
                  <td>${{ fecha: 'Fecha', hora: 'Hora', localizacion: 'Localización' }[c.campo] || c.campo}</td>
                  <td><s>${c.anterior}</s></td>
                  <td><strong>${c.nuevo}</strong></td>
                  <td>${new Date(c.timestamp).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      <div class="detalle__enlace-cliente">
        <h4>🔗 Enlace para el cliente</h4>
        <div class="enlace-box">
          <input type="text" value="${enlaceCliente}" id="input-enlace-cliente" readonly />
          <button class="btn btn--primary" onclick="copiarEnlaceCliente('${proyecto.id}')">Copiar</button>
        </div>
        <p class="detalle__hint">Comparte este enlace con el cliente para que pueda modificar fecha, hora y localización.</p>
      </div>

      <div class="detalle__acciones">
        <button class="btn btn--ghost" onclick="abrirFormularioEdicion('${proyecto.id}')">✏️ Editar proyecto</button>
        ${!esUltima ? `
          <button class="btn btn--primary" onclick="cambiarFaseUI('${proyecto.id}'); cerrarModal('modal-detalle')">
            ${FASES_CONFIG[FASES_ORDEN[idxFase + 1]].emoji} Avanzar a "${FASES_CONFIG[FASES_ORDEN[idxFase + 1]].label}"
          </button>
        ` : ''}
        <button class="btn btn--danger" onclick="confirmarEliminar('${proyecto.id}')">🗑️ Eliminar</button>
      </div>
    </div>
  `;

  abrirModal('modal-detalle');
}

/**
 * Abre el formulario de creación de un nuevo proyecto
 */
function abrirFormularioNuevo() {
  document.getElementById('form-proyecto-titulo-header').textContent = '➕ Nuevo Proyecto';
  document.getElementById('form-proyecto-id').value = '';
  document.getElementById('form-proyecto').reset();
  abrirModal('modal-formulario');
}

/**
 * Abre el formulario de edición de un proyecto existente
 * @param {string} id - ID del proyecto a editar
 */
function abrirFormularioEdicion(id) {
  const p = obtenerProyectoPorId(id);
  if (!p) return;

  document.getElementById('form-proyecto-titulo-header').textContent = '✏️ Editar Proyecto';
  document.getElementById('form-proyecto-id').value = p.id;
  document.getElementById('form-titulo').value = p.titulo;
  document.getElementById('form-cliente-nombre').value = p.clienteNombre;
  document.getElementById('form-cliente-email').value = p.clienteEmail;
  document.getElementById('form-cliente-telefono').value = p.clienteTelefono;
  document.getElementById('form-tipo').value = p.tipo;
  document.getElementById('form-descripcion').value = p.descripcion;
  document.getElementById('form-fecha').value = p.fecha;
  document.getElementById('form-hora').value = p.hora;
  document.getElementById('form-localizacion').value = p.localizacion;
  document.getElementById('form-notas').value = p.notas;

  cerrarModal('modal-detalle');
  abrirModal('modal-formulario');
}

/**
 * Guarda el formulario de proyecto (crea o actualiza)
 * @param {Event} evento - Evento submit del formulario
 */
function guardarFormularioProyecto(evento) {
  evento.preventDefault();

  const id = document.getElementById('form-proyecto-id').value;
  const datos = {
    titulo: document.getElementById('form-titulo').value.trim(),
    clienteNombre: document.getElementById('form-cliente-nombre').value.trim(),
    clienteEmail: document.getElementById('form-cliente-email').value.trim(),
    clienteTelefono: document.getElementById('form-cliente-telefono').value.trim(),
    tipo: document.getElementById('form-tipo').value,
    descripcion: document.getElementById('form-descripcion').value.trim(),
    fecha: document.getElementById('form-fecha').value,
    hora: document.getElementById('form-hora').value,
    localizacion: document.getElementById('form-localizacion').value.trim(),
    notas: document.getElementById('form-notas').value.trim(),
  };

  if (!datos.titulo) {
    mostrarToast('El título del proyecto es obligatorio.', 'error');
    return;
  }

  if (id) {
    actualizarProyecto(id, datos);
    mostrarToast('Proyecto actualizado correctamente ✓', 'success');
  } else {
    crearProyecto(datos);
    mostrarToast('Nuevo proyecto creado ✓', 'success');
  }

  cerrarModal('modal-formulario');
  renderizarVista();
  actualizarEstadisticas();
}

/**
 * Pide confirmación antes de eliminar un proyecto
 * @param {string} id - ID del proyecto a eliminar
 */
function confirmarEliminar(id) {
  const proyecto = obtenerProyectoPorId(id);
  if (!proyecto) return;
  if (!confirm(`¿Eliminar el proyecto "${proyecto.titulo}"? Esta acción no se puede deshacer.`)) return;

  eliminarProyecto(id);
  cerrarModal('modal-detalle');
  mostrarToast(`Proyecto "${proyecto.titulo}" eliminado.`, 'warning');
  renderizarVista();
  actualizarEstadisticas();
}

/**
 * Copia el enlace del cliente al portapapeles
 * @param {string} id - ID del proyecto
 */
async function copiarEnlaceCliente(id) {
  const proyecto = obtenerProyectoPorId(id);
  if (!proyecto) return;

  const config = obtenerConfig();
  const enlace = `${config.appUrl}client.html?token=${proyecto.tokenCliente}`;

  try {
    await navigator.clipboard.writeText(enlace);
    mostrarToast('🔗 Enlace copiado al portapapeles', 'success', 2500);
  } catch {
    // Fallback para navegadores sin clipboard API
    const input = document.getElementById('input-enlace-cliente');
    if (input) { input.select(); document.execCommand('copy'); }
    mostrarToast('🔗 Enlace copiado', 'success', 2500);
  }
}
