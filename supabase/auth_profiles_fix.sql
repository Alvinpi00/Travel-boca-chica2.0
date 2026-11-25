-- ============================================================================
-- FIX DE SESIÓN: las políticas de profiles estaban creadas solo para el rol
-- "anon", pero después de iniciar sesión el JWT usa el rol "authenticated".
-- Resultado: el login entraba pero no podía leer su propio perfil y caía en
-- "cliente_invitado". Este script corrige eso sin borrar nada.
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_select_self ON public.profiles;
CREATE POLICY profiles_select_self ON public.profiles
  FOR SELECT TO anon, authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS profiles_update_self ON public.profiles;
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO anon, authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- El historial de puntos también se lee con la sesión iniciada
ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS loyalty_select_self ON public.loyalty_transactions;
CREATE POLICY loyalty_select_self ON public.loyalty_transactions
  FOR SELECT TO anon, authenticated
  USING (user_id = auth.uid());

-- El equipo puede ver el saldo de puntos de sus clientes.
-- OJO: la comprobación de rol se hace en una función SECURITY DEFINER para
-- evitar recursión infinita al consultar profiles desde su propia política RLS.
CREATE OR REPLACE FUNCTION public.es_staff(p_uid UUID)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = p_uid AND activo = true AND rol IN ('administrador', 'operador', 'aliado')
  );
$$;
REVOKE ALL ON FUNCTION public.es_staff(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.es_staff(UUID) TO authenticated;

DROP POLICY IF EXISTS profiles_staff_read ON public.profiles;
CREATE POLICY profiles_staff_read ON public.profiles
  FOR SELECT TO authenticated
  USING (public.es_staff(auth.uid()));

-- Verificación: tras iniciar sesión, esta consulta debe devolver el rol real.
-- select id, email, rol from public.profiles where id = auth.uid();
