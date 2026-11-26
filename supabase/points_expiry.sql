-- Puntos con caducidad de 90 días y saldo vigente calculado desde el historial.
ALTER TABLE public.loyalty_transactions
  ADD COLUMN IF NOT EXISTS fecha_caducidad TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.puntos_vigentes(p_user UUID)
RETURNS INTEGER
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(SUM(
    CASE
      WHEN tipo = 'acumulado' AND (fecha_caducidad IS NULL OR fecha_caducidad > now()) THEN puntos
      WHEN tipo IN ('canjeado', 'reverso', 'ajuste') THEN puntos
      ELSE 0
    END
  ), 0)::INTEGER
  FROM public.loyalty_transactions
  WHERE user_id = p_user;
$$;

REVOKE ALL ON FUNCTION public.puntos_vigentes(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.puntos_vigentes(UUID) TO authenticated;

-- Las acumulaciones antiguas sin fecha de caducidad se consideran vigentes 90 días desde su creación.
UPDATE public.loyalty_transactions
SET fecha_caducidad = created_at + interval '90 days'
WHERE tipo = 'acumulado' AND fecha_caducidad IS NULL;

-- Copia del próximo vencimiento en el perfil para mostrarlo aunque el historial no cargue.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS puntos_caducidad TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.proxima_caducidad(p_user UUID)
RETURNS TIMESTAMPTZ
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT min(fecha_caducidad)
  FROM public.loyalty_transactions
  WHERE user_id = p_user
    AND tipo = 'acumulado'
    AND fecha_caducidad IS NOT NULL
    AND fecha_caducidad > now();
$$;

REVOKE ALL ON FUNCTION public.proxima_caducidad(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.proxima_caducidad(UUID) TO authenticated;
