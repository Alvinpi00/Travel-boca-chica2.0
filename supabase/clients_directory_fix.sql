-- ============================================================================
-- TRAVEL BOCA CHICA — DIRECTORIO DE CLIENTES (corrección de registro)
-- Ejecutar en Supabase SQL Editor DESPUÉS de schema.sql y hardening.sql.
-- No borra datos: solo hace que los clientes registrados se guarden y se vean
-- en el panel de operador/administrador.
-- Compatible con tablas `clients` preexistentes (id bigint autogenerado).
-- ============================================================================

-- 1) Columnas que usa el panel. En proyectos antiguos no existen.
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS notas TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS registrado_por TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS fecha_registro DATE DEFAULT CURRENT_DATE;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- El teléfono es opcional en el formulario de registro.
ALTER TABLE public.clients ALTER COLUMN telefono DROP NOT NULL;

-- En esquemas donde id es TEXT sin default, se genera automáticamente.
-- (En el esquema real de este proyecto id ya es bigint identity y no se toca.)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'clients'
      AND column_name = 'id'
      AND data_type = 'text'
      AND column_default IS NULL
  ) THEN
    ALTER TABLE public.clients
      ALTER COLUMN id SET DEFAULT 'cli-' || replace(gen_random_uuid()::text, '-', '');
  END IF;
END $$;

-- El directorio se deduplica por correo/teléfono en la RPC; el teléfono no
-- debe ser UNIQUE (los visitantes pueden dejarlo vacío al crear su cuenta).
DO $$
DECLARE
  v_constraint TEXT;
BEGIN
  SELECT conname INTO v_constraint
  FROM pg_constraint
  WHERE conrelid = 'public.clients'::regclass
    AND contype = 'u'
    AND conkey = ARRAY[(
      SELECT attnum FROM pg_attribute
      WHERE attrelid = 'public.clients'::regclass AND attname = 'telefono'
    )]::smallint[];
  IF v_constraint IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.clients DROP CONSTRAINT %I', v_constraint);
  END IF;
END $$;

-- 2) Helper de rol reutilizable por las políticas (evita recursión RLS).
CREATE OR REPLACE FUNCTION public.es_staff(p_uid UUID)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = p_uid AND activo = true AND rol IN ('administrador', 'operador', 'aliado')
  );
$$;
REVOKE ALL ON FUNCTION public.es_staff(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.es_staff(UUID) TO anon, authenticated;

-- 3) Permisos: el visitante puede crear su ficha; el equipo puede leerla,
--    editarla y (solo administradores) borrarla.
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
GRANT INSERT ON public.clients TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clients TO authenticated;
REVOKE SELECT ON public.clients FROM anon;

DROP POLICY IF EXISTS clients_insert_public ON public.clients;
CREATE POLICY clients_insert_public ON public.clients
  FOR INSERT TO anon WITH CHECK (true);

DROP POLICY IF EXISTS clients_insert_authenticated ON public.clients;
CREATE POLICY clients_insert_authenticated ON public.clients
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS clients_select_staff ON public.clients;
CREATE POLICY clients_select_staff ON public.clients
  FOR SELECT TO authenticated USING (public.es_staff(auth.uid()));

DROP POLICY IF EXISTS clients_update_staff ON public.clients;
CREATE POLICY clients_update_staff ON public.clients
  FOR UPDATE TO authenticated
  USING (public.es_staff(auth.uid()))
  WITH CHECK (public.es_staff(auth.uid()));

DROP POLICY IF EXISTS clients_delete_admin ON public.clients;
CREATE POLICY clients_delete_admin ON public.clients
  FOR DELETE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND activo = true AND rol = 'administrador'
    )
  );

-- 4) RPC segura: crea o actualiza una ficha, deduplicando por id, correo o
--    teléfono. Funciona con anon y con authenticated, y con id TEXT o bigint.
CREATE OR REPLACE FUNCTION public.registrar_cliente(
  p_id TEXT,
  p_nombre TEXT,
  p_telefono TEXT DEFAULT NULL,
  p_email TEXT DEFAULT NULL,
  p_notas TEXT DEFAULT NULL,
  p_registrado_por TEXT DEFAULT 'web'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id TEXT;
  v_fila public.clients;
  v_tel TEXT := regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g');
  v_mail TEXT := lower(btrim(coalesce(p_email, '')));
BEGIN
  IF btrim(coalesce(p_nombre, '')) = '' THEN
    RAISE EXCEPTION 'El nombre del cliente es obligatorio';
  END IF;

  IF btrim(coalesce(p_id, '')) <> '' THEN
    SELECT c.id::text INTO v_id FROM public.clients c
    WHERE c.id::text = btrim(p_id);
  END IF;

  IF v_id IS NULL AND v_mail <> '' THEN
    SELECT c.id::text INTO v_id FROM public.clients c
    WHERE lower(btrim(coalesce(c.email, ''))) = v_mail
    ORDER BY coalesce(c.fecha_registro, c.created_at::date) DESC NULLS LAST
    LIMIT 1;
  END IF;

  IF v_id IS NULL AND v_tel <> '' THEN
    SELECT c.id::text INTO v_id FROM public.clients c
    WHERE regexp_replace(coalesce(c.telefono, ''), '\D', '', 'g') = v_tel
    ORDER BY coalesce(c.fecha_registro, c.created_at::date) DESC NULLS LAST
    LIMIT 1;
  END IF;

  IF v_id IS NOT NULL THEN
    UPDATE public.clients c
       SET nombre = btrim(p_nombre),
           telefono = coalesce(nullif(btrim(p_telefono), ''), c.telefono),
           email = coalesce(nullif(btrim(p_email), ''), c.email),
           notas = coalesce(nullif(btrim(p_notas), ''), c.notas),
           registrado_por = coalesce(nullif(btrim(p_registrado_por), ''), c.registrado_por)
     WHERE c.id::text = v_id
    RETURNING c.* INTO v_fila;
  ELSE
    INSERT INTO public.clients
      (nombre, telefono, email, notas, fecha_registro, registrado_por)
    VALUES
      (btrim(p_nombre),
       nullif(btrim(p_telefono), ''),
       nullif(btrim(p_email), ''),
       nullif(btrim(p_notas), ''),
       CURRENT_DATE,
       coalesce(nullif(btrim(p_registrado_por), ''), 'web'))
    RETURNING * INTO v_fila;
  END IF;

  RETURN to_jsonb(v_fila);
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_cliente(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.registrar_cliente(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT)
  TO anon, authenticated;

-- 5) Realtime: para que el directorio se actualice en el panel abierto.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'clients'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.clients;
  END IF;
END $$;

-- 6) Recuperar las cuentas de cliente creadas ANTES de esta corrección:
--    esos registros están en auth.users/profiles pero no llegaron a `clients`.
--    Se crea su ficha sin duplicar correos ni teléfonos ya existentes.
INSERT INTO public.clients (nombre, telefono, email, notas, fecha_registro, registrado_por)
SELECT
  coalesce(nullif(btrim(p.nombre), ''), split_part(p.email, '@', 1)),
  coalesce(nullif(btrim(p.telefono), ''), ''),
  p.email,
  NULL,
  CURRENT_DATE,
  'web'
FROM public.profiles p
WHERE p.rol = 'cliente'
  AND NOT EXISTS (
    SELECT 1 FROM public.clients c
    WHERE lower(btrim(coalesce(c.email, ''))) = lower(btrim(p.email))
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.clients c
    WHERE nullif(btrim(p.telefono), '') IS NOT NULL
      AND regexp_replace(coalesce(c.telefono, ''), '\D', '', 'g') =
          regexp_replace(p.telefono, '\D', '', 'g')
  );

-- 7) Recuperar también a los clientes que reservaron SIN cuenta (invitados).
--    Sus reservas tienen user_id NULL y no tienen perfil, por lo que el bloque 6
--    no los incluye. Se crea una ficha por correo/teléfono sin duplicados.
INSERT INTO public.clients (nombre, telefono, email, notas, fecha_registro, registrado_por)
SELECT s.nombre, s.telefono, s.email, NULL, CURRENT_DATE, 'invitado'
FROM (
  SELECT DISTINCT ON (
           lower(btrim(coalesce(b.email_cliente, ''))),
           regexp_replace(coalesce(b.telefono_cliente, ''), '\D', '', 'g')
         )
         btrim(coalesce(b.nombre_cliente, '')) AS nombre,
         nullif(btrim(coalesce(b.telefono_cliente, '')), '') AS telefono,
         nullif(lower(btrim(coalesce(b.email_cliente, ''))), '') AS email,
         lower(btrim(coalesce(b.email_cliente, ''))) AS mail_key,
         regexp_replace(coalesce(b.telefono_cliente, ''), '\D', '', 'g') AS tel_key
    FROM public.bookings b
   WHERE b.user_id IS NULL
     AND btrim(coalesce(b.nombre_cliente, '')) <> ''
   ORDER BY mail_key, tel_key, b.created_at DESC
) s
WHERE NOT EXISTS (
  SELECT 1 FROM public.clients c
  WHERE (s.mail_key <> '' AND lower(btrim(coalesce(c.email, ''))) = s.mail_key)
     OR (s.tel_key <> '' AND regexp_replace(coalesce(c.telefono, ''), '\D', '', 'g') = s.tel_key)
);

-- Verificación rápida (SQL Editor):
--   SELECT count(*) FROM public.clients;
--   SELECT public.registrar_cliente(NULL, 'Cliente Prueba', '+507 6000-0000', 'prueba@ejemplo.com', NULL, 'web');
