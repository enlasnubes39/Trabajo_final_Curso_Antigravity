/**
 * @fileoverview Aplicación principal de MediaFlow
 * @description Orquesta la inicialización, navegación entre vistas, filtrado,
 * estadísticas y gestión de modales del panel del profesional.
 * @module app
 */

// ─────────────────────────────────────────────
// ESTADO GLOBAL
// ─────────────────────────────────────────────

/** Estado reactivo de la aplicación */
const Estado = {
  vistaActual: 'dashboard',  // 'dashboard' | 'proyectos' | 'notificaciones' | 'ajustes'
  filtroFase: 'todas',
  filtroTipo: 'todos',
  busqueda: '',
};

// ─────────────────────────────────────────────
// INICIALIZACIÓN
// ─────────────────────────────────────────────

/**
 * Punto de entrada de la aplicación.
 * Se ejecuta cuando el DOM está completamente cargado.
 */
document.addEventListener('DOMContentLoaded', () => {
  cargarDatosDemo();
  actualizarEstadisticas();
  actualizarBadgeNotificaciones();
  renderizarVista();
  configurarEventos();
  configurarFormularios();
});

// ─────────────────────────────────────────────
// NAVEGACIÓN
// ─────────────────────────────────────────────

/**
 * Navega a una vista específica del panel
 * @param {string} vista - Nombre de la vista a mostrar
 */
function navegarA(vista) {
  Estado.vistaActual = vista;

  // Actualizar clases activas en el menú lateral
  document.querySelectorAll('.nav__item').forEach(el => {
    el.classList.toggle('nav__item--activo', el.dataset.vista === vista);
  });

  renderizarVista();
}

/**
 * Renderiza el contenido principal según la vista activa
 */
function renderizarVista() {
  const main = document.getElementById('main-content');
  if (!main) return;

  switch (Estado.vistaActual) {
    case 'dashboard':    renderizarDashboard(main);       break;
    case 'proyectos':    renderizarListaProyectos(main);  break;
    case 'notificaciones': renderizarNotificaciones(main); break;
    case 'ajustes':      renderizarAjustes(main);         break;
    default:             renderizarDashboard(main);
  }
}

// ─────────────────────────────────────────────
// VISTA: DASHBOARD
// ─────────────────────────────────────────────

/**
 * Renderiza el dashboard con estadísticas y proyectos recientes
 * @param {HTMLElement} contenedor - Elemento donde renderizar
 */
function renderizarDashboard(contenedor) {
  const proyectos = obtenerProyectos();
  const recientes = [...proyectos].sort((a, b) => new Date(b.actualizadoEn) - new Date(a.actualizadoEn)).slice(0, 6);

  const stats = calcularEstadisticas(proyectos);

  contenedor.innerHTML = `
    <div class="vista-header">
      <h2 class="vista-titulo">📊 Dashboard</h2>
      <button class="btn btn--primary" onclick="abrirFormularioNuevo()">
        ➕ Nuevo Proyecto
      </button>
    </div>

    <!-- Tarjetas de estadísticas -->
    <div class="stats-grid">
      ${Object.entries(FASES_CONFIG).map(([fase, cfg]) => `
        <div class="stat-card" onclick="navegarA('proyectos'); filtrarPorFase('${fase}')"
             style="border-top-color:${cfg.color}">
          <div class="stat-card__emoji">${cfg.emoji}</div>
          <div class="stat-card__numero">${stats[fase] || 0}</div>
          <div class="stat-card__label">${cfg.label}</div>
        </div>
      `).join('')}
      <div class="stat-card stat-card--total">
        <div class="stat-card__emoji">📁</div>
        <div class="stat-card__numero">${proyectos.length}</div>
        <div class="stat-card__label">Total proyectos</div>
      </div>
    </div>

    <!-- Proyectos recientes -->
    <section class="seccion-recientes">
      <h3 class="seccion-titulo">🕐 Actividad reciente</h3>
      ${recientes.length === 0
        ? `<div class="estado-vacio">
             <p>🎥 No hay proyectos todavía.</p>
             <button class="btn btn--primary" onclick="abrirFormularioNuevo()">Crear el primero</button>
           </div>`
        : `<div class="proyectos-grid">${recientes.map(renderizarTarjeta).join('')}</div>`
      }
    </section>
  `;
}

// ─────────────────────────────────────────────
// VISTA: LISTA DE PROYECTOS
// ─────────────────────────────────────────────

/**
 * Renderiza la lista completa de proyectos con filtros
 * @param {HTMLElement} contenedor - Elemento donde renderizar
 */
function renderizarListaProyectos(contenedor) {
  const todos = obtenerProyectos();
  const filtrados = filtrarProyectos(todos);

  contenedor.innerHTML = `
    <div class="vista-header">
      <h2 class="vista-titulo">📁 Todos los Proyectos</h2>
      <button class="btn btn--primary" onclick="abrirFormularioNuevo()">
        ➕ Nuevo Proyecto
      </button>
    </div>

    <!-- Filtros -->
    <div class="filtros">
      <input
        type="search"
        id="filtro-busqueda"
        class="filtros__busqueda"
        placeholder="🔍 Buscar por título, cliente o localización..."
        value="${Estado.busqueda}"
        oninput="onBusqueda(this.value)"
      />
      <div class="filtros__grupo">
        <label class="filtros__label">Fase:</label>
        <select id="filtro-fase" class="filtros__select" onchange="filtrarPorFase(this.value)">
          <option value="todas" ${Estado.filtroFase === 'todas' ? 'selected' : ''}>Todas las fases</option>
          ${Object.entries(FASES_CONFIG).map(([k, v]) =>
            `<option value="${k}" ${Estado.filtroFase === k ? 'selected' : ''}>${v.emoji} ${v.label}</option>`
          ).join('')}
        </select>
      </div>
      <div class="filtros__grupo">
        <label class="filtros__label">Tipo:</label>
        <select id="filtro-tipo" class="filtros__select" onchange="filtrarPorTipo(this.value)">
          <option value="todos" ${Estado.filtroTipo === 'todos' ? 'selected' : ''}>Todos los tipos</option>
          ${Object.entries(TIPOS_CONFIG).map(([k, v]) =>
            `<option value="${k}" ${Estado.filtroTipo === k ? 'selected' : ''}>${v.icono} ${v.label}</option>`
          ).join('')}
        </select>
      </div>
    </div>

    <p class="contador-resultados">${filtrados.length} proyecto${filtrados.length !== 1 ? 's' : ''} encontrado${filtrados.length !== 1 ? 's' : ''}</p>

    ${filtrados.length === 0
      ? `<div class="estado-vacio">
           <p>🔍 No hay proyectos que coincidan con los filtros.</p>
           <button class="btn btn--ghost" onclick="limpiarFiltros()">Limpiar filtros</button>
         </div>`
      : `<div class="proyectos-grid">${filtrados.map(renderizarTarjeta).join('')}</div>`
    }
  `;
}

// ─────────────────────────────────────────────
// VISTA: NOTIFICACIONES
// ─────────────────────────────────────────────

/**
 * Renderiza el historial de notificaciones
 * @param {HTMLElement} contenedor - Elemento donde renderizar
 */
function renderizarNotificaciones(contenedor) {
  const notificaciones = obtenerNotificaciones();
  marcarNotificacionesLeidas();
  actualizarBadgeNotificaciones();

  contenedor.innerHTML = `
    <div class="vista-header">
      <h2 class="vista-titulo">🔔 Notificaciones</h2>
      <span class="subtitulo-info">${notificaciones.length} notificacion${notificaciones.length !== 1 ? 'es' : ''} en el historial</span>
    </div>

    ${notificaciones.length === 0
      ? `<div class="estado-vacio">
           <p>🔔 No hay notificaciones todavía.</p>
           <p>Las notificaciones aparecerán aquí cuando cambies fases o el cliente modifique un encargo.</p>
         </div>`
      : `<div class="notif-lista">
           ${notificaciones.map(n => `
             <div class="notif-item notif-item--${n.tipo} ${n.leida ? 'notif-item--leida' : ''}">
               <div class="notif-item__icono">
                 ${n.tipo === 'cambio_fase' ? '🔄' : '⚠️'}
               </div>
               <div class="notif-item__contenido">
                 <p class="notif-item__asunto">${n.asunto}</p>
                 <pre class="notif-item__cuerpo">${n.cuerpo}</pre>
                 <span class="notif-item__fecha">
                   ${new Date(n.timestamp).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                   · ${n.destinatario}
                 </span>
               </div>
             </div>
           `).join('')}
         </div>`
    }
  `;
}

// ─────────────────────────────────────────────
// VISTA: AJUSTES
// ─────────────────────────────────────────────

/**
 * Renderiza el panel de ajustes y configuración de n8n
 * @param {HTMLElement} contenedor - Elemento donde renderizar
 */
function renderizarAjustes(contenedor) {
  const config = obtenerConfig();

  contenedor.innerHTML = `
    <div class="vista-header">
      <h2 class="vista-titulo">⚙️ Ajustes</h2>
    </div>

    <form id="form-ajustes" class="form-ajustes" onsubmit="guardarAjustes(event)">

      <section class="ajustes-seccion">
        <h3>👤 Datos del profesional</h3>
        <div class="form-grupo">
          <label for="aj-nombre">Tu nombre o nombre de la agencia</label>
          <input type="text" id="aj-nombre" class="form-input" value="${config.profesionalNombre}" placeholder="Ej: Estudio Fotográfico García" />
        </div>
        <div class="form-grupo">
          <label for="aj-email">Tu email de notificaciones</label>
          <input type="email" id="aj-email" class="form-input" value="${config.profesionalEmail}" placeholder="tu@email.com" />
        </div>
      </section>

      <section class="ajustes-seccion">
        <h3>🤖 Integración con n8n</h3>
        <p class="ajustes-desc">
          Configura los webhooks de n8n para recibir notificaciones reales por email, SMS o Telegram
          cuando cambien las fases o el cliente modifique un encargo.
          <br><br>
          <strong>¿Cómo obtener la URL?</strong> En n8n, crea un workflow con un nodo <em>Webhook</em>
          y copia la URL que genera. El payload llegará en formato JSON con todos los datos del proyecto.
        </p>
        <div class="form-grupo">
          <label for="aj-webhook-fase">🔄 Webhook para cambios de FASE</label>
          <input type="url" id="aj-webhook-fase" class="form-input" value="${config.webhookFaseUrl}"
            placeholder="http://localhost:5678/webhook/cambio-fase" />
          <small>Se dispara cada vez que avanzas la fase de un proyecto.</small>
        </div>
        <div class="form-grupo">
          <label for="aj-webhook-cliente">👤 Webhook para cambios del CLIENTE</label>
          <input type="url" id="aj-webhook-cliente" class="form-input" value="${config.webhookClienteUrl}"
            placeholder="http://localhost:5678/webhook/cambio-cliente" />
          <small>Se dispara cuando el cliente modifica fecha, hora o localización.</small>
        </div>
        <button type="button" class="btn btn--ghost" onclick="probarWebhook()">
          🧪 Probar conexión n8n
        </button>
      </section>

      <section class="ajustes-seccion">
        <h3>🔗 URL base de la app</h3>
        <div class="form-grupo">
          <label for="aj-app-url">URL donde está alojada la app</label>
          <input type="url" id="aj-app-url" class="form-input" value="${config.appUrl}"
            placeholder="https://tudominio.com/mediaflow/" />
          <small>Se usa para generar los enlaces del cliente. Si usas GitHub Pages, pon aquí tu URL.</small>
        </div>
      </section>

      <section class="ajustes-seccion ajustes-seccion--peligro">
        <h3>⚠️ Zona de peligro</h3>
        <button type="button" class="btn btn--danger" onclick="exportarDatos()">📤 Exportar todos los datos (JSON)</button>
        <button type="button" class="btn btn--danger" onclick="limpiarTodosDatos()">🗑️ Borrar todos los datos</button>
      </section>

      <div class="ajustes-footer">
        <button type="submit" class="btn btn--primary btn--lg">💾 Guardar ajustes</button>
      </div>
    </form>
  `;
}

// ─────────────────────────────────────────────
// ESTADÍSTICAS
// ─────────────────────────────────────────────

/**
 * Calcula el conteo de proyectos por fase
 * @param {Array} proyectos - Lista de proyectos
 * @returns {Object} Mapa de fase → número de proyectos
 */
function calcularEstadisticas(proyectos) {
  return proyectos.reduce((acc, p) => {
    acc[p.fase] = (acc[p.fase] || 0) + 1;
    return acc;
  }, {});
}

/**
 * Actualiza los contadores de estadísticas en la UI
 */
function actualizarEstadisticas() {
  const proyectos = obtenerProyectos();
  const stats = calcularEstadisticas(proyectos);

  // Si estamos en el dashboard, re-renderizar
  if (Estado.vistaActual === 'dashboard') {
    renderizarVista();
  }
}

// ─────────────────────────────────────────────
// FILTROS
// ─────────────────────────────────────────────

/**
 * Filtra la lista de proyectos según el estado actual de filtros
 * @param {Array} proyectos - Lista completa de proyectos
 * @returns {Array} Lista filtrada
 */
function filtrarProyectos(proyectos) {
  return proyectos.filter(p => {
    const porFase = Estado.filtroFase === 'todas' || p.fase === Estado.filtroFase;
    const porTipo = Estado.filtroTipo === 'todos' || p.tipo === Estado.filtroTipo;
    const busq = Estado.busqueda.toLowerCase();
    const porBusqueda = !busq
      || p.titulo.toLowerCase().includes(busq)
      || p.clienteNombre.toLowerCase().includes(busq)
      || (p.localizacion || '').toLowerCase().includes(busq)
      || (p.descripcion || '').toLowerCase().includes(busq);
    return porFase && porTipo && porBusqueda;
  });
}

/** @param {string} fase - Fase a filtrar */
function filtrarPorFase(fase) {
  Estado.filtroFase = fase;
  if (Estado.vistaActual !== 'proyectos') navegarA('proyectos');
  else renderizarVista();
}

/** @param {string} tipo - Tipo a filtrar */
function filtrarPorTipo(tipo) {
  Estado.filtroTipo = tipo;
  renderizarVista();
}

/** @param {string} valor - Texto de búsqueda */
function onBusqueda(valor) {
  Estado.busqueda = valor;
  renderizarVista();
}

/** Limpia todos los filtros activos */
function limpiarFiltros() {
  Estado.filtroFase = 'todas';
  Estado.filtroTipo = 'todos';
  Estado.busqueda = '';
  renderizarVista();
}

// ─────────────────────────────────────────────
// MODALES
// ─────────────────────────────────────────────

/**
 * Abre un modal por su ID
 * @param {string} id - ID del elemento modal
 */
function abrirModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.add('modal--visible');
  document.body.classList.add('body--modal-abierto');
}

/**
 * Cierra un modal por su ID
 * @param {string} id - ID del elemento modal
 */
function cerrarModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove('modal--visible');
  document.body.classList.remove('body--modal-abierto');
}

// ─────────────────────────────────────────────
// AJUSTES
// ─────────────────────────────────────────────

/**
 * Guarda la configuración del formulario de ajustes
 * @param {Event} evento - Evento submit
 */
function guardarAjustes(evento) {
  evento.preventDefault();
  guardarConfig({
    profesionalNombre: document.getElementById('aj-nombre').value.trim(),
    profesionalEmail: document.getElementById('aj-email').value.trim(),
    webhookFaseUrl: document.getElementById('aj-webhook-fase').value.trim(),
    webhookClienteUrl: document.getElementById('aj-webhook-cliente').value.trim(),
    appUrl: document.getElementById('aj-app-url').value.trim(),
  });
  mostrarToast('Ajustes guardados correctamente ✓', 'success');
}

/**
 * Prueba la conexión con el webhook de n8n configurado
 */
async function probarWebhook() {
  const url = document.getElementById('aj-webhook-fase').value.trim();
  if (!url) { mostrarToast('Introduce una URL de webhook primero.', 'warning'); return; }

  mostrarToast('Enviando prueba a n8n...', 'info', 2000);
  const ok = await enviarWebhookN8n(url, {
    tipo: 'test',
    mensaje: 'Prueba de conexión desde MediaFlow ✓',
    timestamp: new Date().toISOString(),
  });
  mostrarToast(ok ? '✅ Conexión con n8n exitosa.' : '❌ No se pudo conectar con n8n. ¿Está corriendo Docker?', ok ? 'success' : 'error', 4000);
}

/**
 * Exporta todos los datos a un archivo JSON descargable
 */
function exportarDatos() {
  const datos = {
    proyectos: obtenerProyectos(),
    notificaciones: obtenerNotificaciones(),
    config: obtenerConfig(),
    exportadoEn: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mediaflow-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  mostrarToast('Datos exportados correctamente.', 'success');
}

/**
 * Borra todos los datos de la app tras confirmación
 */
function limpiarTodosDatos() {
  if (!confirm('¿Seguro que quieres borrar TODOS los proyectos y notificaciones? Esta acción no se puede deshacer.')) return;
  localStorage.clear();
  mostrarToast('Todos los datos han sido eliminados.', 'warning');
  renderizarVista();
  actualizarEstadisticas();
  actualizarBadgeNotificaciones();
}

// ─────────────────────────────────────────────
// CONFIGURACIÓN DE EVENTOS
// ─────────────────────────────────────────────

/**
 * Configura todos los listeners de eventos globales
 */
function configurarEventos() {
  // Cerrar modales al hacer clic en el backdrop
  document.querySelectorAll('.modal__backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', () => {
      document.querySelectorAll('.modal--visible').forEach(m => {
        cerrarModal(m.id);
      });
    });
  });

  // Navegación del sidebar
  document.querySelectorAll('.nav__item').forEach(item => {
    item.addEventListener('click', () => navegarA(item.dataset.vista));
  });

  // Toggle del sidebar en móvil
  const toggleBtn = document.getElementById('btn-toggle-sidebar');
  const sidebar = document.getElementById('sidebar');
  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', () => sidebar.classList.toggle('sidebar--visible'));
  }
}

/**
 * Configura el formulario de creación/edición de proyectos
 */
function configurarFormularios() {
  const form = document.getElementById('form-proyecto');
  if (form) form.addEventListener('submit', guardarFormularioProyecto);
}
