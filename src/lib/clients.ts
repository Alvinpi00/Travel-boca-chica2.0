import { supabase } from './supabase';

/** ID temporal para fichas que aún no se pudieron guardar en Supabase. */
export const generarIdCliente = (): string =>
  'cli-' + (
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.floor(Math.random() * 1000000)}`
  );

export interface DatosCliente {
  nombre: string;
  telefono?: string | null;
  email?: string | null;
  notas?: string | null;
  registradoPor?: 'operador' | 'administrador' | 'invitado' | 'web';
  /** Si se indica, actualiza esa ficha en lugar de crear una nueva. */
  id?: string | null;
}

interface ResultadoCliente {
  id: string;
  error?: string;
}

const extraerId = (data: any): string | undefined => {
  if (data === null || data === undefined) return undefined;
  if (typeof data === 'object' && !Array.isArray(data)) {
    return data.id !== undefined && data.id !== null ? String(data.id) : undefined;
  }
  if (Array.isArray(data)) return extraerId(data[0]);
  return String(data);
};

/**
 * Inserta una ficha dejando que la BD genere el id. En esquemas donde `id` es
 * TEXT sin valor por defecto se reintenta con un id generado aquí.
 */
const insertarCliente = async (payload: Record<string, any>, idFallback: string) => {
  const sinId = await supabase!.from('clients').insert(payload).select('id').single();
  if (!sinId.error) return sinId;
  const msg = String(sinId.error.message || '');
  if (/null value in column "id"|column "id" of relation/.test(msg)) {
    return supabase!.from('clients').insert({ id: idFallback, ...payload }).select('id').single();
  }
  return sinId;
};

/**
 * Guarda una ficha en el directorio centralizado (`public.clients`).
 *
 * Usa la RPC `registrar_cliente` cuando ya se ejecutó el script de corrección:
 * funciona con sesión iniciada o sin ella y evita duplicados por email/teléfono.
 * Si la RPC aún no existe, usa insert/update directo compatible con el esquema
 * actual de la base de datos (id bigint autogenerado, sin columnas extra).
 */
export async function guardarClienteEnDirectorio(datos: DatosCliente): Promise<ResultadoCliente> {
  const idFallback = datos.id || generarIdCliente();

  if (!supabase) {
    return { id: idFallback, error: 'Supabase no está configurado (guardado solo local).' };
  }

  const { data, error: rpcError } = await supabase.rpc('registrar_cliente', {
    p_id: datos.id || null,
    p_nombre: datos.nombre.trim(),
    p_telefono: datos.telefono?.trim() || null,
    p_email: datos.email?.trim() || null,
    p_notas: datos.notas?.trim() || null,
    p_registrado_por: datos.registradoPor || 'web',
  });

  if (!rpcError) {
    return { id: extraerId(data) || idFallback };
  }

  // Compatibilidad con proyectos que todavía no ejecutaron clients_directory_fix.sql.
  // Solo se envían columnas presentes tanto en el esquema antiguo como en el nuevo.
  const payload = {
    nombre: datos.nombre.trim(),
    // telefono es NOT NULL en el esquema actual: cadena vacía si no se indicó.
    telefono: datos.telefono?.trim() || '',
    email: datos.email?.trim() || null,
  };

  let idFinal = idFallback;
  let mensajeError: string | undefined;

  if (datos.id) {
    const actualizacion = await supabase
      .from('clients')
      .update(payload)
      .eq('id', datos.id)
      .select('id')
      .maybeSingle();

    if (!actualizacion.error && actualizacion.data) {
      idFinal = String(actualizacion.data.id);
    } else if (actualizacion.error && /invalid input syntax|bigint/.test(String(actualizacion.error.message))) {
      // Era un id local (cli-...): crear la ficha en la BD con id numérico.
      const insercion = await insertarCliente(payload, idFallback);
      mensajeError = insercion.error?.message;
      if (!mensajeError && insercion.data) idFinal = String(insercion.data.id);
    } else {
      mensajeError = actualizacion.error?.message;
      if (!mensajeError) {
        const insercion = await insertarCliente(payload, idFallback);
        mensajeError = insercion.error?.message;
        if (!mensajeError && insercion.data) idFinal = String(insercion.data.id);
      }
    }
  } else {
    const insercion = await insertarCliente(payload, idFallback);
    mensajeError = insercion.error?.message;
    if (!mensajeError && insercion.data) idFinal = String(insercion.data.id);
  }

  return mensajeError ? { id: idFinal, error: mensajeError } : { id: idFinal };
}

/** Elimina la ficha del directorio centralizado. */
export async function eliminarClienteDelDirectorio(id: string): Promise<string | undefined> {
  if (!supabase) return undefined;
  const { error } = await supabase.from('clients').delete().eq('id', id);
  return error?.message;
}
