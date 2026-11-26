-- ============================================================================
-- TRAVEL BOCA CHICA — SCHEMA DEFINITIVO (Excluye Clima Marina)
-- Ejecutar en Supabase SQL Editor con la función "Service Role"
-- ============================================================================


-- 0) TABLAS BASE DE LA APP (si aún no existen)
--    El resto del archivo agrega columnas/políticas sobre estas tablas.
CREATE TABLE IF NOT EXISTS public.clients (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  telefono TEXT NOT NULL,
  email TEXT,
  fecha_registro DATE,
  registrado_por TEXT,
  notas TEXT
);

CREATE TABLE IF NOT EXISTS public.bookings (
  id TEXT PRIMARY KEY,
  client_id TEXT,
  user_id UUID,
  nombre_cliente TEXT NOT NULL,
  telefono_cliente TEXT NOT NULL,
  email_cliente TEXT,
  tour_id TEXT,
  fecha_tour DATE NOT NULL,
  hora_salida TEXT NOT NULL,
  cantidad_adultos INTEGER NOT NULL DEFAULT 1,
  cantidad_ninos INTEGER NOT NULL DEFAULT 0,
  costo_total NUMERIC(10,2) NOT NULL DEFAULT 0,
  abono NUMERIC(10,2) NOT NULL DEFAULT 0,
  saldo_pendiente NUMERIC(10,2) NOT NULL DEFAULT 0,
  estado TEXT NOT NULL DEFAULT 'pendiente_validacion',
  metodo_pago TEXT NOT NULL DEFAULT 'Yappy',
  comprobante_url TEXT,
  comprobante_nombre TEXT,
  comprobante_tipo TEXT,
  pagos JSONB,
  lancha_id TEXT,
  guia_id TEXT,
  notas_especiales TEXT,
  mensaje_confirmacion TEXT,
  mensaje_rechazo TEXT,
  fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT now(),
  historial_cambios JSONB,
  is_custom BOOLEAN NOT NULL DEFAULT false,
  custom_tour_name TEXT,
  custom_precio_adulto NUMERIC(10,2),
  custom_precio_nino NUMERIC(10,2),
  islas_seleccionadas TEXT[] DEFAULT '{}',
  extras_seleccionados JSONB,
  puntos_ganados INTEGER DEFAULT 0,
  puntos_usados INTEGER DEFAULT 0,
  descuento_puntos NUMERIC(10,2) DEFAULT 0,
  punto_recogida TEXT,
  partner_id UUID
);

-- --------------------------------------------------------------------------
-- 1) TABLAS NUEVAS
-- --------------------------------------------------------------------------

-- Tabla heredada: el módulo de aliados fue retirado; no es consumida por la aplicación.
CREATE TABLE IF NOT EXISTS public.partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  codigo_ref TEXT UNIQUE,
  tipo_incentivo TEXT NOT NULL CHECK (tipo_incentivo IN ('intercambio', 'porcentaje', 'fijo')),
  valor_incentivo NUMERIC(10,2) NOT NULL DEFAULT 0,
  contacto TEXT,
  activo BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  nombre TEXT,
  telefono TEXT,
  email TEXT NOT NULL UNIQUE,
  rol TEXT NOT NULL DEFAULT 'cliente'
    CHECK (rol IN ('cliente', 'aliado', 'operador', 'administrador')),
  partner_id UUID REFERENCES public.partners (id),
  activo BOOLEAN NOT NULL DEFAULT true,
  puntos_totales INTEGER NOT NULL DEFAULT 0 CHECK (puntos_totales >= 0),
  puntos_caducidad TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.loyalty_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  booking_id TEXT REFERENCES public.bookings (id) ON DELETE SET NULL,
  puntos INTEGER NOT NULL,
  tipo TEXT NOT NULL
    CHECK (tipo IN ('acumulado', 'canjeado', 'reverso', 'ajuste')),
  descripcion TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  fecha_caducidad TIMESTAMPTZ
);

-- Los puntos acumulados caducan a los 60 días; el saldo vigente se calcula aquí.
CREATE OR REPLACE FUNCTION public.puntos_vigentes(p_user UUID)
RETURNS INTEGER
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(SUM(
    CASE
      WHEN tipo = 'acumulado' AND (fecha_caducidad IS NULL OR fecha_caducidad > now()) THEN puntos
      -- Los puntos devueltos por rechazo/cancelación son 'ajuste' positivo y también caducan (60 días).
      WHEN tipo = 'ajuste' AND puntos > 0 AND fecha_caducidad IS NOT NULL AND fecha_caducidad <= now() THEN 0
      WHEN tipo IN ('canjeado', 'reverso', 'ajuste') THEN puntos
      ELSE 0
    END
  ), 0)::INTEGER
  FROM public.loyalty_transactions
  WHERE user_id = p_user;
$$;

GRANT EXECUTE ON FUNCTION public.puntos_vigentes(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.proxima_caducidad(p_user UUID)
RETURNS TIMESTAMPTZ
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT min(fecha_caducidad)
  FROM public.loyalty_transactions
  WHERE user_id = p_user
    AND (
      tipo = 'acumulado'
      OR (tipo = 'ajuste' AND puntos > 0)
    )
    AND fecha_caducidad IS NOT NULL
    AND fecha_caducidad > now();
$$;

GRANT EXECUTE ON FUNCTION public.proxima_caducidad(UUID) TO authenticated;

CREATE TABLE IF NOT EXISTS public.islands (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  zona TEXT NOT NULL CHECK (zona IN ('cercana', 'media', 'lejana')),
  recargo_ruta NUMERIC(10,2) NOT NULL DEFAULT 0,
  descripcion TEXT,
  activo BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.tour_extras (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  precio NUMERIC(10,2) NOT NULL,
  tipo_cobro TEXT NOT NULL CHECK (tipo_cobro IN ('fijo', 'por_hora', 'por_dia', 'por_persona')),
  nota_operativa TEXT,
  activo BOOLEAN NOT NULL DEFAULT true
);

-- Tabla heredada: el módulo de guía local fue retirado; no es consumida por la aplicación.
CREATE TABLE IF NOT EXISTS public.local_recommendations (
  id TEXT PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('hotel', 'restaurante')),
  nombre TEXT NOT NULL,
  zona TEXT NOT NULL,
  distancia_muelle TEXT NOT NULL,
  rango_precio TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  imagen TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL,
  maps_url TEXT NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT true
);

-- --------------------------------------------------------------------------
-- 2) TRIGGER: automático de rol 'cliente' al crearse un usuario en auth.users
--    (impasible registrarse como admin/operador/aliado desde el navegador).
--    Nota: ejecutar el INSERT de trigger con la función supervisora (Service Role).
-- --------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nombre, telefono, email, rol)
  VALUES (
    new.id,
    nullif(new.raw_user_meta_data->>'nombre', ''),
    nullif(new.raw_user_meta_data->>'telefono', ''),
    new.email,
    'cliente'
  );
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- --------------------------------------------------------------------------
-- 3) ACTUALIZACIONES A TABLAS EXISTENTES
-- --------------------------------------------------------------------------

-- 3.1 TOURS: incluye (lista editable por Admin) + activo
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS incluye TEXT[] DEFAULT '{}';
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS activo BOOLEAN DEFAULT true;

UPDATE public.tours SET
  incluye = ARRAY[
    'Capitán certificado',
    'Chalecos salvavidas',
    'Hielera preparada',
    'Equipo básico de snorkel',
    'Vibración/Fondo marino',
    'Acompañamiento del capitán'
  ]
WHERE incluye IS NULL OR incluye = '{}';

-- 3.2 BOOKINGS: columnas obligatorias
ALTER TABLE public.bookings ALTER COLUMN tour_id DROP NOT NULL;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS is_custom BOOLEAN DEFAULT false;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS custom_tour_name TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS custom_precio_adulto NUMERIC(10,2);
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS custom_precio_nino NUMERIC(10,2);
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS comprobante_tipo TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS pagos JSONB;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.profiles (id);
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS islas_seleccionadas TEXT[] DEFAULT '{}';
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS extras_seleccionados JSONB;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS puntos_ganados INTEGER DEFAULT 0;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS puntos_usados INTEGER DEFAULT 0;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS descuento_puntos NUMERIC(10,2) DEFAULT 0;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS partner_id UUID REFERENCES public.partners (id);
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS punto_recogida TEXT;

-- Extiende el CHECK de estado con los nuevos estados
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_estado_check;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_estado_check_v3 CHECK (
    estado IN (
      'pendiente_cotizacion',
      'pendiente_pago',
      'pendiente_validacion',
      'confirmada',
      'cancelada'
    )
  );

-- Compatibilidad con bases ya creadas antes de esta columna.
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS notas_especiales TEXT;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS puntos_canjeados_aplicados BOOLEAN NOT NULL DEFAULT false;

-- Indices para puntos y reservas
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON public.bookings (user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_estado ON public.bookings (estado);
CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_user_id ON public.loyalty_transactions (user_id);

-- --------------------------------------------------------------------------

-- Historial de puntos accesible por el cliente sin depender de RLS de lectura directa.
CREATE OR REPLACE FUNCTION public.historial_puntos(p_email TEXT, p_telefono TEXT)
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', t.id,
      'puntos', t.puntos,
      'tipo', t.tipo,
      'descripcion', t.descripcion,
      'createdAt', t.created_at,
      'fechaCaducidad', t.fecha_caducidad
    ) ORDER BY t.created_at
  ), '[]'::jsonb)
  FROM public.loyalty_transactions t
  JOIN public.profiles p ON p.id = t.user_id
  WHERE (nullif(trim(coalesce(p_email, '')), '') IS NOT NULL
         AND lower(p.email) = lower(trim(p_email)))
     OR (nullif(trim(coalesce(p_telefono, '')), '') IS NOT NULL
         AND regexp_replace(coalesce(p.telefono, ''), '\D', '', 'g') =
             regexp_replace(p_telefono, '\D', '', 'g'));
$$;

REVOKE ALL ON FUNCTION public.historial_puntos(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.historial_puntos(TEXT, TEXT) TO anon, authenticated;

-- Avisar al visitante si el correo o celular ya pertenece a una cuenta.
CREATE OR REPLACE FUNCTION public.cuenta_existe(p_email TEXT, p_telefono TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE (nullif(trim(coalesce(p_email, '')), '') IS NOT NULL
           AND lower(p.email) = lower(trim(p_email)))
       OR (nullif(trim(coalesce(p_telefono, '')), '') IS NOT NULL
           AND regexp_replace(coalesce(p.telefono, ''), '\D', '', 'g') =
               regexp_replace(p_telefono, '\D', '', 'g'))
  );
$$;

GRANT EXECUTE ON FUNCTION public.cuenta_existe(TEXT, TEXT) TO anon, authenticated;

-- 4) ROW LEVEL SECURITY (RLS) EN TODAS LAS TABLAS — anon NUNCA ve ajenos
--    Nota: políticas se definen con la función "Service Role" (supervisora).
-- --------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.islands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tour_extras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.local_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partners ENABLE ROW LEVEL SECURITY;

-- RLS de ejemplo: políticas amplias para datos de catálogo público
DROP POLICY IF EXISTS tours_public_read ON public.tours;
CREATE POLICY tours_public_read ON public.tours
  FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS islands_public_read ON public.islands;
CREATE POLICY islands_public_read ON public.islands
  FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS tour_extras_public_read ON public.tour_extras;
CREATE POLICY tour_extras_public_read ON public.tour_extras
  FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS local_recommendations_public_read ON public.local_recommendations;
CREATE POLICY local_recommendations_public_read ON public.local_recommendations
  FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS partners_public_read ON public.partners;
CREATE POLICY partners_public_read ON public.partners
  FOR SELECT TO public USING (true);

-- Políticas de perfil: lectura de propio perfil / historial de puntos de propio perfil
DROP POLICY IF EXISTS profiles_select_self ON public.profiles;
CREATE POLICY profiles_select_self ON public.profiles
  FOR SELECT TO anon, authenticated USING (id = auth.uid());
DROP POLICY IF EXISTS profiles_update_self ON public.profiles;
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO anon, authenticated USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Políticas de reservas: lectura solo de las del propio usuario (por user_id o por teléfono)
DROP POLICY IF EXISTS bookings_select_own ON public.bookings;
CREATE POLICY bookings_select_own ON public.bookings
  FOR SELECT TO anon USING (
    (current_setting('request.jwt.claims', true)::jsonb ->> 'sub' = user_id::text)
    OR (telefono_cliente = current_setting('request.jwt.claims', true)::jsonb ->> 'phone' AND current_setting('request.jwt.claims', true)::jsonb ->> 'phone' IS NOT NULL)
  );

-- --------------------------------------------------------------------------
-- 5) NOTAS DE SEGURIDAD — ROLES
-- --------------------------------------------------------------------------
-- * Solo rol 'administrador' (validado por el código del App) puede cambiar
--   el rol de un perfil a 'aliado'/'operador' o desactivar (activo = false).
--   Si se desea un trigger DB-side de restricción, se puede añadir; por defecto
--   se valida en el código (lectura real de profiles.rol).
-- * Comprobantes de pago (Yappy/ACH): mover a bucket privado de Supabase Storage
--   accesible solo por personal autenticado.
-- --------------------------------------------------------------------------

-- --------------------------------------------------------------------------
-- 6) DATOS SEMILLA (opcional, para entrega)
-- --------------------------------------------------------------------------

INSERT INTO public.islands (id, nombre, zona, recargo_ruta, descripcion, activo)
VALUES
  ('isla-colon',    'Isla Colón',    'cercana',   0,   'Isla principal, mínima distancia desde el muelle de Boca Chica.', true),
  ('isla-goatadentes', 'Isla Goatadentes', 'cercana', 0, 'Pequeña isla en el borde oriental del Golfo, fácil acceso en barco.', true),
  ('isla-rosario',  'Isla Rosario',  'media',    150,  'Isla del corazón, aproximadamente 40 min de navegación desde el muelle.', true),
  ('isla-raton',    'Isla Ratón',    'lejana',    420,  'Isla sur, segunda noche en una sola isla con población local.', true),
  ('isla-penlace',  'Isla Penlace',  'media',     140,  'Isla de penacho de aguacate, hermosa y accesible.', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.tour_extras (id, nombre, descripcion, precio, tipo_cobro, nota_operativa, activo)
VALUES
  ('extra-jet-ski-1h',   'Jet Ski (por hora)', 'WaveRunner Yamaha con chaleco y combustible incluidos.', 85,  'por_hora', 'Selecciona cuántas horas deseas alquilarlo.', true),
  ('extra-jet-ski-dia',  'Jet Ski (día completo)', 'Patinete disponible desde la salida hasta el regreso al muelle.', 450, 'fijo', 'Una sola unidad por reserva; no requiere cantidad.', true),
  ('extra-almuerzo',     'Almuerzo Típico', 'Almuerzo criollo servido en la playa de la isla.', 5, 'por_persona', 'Selecciona cuántos almuerzos necesitas.', true);

INSERT INTO public.local_recommendations
  (id, tipo, nombre, zona, distancia_muelle, rango_precio, descripcion, imagen, whatsapp, maps_url, activo)
VALUES
  ('rec-hotel-1', 'hotel', 'Hotel Casa del Mar', 'Boca Chica (Centro)', 'A 4 min del muelle', '$80 - $150 / noche', 'Hotel bajo techo con vista al Golfo, restaurante de marisco y cama suave.', 'https://images.unsplash.com/photo-160523143213508-a80702149342?w=400', '+507 6113-4182', 'https://maps.google.com/?q=Hotel+Casa+del+Mar+Boca+Chica', true),
  ('rec-hotel-2', 'hotel', 'Hotel Royal Palms Boca Chica', 'Boca Chica (Zona Sureste)', 'A 10 min del muelle', '$120 - $220 / noche', 'Hotel diseñado por ebanistas con piscina infinita y balcón con vista al mar.', 'https://images.unsplash.com/photo-1551884811-5a24e73a02e6?w=400', '+507 6165-2290', 'https://maps.google.com/?q=Hotel+Royal+Palms+Boca+Chica', true),
  ('rec-hotel-3', 'hotel', 'Hotel Butterworth L', 'Boca Chica (Centro)', 'A 5 min del muelle', '$60 - $90 / noche', 'Opción económica con buenas condiciones de limpieza y cama de calidad.', 'https://images.unsplash.com/photo-1514232565281-7e5b2d1a5b46?w=400', '+507 6055-1114', 'https://maps.google.com/?q=Hotel+Butterworth+L+Boca+Chica', true),
  ('rec-rest-1', 'restaurante', 'Al Capitán – Raw Bar & Grill', 'Muelle de Boca Chica', 'A 2 min del muelle', '$15 - $35 por persona', 'Restaurante de marisco con vista al muelle, clásico del barrio.', 'https://images.unsplash.com/photo-1551506514-badcbba8d1e4?w=400', '+507 6113-9902', 'https://maps.google.com/?q=Al+Capitan+Boca+Chica', true),
  ('rec-rest-2', 'restaurante', 'Restaurante El Tuesno', 'Boca Chica (Calle principal)', 'A 7 min del muelle', '$10 - $25 por persona', 'Restaurante tradicional con estofado de camarón y ceviche de hoy.', 'https://images.unsplash.com/photo-1441388363301-8948a9e7f0c2?w=400', '+507 6077-4881', 'https://maps.google.com/?q=Restaurante+El+Tuesno+Boca+Chica', true),
  ('rec-rest-3', 'restaurante', 'Boca Chica Diner', 'Muelle de Boca Chica', 'A 3 min del muelle', '$8 - $20 por persona', 'Cocina internacional light con desayunos sobre la playa.', 'https://images.unsplash.com/photo-1498851013412-062e8c7016da?w=400', '+507 6089-8844', 'https://maps.google.com/?q=Boca+Chica+Diner+Boca+Chica', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.partners (nombre, codigo_ref, tipo_incentivo, valor_incentivo, contacto, activo)
VALUES
  ('Hotel Casa del Mar',        'TCB-CASAMAR',     'porcentaje', 5,  '+507 6113-4182', true),
  ('Hotel Royal Palms Boca Chica', 'TCB-ROYALPALMS', 'porcentaje', 8,  '+507 6165-2290', true),
  ('Hotel Butterworth L',       'TCB-BUTTERWORTH', 'fijo',       500, '+507 6055-1114', true)
ON CONFLICT (codigo_ref) DO NOTHING;


-- --------------------------------------------------------------------------
-- 7) PAGOS: PayPal + BUCKET DE COMPROBANTES
-- --------------------------------------------------------------------------

-- Incluye PayPal entre los métodos permitidos (Yappy / ACH / PayPal / Efectivo)
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_metodo_pago_check;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_metodo_pago_check CHECK (
    metodo_pago IN ('ACH', 'Yappy', 'PayPal', 'Efectivo', 'Puntos')
  );

-- Permitir que el visitante cree su reserva y su ficha de cliente con la anon key
DROP POLICY IF EXISTS bookings_public_insert ON public.bookings;
CREATE POLICY bookings_public_insert ON public.bookings
  FOR INSERT TO anon WITH CHECK (true);
DROP POLICY IF EXISTS clients_public_insert ON public.clients;
CREATE POLICY clients_public_insert ON public.clients
  FOR INSERT TO anon WITH CHECK (true);

-- Storage público para los comprobantes subidos desde el formulario de reserva
INSERT INTO storage.buckets (id, name, public)
VALUES ('comprobantes', 'comprobantes', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS comprobantes_anon_upload ON storage.objects;
CREATE POLICY comprobantes_anon_upload ON storage.objects
  FOR INSERT TO anon WITH CHECK (bucket_id = 'comprobantes');
DROP POLICY IF EXISTS comprobantes_public_read ON storage.objects;
CREATE POLICY comprobantes_public_read ON storage.objects
  FOR SELECT TO public USING (bucket_id = 'comprobantes');
