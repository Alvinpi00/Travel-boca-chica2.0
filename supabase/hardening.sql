-- ============================================================================
-- TRAVEL BOCA CHICA — ENDURECIMIENTO DE SEGURIDAD (segunda auditoría)
-- Ejecutar DESPUÉS de supabase/schema.sql, una sola vez, en SQL Editor.
-- No elimina datos. Solo activa RLS, crea políticas y funciones seguras.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) RLS en tablas con datos de clientes
-- ---------------------------------------------------------------------------
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Lectura pública directa prohibida: el tracking usa la función track_reserva
REVOKE SELECT ON public.bookings FROM anon;
REVOKE SELECT ON public.clients FROM anon;

DROP POLICY IF EXISTS bookings_insert_public ON public.bookings;
DROP POLICY IF EXISTS bookings_insert_auth ON public.bookings;
DROP POLICY IF EXISTS bookings_select_staff ON public.bookings;
DROP POLICY IF EXISTS bookings_update_staff ON public.bookings;
DROP POLICY IF EXISTS bookings_delete_admin ON public.bookings;

CREATE POLICY bookings_insert_public ON public.bookings
  FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY bookings_insert_auth ON public.bookings
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY bookings_select_staff ON public.bookings
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.activo = true
        AND p.rol IN ('administrador', 'operador', 'aliado')
    )
  );
CREATE POLICY bookings_update_staff ON public.bookings
  FOR UPDATE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true
        AND p.rol IN ('administrador', 'operador')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true
        AND p.rol IN ('administrador', 'operador')
    )
  );
CREATE POLICY bookings_delete_admin ON public.bookings
  FOR DELETE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true AND p.rol = 'administrador'
    )
  );

-- El cliente puede ver sus propias reservas tras recargar la página.
DROP POLICY IF EXISTS bookings_select_own ON public.bookings;
CREATE POLICY bookings_select_own ON public.bookings
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- El cliente puede ver sus movimientos de puntos; el staff puede ver todos para acreditar.
GRANT SELECT ON public.loyalty_transactions TO authenticated;

DROP POLICY IF EXISTS loyalty_select_own ON public.loyalty_transactions;
CREATE POLICY loyalty_select_own ON public.loyalty_transactions
  FOR SELECT TO authenticated USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true
        AND p.rol IN ('administrador', 'operador')
    )
  );

DROP POLICY IF EXISTS loyalty_insert_auth ON public.loyalty_transactions;
CREATE POLICY loyalty_insert_auth ON public.loyalty_transactions
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS clients_insert_public ON public.clients;
DROP POLICY IF EXISTS clients_select_staff ON public.clients;
CREATE POLICY clients_insert_public ON public.clients
  FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY clients_select_staff ON public.clients
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true
        AND p.rol IN ('administrador', 'operador', 'aliado')
    )
  );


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

REVOKE ALL ON FUNCTION public.cuenta_existe(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cuenta_existe(TEXT, TEXT) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2) Consulta pública de reserva SOLO por código (sin exponer la tabla)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.track_reserva(p_codigo TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_resultado JSONB;
BEGIN
  SELECT jsonb_build_object(
    'id', b.id,
    'tourId', b.tour_id,
    'fechaTour', b.fecha_tour,
    'horaSalida', b.hora_salida,
    'cantidadAdultos', b.cantidad_adultos,
    'cantidadNinos', b.cantidad_ninos,
    'estado', b.estado,
    'costoTotal', b.costo_total,
    'abono', b.abono,
    'saldoPendiente', b.saldo_pendiente,
    'metodoPago', b.metodo_pago,
    'comprobanteUrl', b.comprobante_url,
    'comprobanteNombre', b.comprobante_nombre,
    'comprobanteTipo', b.comprobante_tipo,
    'pagos', b.pagos,
    'mensajeConfirmacion', b.mensaje_confirmacion,
    'mensajeRechazo', b.mensaje_rechazo,
    'lanchaId', b.lancha_id,
    'guiaId', b.guia_id,
    'nombreCliente', b.nombre_cliente,
    'telefonoCliente', b.telefono_cliente
  )
  INTO v_resultado
  FROM public.bookings b
  WHERE upper(b.id) = upper(trim(coalesce(p_codigo, '')))
  LIMIT 1;

  RETURN v_resultado;
END;
$$;

DROP FUNCTION IF EXISTS public.track_reserva(TEXT, TEXT);

REVOKE ALL ON FUNCTION public.track_reserva(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_reserva(TEXT) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3) El cliente nunca puede cambiar su propio rol desde el navegador
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.rol IS DISTINCT FROM OLD.rol
     AND current_setting('request.jwt.claims', true)::jsonb ->> 'sub' = OLD.id::text THEN
    RAISE EXCEPTION 'No está permitido cambiar tu propio rol';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_prevent_role_escalation ON public.profiles;
CREATE TRIGGER profiles_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- ---------------------------------------------------------------------------
-- 4) Integridad de montos: evita manipulación de precios desde el frontend
--    (tolerancia para extras legítimos y descuentos por puntos)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validate_booking_amounts()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_adulto NUMERIC(10,2);
  v_nino NUMERIC(10,2);
  v_base NUMERIC(10,2);
BEGIN
  IF NEW.cantidad_adultos IS NULL OR NEW.cantidad_adultos < 1 THEN
    RAISE EXCEPTION 'Debe haber al menos un adulto';
  END IF;
  IF coalesce(NEW.cantidad_ninos, 0) < 0 THEN
    RAISE EXCEPTION 'Cantidad de niños inválida';
  END IF;
  IF NEW.costo_total < 0 OR coalesce(NEW.abono, 0) < 0 OR coalesce(NEW.saldo_pendiente, 0) < 0 THEN
    RAISE EXCEPTION 'Los montos no pueden ser negativos';
  END IF;

  SELECT precio_adulto, precio_nino INTO v_adulto, v_nino
  FROM public.tours WHERE id = NEW.tour_id;

  IF FOUND AND v_adulto IS NOT NULL THEN
    v_base := (NEW.cantidad_adultos * v_adulto) + (coalesce(NEW.cantidad_ninos, 0) * v_nino);
    IF NEW.costo_total > (v_base * 1.5) + 1000 THEN
      RAISE EXCEPTION 'El total excede el máximo permitido para este tour';
    END IF;
  END IF;

  NEW.saldo_pendiente := greatest(0, NEW.costo_total - coalesce(NEW.abono, 0));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bookings_validate_amounts ON public.bookings;
CREATE TRIGGER bookings_validate_amounts
  BEFORE INSERT OR UPDATE OF costo_total, abono, cantidad_adultos, cantidad_ninos, tour_id
  ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.validate_booking_amounts();

-- ---------------------------------------------------------------------------
-- 5) Storage: comprobantes privados (solo subida pública, lectura del equipo)
-- ---------------------------------------------------------------------------
UPDATE storage.buckets SET public = false WHERE id = 'comprobantes';

DROP POLICY IF EXISTS comprobantes_auth_upload ON storage.objects;
CREATE POLICY comprobantes_auth_upload ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'comprobantes');

DROP POLICY IF EXISTS comprobantes_public_read ON storage.objects;
DROP POLICY IF EXISTS comprobantes_staff_read ON storage.objects;
CREATE POLICY comprobantes_staff_read ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'comprobantes'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true
        AND p.rol IN ('administrador', 'operador', 'aliado')
    )
  );

-- El cliente puede ver solo el comprobante cuya ruta contenga su código de reserva.
-- La ruta se guarda como: pagos/<codigo>/<archivo>.
CREATE OR REPLACE FUNCTION public.puede_ver_comprobante(p_object_name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = (storage.foldername(p_object_name))[2]
  );
$$;

REVOKE ALL ON FUNCTION public.puede_ver_comprobante(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.puede_ver_comprobante(TEXT) TO anon, authenticated;

DROP POLICY IF EXISTS comprobantes_client_read ON storage.objects;
CREATE POLICY comprobantes_client_read ON storage.objects
  FOR SELECT TO anon USING (
    bucket_id = 'comprobantes'
    AND public.puede_ver_comprobante(name)
  );

-- Verificación rápida después de ejecutar:
--   SELECT id, estado FROM public.bookings LIMIT 1;  -- debe fallar con anon
--   SELECT public.track_reserva('TBC-A1B2-C3D4'); -- debe devolver JSON
