import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, MailOpen, ShieldAlert, Eye, EyeOff } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { guardarClienteEnDirectorio } from '../lib/clients';

type TipoToast = 'success' | 'error' | 'warning' | 'info';

interface RegistroViewProps {
  onRegistroExitoso: () => void;
  onToast: (message: string, type?: TipoToast) => void;
}

export default function RegistroView({ onRegistroExitoso, onToast }: RegistroViewProps) {
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verPass, setVerPass] = useState(false);
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailEnviado, setEmailEnviado] = useState(false);

  const validarFormulario = (): string => {
    if (!nombre.trim()) return 'Por favor, ingresa tu nombre completo.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Por favor, ingresa un correo electrónico válido.';
    if (telefono.trim() && !/^[+\d]{8,15}$/.test(telefono.trim())) {
      return 'Por favor, ingresa un teléfono válido (ej. +507 6689-1234).';
    }
    if (password.length < 6 || password.length > 72) {
      return 'La contraseña debe tener entre 6 y 72 caracteres.';
    }
    if (password !== passwordConfirm) return 'Las contraseñas no coinciden.';
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const msg = validarFormulario();
    if (msg) {
      setError(msg);
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase no está configurado. Configure VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.');
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            nombre: nombre.trim(),
            telefono: telefono.trim() || null,
          },
        },
      });
      if (error) throw error;
      // Borrar las celdas de confirmación temporal
      setPasswordConfirm('');
      setEmailEnviado(true);
      // El perfil (rol 'cliente') lo crea el trigger de auth.users con los
      // metadatos enviados arriba. Aquí damos de alta la ficha en el directorio
      // central para que aparezca en "Clientes" del panel de operador/admin.
      if (data?.user) {
        const { error: directorioError } = await guardarClienteEnDirectorio({
          nombre: nombre.trim(),
          telefono: telefono.trim() || null,
          email: email.trim(),
          registradoPor: 'web',
        });
        if (directorioError) {
          console.error('No se pudo registrar la ficha del cliente:', directorioError);
          onToast(`Cuenta creada, pero no se pudo agregar tu ficha al directorio: ${directorioError}`, 'warning');
        }
      }
      onToast('Cuenta creada. Revisa tu correo y confirma la dirección antes de iniciar sesión.', 'success');
    } catch (err: any) {
      setError(err?.message || 'No se pudo crear la cuenta.');
    } finally {
      setLoading(false);
    }
  };

  const reenviarConfirmacion = async () => {
    if (!email.trim() || !isSupabaseConfigured || !supabase) {
      setError('Escribe tu correo y reintenta.');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
      });
      if (error) throw error;
      onToast('Correo de confirmación reenviado.', 'success');
    } catch (err: any) {
      setError(err?.message || 'No se pudo reenviar el correo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="registro-container" className="tbc-card p-7 sm:p-9 max-w-md mx-auto w-full">
      <div className="flex flex-col gap-2 mb-5">
        <span className="tbc-section-label self-start">Mi cuenta</span>
        <div className="flex items-center gap-2">
          <MailOpen className="text-sky-600" size={20} />
          <h3 className="font-display font-bold uppercase text-ink-900 text-2xl leading-none">Crea tu cuenta</h3>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Reserva más rápido y acumula puntos: 15 puntos = $1 de crédito en tu próxima excursión.
        </p>
      </div>

      {emailEnviado && (
        <div className="p-4 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-xl text-xs mb-5 flex flex-col gap-2">
          <div className="flex items-start gap-2">
            <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-emerald-600" />
            <span className="font-bold">¡Cuenta creada! Revisa tu correo.</span>
          </div>
          <p className="leading-relaxed">
            Enviamos un enlace de confirmación a <strong className="font-mono">{email}</strong>.
            Ábrelo para activar tu cuenta; después podrás iniciar sesión y acumular puntos.
          </p>
          <button
            type="button"
            onClick={() => { void reenviarConfirmacion(); }}
            className="self-start text-[10px] font-bold text-emerald-700 hover:text-emerald-900 underline underline-offset-2 cursor-pointer"
          >
            Reenviar correo de confirmación
          </button>
          <button
            type="button"
            onClick={onRegistroExitoso}
            className="self-start text-[10px] font-bold text-slate-600 hover:text-sky-700 cursor-pointer"
          >
            Volver al inicio →
          </button>
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 text-rose-800 border border-rose-100 rounded-lg text-xs mb-4 flex items-start gap-2">
          <AlertCircle size={14} className="shrink-0 mt-0.5" />
          <span className="font-semibold">{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-500 mb-1">Nombre Completo</label>
            <input
              type="text"
              placeholder="Ej. Patricia Villalaz"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-400 transition-all"
              id="reg-nombre"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Teléfono / WhatsApp</label>
            <input
              type="tel"
              placeholder="Ej. +507 6891-1122"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-400 transition-all"
              id="reg-telefono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Correo Electrónico</label>
            <input
              type="email"
              placeholder="patricia@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-400 transition-all"
              id="reg-email"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Contraseña</label>
            <div className="relative">
              <input
                type={verPass ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 p-3 pr-11 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-400 transition-all"
                id="reg-password"
                required
              />
              <button
                type="button"
                onClick={() => setVerPass(v => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
                aria-label={verPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {verPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Confirmar Contraseña</label>
            <div className="relative">
              <input
                type={verPass ? 'text' : 'password'}
                placeholder="••••••••"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 p-3 pr-11 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-400 transition-all"
                id="reg-password-confirm"
                required
              />
              <button
                type="button"
                onClick={() => setVerPass(v => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-sky-700 hover:bg-sky-50 cursor-pointer"
                aria-label={verPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {verPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="tbc-btn w-full py-3.5 text-xs"
          id="btn-registrar"
        >
          {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
        </button>

        <button
          type="button"
          onClick={reenviarConfirmacion}
          disabled={loading || !email}
          className="w-full py-2 text-[10px] font-bold text-slate-500 hover:text-slate-800 disabled:text-slate-300 transition-colors"
          id="btn-reenviar-confirmacion"
        >
          ¿No recibiste el correo? Reenviar confirmación
        </button>
      </form>

      <div className="mt-4 flex items-start gap-2 text-[11px] text-slate-500">
        <ShieldAlert size={14} className="mt-0.5 shrink-0 text-sky-600" />
        Tus datos se usan únicamente para gestionar tus reservas y tu saldo de puntos.
      </div>
    </div>
  );
}
