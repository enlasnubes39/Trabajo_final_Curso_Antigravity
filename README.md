# 🎥 MediaFlow — Gestor Inteligente de Proyectos Audiovisuales

MediaFlow es una herramienta web ligera, moderna y premium diseñada para fotógrafos, videógrafos y profesionales de medios autónomos o agencias que necesitan coordinar coberturas de prensa, eventos y reportajes.

Esta aplicación ha sido desarrollada como **Proyecto Final del curso de Google Antigravity** mediante técnicas de Vibe Coding guiadas por Inteligencia Artificial.

---

## 🚀 Características principales

- **Dashboard Unificado**: Control en tiempo real de todos los proyectos activos divididos en 5 fases de trabajo.
- **Pipeline Visual**: Pipeline dinámico por proyecto (`Solicitado` ➔ `En Realización` ➔ `Realizado` ➔ `En Edición` ➔ `Editado`).
- **Enlace de Cliente Personalizado**: Cada proyecto genera un token único y un enlace público (`client.html?token=...`). El cliente puede ver el estado de su encargo en vivo y solicitar modificaciones de fecha, hora o localización.
- **Historial de Cambios**: Registro detallado dentro del panel de control de todas las solicitudes de modificación hechas por el cliente.
- **Notificaciones Locales (Toasts)**: Respuestas visuales in-app inmediatas para todas las acciones clave.
- **Integración con n8n**: Configuración nativa de Webhooks para conectar con workflows de n8n alojados localmente (Docker) y enviar alertas por email, SMS o mensajería real.
- **Capa de Persistencia Local**: Almacenamiento directo en `localStorage` (sin necesidad de configurar bases de datos externas para la demo).
- **Exportación de Datos**: Permite descargar un archivo `.json` de seguridad con toda la información.

---

## 📦 Estructura del Proyecto

```text
curso-antigravity-2/
├── index.html                  # Panel de control principal del profesional
├── client.html                 # Portal interactivo para el cliente
├── prompt_inicial.md           # El prompt inicial que originó la aplicación
├── README.md                   # Esta documentación
├── css/
│   └── style.css               # Hoja de estilos con diseño oscuro premium y responsive
├── js/
│   ├── app.js                  # Orquestador del frontend (modales, navegación, filtros)
│   ├── storage.js              # Capa de almacenamiento y persistencia (localStorage)
│   ├── projects.js             # Lógica de renderizado y avance de fases
│   ├── notifications.js        # Gestor de Toasts e integración con webhooks n8n
│   └── client.js               # Lógica específica del portal público del cliente
└── memoria/
    └── memoria_final.html      # Memoria del proyecto final estructurada en 9 secciones (HTML/PDF)
```

---

## 🛠️ Instalación y Uso

1. **Abrir la aplicación**:
   No requiere servidores de producción. Simplemente haz doble clic en `index.html` para abrir el panel de administración en tu navegador web.
   
2. **Uso del portal del cliente**:
   - Crea un nuevo proyecto.
   - En la tarjeta del proyecto, pulsa el botón **🔗 Enlace cliente** (se copiará automáticamente en tu portapapeles).
   - Abre ese enlace en una pestaña nueva o en una ventana de incógnito para simular la experiencia del cliente.
   - Modifica los datos desde el portal del cliente y observa cómo se actualiza en el panel principal con un mensaje de alerta.

3. **Conexión con n8n**:
   - Asegúrate de tener **Docker** y **n8n** corriendo en tu máquina.
   - Ve a la pestaña **Ajustes** ⚙️ en el menú lateral.
   - Introduce la URL del Webhook generado por tu nodo Webhook en n8n.
   - Pulsa **🧪 Probar conexión n8n** para validar que el tráfico fluye correctamente.

---

## 🎓 Memoria del Proyecto Final

La memoria ejecutiva requerida para la entrega se encuentra en:
👉 [memoria_final.html](file:///C:/Users/TRABAJO/Desktop/Proyecto%201%20Antigravity/curso-antigravity-2/memoria/memoria_final.html)

Contiene las 9 secciones oficiales detalladas, con un diseño oscuro premium optimizado para su lectura en pantalla o para exportar directamente a formato **PDF** (usando la función *Imprimir* del propio navegador).