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

  -- Se clona una fila válida de auth.users para no dejar columnas NOT NULL sin valor.
  -- No depender de un correo fijo: si ese usuario ya no existe, quedaban aud/role
  -- en NULL y GoTrue rechazaba el inicio de sesión ("invalid login credentials").
  SELECT * INTO r FROM auth.users
   WHERE aud = 'authenticated' AND deleted_at IS NULL
   ORDER BY created_at DESC
   LIMIT 1;

  v_uid := gen_random_uuid();
  r.id := v_uid;
  r.email := p_email;
  r.encrypted_password := extensions.crypt(p_password, extensions.gen_salt('bf', 10));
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
  r.banned_until := NULL;
  r.deleted_at := NULL;

  -- GoTrue exige aud/role = 'authenticated' y estos campos para autenticar con contraseña.
  r.aud := 'authenticated';
  r.role := 'authenticated';
  r.instance_id := '00000000-0000-0000-0000-000000000000'::uuid;
  r.email_change_token_current := '';
  r.email_change_confirm_status := 0;
  r.raw_app_meta_data := COALESCE(r.raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'));
  r.raw_user_meta_data := '{"email_verified":true}'::jsonb;

  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position)
  INTO v_cols
  FROM information_schema.columns
  WHERE table_schema = 'auth' AND table_name = 'users'
    AND coalesce(is_generated, 'NEVER') <> 'ALWAYS';

  EXECUTE format(
    'INSERT INTO auth.users (%s) SELECT %s FROM jsonb_populate_record(NULL::auth.users, $1)',
    v_cols, v_cols
  ) USING to_jsonb(r);

  -- GoTrue necesita además una identidad 'email'; sin ella el login responde
  -- "Invalid login credentials" aunque el hash de la contraseña sea correcto.
  INSERT INTO auth.identities (
    id, user_id, provider_id, identity_data, provider,
    last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(), v_uid, v_uid::text,
    jsonb_build_object(
      'sub', v_uid::text,
      'email', p_email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email', now(), now(), now()
  );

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

-- ============================================================================
-- REPARACIÓN DE CUENTAS YA CREADAS
-- Los accesos de personal creados con la versión anterior tenían aud/role en
-- NULL y GoTrue no los autenticaba. Se corrige sin cambiar la contraseña.
-- ============================================================================

UPDATE auth.users u
   SET aud = 'authenticated',
       role = 'authenticated',
       raw_app_meta_data = COALESCE(u.raw_app_meta_data, '{}'::jsonb)
         || '{"provider":"email","providers":["email"]}'::jsonb,
       updated_at = now()
  FROM public.profiles p
 WHERE p.id = u.id
   AND p.rol IN ('operador', 'administrador', 'aliado')
   AND (u.aud IS NULL OR u.role IS NULL);

-- Las cuentas creadas sin identidad tampoco podían autenticar; se les crea una.
INSERT INTO auth.identities (
  id, user_id, provider_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
SELECT gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object(
         'sub', u.id::text,
         'email', u.email,
         'email_verified', true,
         'phone_verified', false
       ),
       'email', now(), now(), now()
  FROM auth.users u
  JOIN public.profiles p ON p.id = u.id
 WHERE p.rol IN ('operador', 'administrador', 'aliado')
   AND NOT EXISTS (
     SELECT 1 FROM auth.identities i WHERE i.user_id = u.id
   );

-- Resto de campos que GoTrue necesita y que el clone incompleto dejó en NULL.
UPDATE auth.users u
   SET instance_id = '00000000-0000-0000-0000-000000000000'::uuid,
       email_change_token_current = '',
       email_change_confirm_status = 0,
       raw_user_meta_data = '{"email_verified":true}'::jsonb
  FROM public.profiles p
 WHERE p.id = u.id
   AND p.rol IN ('operador', 'administrador', 'aliado')
   AND (u.instance_id IS NULL OR u.email_change_confirm_status IS NULL);

UPDATE auth.identities i
   SET identity_data = jsonb_set(i.identity_data, '{email_verified}', 'true'::jsonb)
  FROM public.profiles p
 WHERE p.id = i.user_id
   AND p.rol IN ('operador', 'administrador', 'aliado')
   AND (i.identity_data ->> 'email_verified') IS DISTINCT FROM 'true';
