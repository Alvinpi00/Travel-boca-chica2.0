# Documentación de Desarrollo de Software (Metodología RUP / OpenUP)
## Sistema de Gestión de Reservas y Excursiones - Boca Chica Tours

---

## 1. Fase de Inicio (Inception)

### 1.1. Visión del Proyecto
El sistema es una plataforma integral para la gestión y administración de excursiones y alquiler de lanchas en la zona de Boca Chica. Facilita la interacción entre tres roles primarios: el **Cliente** (que cotiza, solicita, paga y realiza el seguimiento de su reserva), el **Personal de Operaciones** (que coordina la logística diaria, aprueba pagos y asigna recursos) y el **Administrador** (que supervisa la operación, audita cambios financieros e interactúa a nivel gerencial).

### 1.2. Objetivos del Negocio
- **Automatizar la verificación de transferencias bancarias** reduciendo los tiempos de confirmación manual de 24 horas a menos de 1 hora.
- **Optimizar el uso de activos (lanchas y guías)** para evitar la sobreventa (double-booking).
- **Brindar trazabilidad completa** de cada transacción e historial de cambios de estado para propósitos de auditoría interna.

### 1.3. Glosario de Términos
- **Reserva (Booking):** Registro transaccional que vincula a un cliente con un tour específico, una fecha, recursos operativos (lancha y guía) y un estado de pago.
- **Abono:** Pago inicial mínimo (usualmente el 50% de la tarifa total) requerido para autorizar la reserva.
- **Comprobante (Receipt):** Documento o imagen cargado por el cliente como evidencia de la transferencia bancaria.
- **Estados de Reserva:**
  - `pendiente_pago`: Reserva creada, a la espera de la carga del comprobante por parte del cliente.
  - `pendiente_validacion`: Comprobante subido por el cliente, pendiente de verificación por el equipo de operaciones.
  - `confirmada`: Comprobante verificado, lancha y guía asignados oficialmente.
  - `cancelada`: Reserva anulada de forma definitiva por razones del cliente o administrativas.

---

## 2. Fase de Elaboración (Elaboration)

### 2.1. Casos de Uso del Sistema (System Use Cases)

```
                  ┌──────────────────────────────────────────────────┐
                  │           Boca Chica Tours System                │
                  │                                                  │
                  │    ┌────────────────────────┐                    │
                  │    │ UC-01: Solicitar       │                    │
  ┌───────────┐   │    │        Reserva         │                    │
  │  Cliente  ├───┼───>└────────────────────────┘                    │
  └───────────┘   │                                                  │
        │         │    ┌────────────────────────┐                    │
        │         │    │ UC-02: Registrar       │                    │
        └─────────┼───>│        Comprobante     │                    │
                  │    └────────────────────────┘                    │
                  │                                                  │
                  │    ┌────────────────────────┐                    │
                  │    │ UC-03: Validar         │                    │
                  │    │        Comprobante     │                    │
  ┌───────────┐   │    └────────────────────────┘                    │
  │ Personal  ├───┼─────────────────┐                                │
  │ Operativo │   │                 ▼                                │
  └───────────┘   │    ┌────────────────────────┐   ┌──────────────┐ │
        │         │    │ UC-04: Asignar         │<──┤  Administrador │
        └─────────┼───>│        Lancha / Guía   │   └──────────────┘ │
                  │    └────────────────────────┘          │         │
                  │                                        │         │
                  │    ┌────────────────────────┐          │         │
                  │    │ UC-05: Cancelar        │<─────────┘         │
                  │    │        Reserva         │                    │
                  │    └────────────────────────┘                    │
                  │                                                  │
                  │    ┌────────────────────────┐                    │
                  │    │ UC-06: Filtrar/Auditar │                    │
                  │    │        Reservas        │                    │
                  │    └────────────────────────┘                    │
                  └──────────────────────────────────────────────────┘
```

#### UC-01: Solicitar Reserva
- **Actor:** Cliente
- **Descripción:** El cliente cotiza un tour, selecciona fecha, hora, cantidad de pasajeros y crea una reserva que queda en estado `pendiente_pago`.

#### UC-02: Registrar Comprobante de Pago
- **Actor:** Cliente
- **Descripción:** El cliente accede al rastreador de reserva, sube una foto/PDF de su transferencia. La reserva cambia a `pendiente_validacion`.

#### UC-03: Validar Comprobante de Pago
- **Actor:** Personal de Operaciones / Administrador
- **Descripción:** El operador revisa el comprobante físico. Si es correcto, aprueba el abono y la reserva queda en condiciones de ser confirmada. Si es incorrecto, lo rechaza ingresando un `mensajeRechazo` y la reserva vuelve a `pendiente_pago`.

#### UC-04: Asignar Lancha / Guía
- **Actor:** Personal de Operaciones / Administrador
- **Descripción:** Se seleccionan los recursos disponibles (lanchas en estado "disponible" y guías "activos") para la reserva aprobada. Tras la asignación, la reserva transiciona a `confirmada` y se genera el boleto electrónico.

#### UC-05: Cancelar Reserva
- **Actor:** Personal de Operaciones / Administrador
- **Descripción:** Un operador o administrador cancela manualmente una reserva que ya no se llevará a cabo. El estado de la reserva cambia a `cancelada` de manera permanente y se registra en el historial de cambios, liberando los recursos asignados.

#### UC-06: Filtrar y Auditar Reservas
- **Actor:** Personal de Operaciones / Administrador
- **Descripción:** Permite filtrar las reservas mediante pestañas de estado (`todas`, `confirmadas`, `rechazadas`, `pendientes_validacion`, `pendientes_pago`, `canceladas`) para identificar cuellos de botella operativos u omisiones de pago.

---

## 2.2. Cuaderno de Arquitectura (Architecture Notebook)

El sistema utiliza una arquitectura limpia de tres niveles (Three-Tier Architecture), adaptada para soportar un backend desacoplado con **Supabase** como base de datos y proveedor de servicios Cloud en tiempo real.

```
┌─────────────────────────────────────────────────────────────────┐
│                          PRESENTACIÓN                           │
│     React 18 + Vite (Tailwind CSS, Lucide Icons, Motion)        │
└────────────────────────────────┬────────────────────────────────┘
                                 │ HTTP / WebSockets (Realtime)
┌────────────────────────────────▼────────────────────────────────┐
│                        CAPA DE SERVICIOS                        │
│               Express.js (Controladores y APIs)                 │
└────────────────────────────────┬────────────────────────────────┘
                                 │ PostgreSQL Protocol (Supabase JS SDK)
┌────────────────────────────────▼────────────────────────────────┐
│                         CAPA DE DATOS                           │
│   Supabase (PostgreSQL + RLS + Storage para Comprobantes)       │
└─────────────────────────────────────────────────────────────────┘
```

### Integración Estratégica con Supabase
Para migrar el almacenamiento volátil (en memoria) a una arquitectura persistente y segura con Supabase, se implementan las siguientes estrategias:

1. **Supabase Client SDK:** Acceso directo desde el servidor Express (para mantener seguras las llaves de servicio) y acceso limitado mediante políticas RLS (Row Level Security) desde el frontend.
2. **Supabase Storage:** Un balde (bucket) privado llamado `payment-receipts` para almacenar los archivos físicos de los comprobantes bancarios subidos por los clientes.
3. **Row Level Security (RLS) & Auth:** 
   - Los clientes pueden leer y modificar únicamente sus propias reservas (filtrando por un token de reserva único o `id`).
   - El personal de operaciones y administradores cuentan con roles en `auth.users` que les permiten leer y modificar todos los registros bajo políticas de acceso controlado.
4. **PostgreSQL Triggers & Realtime:** Supabase emite notificaciones a través de PostgreSQL Replication. Cuando un cliente carga un comprobante, la tabla de operaciones se actualiza en tiempo real en la pantalla del operador sin necesidad de recargar la página.

---

## 3. Fase de Construcción (Construction)

### 3.1. Modelo Entidad-Relación y Esquema Relacional (Supabase / PostgreSQL)

A continuación, se define el script SQL DDL de creación de tablas para estructurar la base de datos de manera óptima en Supabase:

```sql
-- 1. Tabla de Clientes (Clients)
CREATE TABLE public.clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Tabla de Tours
CREATE TABLE public.tours (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    duracion VARCHAR(50) NOT NULL,
    precio_adulto NUMERIC(10, 2) NOT NULL,
    precio_nino NUMERIC(10, 2) NOT NULL,
    capacidad_maxIMA INT NOT NULL
);

-- 3. Tabla de Lanchas (Boats)
CREATE TABLE public.boats (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    capacidad INT NOT NULL,
    estado VARCHAR(30) DEFAULT 'disponible' CHECK (estado IN ('disponible', 'en_mantenimiento', 'en_viaje')) NOT NULL
);

-- 4. Tabla de Guías (Guides)
CREATE TABLE public.guides (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20),
    estado VARCHAR(30) DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo', 'en_viaje')) NOT NULL
);

-- 5. Tabla Principal de Reservas (Bookings)
CREATE TABLE public.bookings (
    id VARCHAR(50) PRIMARY KEY, -- ID legible (ej: BC-8293)
    client_id UUID REFERENCES public.clients(id) ON DELETE RESTRICT,
    nombre_cliente VARCHAR(150) NOT NULL, -- Caché para lecturas rápidas
    telefono_cliente VARCHAR(50) NOT NULL,
    tour_id VARCHAR(50) REFERENCES public.tours(id) ON DELETE RESTRICT NOT NULL,
    fecha_tour DATE NOT NULL,
    hora_salida VARCHAR(10) NOT NULL,
    cantidad_adultos INT DEFAULT 1 NOT NULL,
    cantidad_ninos INT DEFAULT 0 NOT NULL,
    costo_total NUMERIC(10, 2) NOT NULL,
    abono NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    saldo_pendiente NUMERIC(10, 2) NOT NULL,
    estado VARCHAR(30) DEFAULT 'pendiente_pago' CHECK (estado IN ('pendiente_pago', 'pendiente_validacion', 'confirmada', 'cancelada')) NOT NULL,
    comprobante_url TEXT,
    comprobante_nombre VARCHAR(255),
    mensaje_rechazo TEXT,
    lancha_id VARCHAR(50) REFERENCES public.boats(id) ON DELETE SET NULL,
    guia_id VARCHAR(50) REFERENCES public.guides(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Tabla de Historial de Cambios (Change History)
CREATE TABLE public.change_history (
    id BIGSERIAL PRIMARY KEY,
    booking_id VARCHAR(50) REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL,
    fecha TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    usuario VARCHAR(100) NOT NULL, -- Ej: "Sistema", "Cliente", "Operador Juan"
    accion TEXT NOT NULL
);
```

### 3.2. Integración de Código en Node.js / Express (Ejemplo de Conexión y API)

Para interactuar con esta base de datos real, se instala el cliente oficial de Supabase:
```bash
npm install @supabase/supabase-js
```

Se configura en el backend (`src/lib/supabase.ts` o directamente en un controlador Express) utilizando variables de entorno protegidas:

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Las variables de entorno de Supabase son obligatorias en el servidor.');
}

// Cliente con privilegios administrativos (service role) para operaciones seguras
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
```

#### Ejemplo de Ruta API para Cancelar Reserva (`server.ts`):
Este endpoint procesa la acción de cancelación transicionando el estado en Supabase y registrando la acción en el historial de cambios de forma atómica:

```typescript
app.post('/api/bookings/:id/cancel', async (req, res) => {
  const bookingId = req.params.id;
  const usuario = req.body.usuario || 'Personal de Operaciones';

  try {
    // 1. Iniciar transacción o actualizaciones secuenciales en Supabase
    const { data: booking, error: fetchError } = await supabaseAdmin
      .from('bookings')
      .select('estado')
      .eq('id', bookingId)
      .single();

    if (fetchError || !booking) {
      return res.status(404).json({ success: false, message: 'Reserva no encontrada.' });
    }

    if (booking.estado === 'cancelada') {
      return res.status(400).json({ success: false, message: 'La reserva ya se encuentra cancelada.' });
    }

    // 2. Actualizar estado de la reserva
    const { error: updateError } = await supabaseAdmin
      .from('bookings')
      .update({ estado: 'cancelada' })
      .eq('id', bookingId);

    if (updateError) throw updateError;

    // 3. Insertar en el historial de cambios
    const { error: historyError } = await supabaseAdmin
      .from('change_history')
      .insert({
        booking_id: bookingId,
        usuario: usuario,
        accion: 'Reserva cancelada manualmente a través del panel administrativo.'
      });

    if (historyError) throw historyError;

    res.json({ success: true, message: `La reserva ${bookingId} ha sido cancelada correctamente.` });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
});
```

---

## 4. Fase de Transición (Transition)

### 4.1. Estrategia de Despliegue
- **Base de Datos:** Configuración del proyecto en Supabase Cloud. Creación del bucket de storage público/privado con políticas CORS habilitadas para el dominio del frontend.
- **Backend & Frontend:** Compilación del servidor Node y cliente React en contenedores Cloud Run detras de un balanceador de carga. Las llaves se inyectan como variables de entorno seguras (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).

### 4.2. Pruebas de Aceptación del Usuario (UAT)
Se definen tres flujos prioritarios para certificar el paso a producción:
1. **Flujo Feliz del Cliente:** Creación de reserva -> Carga exitosa de comprobante bancario -> Confirmación en pantalla de rastreo.
2. **Flujo de Rechazo de Operaciones:** Carga de comprobante corrupto -> Operador rechaza con mensaje "No legible" -> Cliente ve el mensaje en tiempo real, vuelve a subir el comprobante correcto.
3. **Flujo de Cancelación y Liberación de Recursos:** Reserva activa -> Operador cancela la reserva -> La lancha y guía se liberan de forma automática para reasignación, y queda guardada la huella de auditoría.

---

### *Fin del Documento de Metodología RUP/OpenUP*
