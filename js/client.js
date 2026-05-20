/**
 * @fileoverview Lógica del portal de cliente de MediaFlow
 * @description Gestiona la vista del cliente accedida mediante enlace único.
 * Permite consultar el estado del encargo y modificar fecha, hora y localización.
 * @module client
 */

document.addEventListener('DOMContentLoaded', () => {
  iniciarPortalCliente();
});

/**
 * Inicializa el portal del cliente leyendo el token de la URL
 */
function iniciarPortalCliente() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');

  if (!token) {
    mostrarErrorCliente('Enlace inválido', 'No se ha encontrado un token de acceso en este enlace. Por favor, usa el enlace completo que te proporcionó el profesional.');
    return;
  }

  const proyecto = obtenerProyectoPorToken(token);

  if (!proyecto) {
    mostrarErrorCliente('Proyecto no encontrado', 'No se ha encontrado ningún encargo asociado a este enlace. Es posible que haya expirado o que el enlace no sea correcto.');
    return;
  }

  renderizarPortalCliente(proyecto, token);
}

/**
 * Renderiza el portal completo para el cliente
 * @param {Object} proyecto - Datos del proyecto
 * @param {string} token - Token del cliente
 */
function renderizarPortalCliente(proyecto, token) {
  const app = document.getElementById('cliente-app');
  if (!app) return;

  const fase = FASES_CONFIG[proyecto.fase];
  const tipo = TIPOS_CONFIG[proyecto.tipo] || TIPOS_CONFIG.otro;
  const idxFase = FASES_ORDEN.indexOf(proyecto.fase);

  const fechaFormateada = proyecto.fecha
    ? new Date(proyecto.fecha + 'T12:00:00').toLocaleDateString('es-ES', {
        weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
      })
    : 'Por confirmar';

  app.innerHTML = `
    <div class="cliente-contenedor">

      <!-- Cabecera -->
      <header class="cliente-header">
        <div class="cliente-logo">
          <span class="cliente-logo__icono">🎥</span>
          <span class="cliente-logo__texto">MediaFlow</span>
        </div>
        <div class="cliente-fase" style="background:${fase.color}20; color:${fase.color}; border:1px solid ${fase.color}40">
          ${fase.emoji} ${fase.label}
        </div>
      </header>

      <!-- Título del proyecto -->
      <div class="cliente-hero">
        <div class="cliente-hero__tipo">${tipo.icono} ${tipo.label}</div>
        <h1 class="cliente-hero__titulo">${proyecto.titulo}</h1>
        <p class="cliente-hero__desc">${proyecto.descripcion || ''}</p>
      </div>

      <!-- Pipeline de fases -->
      <section class="cliente-seccion">
        <h2>Estado de tu encargo</h2>
        <div class="cliente-pipeline">
          ${FASES_ORDEN.map((f, i) => {
            const cfg = FASES_CONFIG[f];
            const esPasado = i < idxFase;
            const esActual = i === idxFase;
            return `
              <div class="cliente-paso ${esActual ? 'cliente-paso--actual' : ''} ${esPasado ? 'cliente-paso--hecho' : ''}">
                <div class="cliente-paso__burbuja" style="${(esActual || esPasado) ? `background:${cfg.color}; border-color:${cfg.color}` : ''}">
                  ${cfg.emoji}
                </div>
                <span class="cliente-paso__label">${cfg.label}</span>
              </div>
              ${i < FASES_ORDEN.length - 1 ? `<div class="cliente-conector ${esPasado ? 'cliente-conector--activo' : ''}"></div>` : ''}
            `;
          }).join('')}
        </div>
      </section>

      <!-- Información actual del encargo -->
      <section class="cliente-seccion">
        <h2>📋 Detalles del encargo</h2>
        <div class="cliente-info-grid">
          <div class="cliente-info-item">
            <span class="cliente-info-item__label">📅 Fecha</span>
            <span class="cliente-info-item__valor" id="info-fecha">${fechaFormateada}</span>
          </div>
          <div class="cliente-info-item">
            <span class="cliente-info-item__label">🕐 Hora</span>
            <span class="cliente-info-item__valor" id="info-hora">${proyecto.hora || 'Por confirmar'}</span>
          </div>
          <div class="cliente-info-item cliente-info-item--full">
            <span class="cliente-info-item__label">📍 Localización</span>
            <span class="cliente-info-item__valor" id="info-loc">${proyecto.localizacion || 'Por confirmar'}</span>
          </div>
        </div>
      </section>

      <!-- Formulario de modificación -->
      <section class="cliente-seccion">
        <h2>✏️ ¿Necesitas modificar algún dato?</h2>
        <p class="cliente-hint">Puedes actualizar la fecha, hora o localización. El profesional recibirá una notificación automática con tus cambios.</p>

        <form id="form-cliente" class="cliente-form" onsubmit="enviarCambiosCliente(event, '${token}')">
          <div class="form-grupo">
            <label for="cl-fecha">📅 Nueva fecha</label>
            <input type="date" id="cl-fecha" class="form-input" value="${proyecto.fecha || ''}" />
          </div>
          <div class="form-grupo">
            <label for="cl-hora">🕐 Nueva hora</label>
            <input type="time" id="cl-hora" class="form-input" value="${proyecto.hora || ''}" />
          </div>
          <div class="form-grupo">
            <label for="cl-localizacion">📍 Nueva localización</label>
            <input type="text" id="cl-localizacion" class="form-input"
              value="${proyecto.localizacion || ''}"
              placeholder="Dirección o nombre del lugar" />
          </div>
          <button type="submit" class="btn btn--primary btn--lg btn--full">
            📤 Enviar modificaciones
          </button>
        </form>
        <div id="exito-cambios" class="cliente-exito" style="display:none">
          <div class="cliente-exito__icono">✅</div>
          <h3>¡Cambios enviados!</h3>
          <p>El profesional ha recibido tu solicitud de modificación y te contactará para confirmar.</p>
        </div>
      </section>

      <footer class="cliente-footer">
        <p>Gestionado con <strong>MediaFlow</strong> · Plataforma de gestión de proyectos audiovisuales</p>
      </footer>
    </div>
  `;
}

/**
 * Envía los cambios del cliente al sistema y dispara la notificación
 * @param {Event} evento - Evento submit del formulario
 * @param {string} token - Token del cliente
 */
async function enviarCambiosCliente(evento, token) {
  evento.preventDefault();

  const nuevosDatos = {
    fecha: document.getElementById('cl-fecha').value,
    hora: document.getElementById('cl-hora').value,
    localizacion: document.getElementById('cl-localizacion').value.trim(),
  };

  const proyectoActualizado = registrarCambioCliente(token, nuevosDatos);

  if (!proyectoActualizado) {
    alert('Ha ocurrido un error al enviar los cambios. Por favor, inténtalo de nuevo.');
    return;
  }

  // Calcular los cambios para la notificación
  const cambios = proyectoActualizado.cambiosCliente.slice(-3); // Últimos cambios

  // Dispara notificación al profesional via n8n
  await notificarCambioCliente(proyectoActualizado, cambios);

  // Ocultar formulario y mostrar mensaje de éxito
  document.getElementById('form-cliente').style.display = 'none';
  document.getElementById('exito-cambios').style.display = 'flex';
}

/**
 * Muestra un mensaje de error en el portal del cliente
 * @param {string} titulo - Título del error
 * @param {string} mensaje - Descripción del error
 */
function mostrarErrorCliente(titulo, mensaje) {
  const app = document.getElementById('cliente-app');
  if (!app) return;

  app.innerHTML = `
    <div class="cliente-contenedor cliente-error">
      <div class="cliente-logo">
        <span class="cliente-logo__icono">🎥</span>
        <span class="cliente-logo__texto">MediaFlow</span>
      </div>
      <div class="error-icono">❌</div>
      <h1>${titulo}</h1>
      <p>${mensaje}</p>
    </div>
  `;
}
