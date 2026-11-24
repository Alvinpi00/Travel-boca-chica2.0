export interface SpecSection {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  content: string; // Markdown or rich text
  metadata?: any;
}

export const TECHNICAL_SPECS: SpecSection[] = [
  {
    id: 'resumen',
    title: '1. Resumen del Sistema',
    subtitle: 'Problema, audiencias y solución a la restricción obligatoria',
    icon: 'FileText',
    content: `
### **El Problema a Resolver**
El negocio turístico de **Travel Boca Chica** opera actualmente de manera informal y descentralizada. Las reservas de tours marítimos se gestionan mediante mensajes de WhatsApp o llamadas directas, anotándose a mano en libretas físicas o en hojas de cálculo compartidas de manera precaria. Esta falta de control acarrea serios problemas operativos:
1. **Duplicidad de reservas:** Falta de visibilidad en tiempo real de la disponibilidad de lanchas (recursos logísticos limitados) y guías, provocando sobreventa ("overbooking") de botes y horas de zarpe concurrentes.
2. **Información incompleta:** Pérdida de datos cruciales (nombres de turistas, cantidad exacta de pasajeros adultos/niños, abonos, restricciones o requerimientos especiales).
3. **Validación ineficiente de pagos:** Demoras en la confirmación debido al tiempo que requiere verificar las transferencias bancarias de abono (ACH o Yappy) antes de confirmar el cupo.
4. **Desconexión operativa:** Inseguridad del personal de campo ante cambios de último momento y problemas de conectividad en el muelle de Boca Chica.
5. **Falta de Inteligencia de Negocio:** Incapacidad de ver el rendimiento de ventas, demanda estacional, ocupación, ingresos y días con mayor flujo turístico.

### **Audiencia Meta del Sistema**
* **Operador de Reservas (Carlos Méndez):** Requiere un sistema intuitivo y rápido para ingresar reservas telefónicas/WhatsApp, registrar clientes en frío y verificar la disponibilidad de lanchas y guías de inmediato para responder velozmente al cliente.
* **Administrador o Gerente de Negocio:** Responsable de validar abonos, autorizar el zarpe, asignar botes/guías y analizar reportes financieros y logísticos.
* **Cliente / Turista (Invitado):** Busca visualizar de forma transparente la oferta de tours, cotizar automáticamente, ingresar su reserva de manera ágil sin trabas administrativas y subir su comprobante de pago recibiendo un código único de seguimiento.

### **Cumplimiento de la Restricción Obligatoria de Registro de Clientes**
Para cumplir de forma estricta con la restricción de que **los clientes NO pueden registrarse libremente con usuario y contraseña**, el sistema se diseñó bajo un esquema híbrido de **"Acceso Seguro sin Registro"**:
* **El Flujo del Cliente es 100% como Invitado (Guest Flow):** El turista ingresa al catálogo público, cotiza, selecciona su fecha y envía sus datos de contacto de manera directa (Nombre, Teléfono, Correo). El sistema genera un **Código Único de Reserva (e.g., TBC-8501)** que sirve como token de acceso directo.
* **Consulta de Estado Simplificada:** El cliente puede revisar su reserva en cualquier momento ingresando únicamente su **Código de Reserva y su Número de Teléfono** en un formulario de consulta rápida en la web pública, o bien a través de un enlace directo personalizado auto-expirable enviado por WhatsApp o correo: \\\`https://app.travelbocachica.com/reserva/TBC-8501?token=xyz\\\`.
* **Registro Centralizado por el Backoffice:** Los datos del cliente se guardan en un catálogo unificado administrado únicamente por los operadores y administradores. Si un cliente repite tour, el operador lo asocia por su número telefónico histórico sin requerir que el usuario pase por un proceso de registro o inicio de sesión tradicional.
`
  },
  {
    id: 'actores',
    title: '2. Actores y Permisos',
    subtitle: 'Matriz de control de acceso basada en roles (RBAC)',
    icon: 'Users',
    content: `
### **Matriz de Control de Acceso (RBAC)**

A continuación se detalla el alcance operativo de cada rol dentro del sistema centralizado:

| Módulo / Funcionalidad | Cliente / Turista (Invitado) | Operador de Reservas | Administrador / Gerente |
| :--- | :---: | :---: | :---: |
| **Visualizar catálogo de tours** | **SÍ** (Público) | **SÍ** | **SÍ** |
| **Cotizar costo de tours automáticamente** | **SÍ** | **SÍ** | **SÍ** |
| **Crear reserva en línea (invitado)** | **SÍ** | **SÍ** | **SÍ** |
| **Consultar estado de reserva con código** | **SÍ** | **SÍ** | **SÍ** |
| **Subir comprobantes de pago** | **SÍ** | **SÍ** | **SÍ** |
| **Crear y editar clientes en catálogo** | **NO** | **SÍ** | **SÍ** |
| **Asignar lanchas y guías (logística)** | **NO** | **SÍ** (Borrador) | **SÍ** (Autoridad total) |
| **Validar y aprobar reservas (cambio a Confirmada)** | **NO** | **NO** | **SÍ** |
| **Rechazar / Cancelar reservas** | **NO** | **NO** | **SÍ** |
| **Modificar precios y cupos de tours** | **NO** | **NO** | **SÍ** |
| **Visualizar dashboard de reportes de ventas/ocupación** | **NO** | **NO** | **SÍ** |
| **Gestionar base de datos de usuarios (empleados)** | **NO** | **NO** | **SÍ** |

### **Restricciones Clave de los Roles:**
* **El Cliente:** No tiene credenciales de acceso al sistema interno (Backoffice). Solo interactúa con el portal público usando su código único temporal para verificar el estatus y subir recibos de abono.
* **El Operador:** Tiene control operativo diario para registrar reservas manuales y dar de alta clientes recibidos por WhatsApp/teléfono, pero **no puede validar financieramente una reserva** (aprobar abonos) ni modificar los precios base de los paquetes turísticos o acceder a los gráficos de ingresos globales.
* **El Administrador:** Tiene autoridad total sobre la logística, finanzas, reportes estadísticos avanzados y administración de usuarios del sistema.
`
  },
  {
    id: 'flujos',
    title: '3. Flujos Principales del Sistema',
    subtitle: 'Descripción paso a paso de los procesos del negocio',
    icon: 'GitFork',
    content: `
### **1. Inicio de Sesión de Operador/Administrador (Backoffice)**
1. El empleado ingresa a la URL administrativa.
2. Proporciona su correo institucional y contraseña.
3. El sistema valida las credenciales y el estado activo del usuario.
4. Redirecciona al Dashboard según el rol asignado (Operador o Administrador).

### **2. Consulta de Tours Disponibles**
1. El usuario (cliente en la web o operador en el backoffice) selecciona un tour del catálogo.
2. Elige una fecha del calendario.
3. El sistema consulta la disponibilidad de cupos basándose en las reservas ya existentes para esa fecha y la capacidad máxima declarada del tour.
4. El sistema muestra los cupos restantes y las horas de salida disponibles, o bien deshabilita la fecha si está agotada.

### **3. Reserva hecha por Cliente sin Registro Directo**
1. El turista navega por la web pública de **Travel Boca Chica**.
2. Selecciona un tour, fecha, cantidad de adultos y niños.
3. El sistema muestra la cotización automática en tiempo real.
4. El turista completa sus datos de contacto básicos (Nombre, Teléfono, Correo) sin crear contraseña.
5. El sistema procesa la reserva en estado \\\`pendiente_pago\\\`, reserva los cupos de manera temporal (por un máximo de 2 horas) y genera un **Código de Reserva Único (e.g., TBC-8502)**.
6. El sistema presenta las opciones de pago (ACH / Yappy) con sus respectivas instrucciones.
7. El cliente guarda su código de reserva.

### **4. Registro / Creación de Cliente por Operador/Administrador (Backoffice)**
1. El operador recibe una llamada o mensaje de WhatsApp.
2. Ingresa al módulo **Clientes** en el Backoffice.
3. El operador busca el número de teléfono del cliente para verificar si ya existe.
4. Si existe, selecciona el perfil para crear la reserva.
5. Si no existe, hace clic en "Registrar Cliente" e ingresa: Nombre completo, Teléfono principal, Correo (opcional) y Notas especiales (e.g., "Silla de ruedas", "Preferencia lancha con techo").
6. Guarda el registro en la base de datos centralizada.

### **5. Carga de Comprobante de Pago**
1. El cliente (o el operador con los datos enviados por WhatsApp) ingresa a la pantalla de "Consulta de Reserva".
2. Proporciona el código de reserva (e.g., TBC-8502) y número de teléfono.
3. El sistema despliega la información de la reserva, costo total y saldo pendiente.
4. El usuario arrastra o selecciona el archivo del comprobante (imagen JPG/PNG o PDF de la transferencia bancaria).
5. Hace clic en "Enviar Comprobante".
6. El estado de la reserva se actualiza automáticamente a \\\`pendiente_validacion\\\` y se notifica al administrador en su panel.

### **6. Validación de Reserva por el Administrador**
1. El Administrador inicia sesión y visualiza en su dashboard las reservas en estado \\\`pendiente_validacion\\\`.
2. Selecciona la reserva para abrir el modal de auditoría de pago.
3. El sistema muestra el archivo del comprobante subido por el cliente.
4. El administrador valida contra la banca en línea de la empresa.
5. Verifica la disponibilidad física de botes y guías para ese día y hora para evitar duplicidades.
6. Si es válido: selecciona la lancha y el guía asignados, ingresa el monto abonado validado (que actualiza el saldo pendiente), y hace clic en **"Confirmar Reserva"**.
7. Si el comprobante es falso o erróneo: ingresa la razón de rechazo y cambia a \\\`pendiente_pago\\\` notificando al cliente para reenvío de comprobante.

### **7. Consulta de Estado de Reserva por el Cliente**
1. El cliente ingresa a la web de consultas.
2. Introduce su código de reserva (TBC-8502) y teléfono de contacto.
3. El sistema valida la coincidencia y muestra: Detalle del tour, Fecha/Hora de salida, Estado actual (e.g., "Confirmada", "Pendiente de Validación"), Lancha asignada (si ya está aprobada), Monto abonado y Saldo pendiente a pagar el día del tour.

### **8. Generación de Reportes**
1. El Administrador accede al menú **Reportes**.
2. Filtra por rango de fechas (Día, Semana, Mes, Año).
3. El sistema calcula en tiempo real: Ingresos brutos recaudados, Reservas activas, Clientes atendidos, Porcentaje de ocupación de botes, los Tours más demandados y un histograma de "Días con mayor movimiento" para optimizar la logística del muelle.
`
  },
  {
    id: 'pantallas',
    title: '4. Pantallas del Prototipo',
    subtitle: 'Guía detallada de interfaces, campos, validaciones y estados',
    icon: 'Layout',
    content: `
### **1. Pantalla: Login (Acceso Administrativo)**
* **Objetivo:** Autenticar operadores y administradores de forma segura.
* **Componentes Visuales:** Formulario centrado con logo de Travel Boca Chica, campo de texto "Correo Electrónico", campo "Contraseña" con opción de visibilidad, botón "Iniciar Sesión".
* **Acciones:** Click en "Iniciar Sesión", "Restablecer contraseña" (dispara flujo de correo).
* **Validaciones:** Correo con formato válido (ej. user@domain.com), campos obligatorios no vacíos.
* **Mensajes de Error:** "Credenciales inválidas. Por favor verifique e intente de nuevo", "Su cuenta de usuario se encuentra inactiva."
* **Estados de Carga:** Deshabilitar inputs y mostrar spinner en botón "Iniciando sesión...".

### **2. Pantalla: Dashboard del Operador**
* **Objetivo:** Permitir al operador registrar y monitorear el movimiento del día de manera rápida.
* **Componentes Visuales:** Métricas rápidas (Reservas hoy, Cupos disponibles hoy, Alertas de colisión), Tabla de "Reservas del Día", Botón flotante "Nueva Reserva", Buscador rápido de reservas por código/cliente.
* **Acciones:** Buscar reservas, Filtrar reservas por estado, Click en "Nueva Reserva", Ver detalles de logística diaria.
* **Validaciones/Alertas:** Warning si hay reservas activas sin lancha asignada para la fecha actual.
* **Estados Vacíos:** "No hay reservas registradas para el día de hoy."

### **3. Pantalla: Dashboard del Administrador**
* **Objetivo:** Control estratégico de operaciones, validación de pagos y visualización de salud financiera.
* **Componentes Visuales:** KPls financieros (Ingresos del mes, Reservas por validar, Ocupación de botes), Lista de "Reservas por Validar" prioritarias con miniatura del comprobante de pago, Calendario general de ocupación logística.
* **Acciones:** Aprobar/Rechazar pago, Asignar lanchas/guías, Ver gráficos rápidos de ventas.
* **Estados de Carga:** Esqueleto animado (Skeletons) para los indicadores clave de rendimiento.

### **4. Pantalla: Catálogo de Tours (Público / Operador)**
* **Objetivo:** Mostrar de forma atractiva la oferta turística con detalles claros.
* **Componentes Visuales:** Cuadrícula de tarjetas de tours con foto, duración, precio base por adulto/niño y botón "Reservar Ahora". Buscador de palabras clave.
* **Acciones:** Clic en "Ver Detalles", Clic en "Reservar".

### **5. Pantalla: Formulario de Reserva (Público / Operador)**
* **Objetivo:** Capturar los datos de la reserva y calcular costos de forma transparente.
* **Componentes Visuales:**
  * Selector del Tour (Pre-cargado si viene del catálogo).
  * Selector de Fecha (Calendario interactivo) y Hora de salida.
  * Inputs numéricos: Adultos (Mínimo 1) y Niños (Mínimo 0).
  * Sección "Datos del Cliente Invitado": Nombre completo, Celular (con prefijo +507), Correo Electrónico (opcional).
  * Panel lateral de Cotización Dinámica: Muestra Subtotal Adultos, Subtotal Niños, Descuento aplicable (si aplica), Costo Total Neto, y el Abono Mínimo Requerido (50%).
  * Caja de texto "Notas Especiales o Alergias".
* **Validaciones:**
  * Fecha no puede ser en el pasado.
  * Capacidad máxima del tour no debe sobrepasarse para esa fecha.
  * Celular debe tener formato de teléfono de Panamá (e.g., 6000-0000 o 8 dígitos).
* **Mensajes de Error:** "No hay suficientes cupos disponibles para esta fecha. Cupos restantes: 3.", "El número telefónico es obligatorio para enviar su confirmación de WhatsApp."

### **6. Pantalla: Registrar Cliente desde Backoffice**
* **Objetivo:** Crear perfiles de clientes en la base de datos por parte del operador.
* **Componentes Visuales:** Formulario de captura con campos: Nombre, Teléfono, Correo, Notas médicas o especiales recurrentes, Botón "Guardar Cliente".
* **Validaciones:** Teléfono único en la base de datos.
* **Mensajes de Error:** "Este número de teléfono ya se encuentra registrado a nombre de [Nombre Cliente]."

### **7. Pantalla: Subir Comprobante**
* **Objetivo:** Permitir al cliente o operador subir el archivo que avala el abono financiero.
* **Componentes Visuales:** Dropzone de arrastrar y soltar archivos, botón de selección manual, previsualizador de imagen/pdf cargado, campo informativo "Monto Depositado", botón "Enviar para Validación".
* **Validaciones:** Tamaño máximo de archivo 5MB. Extensiones válidas: PNG, JPG, JPEG, PDF.
* **Mensajes de Error:** "Formato de archivo no válido. Solo se permiten imágenes JPG/PNG o documentos PDF."

### **8. Pantalla: Validación de Reserva (Backoffice Admin)**
* **Objetivo:** Panel modal de aprobación y asignación logística para el administrador.
* **Componentes Visuales:** Lado izquierdo: detalle de la reserva y visualizador en tamaño completo del comprobante de pago. Lado derecho: Selector de Lancha Disponible, Selector de Guía Disponible, Campo "Abono Confirmado", Campo "Saldo Pendiente" (calculado), Botón "Aprobar y Confirmar Reserva", Botón "Rechazar Pago".
* **Acciones:** Aprobar reserva, Rechazar pago, Modificar asignación logística.
* **Validaciones:** No se permite confirmar la reserva sin haber seleccionado una Lancha y un Guía, a menos que el estado sea marcado como "pendiente de asignación" de forma explita.

### **9. Pantalla: Consulta de Estado de Reserva**
* **Objetivo:** Permitir al turista ver su estado en tiempo real de forma autónoma.
* **Componentes Visuales:** Formulario de acceso con inputs "Código de Reserva" (TBC-XXXX) y "Teléfono de Contacto". Panel de resultado que muestra una línea de tiempo del estado (Pendiente Pago -> Pendiente Validación -> Confirmada -> Completada), resumen del tour, desglose de saldo abonado y pendiente, e instrucciones de abordaje en el muelle.

### **10. Pantalla: Reportes (Backoffice Admin)**
* **Objetivo:** Análisis estadístico y de rendimiento empresarial.
* **Componentes Visuales:** Selectores de rango de fecha, tarjetas de totalización, Gráfico de barras de ventas por día, Gráfico de dona de Tours más vendidos, Histograma de días más concurridos, Listado exportable de reservas liquidadas.
`
  },
  {
    id: 'historias',
    title: '5. Historias de Usuario',
    subtitle: 'Requerimientos ágiles con criterios de aceptación claros',
    icon: 'CheckSquare',
    content: `
### **Historias de Usuario del Proyecto**

1. **HU-01: Autenticación de Personal Administrativo**
   * **Como** Operador o Administrador,
   * **Quiero** iniciar sesión con mi correo electrónico y contraseña,
   * **Para** acceder a las herramientas internas de gestión de reservas de Travel Boca Chica según mi rol.
   * **Criterios de Aceptación:**
     * El sistema debe validar que el correo esté registrado y activo.
     * Al iniciar sesión, un Administrador debe ver las métricas financieras globales, mientras que un Operador debe ver solo la agenda del muelle y reservas.
     * Si las credenciales son incorrectas, debe mostrarse un mensaje de error genérico sin revelar qué dato falló.

2. **HU-02: Cotización y Reserva Pública como Invitado**
   * **Como** Cliente/Turista,
   * **Quiero** seleccionar un tour, fecha, ingresar la cantidad de adultos y niños, y mis datos personales,
   * **Para** crear una reserva de forma rápida sin tener que registrarme con usuario y contraseña.
   * **Criterios de Aceptación:**
     * El formulario debe calcular automáticamente el costo total dinámicamente en pantalla al cambiar los números de pasajeros.
     * Al enviar el formulario, el sistema debe validar los cupos restantes y, de haber espacio, registrar la reserva en estado \\\`pendiente_pago\\\`.
     * Se debe generar un código de reserva de formato \\\`TBC-XXXX\\\` e instrucciones claras de pago (Yappy/ACH).

3. **HU-03: Consulta de Estado de Reserva**
   * **Como** Cliente/Turista,
   * **Quiero** ingresar mi código de reserva y mi teléfono en la web,
   * **Para** revisar el estado actual de mi reserva, el saldo pendiente de pago y ver si ya ha sido confirmada por el negocio.
   * **Criterios de Aceptación:**
     * Si el código de reserva y el teléfono coinciden en la base de datos, el sistema muestra el detalle completo de la reserva y la línea de tiempo de su estado.
     * Si no coinciden, debe mostrar un error amigable indicando que verifique sus datos.
     * Si la reserva está en estado \\\`pendiente_pago\\\`, debe mostrar un botón destacado para subir el comprobante de transferencia.

4. **HU-04: Registro Manual de Clientes desde el Backoffice**
   * **Como** Operador de reservas,
   * **Quiero** registrar a un nuevo cliente en el catálogo administrativo del negocio,
   * **Para** poder crearle reservas recibidas por teléfono o WhatsApp sin que el cliente interactúe con la app.
   * **Criterios de Aceptación:**
     * El operador debe ingresar de manera obligatoria Nombre completo y Número de teléfono.
     * El sistema debe impedir el registro si el número telefónico ya existe en la base de datos de clientes, sugiriendo asociar la reserva al perfil existente.
     * Se debe registrar el ID del operador que ingresó el cliente para efectos de auditoría.

5. **HU-05: Creación Manual de Reservas por el Operador**
   * **Como** Operador de reservas,
   * **Quiero** crear una reserva directamente desde el panel administrativo seleccionando un cliente registrado o ingresando uno al vuelo,
   * **Para** agilizar la atención telefónica y de WhatsApp.
   * **Criterios de Aceptación:**
     * El operador puede seleccionar la lancha y el guía de inmediato si conoce la disponibilidad o dejarlo en blanco para asignación posterior.
     * El operador puede marcar el método de pago como "Efectivo" con abono inicial cero.
     * El sistema debe validar que no se exceda la capacidad del bote asignado en la fecha seleccionada.

6. **HU-06: Carga de Comprobante de Abono**
   * **Como** Cliente o como Operador,
   * **Quiero** subir una imagen o PDF del comprobante de transferencia bancaria,
   * **Para** que el administrador pueda validar el pago y asegurar la reserva.
   * **Criterios de Aceptación:**
     * El sistema debe admitir formatos JPG, PNG y PDF con tamaño menor a 5MB.
     * Al subir el archivo, el estado de la reserva debe cambiar automáticamente de \\\`pendiente_pago\\\` a \\\`pendiente_validacion\\\`.
     * El historial de la reserva debe registrar la fecha y hora de la carga del archivo.

7. **HU-07: Validación de Pago por el Administrador**
   * **Como** Administrador,
   * **Quiero** visualizar los detalles del comprobante de pago de una reserva pendiente,
   * **Para** verificar su validez en mi cuenta bancaria y aprobar formalmente la reserva.
   * **Criterios de Aceptación:**
     * El administrador debe ver el comprobante en pantalla completa sin salir del flujo de validación.
     * Al hacer clic en "Aprobar", el administrador puede ingresar el monto del abono recibido, lo cual actualiza automáticamente el saldo pendiente.
     * El estado de la reserva cambia a \\\`confirmada\\\`.

8. **HU-08: Prevención de Duplicidad y Control de Recursos Marítimos**
   * **Como** Administrador o Gerente,
   * **Quiero** recibir una alerta visual automática si intento asignar la misma lancha o el mismo guía en el mismo bloque de horario de otra reserva confirmada,
   * **Para** evitar colisiones logísticas y problemas de sobreventa en el muelle de Boca Chica.
   * **Criterios de Aceptación:**
     * Al abrir el panel de asignación de recursos, el sistema debe marcar con color rojo o advertencia las lanchas y guías que ya están asignados a reservas confirmadas para la misma fecha y bloque horario.
     * Si el usuario insiste en asignar un recurso ocupado, el sistema debe mostrar un modal de confirmación con contraseña de supervisor para forzar la acción.

9. **HU-09: Dashboard de Reportes de Desempeño Comercial**
   * **Como** Administrador/Gerente,
   * **Quiero** visualizar gráficos interactivos de ventas mensuales, ingresos por tour, reservas totales y ocupación media de lanchas,
   * **Para** tomar decisiones de inversión en nuevos botes y campañas publicitarias.
   * **Criterios de Aceptación:**
     * Los reportes deben poder filtrarse dinámicamente por rango de fechas (fecha de inicio y fecha de fin).
     * El sistema debe identificar automáticamente el "Día de la semana con mayor movimiento" basado en el volumen histórico de reservas.
     * Debe existir la opción de exportar el desglose de ventas consolidado en formato CSV.

10. **HU-10: Auditoría Integral de Acciones (Logs)**
    * **Como** Administrador/Gerente,
    * **Quiero** ver una bitácora de cambios históricos dentro de cada reserva,
    * **Para** saber exactamente qué operador creó la reserva, qué administrador aprobó el pago y en qué fecha/hora se realizaron las modificaciones logísticas.
    * **Criterios de Aceptación:**
      * Cada reserva debe tener un historial de auditoría inmutable en su base de datos.
      * Se debe registrar la marca de tiempo (timestamp), ID del usuario del sistema y una descripción descriptiva del cambio (e.g., "Cambio de estado: pendiente_pago -> confirmada").
`
  },
  {
    id: 'requisitos_funcionales',
    title: '6. Requisitos Funcionales Refinados',
    subtitle: 'Desglose detallado de requerimientos del software por módulo',
    icon: 'List',
    content: `
### **Desglose de Requisitos Funcionales por Módulo**

#### **Módulo 1: Autenticación e Identidad (AUT)**
* **AUT-01:** El sistema contará con login dedicado para personal administrativo (Operador y Administrador).
* **AUT-02:** No existirá opción de autoregistro de usuarios en el portal de login. Las cuentas solo son dadas de alta por el Administrador del sistema.
* **AUT-03:** Cierre de sesión automático por inactividad tras 30 minutos de sesión administrativa.

#### **Módulo 2: Catálogo de Tours (TOU)**
* **TOU-01:** Mostrar el listado completo de tours con título, imágenes, descripción comercial, duración, capacidad de botes recomendada y precios detallados para adultos y niños.
* **TOU-02:** Gestión administrativa de tours (crear, editar, deshabilitar temporalmente por temporada).

#### **Módulo 3: Motor de Reservas y Costos (RES)**
* **RES-01:** Formulario público de cotización en tiempo real. Al ingresar pasajeros (adultos y niños), calcula automáticamente:
  * \\\`Costo Adultos = Cant. Adultos * Precio Adulto Tour\\\`
  * \\\`Costo Niños = Cant. Niños * Precio Niño Tour\\\`
  * \\\`Costo Total = Costo Adultos + Costo Niños\\\`
  * \\\`Abono Mínimo Requerido = Costo Total * 0.50\\\` (50%)
  * \\\`Saldo Pendiente = Costo Total - Abono Registrado\\\`
* **RES-02:** Al completar una reserva se debe asignar automáticamente un código correlativo único con patrón \\\`TBC-YYYY-[Secuencia]\\\` o \\\`TBC-[AleatorioNum]\\\`.
* **RES-03:** Las reservas creadas por la web pública inician en estado \\\`pendiente_pago\\\` y tienen un bloqueo temporal de cupos por 2 horas. Si no se sube comprobante de pago en ese lapso, la reserva se cancela automáticamente liberando los cupos.

#### **Módulo 4: Catálogo unificado de Clientes (CLI)**
* **CLI-01:** Búsqueda rápida de clientes existentes en la base de datos por número de teléfono antes de crear un nuevo perfil.
* **CLI-02:** Registro de clientes en el Backoffice con campos: Nombre, Celular, Correo Electrónico y sección de Notas médicas/logísticas históricas.
* **CLI-03:** Asociación automática de múltiples reservas a un mismo perfil de cliente por medio del número telefónico como identificador clave.

#### **Módulo 5: Gestión de Pagos e Imágenes (PAG)**
* **PAG-01:** Despliegue dinámico de información bancaria e instrucciones según el método de pago seleccionado por el usuario (Yappy o Transferencia ACH).
* **PAG-02:** Carga de comprobante de pago desde la vista pública de consulta de reserva.
* **PAG-03:** Almacenamiento seguro del archivo de comprobante con renombrado automático usando el código de reserva (e.g., \\\`TBC-8502_pago_1.png\\\`).

#### **Módulo 6: Logística y Recursos (LOG)**
* **LOG-01:** Asignación de lancha y guía a reservas confirmadas.
* **LOG-02:** Bloqueo automático de recursos: El sistema impedirá asignar una lancha que tenga estado de "Mantenimiento" o que ya se encuentre asignada a otra reserva confirmada para la misma fecha y bloque horario.

#### **Módulo 7: Reportes Estadísticos (REP)**
* **REP-01:** Visualización en tiempo real de ingresos brutos mensuales, recaudaciones por validar y saldos pendientes por cobrar en el muelle.
* **REP-02:** Gráficos de barras que consoliden las reservas realizadas y completadas agrupadas por día para identificar tendencias semanales.
* **REP-03:** Identificación estadística del tour con mayor volumen de ventas físicas y revenue generado.
`
  },
  {
    id: 'requisitos_no_funcionales',
    title: '7. Requisitos No Funcionales',
    subtitle: 'Atributos de calidad, seguridad y tolerancia técnica',
    icon: 'Shield',
    content: `
### **Atributos de Calidad del Sistema**

* **1. Usabilidad (UX/UI):**
  * La interfaz del operador (Carlos Méndez) debe ser extremadamente simple, priorizando botones grandes y flujos rápidos de teclado, minimizando la cantidad de clics necesarios para registrar una reserva (máximo 3 pantallas/pasos).
  * El portal público del cliente debe ser responsivo, optimizado al 100% para dispositivos móviles (ya que la mayoría de los turistas acceden mediante enlaces de WhatsApp en sus celulares en ruta).
* **2. Seguridad:**
  * Encriptación de datos sensibles en tránsito mediante protocolo HTTPS / TLS 1.3.
  * Almacenamiento de contraseñas de personal administrativo usando algoritmos de hashing seguros (e.g., BCrypt o Argon2id).
  * Control de acceso estricto a endpoints API. Los endpoints del Backoffice requerirán tokens JWT válidos y validación de rol de operador o administrador.
* **3. Disponibilidad:**
  * El sistema debe operar con un tiempo de actividad del 99.9% (Uptime) en un servicio de contenedores en la nube con escalamiento automático (e.g., Cloud Run).
* **4. Rendimiento y Latencia:**
  * Las consultas del catálogo y disponibilidad de tours deben responder en menos de 300 ms bajo condiciones de carga estándar.
  * El cálculo dinámico de cotizaciones en pantalla debe ser instantáneo en el cliente (procesamiento en el frontend).
* **5. Respaldo de Datos (Backups):**
  * Respaldos diarios automáticos de la base de datos relacional con retención mínima de 30 días, almacenados de forma redundante en múltiples regiones.
* **6. Tolerancia a Conectividad Inestable (Crítico para Boca Chica):**
  * **Modo Offline/Sincronización para Operador:** El panel administrativo del operador debe implementar almacenamiento local temporal (IndexedDB o LocalStorage). Si la conexión a internet en el muelle de Boca Chica falla, el operador podrá registrar reservas y clientes de forma local. Al restablecerse la señal, el sistema sincronizará automáticamente las transacciones pendientes con el servidor central, resolviendo conflictos de manera cronológica.
  * Compresión inteligente de imágenes de comprobantes de pago en el cliente antes de la subida para ahorrar ancho de banda móvil de baja señal (comprimir imágenes de 5MB a ~300KB directamente en el navegador del turista).
* **7. Auditoría y Trazabilidad:**
  * Registro obligatorio de logs para todas las acciones que alteren estados financieros o asignaciones de recursos (Creación de reservas, Modificación de saldos, Asignación de lanchas/guías, Validaciones de pago).
`
  },
  {
    id: 'modelo_datos',
    title: '8. Modelo de Datos',
    subtitle: 'Esquema de base de datos relacional y reglas de integridad',
    icon: 'Database',
    content: `
### **Esquema de Base de Datos Entidad-Relación (Relacional)**

Para asegurar la consistencia, el control financiero y evitar la duplicidad de recursos logísticos (lanchas y guías), se define un modelo de base de datos relacional normalizado:

\\\`\\\`\\\`sql
-- 1. Tabla de Usuarios (Personal Administrativo)
CREATE TABLE usuarios (
    id VARCHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(20) NOT NULL CHECK (rol IN ('operador', 'administrador')),
    estado VARCHAR(15) DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo')),
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabla de Clientes (Unificada)
CREATE TABLE clientes (
    id VARCHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) UNIQUE NOT NULL, -- Identificador único para el cliente
    email VARCHAR(100),
    notas_logisticas TEXT, -- Alergias, condiciones médicas, etc.
    registrado_por VARCHAR(15) CHECK (registrado_por IN ('operador', 'administrador', 'invitado')),
    creado_por_usuario_id VARCHAR(36) REFERENCES usuarios(id),
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabla de Tours
CREATE TABLE tours (
    id VARCHAR(36) PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT NOT NULL,
    duracion VARCHAR(50) NOT NULL,
    precio_adulto DECIMAL(10,2) NOT NULL,
    precio_nino DECIMAL(10,2) NOT NULL,
    capacidad_max INT NOT NULL,
    activo BOOLEAN DEFAULT TRUE
);

-- 4. Tabla de Lanchas (Recurso Logístico)
CREATE TABLE lanchas (
    id VARCHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    capacidad_max INT NOT NULL,
    estado VARCHAR(20) DEFAULT 'disponible' CHECK (estado IN ('disponible', 'mantenimiento'))
);

-- 5. Tabla de Guías
CREATE TABLE guias (
    id VARCHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    estado VARCHAR(20) DEFAULT 'disponible' CHECK (estado IN ('disponible', 'ocupado'))
);

-- 6. Tabla de Reservas (Core)
CREATE TABLE reservas (
    id VARCHAR(36) PRIMARY KEY, -- Código amigable único (e.g., TBC-1024)
    cliente_id VARCHAR(36) REFERENCES clientes(id),
    nombre_cliente VARCHAR(100) NOT NULL, -- Respaldo de nombre en el momento de reservar
    telefono_cliente VARCHAR(20) NOT NULL,
    tour_id VARCHAR(36) NOT NULL REFERENCES tours(id),
    fecha_tour DATE NOT NULL,
    hora_salida TIME NOT NULL,
    cantidad_adultos INT NOT NULL CHECK (cantidad_adultos >= 1),
    cantidad_ninos INT NOT NULL DEFAULT 0 CHECK (cantidad_ninos >= 0),
    costo_total DECIMAL(10,2) NOT NULL,
    abono DECIMAL(10,2) DEFAULT 0.00 CHECK (abono >= 0.00),
    saldo_pendiente DECIMAL(10,2) NOT NULL,
    estado VARCHAR(25) DEFAULT 'pendiente_pago' CHECK (estado IN ('pendiente_pago', 'pendiente_validacion', 'confirmada', 'cancelada')),
    metodo_pago VARCHAR(20) NOT NULL CHECK (metodo_pago IN ('ACH', 'Yappy', 'PayPal', 'Efectivo')),
    lancha_id VARCHAR(36) REFERENCES lanchas(id),
    guia_id VARCHAR(36) REFERENCES guias(id),
    notas_especiales TEXT,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Tabla de Comprobantes de Pago
CREATE TABLE comprobantes (
    id VARCHAR(36) PRIMARY KEY,
    reserva_id VARCHAR(36) NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
    archivo_url VARCHAR(255) NOT NULL,
    monto_declarado DECIMAL(10,2) NOT NULL,
    fecha_subida TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Tabla de Logs de Auditoría
CREATE TABLE logs_auditoria (
    id SERIAL PRIMARY KEY,
    reserva_id VARCHAR(36) REFERENCES reservas(id) ON DELETE SET NULL,
    usuario_id VARCHAR(36) REFERENCES usuarios(id),
    usuario_nombre VARCHAR(100) NOT NULL, -- Respaldo por si el usuario es eliminado
    accion VARCHAR(255) NOT NULL,
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
\\\`\\\`\\\`

### **Restricciones de Integridad y Reglas Anti-Duplicidad:**
1. **Llave Única de Cliente:** La columna \\\`telefono\\\` en la tabla \\\`clientes\\\` tiene una restricción \\\`UNIQUE\\\`. Esto fuerza a que un cliente no se registre duplicado y que múltiples reservas puedan consolidarse bajo el mismo registro histórico usando su número de celular como llave de enlace.
2. **Índice Único de Recursos Logísticos (Evita Doble Reserva):**
   Para evitar que la misma lancha o el mismo guía sea reservado más de una vez el mismo día y bloque de horario, se aplica un índice único condicional en la base de datos:
   \\\`\\\`\\\`sql
   CREATE UNIQUE INDEX idx_lancha_fecha_unica 
   ON reservas (lancha_id, fecha_tour) 
   WHERE lancha_id IS NOT NULL AND estado = 'confirmada';

   CREATE UNIQUE INDEX idx_guia_fecha_unica 
   ON reservas (guia_id, fecha_tour) 
   WHERE guia_id IS NOT NULL AND estado = 'confirmada';
   \\\`\\\`\\\`
   Esto previene a nivel de base de datos que se inserte o actualice una reserva confirmada asignando un bote o guía que ya está comprometido para ese ese día, protegiendo al operador de cualquier error de digitación.
`
  },
  {
    id: 'reglas_negocio',
    title: '9. Reglas de Negocio',
    subtitle: 'Políticas operativas y lógica interna obligatoria',
    icon: 'Briefcase',
    content: `
### **Reglas de Negocio Explícitas y Mandatorias**

1. **Restricción de Registro Directo:**
   * *Regla:* Ningún cliente puede crearse una cuenta con contraseña de forma autónoma.
   * *Acción:* La pantalla de login no debe poseer opción de "Registrarse". El turista reserva como invitado ingresando datos en caliente, y el sistema centraliza la ficha del cliente de forma transparente en el backoffice usando su teléfono.
2. **Políticas de Abonos y Confirmación:**
   * *Regla:* Una reserva en línea no se confirma automáticamente bajo ninguna circunstancia.
   * *Acción:* Inicia en estado \\\`pendiente_pago\\\`. Al subir el comprobante pasa a \\\`pendiente_validacion\\\`. Solo cuando el administrador verifica el ingreso en su cuenta bancaria y hace clic en "Confirmar" en el backoffice, la reserva pasa formalmente a estado \\\`confirmada\\\`.
3. **Monto Mínimo de Abono:**
   * *Regla:* Para asegurar el cupo del tour mediante canales en línea, el cliente debe transferir un abono mínimo del **50% del costo total** calculado. El 50% restante se liquida antes de abordar el bote.
4. **Validación de Disponibilidad Previa:**
   * *Regla:* Antes de permitir que un cliente envíe una cotización o reserva, el sistema debe comprobar dinámicamente los cupos disponibles de ese tour en la fecha elegida.
   * *Acción:* \\\`Cupos Disponibles = Capacidad Max del Tour - Sumatoria de Pasajeros de Reservas Confirmadas/Pendientes de Validación para esa Fecha\\\`. Si la cantidad solicitada excede los cupos, se bloquea la fecha.
5. **Políticas de Asignación de Recursos Marítimos:**
   * *Regla:* Cada reserva confirmada para un tour marítimo debe contar con al menos una lancha activa y un guía asignado para poder autorizar el zarpe en el muelle.
   * *Regla:* No se puede asignar una lancha que tenga un estado de "Mantenimiento" o que exceda su capacidad máxima de pasajeros con el grupo de la reserva.
6. **Políticas de Cancelación Automática:**
   * *Regla:* Reservas sin comprobante subido en un lapso de 2 horas desde su creación se cancelan de manera automática por el sistema para liberar los cupos bloqueados temporalmente.
`
  },
  {
    id: 'api',
    title: '10. API Propuesta (REST)',
    subtitle: 'Diseño de endpoints y contratos JSON de entrada y salida',
    icon: 'Code',
    content: `
### **Contrato de API REST para Integración del Sistema**

#### **1. Autenticación Administrativa**
* **Método:** \\\`POST\\\`
* **Ruta:** \\\`/api/auth/login\\\`
* **Descripción:** Permite al operador o administrador ingresar al panel.
* **Request JSON:**
\\\`\\\`\\\`json
{
  "email": "carlos.mendez@travelbocachica.com",
  "password": "SecurePassword123"
}
\\\`\\\`\\\`
* **Response JSON (200 OK):**
\\\`\\\`\\\`json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "usr-101",
    "nombre": "Carlos Méndez",
    "email": "carlos.mendez@travelbocachica.com",
    "rol": "operador"
  }
}
\\\`\\\`\\\`

#### **2. Obtener Catálogo de Tours**
* **Método:** \\\`GET\\\`
* **Ruta:** \\\`/api/tours\\\`
* **Descripción:** Retorna todos los tours activos.
* **Response JSON (200 OK):**
\\\`\\\`\\\`json
[
  {
    "id": "tour-1",
    "nombre": "Tour Isla Bolaños y Gámez",
    "precioAdulto": 35.00,
    "precioNino": 20.00,
    "duracion": "5 horas",
    "capacidadMax": 15
  }
]
\\\`\\\`\\\`

#### **3. Consultar Disponibilidad de Fecha**
* **Método:** \\\`GET\\\`
* **Ruta:** \\\`/api/tours/:id/disponibilidad?fecha=2026-07-01\\\`
* **Descripción:** Retorna los cupos disponibles para una fecha específica.
* **Response JSON (200 OK):**
\\\`\\\`\\\`json
{
  "tourId": "tour-1",
  "fecha": "2026-07-01",
  "capacidadMaxima": 15,
  "cuposReservados": 6,
  "cuposDisponibles": 9,
  "estado": "disponible"
}
\\\`\\\`\\\`

#### **4. Crear Reserva de Cliente Invitado**
* **Método:** \\\`POST\\\`
* **Ruta:** \\\`/api/reservas\\\`
* **Descripción:** Registra una nueva reserva (de cliente en web o vía operador).
* **Request JSON:**
\\\`\\\`\\\`json
{
  "nombreCliente": "Patricia Villalaz",
  "telefonoCliente": "+507 6891-1122",
  "emailCliente": "patricia@villalaz.com",
  "tourId": "tour-4",
  "fechaTour": "2026-07-03",
  "horaSalida": "10:00",
  "cantidadAdultos": 6,
  "cantidadNinos": 4,
  "metodoPago": "Yappy",
  "notasEspeciales": "Grupo familiar con niños pequeños."
}
\\\`\\\`\\\`
* **Response JSON (201 Created):**
\\\`\\\`\\\`json
{
  "success": true,
  "message": "Reserva creada exitosamente.",
  "reservaId": "TBC-8504",
  "costoTotal": 252.00,
  "abonoMinimoRequerido": 126.00,
  "estado": "pendiente_pago"
}
\\\`\\\`\\\`

#### **5. Registrar Cliente Manualmente (Backoffice)**
* **Método:** \\\`POST\\\`
* **Ruta:** \\\`/api/clientes\\\`
* **Descripción:** Crea un cliente en el catálogo para uso interno.
* **Request JSON:**
\\\`\\\`\\\`json
{
  "nombre": "Eduardo Valenzuela",
  "telefono": "+507 6234-5678",
  "email": "eduardo@gmail.com",
  "notas": "Cliente recurrente, prefiere botes techados."
}
\\\`\\\`\\\`
* **Response JSON (201 Created):**
\\\`\\\`\\\`json
{
  "success": true,
  "cliente": {
    "id": "cli-01",
    "nombre": "Eduardo Valenzuela",
    "telefono": "+507 6234-5678",
    "fechaRegistro": "2026-06-28T12:24:00Z"
  }
}
\\\`\\\`\\\`

#### **6. Subir Comprobante de Pago**
* **Método:** \\\`POST\\\`
* **Ruta:** \\\`/api/reservas/:id/comprobante\\\`
* **Descripción:** Sube el comprobante de pago de una reserva. Acepta multipart/form-data.
* **Response JSON (200 OK):**
\\\`\\\`\\\`json
{
  "success": true,
  "reservaId": "TBC-8502",
  "nuevoEstado": "pendiente_validacion",
  "comprobanteUrl": "https://storage.travelbocachica.com/receipts/TBC-8502_comprobante.jpg"
}
\\\`\\\`\\\`

#### **7. Validar y Confirmar Reserva (Admin)**
* **Método:** \\\`PUT\\\`
* **Ruta:** \\\`/api/reservas/:id/validar\\\`
* **Descripción:** Aprueba el pago, asigna recursos y cambia estado a Confirmada.
* **Request JSON:**
\\\`\\\`\\\`json
{
  "abonoConfirmado": 126.00,
  "lanchaId": "boat-3",
  "guiaId": "guide-3"
}
\\\`\\\`\\\`
* **Response JSON (200 OK):**
\\\`\\\`\\\`json
{
  "success": true,
  "reservaId": "TBC-8504",
  "estado": "confirmada",
  "saldoPendiente": 126.00,
  "lanchaAsignada": "Santa María",
  "guiaAsignado": "Ana Lorena Prado"
}
\\\`\\\`\\\`

#### **8. Consultar Estado de Reserva (Cliente)**
* **Método:** \\\`GET\\\`
* **Ruta:** \\\`/api/reservas/buscar?codigo=TBC-8502&telefono=6599-2341\\\`
* **Descripción:** Permite buscar el estatus de una reserva desde la web.
* **Response JSON (200 OK):**
\\\`\\\`\\\`json
{
  "reservaId": "TBC-8502",
  "tourNombre": "Tour Avistamiento de Ballenas Jorobadas",
  "fechaTour": "2026-07-02",
  "horaSalida": "09:00",
  "pasajeros": { "adultos": 2, "ninos": 0 },
  "costoTotal": 90.00,
  "abonoRecibido": 45.00,
  "saldoPendiente": 45.00,
  "estado": "pendiente_validacion",
  "lancha": null,
  "guia": null
}
\\\`\\\`\\\`

#### **9. Reportes Consolidados (Admin)**
* **Método:** \\\`GET\\\`
* **Ruta:** \\\`/api/reportes/ventas?fechaInicio=2026-06-01&fechaFin=2026-06-30\\\`
* **Descripción:** Devuelve estadísticas agregadas del período de fechas.
* **Response JSON (200 OK):**
\\\`\\\`\\\`json
{
  "periodo": { "inicio": "2026-06-01", "fin": "2026-06-30" },
  "ingresosTotales": 12450.00,
  "totalReservas": 84,
  "reservasPorEstado": {
    "confirmadas": 72,
    "pendientes_validacion": 8,
    "canceladas": 4
  },
  "toursMasVendidos": [
    { "id": "tour-1", "nombre": "Tour Isla Bolaños y Gámez", "ventas": 45 },
    { "id": "tour-4", "nombre": "Aventura de Manglares", "ventas": 25 }
  ],
  "diaMasConcurrido": "Sábado"
}
\\\`\\\`\\\`
`
  },
  {
    id: 'arquitectura',
    title: '11. Arquitectura Recomendada',
    subtitle: 'Propuesta tecnológica moderna, simple y rentable para el MVP',
    icon: 'Cpu',
    content: `
### **Arquitectura de Software Propuesta para el MVP**

Para lograr un sistema altamente confiable, de bajo costo operativo y que se adapte a las necesidades del muelle de Boca Chica, proponemos una arquitectura **Serverless de Tres Capas**:

\\\`\\\`\\\`
+--------------------------------------------------------------+
|                         CAPA CLIENTE                         |
|   +--------------------------+   +-----------------------+   |
|   |   Web Pública Turista    |   | Panel Administrativo  |   |
|   |     (React + Tailwind)   |   |   (React + Tailwind)  |   |
|   +--------------------------+   +-----------------------+   |
+------------------------------+-------------------------------+
                               | HTTPS / REST APIs
                               v
+--------------------------------------------------------------+
|                    CAPA DE SERVICIOS (API)                   |
|   +------------------------------------------------------+   |
|   |         Backend Node.js + Express (Cloud Run)        |   |
|   |  * Autenticación JWT     * Lógica de Cotización      |   |
|   |  * Control de Recursos   * Sincronización Offline    |   |
|   +------------------------------------------------------+   |
+------------------------------+-------------------------------+
                               |
       +-----------------------+-----------------------+
       | SQL Queries                                   | Firebase SDK
       v                                               v
+------------------------------+               +-------------------------------+
|       CAPA DE DATOS          |               |      ALMACENAMIENTO (BLOB)     |
|  +------------------------+  |               |  +-------------------------+  |
|  | PostgreSQL (Cloud SQL) |  |               |  |  Firebase Storage / GCS |  |
|  |  Modelo Relacional     |  |               |  |  Guardado de PDF/Captura|  |
|  +------------------------+  |               |  +-------------------------+  |
+------------------------------+               +-------------------------------+
\\\`\\\`\\\`

#### **1. Frontend (Capa de Presentación):**
* **Tecnología:** **React + Vite + Tailwind CSS**.
* **Justificación:** Permite construir una SPA (Single Page Application) altamente interactiva y responsiva. Tailwind nos da la agilidad de pulir diseños móviles para los turistas. Al usar Vite, el empaquetado es ligero y rápido de cargar bajo redes móviles débiles (3G/4G).
* **Capacidad Offline:** Se configura un **Service Worker** mediante Workbox para almacenar en caché estáticos de la aplicación (PWA) y soporte para almacenar en IndexedDB las acciones de registro de reservas hechas por Carlos Méndez en el muelle sin conexión.

#### **2. Backend (Capa de Aplicación):**
* **Tecnología:** **Node.js con Express y TypeScript**.
* **Justificación:** Node.js provee una latencia baja en el manejo de solicitudes concurrentes por su bucle de eventos asíncrono. El uso de TypeScript asegura consistencia de tipos en los datos de la reserva desde el servidor hasta el frontend.
* **Procesamiento de Imágenes:** Se integra la biblioteca \\\`sharp\\\` para re-comprimir y re-dimensionar automáticamente cualquier comprobante subido por el turista antes de guardarlo en el bucket de la nube, asegurando que un archivo de 5MB se almacene como una imagen optimizada de 250KB.

#### **3. Base de Datos (Capa de Persistencia):**
* **Tecnología:** **PostgreSQL (Google Cloud SQL o Supabase)**.
* **Justificación:** El negocio cuenta con estrictos requerimientos de asignación logística de recursos (lanchas, guías) y validación de abonos. Una base de datos relacional (RDBMS) garantiza integridad referencial, transacciones ACID seguras para las finanzas y nos permite aplicar restricciones y reglas anti-sobreventa con índices únicos como vimos en el modelo de datos.

#### **4. Almacenamiento de Archivos:**
* **Tecnología:** **Google Cloud Storage o Firebase Storage**.
* **Justificación:** Es la solución óptima y rentable para guardar archivos estáticos pesados (comprobantes de pago) de forma segura a través de URLs firmadas temporales para evitar accesos no autorizados.

#### **5. Panel Administrativo:**
* **Tecnología:** Integrado dentro del mismo proyecto React, protegido por rutas controladas y variables de sesión. Muestra de forma integrada el panel del operador y administrador según el rol descodificado del token JWT.

#### **6. Consideraciones para Despliegue:**
* **Hospedaje Backend:** **Google Cloud Run** (Hospedaje en contenedores autogestionados con escala a cero, minimizando costos cuando no hay actividad de reservas nocturna).
* **CDNs:** Despliegue del Frontend estático en **Vercel** o **Firebase Hosting** para una distribución global ultra rápida con caché en los bordes de la red.
`
  },
  {
    id: 'mvp',
    title: '12. MVP Priorizado',
    subtitle: 'Fases de desarrollo ágil para el lanzamiento rápido',
    icon: 'Sliders',
    content: `
### **Plan de Lanzamiento en Fases para el MVP**

Proponemos una estrategia de salida al mercado dividida en tres iteraciones incrementales para asegurar la tracción operativa y minimizar riesgos de desarrollo:

#### **Fase 1: Operación Básica y Erradicación del Papel (Semanas 1-4)**
* *Objetivo:* Reemplazar la libreta física de Carlos Méndez por una base de datos segura y un panel de control interactivo.
* *Alcance del Software:*
  * Base de datos inicial de Tours, Lanchas y Guías.
  * Autenticación básica para Operador y Administrador.
  * Panel del Operador para buscar y registrar reservas manuales recibidas de llamadas/WhatsApp.
  * Catálogo de Clientes unificado en el Backoffice (operadores pueden crear perfiles y asociar reservas).
  * Cotizador de costos automático interno para evitar errores manuales de cálculo matemático.
  * Alertas visuales simples para evitar duplicidad de lanchas.

#### **Fase 2: Autonomía del Cliente y Gestión Financiera (Semanas 5-8)**
* *Objetivo:* Habilitar la autogestión de reservas por el turista y la validación digital de abonos por parte de la gerencia.
* *Alcance del Software:*
  * Landing web pública con catálogo interactivo de tours.
  * Formulario de reserva web pública para clientes (flujo de invitado).
  * Motor de disponibilidad en tiempo real para bloquear fechas llenas.
  * Módulo para subir comprobantes de pago (desde web para clientes y desde panel para operador).
  * Panel de Validación Financiera para el Administrador (aprobar pagos, registrar abonos validados, asignar recursos finales).
  * Portal público de "Consulta de Reserva" usando el código único de seguimiento.

#### **Fase 3: Optimización Logística y Reportes Ejecutivos (Semanas 9-12)**
* *Objetivo:* Dar visibilidad gerencial de ventas, automatizar alertas y dotar al operador de resiliencia ante cortes de internet.
* *Alcance del Software:*
  * Dashboard de Reportes Comerciales para el Administrador con gráficos de ventas, tours estrella e ingresos.
  * Integración con APIs de notificaciones de WhatsApp para enviar el enlace de seguimiento automáticamente al crear la reserva.
  * Soporte offline local básico para el panel del operador (IndexedDB) para registrar reservas de de emergencia en el muelle de Boca Chica.
  * Historial de cambios y logs de auditoría interna de reservas.
`
  },
  {
    id: 'riesgos',
    title: '13. Riesgos y Mejoras',
    subtitle: 'Análisis de factores de riesgo y planes de mitigación concretos',
    icon: 'AlertTriangle',
    content: `
### **Matriz de Riesgos del Proyecto y Planes de Mitigación**

| Riesgo Detectado | Probabilidad / Impacto | Plan de Mitigación Recomendado |
| :--- | :---: | :--- |
| **Mala conectividad a internet en el muelle de Boca Chica (Riesgo Crítico)** | **ALTA / ALTO** | Implementar soporte **Offline First** en el panel administrativo del operador usando \\\`IndexedDB\\\` para almacenamiento temporal en navegador. El operador puede guardar el tour y los datos básicos del cliente sin conexión; una vez detectado el internet por un canal de background-sync, las reservas se suben y resuelven en cola en el backend centralizado. |
| **Errores de digitación al ingresar teléfonos o nombres por WhatsApp** | **MEDIA / MEDIO** | Integrar botones rápidos de "Formatear Teléfono" y un selector de búsqueda aproximada (fuzzy search) que sugiera clientes similares ya registrados al escribir las primeras letras del nombre o número. |
| **Duplicidad de reservas físicas (Lanchas/Guías sobrevendidos)** | **ALTA / ALTO** | Bloquear la asignación de lanchas o guías mediante restricciones físicas de base de datos a través de índices únicos condicionales (\\\`UNIQUE INDEX\\\`), previniendo fallos humanos del operador. El sistema emitirá alertas visuales preventivas interactivas en el calendario del Backoffice antes de que se guarde la reserva. |
| **Resistencia al cambio del personal operativo (Carlos Méndez)** | **MEDIA / ALTO** | Diseñar la interfaz administrativa con diseño tipo "Móvil Primero" debido a que el personal está acostumbrado al uso de pantallas de celular táctiles en WhatsApp. Mantener un flujo de captura simplificado de un solo paso de registro y capacitar al operador de forma directa en el muelle. |
| **Demoras en la confirmación manual de transferencias bancarias** | **MEDIA / MEDIO** | Configurar notificaciones por correo o WhatsApp web automatizadas al administrador cada vez que un cliente cargue un comprobante nuevo, permitiendo validar pagos "sobre la marcha" en 5 minutos desde su teléfono celular. |
| **Errores en la carga de comprobantes falsificados** | **BAJA / ALTO** | El sistema no marca ninguna reserva turística como "Confirmada" automáticamente por la simple subida del archivo. La validación requiere obligatoriamente la firma electrónica del administrador para autorizar el zarpe, bloqueando intentos de fraude. |
`
  }
];
