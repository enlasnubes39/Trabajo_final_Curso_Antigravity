/**
 * @fileoverview Módulo de gestión de almacenamiento local (localStorage)
 * @description Capa de datos para MediaFlow. Gestiona la persistencia de proyectos,
 * notificaciones, configuración y generación de tokens únicos para clientes.
 * @module storage
 */

/** Claves utilizadas en localStorage */
const KEYS = {
  PROYECTOS: 'mediaflow_proyectos',
  NOTIFICACIONES: 'mediaflow_notificaciones',
  CONFIG: 'mediaflow_config',
};

/**
 * Genera un identificador único (UUID v4 simplificado)
 * @returns {string} UUID generado aleatoriamente
 */
function generarId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Genera un token alfanumérico seguro para el enlace del cliente
 * @returns {string} Token de 32 caracteres
 */
function generarToken() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

// ─────────────────────────────────────────────
// PROYECTOS
// ─────────────────────────────────────────────

/**
 * Obtiene todos los proyectos almacenados
 * @returns {Array<Object>} Lista de proyectos
 */
function obtenerProyectos() {
  const datos = localStorage.getItem(KEYS.PROYECTOS);
  return datos ? JSON.parse(datos) : [];
}

/**
 * Guarda la lista completa de proyectos en localStorage
 * @param {Array<Object>} proyectos - Array de proyectos a persistir
 */
function guardarProyectos(proyectos) {
  localStorage.setItem(KEYS.PROYECTOS, JSON.stringify(proyectos));
}

/**
 * Obtiene un proyecto por su ID
 * @param {string} id - Identificador único del proyecto
 * @returns {Object|null} El proyecto encontrado o null
 */
function obtenerProyectoPorId(id) {
  return obtenerProyectos().find((p) => p.id === id) || null;
}

/**
 * Obtiene un proyecto por el token del cliente
 * @param {string} token - Token único del cliente
 * @returns {Object|null} El proyecto encontrado o null
 */
function obtenerProyectoPorToken(token) {
  return obtenerProyectos().find((p) => p.tokenCliente === token) || null;
}

/**
 * Crea un nuevo proyecto con valores por defecto
 * @param {Object} datos - Datos iniciales del proyecto
 * @returns {Object} El proyecto creado y persistido
 */
function crearProyecto(datos) {
  const proyectos = obtenerProyectos();
  const ahora = new Date().toISOString();

  const nuevo = {
    id: generarId(),
    titulo: datos.titulo || 'Nuevo proyecto',
    clienteNombre: datos.clienteNombre || '',
    clienteEmail: datos.clienteEmail || '',
    clienteTelefono: datos.clienteTelefono || '',
    tipo: datos.tipo || 'evento',
    descripcion: datos.descripcion || '',
    fecha: datos.fecha || '',
    hora: datos.hora || '',
    localizacion: datos.localizacion || '',
    fase: 'solicitado',
    tokenCliente: generarToken(),
    notas: datos.notas || '',
    historial: [
      {
        fase: 'solicitado',
        timestamp: ahora,
        nota: 'Proyecto creado',
      },
    ],
    cambiosCliente: [],
    creadoEn: ahora,
    actualizadoEn: ahora,
  };

  proyectos.push(nuevo);
  guardarProyectos(proyectos);
  return nuevo;
}

/**
 * Actualiza los datos de un proyecto existente (sin cambiar la fase)
 * @param {string} id - ID del proyecto a actualizar
 * @param {Object} cambios - Campos a actualizar
 * @returns {Object|null} El proyecto actualizado o null si no existe
 */
function actualizarProyecto(id, cambios) {
  const proyectos = obtenerProyectos();
  const idx = proyectos.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  proyectos[idx] = {
    ...proyectos[idx],
    ...cambios,
    actualizadoEn: new Date().toISOString(),
  };

  guardarProyectos(proyectos);
  return proyectos[idx];
}

/**
 * Avanza la fase de un proyecto al siguiente estado
 * @param {string} id - ID del proyecto
 * @param {string} nota - Nota opcional sobre el cambio de fase
 * @returns {Object|null} El proyecto actualizado o null
 */
function avanzarFase(id, nota = '') {
  const FASES = ['solicitado', 'en_realizacion', 'realizado', 'en_edicion', 'editado'];
  const proyectos = obtenerProyectos();
  const idx = proyectos.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const proyecto = proyectos[idx];
  const idxFaseActual = FASES.indexOf(proyecto.fase);
  if (idxFaseActual === FASES.length - 1) return proyecto; // Ya en la última fase

  const nuevaFase = FASES[idxFaseActual + 1];
  const ahora = new Date().toISOString();

  proyectos[idx] = {
    ...proyecto,
    fase: nuevaFase,
    historial: [
      ...proyecto.historial,
      { fase: nuevaFase, timestamp: ahora, nota },
    ],
    actualizadoEn: ahora,
  };

  guardarProyectos(proyectos);
  return proyectos[idx];
}

/**
 * Registra un cambio realizado por el cliente (fecha, hora o localización)
 * @param {string} token - Token del cliente
 * @param {Object} cambios - Objeto con los campos modificados {campo, anterior, nuevo}
 * @returns {Object|null} El proyecto actualizado o null
 */
function registrarCambioCliente(token, cambios) {
  const proyectos = obtenerProyectos();
  const idx = proyectos.findIndex((p) => p.tokenCliente === token);
  if (idx === -1) return null;

  const ahora = new Date().toISOString();
  const proyecto = proyectos[idx];

  // Aplica los cambios al proyecto
  const camposPermitidos = ['fecha', 'hora', 'localizacion'];
  const actualizacion = {};
  const registros = [];

  camposPermitidos.forEach((campo) => {
    if (cambios[campo] !== undefined && cambios[campo] !== proyecto[campo]) {
      registros.push({
        campo,
        anterior: proyecto[campo],
        nuevo: cambios[campo],
        timestamp: ahora,
      });
      actualizacion[campo] = cambios[campo];
    }
  });

  if (registros.length === 0) return proyecto; // Sin cambios reales

  proyectos[idx] = {
    ...proyecto,
    ...actualizacion,
    cambiosCliente: [...proyecto.cambiosCliente, ...registros],
    actualizadoEn: ahora,
  };

  guardarProyectos(proyectos);
  return proyectos[idx];
}

/**
 * Elimina un proyecto por su ID
 * @param {string} id - ID del proyecto a eliminar
 * @returns {boolean} true si se eliminó, false si no existía
 */
function eliminarProyecto(id) {
  const proyectos = obtenerProyectos();
  const idx = proyectos.findIndex((p) => p.id === id);
  if (idx === -1) return false;
  proyectos.splice(idx, 1);
  guardarProyectos(proyectos);
  return true;
}

// ─────────────────────────────────────────────
// NOTIFICACIONES
// ─────────────────────────────────────────────

/**
 * Obtiene todas las notificaciones almacenadas
 * @returns {Array<Object>} Lista de notificaciones
 */
function obtenerNotificaciones() {
  const datos = localStorage.getItem(KEYS.NOTIFICACIONES);
  return datos ? JSON.parse(datos) : [];
}

/**
 * Guarda una nueva notificación en el historial
 * @param {Object} notif - Objeto de notificación {tipo, mensaje, proyectoId, timestamp}
 */
function guardarNotificacion(notif) {
  const notificaciones = obtenerNotificaciones();
  notificaciones.unshift({ ...notif, id: generarId(), timestamp: new Date().toISOString() });
  // Mantener máximo 100 notificaciones
  if (notificaciones.length > 100) notificaciones.pop();
  localStorage.setItem(KEYS.NOTIFICACIONES, JSON.stringify(notificaciones));
}

/**
 * Marca todas las notificaciones como leídas
 */
function marcarNotificacionesLeidas() {
  const notificaciones = obtenerNotificaciones().map((n) => ({ ...n, leida: true }));
  localStorage.setItem(KEYS.NOTIFICACIONES, JSON.stringify(notificaciones));
}

// ─────────────────────────────────────────────
// CONFIGURACIÓN
// ─────────────────────────────────────────────

/** Configuración por defecto */
const CONFIG_DEFAULT = {
  profesionalNombre: '',
  profesionalEmail: '',
  webhookFaseUrl: '',
  webhookClienteUrl: '',
  appUrl: window.location.origin + window.location.pathname.replace('index.html', ''),
};

/**
 * Obtiene la configuración actual
 * @returns {Object} Configuración de la app
 */
function obtenerConfig() {
  const datos = localStorage.getItem(KEYS.CONFIG);
  return datos ? { ...CONFIG_DEFAULT, ...JSON.parse(datos) } : { ...CONFIG_DEFAULT };
}

/**
 * Guarda la configuración de la app
 * @param {Object} config - Objeto de configuración a persistir
 */
function guardarConfig(config) {
  localStorage.setItem(KEYS.CONFIG, JSON.stringify(config));
}

// ─────────────────────────────────────────────
// DATOS DE EJEMPLO (para demo inicial)
// ─────────────────────────────────────────────

/**
 * Carga proyectos de ejemplo si la app está vacía (primera vez)
 */
function cargarDatosDemo() {
  if (obtenerProyectos().length > 0) return;

  const ejemplos = [
    {
      titulo: 'Rueda de prensa Ayuntamiento',
      clienteNombre: 'Ayuntamiento de Madrid',
      clienteEmail: 'prensa@ayuntamiento.es',
      clienteTelefono: '+34 910 000 001',
      tipo: 'rueda_prensa',
      descripcion: 'Rueda de prensa del alcalde sobre el nuevo plan de movilidad urbana. Necesitan 3 cámaras y fotografía.',
      fecha: '2026-06-10',
      hora: '11:00',
      localizacion: 'Sala de Prensa, Casa de la Villa, Madrid',
      notas: 'Entregar material en 24h. Formato MP4 y JPG alta resolución.',
    },
    {
      titulo: 'Evento corporativo TechCorp',
      clienteNombre: 'TechCorp España S.L.',
      clienteEmail: 'eventos@techcorp.es',
      clienteTelefono: '+34 912 000 002',
      tipo: 'evento',
      descripcion: 'Presentación de nuevo producto. Necesitan vídeo resumen de 2 min y galería fotográfica.',
      fecha: '2026-06-15',
      hora: '17:00',
      localizacion: 'Hotel Pullman, Sala Cristal, Madrid',
      notas: 'Logo del cliente en los créditos. Entregar en 48h.',
    },
    {
      titulo: 'Cobertura noticia inauguración',
      clienteNombre: 'Agencia EFE',
      clienteEmail: 'asignaciones@efe.com',
      clienteTelefono: '+34 913 000 003',
      tipo: 'noticia',
      descripcion: 'Inauguración del nuevo centro cultural del distrito de Salamanca. Pieza de 90 segundos para televisión.',
      fecha: '2026-06-08',
      hora: '12:00',
      localizacion: 'C/ Alcalá 200, Madrid',
      notas: 'Formato broadcast. Entrega urgente antes de las 18:00.',
    },
  ];

  ejemplos.forEach((e, i) => {
    const p = crearProyecto(e);
    // Avanzar fases para demo variada
    if (i === 1) avanzarFase(p.id, 'Grabación en curso');
    if (i === 2) {
      avanzarFase(p.id, 'Grabación completada');
      avanzarFase(p.id, 'Material entregado para edición');
    }
  });
}
