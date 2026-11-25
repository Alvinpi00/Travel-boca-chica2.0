-- ============================================================================
-- TRAVEL BOCA CHICA — FLUJO DE APROBACIÓN DE PAQUETES TURÍSTICOS
-- Ejecutar DESPUÉS de schema.sql y hardening.sql. No elimina datos.
-- Operador propone (pendiente_aprobacion) → Administrador publica o rechaza.
-- ============================================================================

ALTER TABLE public.tours
  ADD COLUMN IF NOT EXISTS estado_publicacion TEXT NOT NULL DEFAULT 'publicado'
    CHECK (estado_publicacion IN ('borrador', 'pendiente_aprobacion', 'publicado', 'rechazado'));
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS motivo_rechazo TEXT;
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS propuesto_por UUID REFERENCES public.profiles (id);
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS revisado_por UUID REFERENCES public.profiles (id);
ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS revisado_at TIMESTAMPTZ;

-- Los paquetes existentes siguen visibles
UPDATE public.tours SET estado_publicacion = 'publicado' WHERE estado_publicacion IS NULL;

-- RLS: el catálogo público solo ve publicados; el equipo ve lo que le corresponde
ALTER TABLE public.tours ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tours_public_read ON public.tours;
CREATE POLICY tours_public_read ON public.tours
  FOR SELECT TO anon USING (estado_publicacion = 'publicado' AND activo IS NOT false);

DROP POLICY IF EXISTS tours_client_read ON public.tours;
CREATE POLICY tours_client_read ON public.tours
  FOR SELECT TO authenticated USING (
    estado_publicacion = 'publicado'
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true AND p.rol IN ('administrador', 'operador')
    )
  );

DROP POLICY IF EXISTS tours_admin_all ON public.tours;
CREATE POLICY tours_admin_all ON public.tours
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true AND p.rol = 'administrador'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true AND p.rol = 'administrador'
    )
  );

-- El operador solo puede proponer/editar propuestas no publicadas
DROP POLICY IF EXISTS tours_operator_insert ON public.tours;
CREATE POLICY tours_operator_insert ON public.tours
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true AND p.rol = 'operador'
    )
    AND estado_publicacion IN ('borrador', 'pendiente_aprobacion')
  );

DROP POLICY IF EXISTS tours_operator_update ON public.tours;
CREATE POLICY tours_operator_update ON public.tours
  FOR UPDATE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true AND p.rol = 'operador'
    )
    AND estado_publicacion IN ('borrador', 'pendiente_aprobacion', 'rechazado')
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.activo = true AND p.rol = 'operador'
    )
    AND estado_publicacion IN ('borrador', 'pendiente_aprobacion')
  );

CREATE INDEX IF NOT EXISTS idx_tours_estado_publicacion ON public.tours (estado_publicacion);

-- Verificación: con la anon key solo deben verse los paquetes publicados.
