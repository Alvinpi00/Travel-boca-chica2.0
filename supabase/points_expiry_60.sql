-- ============================================================================
-- TRAVEL BOCA CHICA — VIGENCIA DE PUNTOS: 90 → 60 DÍAS
-- Ejecutar en Supabase SQL Editor (es idempotente: puede repetirse).
-- Actualiza los movimientos ya existentes y el próximo vencimiento guardado
-- en los perfiles. No borra puntos: solo acorta su fecha de caducidad.
-- ============================================================================

-- 0) Columnas necesarias (para bases creadas antes de la vigencia de puntos).
ALTER TABLE public.loyalty_transactions
  ADD COLUMN IF NOT EXISTS fecha_caducidad TIMESTAMPTZ;
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS puntos_caducidad TIMESTAMPTZ;

-- 1) Todas las acumulaciones pasan a vencer 60 días después de acreditadas.
--    (created_at es la fecha en que se insertó el movimiento.)
UPDATE public.loyalty_transactions
SET fecha_caducidad = created_at + interval '60 days'
WHERE tipo = 'acumulado';

-- 2) Recalcular la fecha de vencimiento que se muestra en cada perfil.
UPDATE public.profiles p
SET puntos_caducidad = v.min_caducidad
FROM (
  SELECT user_id, min(fecha_caducidad) AS min_caducidad
  FROM public.loyalty_transactions
  WHERE (tipo = 'acumulado' OR (tipo = 'ajuste' AND puntos > 0))
    AND fecha_caducidad IS NOT NULL
    AND fecha_caducidad > now()
  GROUP BY user_id
) v
WHERE p.id = v.user_id;

-- 3) Perfiles sin acumulaciones vigentes no deben mostrar vencimiento.
UPDATE public.profiles p
SET puntos_caducidad = NULL
WHERE NOT EXISTS (
  SELECT 1 FROM public.loyalty_transactions t
  WHERE t.user_id = p.id
    AND (t.tipo = 'acumulado' OR (t.tipo = 'ajuste' AND t.puntos > 0))
    AND t.fecha_caducidad IS NOT NULL
    AND t.fecha_caducidad > now()
);

-- 4) Saldo vigente y próximo vencimiento (los puntos devueltos por rechazo/cancelación
--    se registran como 'ajuste' positivo y también caducan a los 60 días).
CREATE OR REPLACE FUNCTION public.puntos_vigentes(p_user UUID)
RETURNS INTEGER
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(SUM(
    CASE
      WHEN tipo = 'acumulado' AND (fecha_caducidad IS NULL OR fecha_caducidad > now()) THEN puntos
      WHEN tipo = 'ajuste' AND puntos > 0 AND fecha_caducidad IS NOT NULL AND fecha_caducidad <= now() THEN 0
      WHEN tipo IN ('canjeado', 'reverso', 'ajuste') THEN puntos
      ELSE 0
    END
  ), 0)::INTEGER
  FROM public.loyalty_transactions
  WHERE user_id = p_user;
$$;

REVOKE ALL ON FUNCTION public.puntos_vigentes(UUID) FROM PUBLIC;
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
    AND (tipo = 'acumulado' OR (tipo = 'ajuste' AND puntos > 0))
    AND fecha_caducidad IS NOT NULL
    AND fecha_caducidad > now();
$$;

REVOKE ALL ON FUNCTION public.proxima_caducidad(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.proxima_caducidad(UUID) TO authenticated;

-- Verificación rápida:
-- SELECT id, puntos, created_at, fecha_caducidad FROM public.loyalty_transactions WHERE tipo IN ('acumulado','ajuste') ORDER BY created_at DESC LIMIT 5;
-- SELECT email, puntos_totales, puntos_caducidad FROM public.profiles WHERE rol='cliente' LIMIT 5;
