/**
 * @fileoverview Sistema de notificaciones de MediaFlow
 * @description Gestiona notificaciones in-app (toasts) e integración con
 * webhooks de n8n para envío de alertas al profesional y al cliente.
 * @module notifications
 */

// ─────────────────────────────────────────────
// ETIQUETAS Y COLORES POR FASE
// ─────────────────────────────────────────────

/**
 * Mapeo de fases a etiquetas legibles en español
 * @constant {Object}
 */
const FASES_LABELS = {
  solicitado: 'Solicitado',
  en_realizacion: 'En Realización',
  realizado: 'Realizado',
  en_edicion: 'En Edición',
  editado: 'Editado ✓',
};

/**
 * Mapeo de fases a emojis para mensajes
 * @constant {Object}
 */
const FASES_EMOJI = {
  solicitado: '📥',
  en_realizacion: '🎬',
  realizado: '✅',
  en_edicion: '🎞️',
  editado: '🏁',
};

// ─────────────────────────────────────────────
// TOAST IN-APP
// ─────────────────────────────────────────────

/**
 * Muestra una notificación tipo toast en la pantalla
 * @param {string} mensaje - Texto del mensaje
 * @param {'info'|'success'|'warning'|'error'} tipo - Tipo de notificación
 * @param {number} [duracion=4000] - Duración en milisegundos
 */
function mostrarToast(mensaje, tipo = 'info', duracion = 4000) {
  const contenedor = document.getElementById('toast-container');
  if (!contenedor) return;

  const toast = document.createElement('div');
  toast.className = `toast toast--${tipo}`;

  const iconos = { info: 'ℹ️', success: '✅', warning: '⚠️', error: '❌' };
  toast.innerHTML = `
    <span class="toast__icon">${iconos[tipo] || 'ℹ️'}</span>
    <span class="toast__mensaje">${mensaje}</span>
    <button class="toast__cerrar" onclick="this.parentElement.remove()">×</button>
  `;

  contenedor.appendChild(toast);

  // Animar entrada
  requestAnimationFrame(() => toast.classList.add('toast--visible'));

  // Auto-eliminar
  setTimeout(() => {
    toast.classList.remove('toast--visible');
    setTimeout(() => toast.remove(), 300);
  }, duracion);
}

// ─────────────────────────────────────────────
// PLANTILLAS DE MENSAJES
// ─────────────────────────────────────────────

/**
 * Genera el mensaje para notificar al cliente sobre un cambio de fase
 * @param {Object} proyecto - Objeto del proyecto
 * @returns {Object} Payload con asunto y cuerpo del mensaje
 */
function generarMensajeCambioFase(proyecto) {
  const emoji = FASES_EMOJI[proyecto.fase] || '📌';
  const label = FASES_LABELS[proyecto.fase] || proyecto.fase;

  return {
    tipo: 'cambio_fase',
    asunto: `${emoji} Tu proyecto "${proyecto.titulo}" está ahora en fase: ${label}`,
    cuerpo: `
Hola ${proyecto.clienteNombre},

Te informamos de que tu encargo ha cambiado de estado:

📋 Proyecto: ${proyecto.titulo}
${emoji} Estado actual: ${label}
📅 Fecha del evento: ${proyecto.fecha || 'Por confirmar'} ${proyecto.hora || ''}
📍 Localización: ${proyecto.localizacion || 'Por confirmar'}

${proyecto.fase === 'editado' ? '🎉 ¡Tu material ya está listo! Nos pondremos en contacto para la entrega.' : 'Te avisaremos cuando haya nuevas actualizaciones.'}

Puedes consultar y modificar los detalles de tu encargo en este enlace:
[ENLACE_CLIENTE]

Gracias por confiar en nuestros servicios.
    `.trim(),
    proyectoId: proyecto.id,
    clienteEmail: proyecto.clienteEmail,
    clienteNombre: proyecto.clienteNombre,
    proyecto,
  };
}

/**
 * Genera el mensaje para notificar al profesional sobre cambios del cliente
 * @param {Object} proyecto - Objeto del proyecto
 * @param {Array} cambios - Array de cambios realizados
 * @returns {Object} Payload con asunto y cuerpo del mensaje
 */
function generarMensajeCambioCliente(proyecto, cambios) {
  const LABELS_CAMPO = { fecha: 'Fecha', hora: 'Hora', localizacion: 'Localización' };

  const listaCambios = cambios
    .map((c) => `• ${LABELS_CAMPO[c.campo] || c.campo}: "${c.anterior}" → "${c.nuevo}"`)
    .join('\n');

  return {
    tipo: 'cambio_cliente',
    asunto: `⚠️ El cliente ha modificado el proyecto "${proyecto.titulo}"`,
    cuerpo: `
¡Atención! El cliente ha realizado cambios en su encargo:

📋 Proyecto: ${proyecto.titulo}
👤 Cliente: ${proyecto.clienteNombre} (${proyecto.clienteEmail})

Cambios realizados:
${listaCambios}

Por favor, revisa y confirma los cambios desde tu panel de MediaFlow.
    `.trim(),
    proyectoId: proyecto.id,
    cambios,
    proyecto,
  };
}

// ─────────────────────────────────────────────
// INTEGRACIÓN CON N8N
// ─────────────────────────────────────────────

/**
 * Envía un payload a un webhook de n8n
 * @param {string} webhookUrl - URL del webhook de n8n
 * @param {Object} payload - Datos a enviar
 * @returns {Promise<boolean>} true si el envío fue exitoso
 */
async function enviarWebhookN8n(webhookUrl, payload) {
  if (!webhookUrl || !webhookUrl.startsWith('http')) return false;

  try {
    const respuesta = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return respuesta.ok;
  } catch (error) {
    console.warn('[MediaFlow] Error al enviar webhook a n8n:', error.message);
    return false;
  }
}

// ─────────────────────────────────────────────
// DISPARADORES DE NOTIFICACIÓN
// ─────────────────────────────────────────────

/**
 * Dispara la notificación completa cuando un proyecto cambia de fase.
 * Guarda el log, muestra toast y llama al webhook de n8n si está configurado.
 * @param {Object} proyecto - El proyecto con la nueva fase ya aplicada
 */
async function notificarCambioFase(proyecto) {
  const config = obtenerConfig();
  const payload = generarMensajeCambioFase(proyecto);

  // Reemplazar el placeholder del enlace
  const enlaceCliente = `${config.appUrl}client.html?token=${proyecto.tokenCliente}`;
  payload.cuerpo = payload.cuerpo.replace('[ENLACE_CLIENTE]', enlaceCliente);
  payload.enlaceCliente = enlaceCliente;

  // 1. Guardar en log interno
  guardarNotificacion({
    tipo: 'cambio_fase',
    asunto: payload.asunto,
    cuerpo: payload.cuerpo,
    proyectoId: proyecto.id,
    proyectoTitulo: proyecto.titulo,
    destinatario: proyecto.clienteEmail || proyecto.clienteNombre,
    leida: false,
  });

  // 2. Toast informativo
  mostrarToast(`Fase actualizada → ${FASES_LABELS[proyecto.fase]}. Notificación generada.`, 'success');

  // 3. Webhook n8n (si está configurado)
  if (config.webhookFaseUrl) {
    const ok = await enviarWebhookN8n(config.webhookFaseUrl, payload);
    if (ok) {
      mostrarToast('Notificación enviada via n8n ✓', 'info', 2500);
    } else {
      mostrarToast('n8n no disponible. Notificación guardada en log.', 'warning', 3000);
    }
  }

  // Actualizar badge de notificaciones
  actualizarBadgeNotificaciones();
}

/**
 * Dispara la notificación cuando un cliente modifica datos del proyecto.
 * @param {Object} proyecto - El proyecto actualizado
 * @param {Array} cambios - Lista de cambios realizados por el cliente
 */
async function notificarCambioCliente(proyecto, cambios) {
  const config = obtenerConfig();
  const payload = generarMensajeCambioCliente(proyecto, cambios);

  // 1. Guardar en log interno
  guardarNotificacion({
    tipo: 'cambio_cliente',
    asunto: payload.asunto,
    cuerpo: payload.cuerpo,
    proyectoId: proyecto.id,
    proyectoTitulo: proyecto.titulo,
    destinatario: 'Profesional',
    leida: false,
  });

  // 2. Webhook n8n (si está configurado)
  if (config.webhookClienteUrl) {
    await enviarWebhookN8n(config.webhookClienteUrl, payload);
  }
}

// ─────────────────────────────────────────────
// BADGE DE NOTIFICACIONES
// ─────────────────────────────────────────────

/**
 * Actualiza el contador de notificaciones no leídas en el menú
 */
function actualizarBadgeNotificaciones() {
  const badge = document.getElementById('notif-badge');
  if (!badge) return;

  const noLeidas = obtenerNotificaciones().filter((n) => !n.leida).length;
  badge.textContent = noLeidas > 0 ? (noLeidas > 99 ? '99+' : noLeidas) : '';
  badge.style.display = noLeidas > 0 ? 'flex' : 'none';
}
