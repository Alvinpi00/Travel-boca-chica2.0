-- ============================================================================
-- TRAVEL BOCA CHICA — ALTA DE PERSONAL POR ADMINISTRADOR
-- Crea usuarios reales en Supabase Auth con contraseña temporal y obliga a
-- cambiarla en el primer ingreso. Solo ejecutable por un administrador.
-- ============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS debe_cambiar_contrasena BOOLEAN NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.crear_usuario_staff(
  p_email TEXT,
  p_password TEXT,
  p_rol TEXT,
  p_nombre TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID;
  v_cols TEXT;
  r auth.users%ROWTYPE;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND rol = 'administrador' AND activo = true
  ) THEN
    RAISE EXCEPTION 'Solo el administrador puede crear accesos de personal';
  END IF;

  IF p_rol NOT IN ('administrador', 'operador', 'aliado') THEN
    RAISE EXCEPTION 'Rol no válido';
  END IF;

  IF char_length(p_password) < 8 THEN
    RAISE EXCEPTION 'La contraseña temporal debe tener al menos 8 caracteres';
  END IF;

  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = lower(p_email)) THEN
    RAISE EXCEPTION 'Ese correo ya está registrado';
  END IF;

  -- Se clona una fila válida de auth.users para no dejar columnas NOT NULL sin valor
  SELECT * INTO r FROM auth.users WHERE email = 'tbc.admin.test@gmail.com';

  v_uid := gen_random_uuid();
  r.id := v_uid;
  r.email := p_email;
  r.encrypted_password := extensions.crypt(p_password, extensions.gen_salt('bf'));
  r.email_confirmed_at := now();
  r.created_at := now();
  r.updated_at := now();
  r.confirmation_sent_at := NULL;
  r.recovery_sent_at := NULL;
  r.last_sign_in_at := NULL;
  r.confirmation_token := '';
  r.recovery_token := '';
  r.email_change_token_new := '';
  r.email_change := '';
  r.email_change_sent_at := NULL;
  r.phone := NULL;
  r.phone_confirmed_at := NULL;
  r.phone_change := '';
  r.phone_change_token := '';
  r.phone_change_sent_at := NULL;
  r.reauthentication_token := '';
  r.reauthentication_sent_at := NULL;
  r.is_sso_user := false;
  r.is_anonymous := false;

  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position)
  INTO v_cols
  FROM information_schema.columns
  WHERE table_schema = 'auth' AND table_name = 'users'
    AND coalesce(is_generated, 'NEVER') <> 'ALWAYS';

  EXECUTE format(
    'INSERT INTO auth.users (%s) SELECT %s FROM jsonb_populate_record(NULL::auth.users, $1)',
    v_cols, v_cols
  ) USING to_jsonb(r);

  -- El trigger on_auth_user_created ya creó el perfil; solo actualizamos rol y flag
  UPDATE public.profiles
     SET rol = p_rol,
         nombre = COALESCE(p_nombre, nombre),
         activo = true,
         debe_cambiar_contrasena = true
   WHERE id = v_uid;

  RETURN jsonb_build_object(
    'id', v_uid,
    'email', p_email,
    'rol', p_rol,
    'password_temporal', p_password
  );
END;
$$;

REVOKE ALL ON FUNCTION public.crear_usuario_staff(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.crear_usuario_staff(TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- ============================================================================
-- SUSPENDER / REACTIVAR PERSONAL
-- Solo el administrador puede cambiar el estado de otra cuenta de personal.
-- Un usuario suspendido no puede entrar: el login y la restauración de sesión
-- comprueban profiles.activo.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.cambiar_estado_usuario_staff(
  p_user UUID,
  p_activo BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_perfil public.profiles%ROWTYPE;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND rol = 'administrador' AND activo = true
  ) THEN
    RAISE EXCEPTION 'Solo el administrador puede gestionar accesos de personal';
  END IF;

  IF p_user = auth.uid() THEN
    RAISE EXCEPTION 'No puedes cambiar tu propio estado';
  END IF;

  SELECT * INTO v_perfil FROM public.profiles WHERE id = p_user;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El usuario no existe';
  END IF;
  IF v_perfil.rol NOT IN ('operador', 'administrador', 'aliado') THEN
    RAISE EXCEPTION 'Solo se puede suspender o reactivar personal';
  END IF;

  UPDATE public.profiles SET activo = p_activo WHERE id = p_user;

  RETURN jsonb_build_object('id', p_user, 'email', v_perfil.email, 'activo', p_activo);
END;
$$;

REVOKE ALL ON FUNCTION public.cambiar_estado_usuario_staff(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cambiar_estado_usuario_staff(UUID, BOOLEAN) TO authenticated;

-- ============================================================================
-- ELIMINAR PERSONAL
-- Borra la cuenta de Auth (el perfil y sus movimientos se eliminan en cascada).
-- Antes desvincula reservas y paquetes para no romper las claves foráneas.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.eliminar_usuario_staff(p_user UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_perfil public.profiles%ROWTYPE;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND rol = 'administrador' AND activo = true
  ) THEN
    RAISE EXCEPTION 'Solo el administrador puede eliminar accesos de personal';
  END IF;

  IF p_user = auth.uid() THEN
    RAISE EXCEPTION 'No puedes eliminar tu propia cuenta';
  END IF;

  SELECT * INTO v_perfil FROM public.profiles WHERE id = p_user;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'El usuario no existe';
  END IF;
  IF v_perfil.rol NOT IN ('operador', 'administrador', 'aliado') THEN
    RAISE EXCEPTION 'Solo se puede eliminar personal';
  END IF;

  UPDATE public.tours SET propuesto_por = NULL WHERE propuesto_por = p_user;
  UPDATE public.tours SET revisado_por = NULL WHERE revisado_por = p_user;
  UPDATE public.bookings SET user_id = NULL WHERE user_id = p_user;

  DELETE FROM auth.users WHERE id = p_user;

  RETURN jsonb_build_object('id', p_user, 'email', v_perfil.email, 'eliminado', true);
END;
$$;

REVOKE ALL ON FUNCTION public.eliminar_usuario_staff(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.eliminar_usuario_staff(UUID) TO authenticated;
