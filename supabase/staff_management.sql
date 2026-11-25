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

  v_uid := gen_random_uuid();

  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position)
  INTO v_cols
  FROM information_schema.columns
  WHERE table_schema = 'auth' AND table_name = 'users'
    AND coalesce(is_generated, 'NEVER') <> 'ALWAYS';

  EXECUTE format(
    'INSERT INTO auth.users (%s) SELECT %s FROM jsonb_populate_record(NULL::auth.users, $1)',
    v_cols, v_cols
  ) USING jsonb_build_object(
    'id', v_uid,
    'instance_id', '00000000-0000-0000-0000-000000000000',
    'aud', 'authenticated',
    'role', 'authenticated',
    'email', p_email,
    'encrypted_password', extensions.crypt(p_password, extensions.gen_salt('bf')),
    'email_confirmed_at', now(),
    'created_at', now(),
    'updated_at', now(),
    'raw_app_meta_data', jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    'raw_user_meta_data', '{}'::jsonb,
    'confirmation_token', '',
    'recovery_token', '',
    'email_change_token_new', '',
    'email_change', '',
    'phone_change', '',
    'phone_change_token', '',
    'reauthentication_token', ''
  );

  INSERT INTO public.profiles (id, email, nombre, rol, activo, puntos_totales, debe_cambiar_contrasena)
  VALUES (v_uid, p_email, p_nombre, p_rol, true, 0, true);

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

-- Verificación: ejecutar con sesión de administrador:
-- select public.crear_usuario_staff('nuevo@correo.com','Temp1234!','operador','Nombre');
