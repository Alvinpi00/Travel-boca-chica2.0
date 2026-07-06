import React, { useState, useEffect, useMemo } from 'react';
import { jsPDF } from 'jspdf';
import { 
  Tour, Lancha, Guia, Booking, BookingStatus, Client, Pago
} from '../types';
import { 
  INITIAL_TOURS, INITIAL_LANCHAS, INITIAL_GUIAS, INITIAL_BOOKINGS, MOCK_CLIENTS, PAYMENT_METHODS
} from '../data/toursData';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { ImageCarousel } from './ImageCarousel';
import bocaChicaImg from '../assets/images/boca_chica_boat_island_1783313997101.jpg';
import { 
  Compass, Calendar, DollarSign, FileCheck, CheckCircle2, 
  Clock, AlertCircle, Sparkles, User, ShieldAlert,
  Search, Plus, Upload, Eye, RefreshCw, BarChart3,
  LogOut, Phone, Inbox, UserPlus, FileText, Anchor,
  Ship, UsersRound, Trash2, Lock, Unlock, File, Package, Ban, Edit2,
  Database, Copy, X, Server, HelpCircle, Check, WifiOff, ChevronDown, Download,
  PlusCircle, XCircle
} from 'lucide-react';

export default function InteractivePrototype() {
  // Simulator state: Load from local storage if exists, otherwise use initial mock data
  const [bookings, setBookings] = useState<Booking[]>(() => {
    const saved = localStorage.getItem('tbc_bookings_prod');
    return saved ? JSON.parse(saved) : INITIAL_BOOKINGS;
  });

  const [clients, setClients] = useState<Client[]>(() => {
    const saved = localStorage.getItem('tbc_clients_prod');
    return saved ? JSON.parse(saved) : MOCK_CLIENTS;
  });

  const [boats, setBoats] = useState<Lancha[]>(() => {
    const saved = localStorage.getItem('tbc_boats_prod');
    return saved ? JSON.parse(saved) : INITIAL_LANCHAS;
  });

  const [guides, setGuides] = useState<Guia[]>(() => {
    const saved = localStorage.getItem('tbc_guides_prod');
    return saved ? JSON.parse(saved) : INITIAL_GUIAS;
  });

  const [tours, setTours] = useState<Tour[]>(() => {
    const saved = localStorage.getItem('tbc_tours_prod');
    return saved ? JSON.parse(saved) : INITIAL_TOURS;
  });

  const getTourForBooking = (b: Booking): Tour => {
    if (b.isCustom) {
      return {
        id: b.tourId,
        nombre: b.customTourName || 'Tour Personalizado',
        descripcion: 'Tour diseñado a la medida del cliente.',
        duracion: 'Personalizada',
        precioAdulto: b.customPrecioAdulto || 0,
        precioNino: b.customPrecioNino || 0,
        capacidadMax: 100,
        imagen: ''
      };
    }
    return tours.find(t => t.id === b.tourId) || {
      id: 'unknown',
      nombre: 'Tour no especificado',
      descripcion: '',
      duracion: '',
      precioAdulto: 0,
      precioNino: 0,
      capacidadMax: 100,
      imagen: ''
    };
  };

  // Current persona in simulation
  const [persona, setPersona] = useState<'cliente_invitado' | 'operador' | 'administrador'>('cliente_invitado');

  // Login credentials and portal state
  const [showLoginPortal, setShowLoginPortal] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Password reset/recovery states
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);
  const [forgotPasswordStep, setForgotPasswordStep] = useState<'email' | 'code' | 'new_password'>('email');
  const [forgotPasswordCode, setForgotPasswordCode] = useState('');

  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resetPasswordConfirmValue, setResetPasswordConfirmValue] = useState('');
  const [resetPasswordLoading, setResetPasswordLoading] = useState(false);

  // Sub-tabs for each view
  const [clientSubTab, setClientSubTab] = useState<'about' | 'catalog' | 'booking_form' | 'track' | 'success'>('about');
  const [operatorSubTab, setOperatorSubTab] = useState<'dashboard' | 'validation' | 'bookings' | 'new_manual' | 'clients'>('dashboard');
  const [adminSubTab, setAdminSubTab] = useState<'dashboard' | 'validation' | 'bookings' | 'new_manual' | 'clients' | 'resources' | 'reports'>('dashboard');
  const [agendaSubTab, setAgendaSubTab] = useState<'tabla' | 'comprobantes'>('tabla');

  // --- OFFLINE SYNC QUEUE STATE AND LOGIC ---
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(0);

  const queueOfflineSync = (
    table: string,
    action: 'insert' | 'update' | 'delete',
    payload: any,
    eq?: { column: string; value: any }
  ) => {
    const queueItem = {
      id: 'sync-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      table,
      action,
      payload,
      eq,
      timestamp: Date.now()
    };
    const currentQueue = JSON.parse(localStorage.getItem('tbc_offline_queue') || '[]');
    currentQueue.push(queueItem);
    localStorage.setItem('tbc_offline_queue', JSON.stringify(currentQueue));
    setOfflineQueueCount(currentQueue.length);
  };

  const triggerQueueSync = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const currentQueue = JSON.parse(localStorage.getItem('tbc_offline_queue') || '[]');
    if (currentQueue.length === 0) return;

    const remaining: any[] = [];
    let hasFailed = false;

    for (const item of currentQueue) {
      if (hasFailed) {
        remaining.push(item);
        continue;
      }

      try {
        let query: any = supabase.from(item.table);
        if (item.action === 'insert') {
          const { error } = await query.insert(item.payload);
          if (error) throw error;
        } else if (item.action === 'update') {
          let q = query.update(item.payload);
          if (item.eq) {
            q = q.eq(item.eq.column, item.eq.value);
          }
          const { error } = await q;
          if (error) throw error;
        } else if (item.action === 'delete') {
          let q = query.delete();
          if (item.eq) {
            q = q.eq(item.eq.column, item.eq.value);
          }
          const { error } = await q;
          if (error) throw error;
        }
      } catch (err: any) {
        console.warn(`Sync failed for item ${item.id} on table ${item.table}:`, err);
        hasFailed = true;
        remaining.push(item);
      }
    }

    localStorage.setItem('tbc_offline_queue', JSON.stringify(remaining));
    setOfflineQueueCount(remaining.length);

    if (remaining.length === 0 && currentQueue.length > 0) {
      showToast('¡Se han sincronizado todos los cambios locales pendientes con el servidor!', 'success');
    }
  };

  useEffect(() => {
    const q = JSON.parse(localStorage.getItem('tbc_offline_queue') || '[]');
    setOfflineQueueCount(q.length);

    const handleOnline = () => {
      triggerQueueSync();
    };

    window.addEventListener('online', handleOnline);
    const interval = setInterval(() => {
      if (navigator.onLine) {
        triggerQueueSync();
      }
    }, 10000); // Intenta sincronizar cada 10 segundos si hay internet

    return () => {
      window.removeEventListener('online', handleOnline);
      clearInterval(interval);
    };
  }, []);

  // Listen for Supabase password recovery events
  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          setShowResetPasswordModal(true);
          setShowLoginPortal(false);
          setShowForgotPassword(false);
        }
      });
      return () => {
        subscription.unsubscribe();
      };
    }
  }, []);

  // Report period filtering states
  const [reportPeriod, setReportPeriod] = useState<'all' | 'today' | 'week' | 'month' | 'custom'>('all');
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');

  // Custom persistent notifications & dialogs to prevent iframe API blocks
  const [toast, setToast] = useState<{
    show: boolean;
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
  }>({
    show: false,
    message: '',
    type: 'success'
  });

  const [confirmDialog, setConfirmDialog] = useState<{
    show: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
  }>({
    show: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const showToast = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 4000);
  };

  const showConfirm = (title: string, message: string, onConfirm: () => void, onCancel?: () => void) => {
    setConfirmDialog({
      show: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmDialog(prev => ({ ...prev, show: false }));
      },
      onCancel: () => {
        if (onCancel) onCancel();
        setConfirmDialog(prev => ({ ...prev, show: false }));
      }
    });
  };

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('tbc_bookings_prod', JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    localStorage.setItem('tbc_clients_prod', JSON.stringify(clients));
  }, [clients]);

  useEffect(() => {
    localStorage.setItem('tbc_boats_prod', JSON.stringify(boats));
  }, [boats]);

  useEffect(() => {
    localStorage.setItem('tbc_guides_prod', JSON.stringify(guides));
  }, [guides]);

  useEffect(() => {
    localStorage.setItem('tbc_tours_prod', JSON.stringify(tours));
  }, [tours]);

  // Sync and Auto-Seed to Supabase if configured with connection diagnostics
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setSupabaseConnStatus('disconnected');
      return;
    }

    const syncAndSeed = async () => {
      try {
        setSupabaseConnStatus('checking');

        // 1. Sync & Seed TOURS
        const { data: dbTours, error: toursErr } = await supabase.from('tours').select('*');
        if (toursErr) throw toursErr;

        if (!dbTours || dbTours.length === 0) {
          // Seed tours table
          const seedPayload = INITIAL_TOURS.map(t => ({
            id: t.id,
            nombre: t.nombre,
            descripcion: t.descripcion,
            duracion: t.duracion,
            precio_adulto: t.precioAdulto,
            precio_nino: t.precioNino,
            capacidad_maxima: t.capacidadMax,
            imagen: t.imagen
          }));
          const { error: insertErr } = await supabase.from('tours').insert(seedPayload);
          if (insertErr) throw insertErr;
        } else {
          const mappedTours: Tour[] = dbTours.map((t: any) => ({
            id: t.id,
            nombre: t.nombre,
            descripcion: t.descripcion || '',
            duracion: t.duracion || 'Día entero',
            precioAdulto: Number(t.precio_adulto ?? 35),
            precioNino: Number(t.precio_nino ?? 15),
            capacidadMax: Number(t.capacidad_maxima ?? 12),
            imagen: t.imagen || '',
            imagenes: t.imagenes || (t.imagen ? [t.imagen] : [])
          }));
          setTours(mappedTours);
        }

        // 2. Sync & Seed BOATS
        const { data: dbBoats, error: boatsErr } = await supabase.from('boats').select('*');
        if (boatsErr) throw boatsErr;

        if (!dbBoats || dbBoats.length === 0) {
          const seedPayload = INITIAL_LANCHAS.map(l => ({
            id: l.id,
            nombre: l.nombre,
            capacidad: l.capacidadMax,
            estado: l.estado === 'disponible' ? 'disponible' : 'en_mantenimiento'
          }));
          const { error: insertErr } = await supabase.from('boats').insert(seedPayload);
          if (insertErr) throw insertErr;
        } else {
          const mappedBoats: Lancha[] = dbBoats.map((b: any) => ({
            id: b.id,
            nombre: b.nombre,
            capacidadMax: Number(b.capacidad ?? 12),
            estado: b.estado === 'disponible' ? 'disponible' : 'mantenimiento'
          }));
          setBoats(mappedBoats);
        }

        // 3. Sync & Seed GUIDES
        const { data: dbGuides, error: guidesErr } = await supabase.from('guides').select('*');
        if (guidesErr) throw guidesErr;

        if (!dbGuides || dbGuides.length === 0) {
          const seedPayload = INITIAL_GUIAS.map(g => ({
            id: g.id,
            nombre: g.nombre,
            estado: g.estado === 'disponible' ? 'activo' : 'inactivo'
          }));
          const { error: insertErr } = await supabase.from('guides').insert(seedPayload);
          if (insertErr) throw insertErr;
        } else {
          const mappedGuides: Guia[] = dbGuides.map((g: any) => ({
            id: g.id,
            nombre: g.nombre,
            estado: g.estado === 'activo' || g.estado === 'disponible' ? 'disponible' : 'ocupado'
          }));
          setGuides(mappedGuides);
        }

        // 4. Sync & Seed CLIENTS
        const { data: dbClients, error: clientsErr } = await supabase.from('clients').select('*');
        if (clientsErr) throw clientsErr;

        if (!dbClients || dbClients.length === 0) {
          const seedPayload = MOCK_CLIENTS.map(c => ({
            nombre: c.nombre,
            telefono: c.telefono,
            email: c.email || `${c.nombre.toLowerCase().replace(/\s+/g, '')}@gmail.com`
          }));
          const { error: insertErr } = await supabase.from('clients').insert(seedPayload);
          if (insertErr) throw insertErr;
        } else {
          const mappedClients: Client[] = dbClients.map((c: any) => ({
            id: c.id,
            nombre: c.nombre,
            telefono: c.telefono,
            email: c.email || undefined,
            fechaRegistro: c.created_at ? new Date(c.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            registradoPor: 'operador'
          }));
          setClients(mappedClients);
        }

        // 5. Sync BOOKINGS
        const { data: dbBookings, error: bookingsErr } = await supabase.from('bookings').select('*');
        if (bookingsErr) throw bookingsErr;

        if (dbBookings) {
          const mappedBookings: Booking[] = dbBookings.map((b: any) => ({
            id: b.id,
            clienteId: b.client_id || undefined,
            nombreCliente: b.nombre_cliente,
            telefonoCliente: b.telefono_cliente,
            emailCliente: b.email_cliente || undefined,
            tourId: b.tour_id,
            isCustom: b.is_custom ?? false,
            customTourName: b.custom_tour_name || undefined,
            customPrecioAdulto: b.custom_precio_adulto ? Number(b.custom_precio_adulto) : undefined,
            customPrecioNino: b.custom_precio_nino ? Number(b.custom_precio_nino) : undefined,
            fechaTour: b.fecha_tour,
            horaSalida: b.hora_salida,
            cantidadAdultos: Number(b.cantidad_adultos ?? 1),
            cantidadNinos: Number(b.cantidad_ninos ?? 0),
            costoTotal: Number(b.costo_total ?? 0),
            abono: Number(b.abono ?? 0),
            saldoPendiente: Number(b.saldo_pendiente ?? 0),
            estado: b.estado as any,
            metodoPago: b.metodo_pago as any || 'Yappy',
            comprobanteUrl: b.comprobante_url || undefined,
            comprobanteName: b.comprobante_nombre || undefined,
            comprobanteType: b.comprobante_tipo || undefined,
            pagos: b.pagos ? (typeof b.pagos === 'string' ? JSON.parse(b.pagos) : b.pagos) : [],
            lanchaId: b.lancha_id || undefined,
            guiaId: b.guia_id || undefined,
            mensajeRechazo: b.mensaje_rechazo || undefined,
            mensajeConfirmacion: b.mensaje_confirmacion || undefined,
            notasEspeciales: b.notas_especiales || undefined,
            fechaCreacion: b.created_at || new Date().toISOString(),
            historialCambios: []
          }));
          setBookings(mappedBookings);
        }

        setSupabaseConnStatus('connected');
        setSupabaseErrorDetails('');
      } catch (err: any) {
        console.error('Error sincronizando o sembrando datos en Supabase:', err);
        setSupabaseConnStatus('error');
        setSupabaseErrorDetails(err?.message || err?.details || JSON.stringify(err));
      }
    };

    syncAndSeed();

    // Subscribe to Realtime Updates
    const subscription = supabase
      .channel('realtime_bookings_channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        syncAndSeed();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'clients' }, () => {
        syncAndSeed();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);

  // Restores simulation to default seed data
  const handleResetSimulation = () => {
    showConfirm(
      'Restablecer Datos',
      '¿Desea restablecer todos los datos del sistema a los valores iniciales por defecto? Se perderán los cambios locales.',
      () => {
        setBookings(INITIAL_BOOKINGS);
        setClients(MOCK_CLIENTS);
        setBoats(INITIAL_LANCHAS);
        setGuides(INITIAL_GUIAS);
        setTours(INITIAL_TOURS);
        setClientSubTab('catalog');
        setOperatorSubTab('dashboard');
        setAdminSubTab('dashboard');
        setPersona('cliente_invitado');
        setShowLoginPortal(false);
        showToast('Sistema restablecido con éxito.', 'success');
      }
    );
  };

  // Clear absolutely all reservations and receipts to start fresh
  const handleClearAllReservations = () => {
    showConfirm(
      'Entregar Todo Limpio',
      '¿Desea eliminar TODAS las reservas y comprobantes del sistema para dejar la aplicación completamente limpia y lista para entrega?',
      async () => {
        setBookings([]);
        if (isSupabaseConfigured && supabase) {
          try {
            const { error } = await supabase.from('bookings').delete().neq('id', '');
            if (error) throw error;
            showToast('Base de datos limpia y lista para entrega.', 'success');
          } catch (err: any) {
            console.error('Error al vaciar Supabase:', err);
            showToast('Se limpiaron los datos locales, pero hubo un error al limpiar en Supabase: ' + err.message, 'warning');
          }
        } else {
          showToast('Todas las reservas locales han sido eliminadas. Sistema limpio para entrega.', 'success');
        }
      }
    );
  };

  // --- CLIENT PERSONA STATE & LOGIC ---
  const [selectedTourId, setSelectedTourId] = useState(() => tours[0]?.id || 'tour-1');
  const [selectedDate, setSelectedDate] = useState('2026-07-02');
  const [selectedTime, setSelectedTime] = useState('08:30');
  const [numAdults, setNumAdults] = useState<number | ''>(2);
  const [numKids, setNumKids] = useState<number | ''>(0);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientNotes, setClientNotes] = useState('');
  const [clientPaymentMethod, setClientPaymentMethod] = useState<'ACH' | 'Yappy' | 'Efectivo'>('Yappy');
  const [justCreatedBooking, setJustCreatedBooking] = useState<Booking | null>(null);

  // Search Reservation
  const [searchCode, setSearchCode] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [trackedBooking, setTrackedBooking] = useState<Booking | null>(null);
  const [trackError, setTrackError] = useState('');

  // Keep tracked booking in sync with main bookings state
  useEffect(() => {
    if (trackedBooking) {
      const latest = bookings.find(b => b.id === trackedBooking.id);
      if (latest && (
        latest.abono !== trackedBooking.abono ||
        latest.saldoPendiente !== trackedBooking.saldoPendiente ||
        latest.estado !== trackedBooking.estado ||
        JSON.stringify(latest.pagos) !== JSON.stringify(trackedBooking.pagos)
      )) {
        setTrackedBooking(latest);
      }
    }
  }, [bookings, trackedBooking?.id]);

  // Selected tour details for form
  const selectedTour = useMemo(() => {
    return tours.find(t => t.id === selectedTourId) || tours[0] || {
      id: 'no-tour',
      nombre: 'No hay tours disponibles',
      precioAdulto: 0,
      precioNino: 0,
      capacidadMax: 100,
      descripcion: '',
      duracion: '',
      imagen: ''
    };
  }, [selectedTourId, tours]);

  // Cost calculations
  const costCalculations = useMemo(() => {
    const costAdults = (Number(numAdults) || 0) * selectedTour.precioAdulto;
    const costKids = (Number(numKids) || 0) * selectedTour.precioNino;
    const total = costAdults + costKids;
    const abonoMinimo = total * 0.50;
    return { costAdults, costKids, total, abonoMinimo };
  }, [numAdults, numKids, selectedTour]);

  // Handle Client Booking creation
  const handleClientBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientPhone.trim()) {
      showToast('Nombre y Teléfono son campos requeridos.', 'error');
      return;
    }

    // Check availability limit
    const existingDatePax = bookings
      .filter(b => b.tourId === selectedTourId && b.fechaTour === selectedDate && b.estado !== 'cancelada')
      .reduce((sum, curr) => sum + curr.cantidadAdultos + curr.cantidadNinos, 0);

    const requestedPax = (Number(numAdults) || 0) + (Number(numKids) || 0);
    if (existingDatePax + requestedPax > selectedTour.capacidadMax) {
      showToast(`No hay suficientes cupos para esta fecha. Cupos disponibles: ${selectedTour.capacidadMax - existingDatePax}. Por favor seleccione otra fecha o reduzca la cantidad de pasajeros.`, 'error');
      return;
    }

    const uniqueId = 'TBC-' + Math.floor(1000 + Math.random() * 9000);
    const newBooking: Booking = {
      id: uniqueId,
      nombreCliente: clientName,
      telefonoCliente: clientPhone,
      emailCliente: clientEmail || undefined,
      tourId: selectedTourId,
      fechaTour: selectedDate,
      horaSalida: selectedTime,
      cantidadAdultos: Number(numAdults) || 1,
      cantidadNinos: Number(numKids) || 0,
      costoTotal: costCalculations.total,
      abono: 0,
      saldoPendiente: costCalculations.total,
      estado: 'pendiente_pago',
      metodoPago: clientPaymentMethod,
      notasEspeciales: clientNotes || undefined,
      fechaCreacion: new Date().toISOString(),
      pagos: [],
      historialCambios: [
        { fecha: new Date().toISOString(), usuario: 'Cliente Invitado (Web)', accion: 'Reserva creada en línea. Estado: Pendiente de Pago.' }
      ]
    };

    // Persist to Supabase if configured
    if (isSupabaseConfigured && supabase) {
      try {
        let dbClientId = null;
        const { data: existingCli } = await supabase
          .from('clients')
          .select('id')
          .eq('telefono', clientPhone)
          .maybeSingle();

        if (existingCli) {
          dbClientId = existingCli.id;
        } else {
          const uniqueEmail = clientEmail || `${clientName.toLowerCase().replace(/\s+/g, '')}_${clientPhone.replace(/\D/g, '') || Math.floor(1000 + Math.random() * 9000)}@gmail.com`;
          const { data: newCli, error: cliErr } = await supabase
            .from('clients')
            .insert({
              nombre: clientName,
              telefono: clientPhone,
              email: uniqueEmail
            })
            .select('id')
            .single();
          if (!cliErr && newCli) dbClientId = newCli.id;
        }

        const { error: bkErr } = await supabase
          .from('bookings')
          .insert({
            id: uniqueId,
            client_id: dbClientId,
            nombre_cliente: clientName,
            telefono_cliente: clientPhone,
            email_cliente: clientEmail || null,
            tour_id: selectedTourId,
            fecha_tour: selectedDate,
            hora_salida: selectedTime,
            cantidad_adultos: numAdults,
            cantidad_ninos: numKids,
            costo_total: costCalculations.total,
            abono: 0,
            saldo_pendiente: costCalculations.total,
            estado: 'pendiente_pago',
            metodo_pago: clientPaymentMethod,
            comprobante_url: null,
            comprobante_nombre: null,
            lancha_id: null,
            guia_id: null,
            mensaje_rechazo: null
          });

        if (bkErr) throw bkErr;
      } catch (err: any) {
        console.error('Error insertando reserva en el servidor:', err);
        const errMsg = err?.message || err?.details || JSON.stringify(err);
        showToast(`Nota: Guardado localmente. Error en Supabase: ${errMsg.substring(0, 80)}. ¿Ejecutó el script SQL con ALTER TABLE?`, 'warning');
      }
    }

    // Add to simulation database
    setBookings(prev => [newBooking, ...prev]);

    // Also register client in the list if not exists
    const clientExists = clients.some(c => c.telefono.replace(/\s+/g, '') === clientPhone.replace(/\s+/g, ''));
    if (!clientExists) {
      const newClient: Client = {
        id: 'cli-' + Math.floor(100 + Math.random() * 900),
        nombre: clientName,
        telefono: clientPhone,
        email: clientEmail || undefined,
        fechaRegistro: new Date().toISOString().split('T')[0],
        registradoPor: 'invitado',
        notas: clientNotes || undefined
      };
      setClients(prev => [...prev, newClient]);
    }

    setJustCreatedBooking(newBooking);
    setClientSubTab('success');

    // Reset form fields
    setClientName('');
    setClientPhone('');
    setClientEmail('');
    setClientNotes('');
  };

  // Mock Receipt Upload
  const [mockFileName, setMockFileName] = useState('');
  const [uploadProgress, setUploadProgress] = useState(false);
  const [customFileUrl, setCustomFileUrl] = useState('');
  const [customFileType, setCustomFileType] = useState('');

  // Operator Register Payment Modal States
  const [operatorPaymentBooking, setOperatorPaymentBooking] = useState<Booking | null>(null);
  const [opPayAmount, setOpPayAmount] = useState<number>(0);
  const [opPayMethod, setOpPayMethod] = useState<'ACH' | 'Yappy' | 'Efectivo'>('Efectivo');
  const [opPayFileUrl, setOpPayFileUrl] = useState<string>('');
  const [opPayFileName, setOpPayFileName] = useState<string>('');
  const [opPayFileType, setOpPayFileType] = useState<string>('');
  const [opPayNotes, setOpPayNotes] = useState<string>('');

  // Client Register New Payment States (when tracking)
  const [clientPayAmount, setClientPayAmount] = useState<number>(0);
  const [clientPayMethod, setClientPayMethod] = useState<'ACH' | 'Yappy' | 'Efectivo'>('Yappy');
  const [clientPayFileUrl, setClientPayFileUrl] = useState<string>('');
  const [clientPayFileName, setClientPayFileName] = useState<string>('');
  const [clientPayFileType, setClientPayFileType] = useState<string>('');
  const [clientPayNotes, setClientPayNotes] = useState<string>('');
  const [showClientPayForm, setShowClientPayForm] = useState(false);

  const handleUploadReceipt = async (bookingId: string, customUrl?: string, customName?: string, customType?: string) => {
    const fileNameToUse = customName || mockFileName || 'comprobante_yappy.png';
    const urlToUse = customUrl || 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=400&q=80';
    const typeToUse = customType || (fileNameToUse.endsWith('.pdf') ? 'application/pdf' : 'image/png');

    setUploadProgress(true);

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('bookings')
          .update({
            estado: 'pendiente_validacion',
            comprobante_url: urlToUse,
            comprobante_nombre: fileNameToUse,
            mensaje_rechazo: null
          })
          .eq('id', bookingId);

        if (error) throw error;
      } catch (err: any) {
        console.error('Error subiendo comprobante al servidor:', err);
        const errMsg = err?.message || err?.details || JSON.stringify(err);
        showToast(`Nota: Guardado localmente. Error en Supabase: ${errMsg.substring(0, 80)}.`, 'warning');
      }
    }

    setTimeout(() => {
      setUploadProgress(false);
      setBookings(prev => {
        const updated = prev.map(b => {
          if (b.id === bookingId) {
            const timestamp = new Date().toISOString();
            return {
              ...b,
              estado: 'pendiente_validacion' as const,
              comprobanteUrl: urlToUse,
              comprobanteName: fileNameToUse,
              comprobanteType: typeToUse,
              mensajeRechazo: undefined,
              historialCambios: [
                ...(b.historialCambios || []),
                { fecha: timestamp, usuario: 'Cliente Invitado', accion: `Comprobante de pago cargado (${fileNameToUse}). Estado cambiado a Pendiente de Validación.` }
              ]
            };
          }
          return b;
        });

        // Update tracking if in track tab
        const found = updated.find(b => b.id === bookingId);
        if (found) {
          setTrackedBooking(found);
        }
        return updated;
      });

      setMockFileName('');
      setCustomFileUrl('');
      setCustomFileType('');
      showToast('¡Comprobante de pago cargado con éxito! Su reserva ha sido enviada para la validación del administrador.', 'success');
    }, 1200);
  };

  const handleRecordOperatorPayment = async (
    bookingId: string,
    amount: number,
    method: 'ACH' | 'Yappy' | 'Efectivo',
    fileUrl?: string,
    fileName?: string,
    fileType?: string,
    notes?: string
  ) => {
    if (amount <= 0) {
      showToast('Por favor, ingrese un monto de abono válido mayor a cero.', 'error');
      return;
    }
    
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    if (amount > booking.saldoPendiente) {
      showToast(`El abono no puede ser mayor al saldo pendiente de $${booking.saldoPendiente.toFixed(2)}.`, 'error');
      return;
    }

    const timestamp = new Date().toISOString();
    const newPagoId = 'pago-' + Math.floor(1000 + Math.random() * 9000);
    const newPagoObj: Pago = {
      id: newPagoId,
      fecha: timestamp,
      monto: amount,
      metodo: method,
      comprobanteUrl: fileUrl || undefined,
      comprobanteName: fileName || undefined,
      comprobanteType: fileType || undefined,
      estado: 'aprobado',
      comentarios: notes || undefined
    };

    const newAbono = booking.abono + amount;
    const newSaldo = Math.max(0, booking.costoTotal - newAbono);
    const newEstado = booking.estado === 'cancelada' ? 'cancelada' : 'confirmada';

    const existingPagos = booking.pagos || [];
    const initialPagosList = [...existingPagos];
    if (initialPagosList.length === 0 && booking.comprobanteUrl) {
      initialPagosList.push({
        id: 'legacy-pago-1',
        fecha: booking.fechaCreacion,
        monto: booking.abono,
        metodo: booking.metodoPago || 'Yappy',
        comprobanteUrl: booking.comprobanteUrl,
        comprobanteName: booking.comprobanteName,
        comprobanteType: booking.comprobanteType,
        estado: 'aprobado'
      });
    }
    const updatedPagosList = [...initialPagosList, newPagoObj];

    // Save to database if configured
    if (isSupabaseConfigured && supabase) {
      try {
        const payload: any = {
          estado: newEstado,
          abono: newAbono,
          saldo_pendiente: newSaldo,
          pagos: JSON.stringify(updatedPagosList)
        };
        const { error } = await supabase
          .from('bookings')
          .update(payload)
          .eq('id', bookingId);
        if (error) {
          console.warn('Fallo al actualizar con pagos en Operador, reintentando sin pagos...', error);
          const { pagos, ...payloadNoPagos } = payload;
          const { error: retryError } = await supabase
            .from('bookings')
            .update(payloadNoPagos)
            .eq('id', bookingId);
          if (retryError) throw retryError;
        }
      } catch (err: any) {
        console.error('Error registrando abono en Supabase:', err);
        const errMsg = err?.message || err?.details || JSON.stringify(err);
        showToast(`Nota: Guardado localmente. Error en Supabase: ${errMsg.substring(0, 80)}.`, 'warning');
      }
    }

    setBookings(prev => prev.map(b => {
      if (b.id === bookingId) {
        return {
          ...b,
          estado: newEstado as any,
          abono: newAbono,
          saldoPendiente: newSaldo,
          pagos: updatedPagosList,
          historialCambios: [
            ...(b.historialCambios || []),
            {
              fecha: timestamp,
              usuario: persona === 'administrador' ? 'Administrador (Gerente)' : 'Carlos Méndez (Operador)',
              accion: `Se registró un PAGO / ABONO manual por $${amount.toFixed(2)} vía ${method}.${notes ? ` Comentario: "${notes}"` : ''} Saldo restante: $${newSaldo.toFixed(2)}. Estado: ${newEstado.toUpperCase()}.`
            } as any
          ]
        };
      }
      return b;
    }));

    showToast(`¡Abono de $${amount.toFixed(2)} registrado con éxito para la reserva ${bookingId}!`, 'success');
    
    if (trackedBooking?.id === bookingId) {
      setTrackedBooking(prev => prev ? { 
        ...prev, 
        estado: newEstado as any, 
        abono: newAbono, 
        saldoPendiente: newSaldo, 
        pagos: updatedPagosList 
      } : null);
    }
    
    // Clear states
    setOperatorPaymentBooking(null);
    setOpPayAmount(0);
    setOpPayNotes('');
    setOpPayFileUrl('');
    setOpPayFileName('');
    setOpPayFileType('');

    // Update tracking
    if (trackedBooking?.id === bookingId) {
      setTrackedBooking(prev => prev ? { ...prev, abono: newAbono, saldoPendiente: newSaldo } : null);
    }
  };

  const handleRecordClientPayment = async (
    bookingId: string,
    amount: number,
    method: 'ACH' | 'Yappy' | 'Efectivo',
    fileUrl?: string,
    fileName?: string,
    fileType?: string,
    notes?: string
  ) => {
    if (amount <= 0) {
      showToast('Por favor, ingrese un monto válido para el abono.', 'error');
      return;
    }

    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    if (amount > booking.saldoPendiente) {
      showToast(`El abono no puede superar el saldo pendiente actual de $${booking.saldoPendiente.toFixed(2)}.`, 'error');
      return;
    }

    setUploadProgress(true);

    const timestamp = new Date().toISOString();
    const newPagoId = 'pago-' + Math.floor(1000 + Math.random() * 9000);
    const newPagoObj: Pago = {
      id: newPagoId,
      fecha: timestamp,
      monto: amount,
      metodo: method,
      comprobanteUrl: fileUrl || undefined,
      comprobanteName: fileName || undefined,
      comprobanteType: fileType || undefined,
      estado: 'pendiente',
      comentarios: notes || undefined
    };

    const initialPagosListForSync = [...(booking.pagos || [])];
    if (initialPagosListForSync.length === 0 && booking.comprobanteUrl) {
      initialPagosListForSync.push({
        id: 'legacy-pago-1',
        fecha: booking.fechaCreacion,
        monto: booking.abono,
        metodo: booking.metodoPago,
        comprobanteUrl: booking.comprobanteUrl,
        comprobanteName: booking.comprobanteName,
        comprobanteType: booking.comprobanteType,
        estado: 'aprobado'
      });
    }
    const updatedPagosListForSync = [...initialPagosListForSync, newPagoObj];

    // Save to server if configured
    if (isSupabaseConfigured && supabase) {
      try {
        const payload: any = {
          estado: 'pendiente_validacion',
          comprobante_url: fileUrl || booking.comprobanteUrl,
          comprobante_nombre: fileName || booking.comprobanteName,
          mensaje_rechazo: null,
          pagos: JSON.stringify(updatedPagosListForSync)
        };

        const { error } = await supabase
          .from('bookings')
          .update(payload)
          .eq('id', bookingId);

        if (error) {
          console.warn('Fallo al actualizar con pagos, reintentando sin pagos...', error);
          const { pagos, ...payloadNoPagos } = payload;
          const { error: retryError } = await supabase
            .from('bookings')
            .update(payloadNoPagos)
            .eq('id', bookingId);
          if (retryError) throw retryError;
        }
      } catch (err: any) {
        console.error('Error enviando abono de cliente:', err);
        const errMsg = err?.message || err?.details || JSON.stringify(err);
        showToast(`Nota: Guardado localmente. Error en Supabase: ${errMsg.substring(0, 80)}.`, 'warning');
      }
    }

    setTimeout(() => {
      setUploadProgress(false);
      setBookings(prev => {
        const updated = prev.map(b => {
          if (b.id === bookingId) {
            const existingPagos = b.pagos || [];
            const initialPagosList = [...existingPagos];
            if (initialPagosList.length === 0 && b.comprobanteUrl) {
              initialPagosList.push({
                id: 'legacy-pago-1',
                fecha: b.fechaCreacion,
                monto: b.abono,
                metodo: b.metodoPago,
                comprobanteUrl: b.comprobanteUrl,
                comprobanteName: b.comprobanteName,
                comprobanteType: b.comprobanteType,
                estado: 'aprobado'
              });
            }

            return {
              ...b,
              estado: 'pendiente_validacion' as const,
              comprobanteUrl: fileUrl || b.comprobanteUrl,
              comprobanteName: fileName || b.comprobanteName,
              comprobanteType: fileType || b.comprobanteType,
              pagos: [...initialPagosList, newPagoObj],
              mensajeRechazo: undefined,
              historialCambios: [
                ...(b.historialCambios || []),
                {
                  fecha: timestamp,
                  usuario: 'Cliente',
                  accion: `Se cargó un nuevo comprobante de abono de $${amount.toFixed(2)} por ${method}.${notes ? ` Nota: "${notes}"` : ''} Sujeto a validación.`
                } as any
              ]
            };
          }
          return b;
        });

        const found = updated.find(b => b.id === bookingId);
        if (found) {
          setTrackedBooking(found);
        }
        return updated;
      });

      showToast(`¡Comprobante de abono enviado con éxito! Un administrador validará el pago pronto.`, 'success');
      
      // Clear client forms
      setClientPayAmount(0);
      setClientPayFileUrl('');
      setClientPayFileName('');
      setClientPayFileType('');
      setClientPayNotes('');
      setShowClientPayForm(false);
    }, 1000);
  };

  const handleApprovePago = async (bookingId: string, pagoId: string, approvedAmount: number) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    // Check logistical conflicts
    if (selectedValidationBooking && (resourceConflicts.boatConflict || resourceConflicts.guideConflict)) {
      const force = window.confirm('ADVERTENCIA CRÍTICA DE DUPLICIDAD LOGÍSTICA:\nEl recurso seleccionado (Lancha o Guía) ya está asignado a otra reserva CONFIRMADA en la misma fecha.\n\n¿Desea forzar la reserva asumiendo el riesgo de overbooking?');
      if (!force) return;
    }

    const timestamp = new Date().toISOString();

    const existingPagos = booking.pagos || [];
    const list = [...existingPagos];
    if (list.length === 0 && booking.comprobanteUrl) {
      list.push({
        id: 'legacy-pago-1',
        fecha: booking.fechaCreacion,
        monto: booking.abono,
        metodo: booking.metodoPago || 'Yappy',
        comprobanteUrl: booking.comprobanteUrl,
        comprobanteName: booking.comprobanteName,
        comprobanteType: booking.comprobanteType,
        estado: 'aprobado'
      });
    }

    const updatedPagos = list.map(p => {
      if (p.id === pagoId || (pagoId === 'legacy-pago-pending' && p.id === 'legacy-pago-pending')) {
        return { ...p, estado: 'aprobado' as const };
      }
      return p;
    });

    const totalApproved = updatedPagos
      .filter(p => p.estado === 'aprobado')
      .reduce((sum, p) => sum + p.monto, 0);

    const newSaldo = Math.max(0, booking.costoTotal - totalApproved);
    const hasMorePending = updatedPagos.some(p => p.estado === 'pendiente');
    const finalEstado = hasMorePending ? 'pendiente_validacion' : 'confirmada';

    const updatedBooking: Booking = {
      ...booking,
      estado: finalEstado as any,
      abono: totalApproved,
      saldoPendiente: newSaldo,
      lanchaId: valBoatId || booking.lanchaId,
      guiaId: valGuideId || booking.guiaId,
      pagos: updatedPagos,
      mensajeConfirmacion: valMessage || undefined,
      historialCambios: [
        ...(booking.historialCambios || []),
        {
          fecha: timestamp,
          usuario: 'Administrador (Gerente)',
          accion: `Se APROBÓ el pago/abono de $${approvedAmount.toFixed(2)}. Abono total acumulado: $${totalApproved.toFixed(2)}. Saldo pendiente: $${newSaldo.toFixed(2)}.`
        } as any
      ]
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const payload: any = {
          estado: finalEstado,
          lancha_id: valBoatId || booking.lanchaId || null,
          guia_id: valGuideId || booking.guiaId || null,
          abono: totalApproved,
          saldo_pendiente: newSaldo,
          pagos: JSON.stringify(updatedPagos),
          mensaje_confirmacion: valMessage || null,
          mensaje_rechazo: null
        };
        const { error } = await supabase
          .from('bookings')
          .update(payload)
          .eq('id', bookingId);
        if (error) {
          console.warn('Error updating with payments in handleApprovePago, trying without payments...', error);
          const { pagos, ...payloadNoPagos } = payload;
          const { error: retryError } = await supabase
            .from('bookings')
            .update(payloadNoPagos)
            .eq('id', bookingId);
          if (retryError) throw retryError;
        }
      } catch (err) {
        console.error('Error updating status in Supabase:', err);
      }
    }

    setBookings(prev => prev.map(b => b.id === bookingId ? updatedBooking : b));
    if (selectedValidationBooking?.id === bookingId) {
      setSelectedValidationBooking(updatedBooking);
      setValAbono(0);
    }
    showToast(`¡Pago de $${approvedAmount.toFixed(2)} verificado y aprobado con éxito!`, 'success');
  };

  const handleRejectPago = async (bookingId: string, pagoId: string, rejectedAmount: number) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    const reason = valMessage || window.prompt('Por favor, ingrese el motivo del rechazo del comprobante de pago:') || 'Comprobante no válido o ilegible.';
    if (!reason) return;

    const timestamp = new Date().toISOString();

    const existingPagos = booking.pagos || [];
    const list = [...existingPagos];
    if (list.length === 0 && booking.comprobanteUrl) {
      list.push({
        id: 'legacy-pago-1',
        fecha: booking.fechaCreacion,
        monto: booking.abono,
        metodo: booking.metodoPago || 'Yappy',
        comprobanteUrl: booking.comprobanteUrl,
        comprobanteName: booking.comprobanteName,
        comprobanteType: booking.comprobanteType,
        estado: 'aprobado'
      });
    }

    const updatedPagos = list.map(p => {
      if (p.id === pagoId || (pagoId === 'legacy-pago-pending' && p.id === 'legacy-pago-pending')) {
        return { 
          ...p, 
          estado: 'rechazado' as const, 
          mensajeRechazo: reason 
        };
      }
      return p;
    });

    const hasPending = updatedPagos.some(p => p.estado === 'pendiente');
    const finalEstado = hasPending ? 'pendiente_validacion' : 'pendiente_pago';

    const updatedBooking: Booking = {
      ...booking,
      estado: finalEstado as any,
      pagos: updatedPagos,
      mensajeRechazo: reason,
      historialCambios: [
        ...(booking.historialCambios || []),
        {
          fecha: timestamp,
          usuario: 'Administrador (Gerente)',
          accion: `Se RECHAZÓ el pago/abono de $${rejectedAmount.toFixed(2)}. Motivo: ${reason}`
        } as any
      ]
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const payload: any = {
          estado: finalEstado,
          pagos: JSON.stringify(updatedPagos),
          mensaje_rechazo: reason
        };
        const { error } = await supabase
          .from('bookings')
          .update(payload)
          .eq('id', bookingId);
        if (error) {
          console.warn('Error rejecting payment in Supabase, trying without payments...', error);
          const { pagos, ...payloadNoPagos } = payload;
          const { error: retryError } = await supabase
            .from('bookings')
            .update(payloadNoPagos)
            .eq('id', bookingId);
          if (retryError) throw retryError;
        }
      } catch (err) {
        console.error('Error updating status in Supabase:', err);
      }
    }

    setBookings(prev => prev.map(b => b.id === bookingId ? updatedBooking : b));
    if (selectedValidationBooking?.id === bookingId) {
      setSelectedValidationBooking(updatedBooking);
      setValAbono(0);
    }
    showToast(`El comprobante de abono por $${rejectedAmount.toFixed(2)} ha sido rechazado.`, 'success');
  };

  const handleSearchBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackedBooking(null);

    const found = bookings.find(
      b => b.id.toLowerCase() === searchCode.trim().toLowerCase() && 
      b.telefonoCliente.replace(/[^\d]/g, '').includes(searchPhone.replace(/[^\d]/g, ''))
    );

    if (found) {
      setTrackedBooking(found);
    } else {
      setTrackError('No se encontró ninguna reserva que coincida con ese código y teléfono. Por favor revise los datos.');
    }
  };

  const handleDeleteBooking = (bookingId: string) => {
    if (persona !== 'administrador') {
      showToast('Acceso Denegado: Solo el Administrador puede eliminar reservas.', 'error');
      return;
    }
    showConfirm(
      'Confirmar Eliminación',
      `¿Está seguro de que desea eliminar permanentemente la reserva ${bookingId}? Esta acción no se puede deshacer.`,
      async () => {
        if (isSupabaseConfigured && supabase) {
          try {
            const { error } = await supabase
              .from('bookings')
              .delete()
              .eq('id', bookingId);
            if (error) throw error;
          } catch (err) {
            console.error('Error eliminando reserva de Supabase:', err);
            showToast('Error de conexión al eliminar la reserva.', 'error');
            return;
          }
        }
        setBookings(prev => prev.filter(b => b.id !== bookingId));
        showToast(`La reserva ${bookingId} ha sido eliminada con éxito.`, 'success');
        if (trackedBooking?.id === bookingId) {
          setTrackedBooking(null);
        }
      }
    );
  };

  const handleCancelBooking = (bookingId: string) => {
    showConfirm(
      'Confirmar Cancelación',
      `¿Está seguro de que desea cancelar la reserva ${bookingId}? El estado cambiará a "Cancelada".`,
      async () => {
        if (isSupabaseConfigured && supabase) {
          try {
            const { error } = await supabase
              .from('bookings')
              .update({ estado: 'cancelada' })
              .eq('id', bookingId);
            if (error) throw error;
          } catch (err) {
            console.error('Error cancelando reserva en Supabase:', err);
            showToast('Error de conexión al cancelar la reserva.', 'error');
            return;
          }
        }
        setBookings(prev => prev.map(b => {
          if (b.id === bookingId) {
            const history = b.historialCambios || [];
            return {
              ...b,
              estado: 'cancelada' as const,
              historialCambios: [
                ...history,
                { fecha: new Date().toISOString(), usuario: 'Personal de Operaciones', action: 'Reserva cancelada manualmente.' } as any
              ]
            };
          }
          return b;
        }));
        showToast(`La reserva ${bookingId} ha sido marcada como Cancelada.`, 'success');
        if (trackedBooking?.id === bookingId) {
          setTrackedBooking(prev => prev ? { ...prev, estado: 'cancelada' } : null);
        }
      }
    );
  };

  const handleSettlePendingBalance = async (bookingId: string) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    showConfirm(
      'Registrar Pago Completo',
      `¿Está seguro de que desea registrar el pago completo (saldado) para la reserva ${bookingId}? El saldo pendiente de $${booking.saldoPendiente.toFixed(2)} se marcará como pagado (Abono total: $${booking.costoTotal.toFixed(2)}).`,
      async () => {
        const timestamp = new Date().toISOString();
        const amount = booking.saldoPendiente;
        const newPagoId = 'pago-' + Math.floor(1000 + Math.random() * 9000);
        const newPagoObj: Pago = {
          id: newPagoId,
          fecha: timestamp,
          monto: amount,
          metodo: 'Efectivo',
          estado: 'aprobado',
          comentarios: 'Pago completo del saldo pendiente registrado desde Operaciones.'
        };

        const existingPagos = booking.pagos || [];
        const initialPagosList = [...existingPagos];
        if (initialPagosList.length === 0 && booking.comprobanteUrl) {
          initialPagosList.push({
            id: 'legacy-pago-1',
            fecha: booking.fechaCreacion,
            monto: booking.abono,
            metodo: booking.metodoPago || 'Yappy',
            comprobanteUrl: booking.comprobanteUrl,
            comprobanteName: booking.comprobanteName,
            comprobanteType: booking.comprobanteType,
            estado: 'aprobado'
          });
        }
        const updatedPagosList = [...initialPagosList, newPagoObj];
        
        if (isSupabaseConfigured && supabase) {
          try {
            const payload: any = {
              abono: booking.costoTotal,
              saldo_pendiente: 0,
              pagos: JSON.stringify(updatedPagosList)
            };
            const { error } = await supabase
              .from('bookings')
              .update(payload)
              .eq('id', bookingId);
            if (error) {
              console.warn('Fallo al actualizar con pagos en Settle, reintentando sin pagos...', error);
              const { pagos, ...payloadNoPagos } = payload;
              const { error: retryError } = await supabase
                .from('bookings')
                .update(payloadNoPagos)
                .eq('id', bookingId);
              if (retryError) throw retryError;
            }
          } catch (err) {
            console.error('Error liquidando saldo en Supabase:', err);
            showToast('Error de conexión al guardar los datos del pago.', 'error');
            return;
          }
        }

        setBookings(prev => prev.map(b => {
          if (b.id === bookingId) {
            return {
              ...b,
              abono: b.costoTotal,
              saldoPendiente: 0,
              pagos: updatedPagosList,
              historialCambios: [
                ...(b.historialCambios || []),
                {
                  fecha: timestamp,
                  usuario: persona === 'administrador' ? 'Administrador (Gerente)' : 'Carlos Méndez (Operador)',
                  accion: `Se registró el PAGO COMPLETO (Saldado). El saldo pendiente de $${b.saldoPendiente.toFixed(2)} fue cancelado por completo.`
                }
              ]
            };
          }
          return b;
        }));

        showToast(`¡Pago completo registrado con éxito para la reserva ${bookingId}!`, 'success');
        if (trackedBooking?.id === bookingId) {
          setTrackedBooking(prev => prev ? { ...prev, abono: prev.costoTotal, saldoPendiente: 0, pagos: updatedPagosList } : null);
        }
      }
    );
  };


  // --- OPERATOR PERSONA STATE & LOGIC ---
  const [opSearchTerm, setOpSearchTerm] = useState('');
  const [opStatusFilter, setOpStatusFilter] = useState<'todas' | 'confirmadas' | 'rechazadas' | 'pendientes_validacion' | 'pendientes_pago' | 'canceladas'>('todas');
  const [manualClientSearch, setManualClientSearch] = useState('');
  const [selectedExistingClient, setSelectedExistingClient] = useState<Client | null>(null);
  
  // Manual booking fields
  const [manualTourId, setManualTourId] = useState(() => tours[0]?.id || 'tour-1');
  const [customTourName, setCustomTourName] = useState('Tour Personalizado Especial');
  const [customPrecioAdulto, setCustomPrecioAdulto] = useState(45);
  const [customPrecioNino, setCustomPrecioNino] = useState(25);
  const [manualDate, setManualDate] = useState('2026-07-02');
  const [manualTime, setManualTime] = useState('08:30');
  const [manualAdults, setManualAdults] = useState<number | ''>(2);
  const [manualKids, setManualKids] = useState<number | ''>(0);
  const [manualNotes, setManualNotes] = useState('');
  const [manualPaymentMethod, setManualPaymentMethod] = useState<'ACH' | 'Yappy' | 'Efectivo'>('Efectivo');
  const [manualReceiptName, setManualReceiptName] = useState('');
  const [manualReceiptUrl, setManualReceiptUrl] = useState('');
  const [manualReceiptType, setManualReceiptType] = useState('');
  const [manualReceiptProgress, setManualReceiptProgress] = useState(false);
  const [manualBoatId, setManualBoatId] = useState<string>('');
  const [manualGuideId, setManualGuideId] = useState<string>('');
  const [manualImmediateConfirm, setManualImmediateConfirm] = useState(false);
  const [manualAbonoAmount, setManualAbonoAmount] = useState<number>(0);

  // Manual client registration fields
  const [newCliName, setNewCliName] = useState('');
  const [newCliPhone, setNewCliPhone] = useState('');
  const [newCliEmail, setNewCliEmail] = useState('');
  const [newCliNotes, setNewCliNotes] = useState('');
  const [editingClientId, setEditingClientId] = useState<string | null>(null);

  // --- ADMIN ADD NEW RESOURCES STATE ---
  const [newBoatName, setNewBoatName] = useState('');
  const [newBoatCapacity, setNewBoatCapacity] = useState(12);

  const [newGuideName, setNewGuideName] = useState('');

  // Editing state for resources
  const [editingBoatId, setEditingBoatId] = useState<string | null>(null);
  const [editingBoatName, setEditingBoatName] = useState('');
  const [editingBoatCapacity, setEditingBoatCapacity] = useState(12);

  const [editingGuideId, setEditingGuideId] = useState<string | null>(null);
  const [editingGuideName, setEditingGuideName] = useState('');

  const [newTourName, setNewTourName] = useState('');
  const [newTourAdultPrice, setNewTourAdultPrice] = useState(35);
  const [newTourKidPrice, setNewTourKidPrice] = useState(15);
  const [newTourDesc, setNewTourDesc] = useState('');
  const [newTourImg, setNewTourImg] = useState('');
  const [newTourImages, setNewTourImages] = useState<string[]>([]);
  const [newTourDuration, setNewTourDuration] = useState('Todo el día');
  const [editingTourId, setEditingTourId] = useState<string | null>(null);

  // --- SUPABASE DIAGNOSTIC STATE ---
  const [supabaseConnStatus, setSupabaseConnStatus] = useState<'checking' | 'connected' | 'error' | 'disconnected'>(
    isSupabaseConfigured ? 'checking' : 'disconnected'
  );
  const [supabaseErrorDetails, setSupabaseErrorDetails] = useState<string>('');
  const [showDiagnosticModal, setShowDiagnosticModal] = useState(false);

  const opFilteredBookings = useMemo(() => {
    let list = bookings;

    if (opStatusFilter === 'confirmadas') {
      list = list.filter(b => b.estado === 'confirmada');
    } else if (opStatusFilter === 'rechazadas') {
      list = list.filter(b => !!b.mensajeRechazo);
    } else if (opStatusFilter === 'pendientes_validacion') {
      list = list.filter(b => b.estado === 'pendiente_validacion');
    } else if (opStatusFilter === 'pendientes_pago') {
      list = list.filter(b => b.estado === 'pendiente_pago' && !b.mensajeRechazo);
    } else if (opStatusFilter === 'canceladas') {
      list = list.filter(b => b.estado === 'cancelada');
    }

    if (opSearchTerm.trim()) {
      const term = opSearchTerm.toLowerCase();
      list = list.filter(b => 
        b.id.toLowerCase().includes(term) ||
        b.nombreCliente.toLowerCase().includes(term) ||
        b.telefonoCliente.includes(term)
      );
    }

    // Sort chronologically (upcoming/closest dates first)
    return [...list].sort((a, b) => {
      const dateA = a.fechaTour + 'T' + a.horaSalida;
      const dateB = b.fechaTour + 'T' + b.horaSalida;
      return dateA.localeCompare(dateB);
    });
  }, [bookings, opSearchTerm, opStatusFilter]);

  const allPayments = useMemo(() => {
    const list: any[] = [];
    bookings.forEach(b => {
      // 1. Check pagos array
      if (b.pagos && b.pagos.length > 0) {
        b.pagos.forEach((p, idx) => {
          list.push({
            bookingId: b.id,
            clienteNombre: b.nombreCliente,
            monto: p.monto,
            metodo: p.metodo,
            fecha: p.fecha || b.fechaCreacion || b.fechaTour,
            comprobanteUrl: p.comprobanteUrl,
            comprobanteName: p.comprobanteName || `Abono-${b.id}`,
            pagoIdx: idx + 1,
            bookingEstado: b.estado,
            fechaTour: b.fechaTour,
            estadoPago: p.estado
          });
        });
      } else if (b.abono > 0) {
        // 2. Fallback if there's no pagos array but there's a legacy abono/comprobanteUrl or metodoPago
        list.push({
          bookingId: b.id,
          clienteNombre: b.nombreCliente,
          monto: b.abono,
          metodo: b.metodoPago || 'Yappy',
          fecha: b.fechaCreacion || b.fechaTour,
          comprobanteUrl: b.comprobanteUrl,
          comprobanteName: b.comprobanteName || `Comprobante-${b.id}`,
          pagoIdx: 1,
          bookingEstado: b.estado,
          fechaTour: b.fechaTour,
          estadoPago: b.estado === 'pendiente_validacion' ? 'pendiente' : 'aprobado'
        });
      }
    });

    // Sort them by date descending (newest first)
    return list.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  }, [bookings]);

  const paymentsGroupedByDate = useMemo(() => {
    const groups: { [key: string]: any[] } = {};
    allPayments.forEach(p => {
      let dateStr = 'Sin Fecha';
      if (p.fecha) {
        try {
          const d = new Date(p.fecha);
          if (!isNaN(d.getTime())) {
            dateStr = d.toISOString().split('T')[0];
          }
        } catch (e) {}
      }
      if (!groups[dateStr]) {
        groups[dateStr] = [];
      }
      groups[dateStr].push(p);
    });
    return groups;
  }, [allPayments]);

  const sortedPaymentDates = useMemo(() => {
    return Object.keys(paymentsGroupedByDate).sort((a, b) => {
      if (a === 'Sin Fecha') return 1;
      if (b === 'Sin Fecha') return -1;
      return new Date(b).getTime() - new Date(a).getTime();
    });
  }, [paymentsGroupedByDate]);

  // Handle manual client creation or update
  const handleCreateClientManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCliName.trim() || !newCliPhone.trim()) {
      showToast('Nombre completo y Teléfono son requeridos.', 'error');
      return;
    }

    if (editingClientId) {
      // Update existing client
      const exists = clients.some(c => c.id !== editingClientId && c.telefono.replace(/\s+/g, '') === newCliPhone.replace(/\s+/g, ''));
      if (exists) {
        showToast('Otro cliente ya tiene este número telefónico registrado.', 'warning');
        return;
      }

      setClients(prev => prev.map(c => {
        if (c.id === editingClientId) {
          return {
            ...c,
            nombre: newCliName,
            telefono: newCliPhone,
            email: newCliEmail || undefined,
            notas: newCliNotes || undefined
          };
        }
        return c;
      }));
      showToast('Ficha de cliente actualizada con éxito.', 'success');
      setEditingClientId(null);
    } else {
      // Create new client
      const exists = clients.some(c => c.telefono.replace(/\s+/g, '') === newCliPhone.replace(/\s+/g, ''));
      if (exists) {
        showToast('Este número telefónico ya pertenece a un cliente registrado.', 'warning');
        return;
      }

      const newClient: Client = {
        id: 'cli-' + Math.floor(100 + Math.random() * 900),
        nombre: newCliName,
        telefono: newCliPhone,
        email: newCliEmail || undefined,
        fechaRegistro: new Date().toISOString().split('T')[0],
        registradoPor: 'operador',
        notas: newCliNotes || undefined
      };

      setClients(prev => [...prev, newClient]);
      showToast('Cliente registrado con éxito en la base de datos central.', 'success');
    }
    
    // Clear form
    setNewCliName('');
    setNewCliPhone('');
    setNewCliEmail('');
    setNewCliNotes('');
  };

  // Handle new boat creation
  const handleCreateBoat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoatName.trim()) {
      showToast('El nombre de la lancha es requerido.', 'error');
      return;
    }
    const newB = {
      id: 'boat-' + Date.now(),
      nombre: newBoatName,
      capacidadMax: newBoatCapacity,
      estado: 'disponible' as const
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from('boats').insert({
          id: newB.id,
          nombre: newB.nombre,
          capacidad: newB.capacidadMax,
          estado: 'disponible'
        });
        if (error) throw error;
      } catch (err) {
        console.error('Error insertando lancha:', err);
        queueOfflineSync('boats', 'insert', {
          id: newB.id,
          nombre: newB.nombre,
          capacidad: newB.capacidadMax,
          estado: 'disponible'
        });
      }
    }

    setBoats(prev => [...prev, newB]);
    showToast(`Lancha "${newBoatName}" agregada con éxito (guardada localmente).`, 'success');
    setNewBoatName('');
    setNewBoatCapacity(12);
  };

  // Handle new guide/captain creation
  const handleCreateGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuideName.trim()) {
      showToast('El nombre del capitán es requerido.', 'error');
      return;
    }
    const newG = {
      id: 'guide-' + Date.now(),
      nombre: newGuideName,
      estado: 'disponible' as const
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from('guides').insert({
          id: newG.id,
          nombre: newG.nombre,
          estado: 'activo'
        });
        if (error) throw error;
      } catch (err) {
        console.error('Error insertando guía:', err);
        queueOfflineSync('guides', 'insert', {
          id: newG.id,
          nombre: newG.nombre,
          estado: 'activo'
        });
      }
    }

    setGuides(prev => [...prev, newG]);
    showToast(`Capitán / Guía "${newGuideName}" registrado con éxito (guardado localmente).`, 'success');
    setNewGuideName('');
  };

  // Handle boat status update
  const handleUpdateBoatStatus = async (boatId: string, newStatus: 'disponible' | 'mantenimiento') => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('boats')
          .update({ estado: newStatus === 'disponible' ? 'disponible' : 'en_mantenimiento' })
          .eq('id', boatId);
        if (error) throw error;
      } catch (err) {
        console.error('Error actualizando estado de lancha:', err);
        queueOfflineSync('boats', 'update', { estado: newStatus === 'disponible' ? 'disponible' : 'en_mantenimiento' }, { column: 'id', value: boatId });
      }
    }
    setBoats(prev => prev.map(b => b.id === boatId ? { ...b, estado: newStatus } : b));
    showToast('Estado de lancha actualizado correctamente.', 'success');
  };

  // Handle boat editing saving
  const handleSaveBoatEdit = async (boatId: string) => {
    if (!editingBoatName.trim()) {
      showToast('El nombre de la lancha no puede estar vacío.', 'error');
      return;
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('boats')
          .update({
            nombre: editingBoatName,
            capacidad: editingBoatCapacity
          })
          .eq('id', boatId);
        if (error) throw error;
      } catch (err) {
        console.error('Error editando lancha:', err);
        queueOfflineSync('boats', 'update', {
          nombre: editingBoatName,
          capacidad: editingBoatCapacity
        }, { column: 'id', value: boatId });
      }
    }

    setBoats(prev => prev.map(b => b.id === boatId ? { ...b, nombre: editingBoatName, capacidadMax: editingBoatCapacity } : b));
    setEditingBoatId(null);
    showToast('Lancha editada con éxito.', 'success');
  };

  // Handle boat deletion
  const handleDeleteBoat = async (boatId: string) => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('boats')
          .delete()
          .eq('id', boatId);
        if (error) throw error;
      } catch (err) {
        console.error('Error eliminando lancha:', err);
        queueOfflineSync('boats', 'delete', null, { column: 'id', value: boatId });
      }
    }
    setBoats(prev => prev.filter(b => b.id !== boatId));
    showToast('Lancha eliminada con éxito.', 'success');
  };

  // Handle guide status update
  const handleUpdateGuideStatus = async (guideId: string, newStatus: 'disponible' | 'ocupado') => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('guides')
          .update({ estado: newStatus === 'disponible' ? 'activo' : 'inactivo' })
          .eq('id', guideId);
        if (error) throw error;
      } catch (err) {
        console.error('Error actualizando estado del guía:', err);
        queueOfflineSync('guides', 'update', { estado: newStatus === 'disponible' ? 'activo' : 'inactivo' }, { column: 'id', value: guideId });
      }
    }
    setGuides(prev => prev.map(g => g.id === guideId ? { ...g, estado: newStatus } : g));
    showToast('Estado del capitán actualizado correctamente.', 'success');
  };

  // Handle guide editing saving
  const handleSaveGuideEdit = async (guideId: string) => {
    if (!editingGuideName.trim()) {
      showToast('El nombre del capitán no puede estar vacío.', 'error');
      return;
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('guides')
          .update({
            nombre: editingGuideName
          })
          .eq('id', guideId);
        if (error) throw error;
      } catch (err) {
        console.error('Error editando capitán:', err);
        queueOfflineSync('guides', 'update', {
          nombre: editingGuideName
        }, { column: 'id', value: guideId });
      }
    }

    setGuides(prev => prev.map(g => g.id === guideId ? { ...g, nombre: editingGuideName } : g));
    setEditingGuideId(null);
    showToast('Capitán editado con éxito.', 'success');
  };

  // Handle guide deletion
  const handleDeleteGuide = async (guideId: string) => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('guides')
          .delete()
          .eq('id', guideId);
        if (error) throw error;
      } catch (err) {
        console.error('Error eliminando capitán:', err);
        queueOfflineSync('guides', 'delete', null, { column: 'id', value: guideId });
      }
    }
    setGuides(prev => prev.filter(g => g.id !== guideId));
    showToast('Capitán eliminado con éxito.', 'success');
  };

  // Image compression utility
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1000;
          const MAX_HEIGHT = 1000;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7); // 70% quality JPEG
            resolve(compressedDataUrl);
          } else {
            resolve(event.target?.result as string); // Fallback to uncompressed Base64
          }
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  // Process image files with automatic compression
  const handleImageFiles = async (files: File[]) => {
    const imgFiles = files.filter(f => f.type.startsWith('image/'));
    if (imgFiles.length === 0) {
      showToast('Por favor seleccione archivos de imagen válidos.', 'error');
      return;
    }

    if (newTourImages.length + imgFiles.length > 4) {
      showToast('Se permite un máximo de 4 imágenes por tour. Solo se procesarán las primeras.', 'warning');
    }

    const availableSlots = 4 - newTourImages.length;
    const filesToProcess = imgFiles.slice(0, availableSlots);

    if (filesToProcess.length === 0) {
      showToast('Ya ha alcanzado el límite de 4 imágenes.', 'error');
      return;
    }

    showToast(`Comprimiendo y cargando ${filesToProcess.length} imagen(es)...`, 'info');

    const compressedImages: string[] = [];
    for (const file of filesToProcess) {
      try {
        const compressed = await compressImage(file);
        compressedImages.push(compressed);
      } catch (err) {
        console.error('Error al comprimir imagen:', err);
        showToast(`No se pudo procesar la imagen: ${file.name}`, 'error');
      }
    }

    if (compressedImages.length > 0) {
      setNewTourImages(prev => [...prev, ...compressedImages]);
      showToast(`${compressedImages.length} imagen(es) agregada(s) con éxito.`, 'success');
    }
  };

  // Handle new tour package creation or updating
  const handleCreateTour = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTourName.trim()) {
      showToast('El nombre del paquete es requerido.', 'error');
      return;
    }
    const finalImages = newTourImages.length > 0 ? newTourImages : [newTourImg.trim() || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80'];
    const mainImageUrl = finalImages[0];

    if (editingTourId) {
      // UPDATE MODE
      if (isSupabaseConfigured && supabase) {
        try {
          const { error } = await supabase
            .from('tours')
            .update({
              nombre: newTourName,
              precio_adulto: newTourAdultPrice,
              precio_nino: newTourKidPrice,
              descripcion: newTourDesc,
              imagen: mainImageUrl,
              imagenes: finalImages,
              duracion: newTourDuration,
              capacidad_maxima: 12
            })
            .eq('id', editingTourId);
          if (error) throw error;
        } catch (err: any) {
          console.error('Error actualizando tour:', err);
          showToast(`Actualizado localmente. Supabase reportó: ${err?.message || 'Error de red o RLS'}`, 'info');
        }
      }

      setTours(prev => prev.map(t => {
        if (t.id === editingTourId) {
          return {
            ...t,
            nombre: newTourName,
            precioAdulto: newTourAdultPrice,
            precioNino: newTourKidPrice,
            descripcion: newTourDesc || 'Disfrute de un hermoso recorrido por las aguas cristalinas de Boca Chica.',
            imagen: mainImageUrl,
            imagenes: finalImages,
            duracion: newTourDuration || 'Todo el día'
          };
        }
        return t;
      }));

      showToast(`Paquete "${newTourName}" actualizado con éxito.`, 'success');
      setEditingTourId(null);
    } else {
      // CREATE MODE
      const targetId = 'tour-' + Date.now();
      if (isSupabaseConfigured && supabase) {
        try {
          const { error } = await supabase
            .from('tours')
            .insert({
              id: targetId,
              nombre: newTourName,
              precio_adulto: newTourAdultPrice,
              precio_nino: newTourKidPrice,
              descripcion: newTourDesc,
              imagen: mainImageUrl,
              imagenes: finalImages,
              duracion: newTourDuration,
              capacidad_maxima: 12
            });
          if (error) throw error;
        } catch (err: any) {
          console.error('Error insertando tour:', err);
          showToast(`Creado localmente. Supabase reportó: ${err?.message || 'Error de red o RLS'}`, 'info');
        }
      }

      const newT: Tour = {
        id: targetId,
        nombre: newTourName,
        precioAdulto: newTourAdultPrice,
        precioNino: newTourKidPrice,
        descripcion: newTourDesc || 'Disfrute de un hermoso recorrido por las aguas cristalinas de Boca Chica.',
        imagen: mainImageUrl,
        imagenes: finalImages,
        duracion: newTourDuration || 'Todo el día',
        capacidadMax: 12
      };
      setTours(prev => [...prev, newT]);
      showToast(`Nuevo paquete "${newTourName}" creado con éxito.`, 'success');
    }

    // Clear form
    setNewTourName('');
    setNewTourAdultPrice(35);
    setNewTourKidPrice(15);
    setNewTourDesc('');
    setNewTourImg('');
    setNewTourImages([]);
    setNewTourDuration('Todo el día');
  };

  // Handle tour package deletion
  const handleDeleteTour = (tourId: string) => {
    showConfirm(
      'Eliminar Paquete Turístico (Publicación)',
      `¿Está seguro de que desea eliminar permanentemente este paquete turístico? Esta acción no se puede deshacer y afectará a los clientes.`,
      async () => {
        if (isSupabaseConfigured && supabase) {
          try {
            const { error } = await supabase
              .from('tours')
              .delete()
              .eq('id', tourId);
            if (error) throw error;
          } catch (err) {
            console.error('Error eliminando tour:', err);
            showToast('Error de conexión al eliminar la publicación.', 'error');
            return;
          }
        }
        setTours(prev => prev.filter(t => t.id !== tourId));
        showToast('La publicación ha sido eliminada con éxito.', 'success');
        if (editingTourId === tourId) {
          setEditingTourId(null);
          // Clear
          setNewTourName('');
          setNewTourAdultPrice(35);
          setNewTourKidPrice(15);
          setNewTourDesc('');
          setNewTourImg('');
          setNewTourDuration('Todo el día');
        }
      }
    );
  };

  // Handle manual booking receipt file upload
  const handleManualReceiptFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setManualReceiptProgress(true);
    setManualReceiptName(file.name);
    setManualReceiptType(file.type);

    const reader = new FileReader();
    reader.onloadend = () => {
      setManualReceiptUrl(reader.result as string);
      setManualReceiptProgress(false);
      showToast(`¡Comprobante "${file.name}" cargado exitosamente!`, 'success');
    };
    reader.onerror = () => {
      setManualReceiptProgress(false);
      showToast('Error leyendo el archivo de comprobante.', 'error');
    };
    reader.readAsDataURL(file);
  };

  // Handle manual booking creation by operator
  const handleManualBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExistingClient && !clientName.trim() && !clientPhone.trim()) {
      showToast('Debe asociar un cliente existente o ingresar datos de un nuevo cliente.', 'error');
      return;
    }

    const name = selectedExistingClient ? selectedExistingClient.nombre : clientName;
    const phone = selectedExistingClient ? selectedExistingClient.telefono : clientPhone;
    const email = selectedExistingClient ? selectedExistingClient.email : clientEmail;

    let isCustom = false;
    let tourName = '';
    let precioA = 0;
    let precioN = 0;
    let capMax = 100;

    if (manualTourId === 'custom') {
      isCustom = true;
      tourName = customTourName || 'Tour Personalizado';
      precioA = customPrecioAdulto;
      precioN = customPrecioNino;
      capMax = 100;
    } else {
      const tour = tours.find(t => t.id === manualTourId) || tours[0] || {
        id: 'no-tour',
        nombre: 'No hay tours disponibles',
        precioAdulto: 0,
        precioNino: 0,
        capacidadMax: 100,
        descripcion: '',
        duracion: '',
        imagen: ''
      };
      tourName = tour.nombre;
      precioA = tour.precioAdulto;
      precioN = tour.precioNino;
      capMax = tour.capacidadMax;
    }

    const total = (manualAdults * precioA) + (manualKids * precioN);

    // Conflict Check
    if (!isCustom) {
      const existingDatePax = bookings
        .filter(b => b.tourId === manualTourId && b.fechaTour === manualDate && b.estado !== 'cancelada')
        .reduce((sum, curr) => sum + curr.cantidadAdultos + curr.cantidadNinos, 0);

      const requestedPax = manualAdults + manualKids;
      if (existingDatePax + requestedPax > capMax) {
        showToast(`ADVERTENCIA DE SOBREVENTA: Solo quedan ${capMax - existingDatePax} cupos para este tour el ${manualDate}. El grupo actual de ${requestedPax} excede este límite.`, 'error');
        return;
      }
    }

    // Capacity check for selected boat if boat is assigned
    if (manualBoatId) {
      const requestedPax = manualAdults + manualKids;
      const selectedBoatObj = boats.find(b => b.id === manualBoatId);
      if (selectedBoatObj && requestedPax > selectedBoatObj.capacidadMax) {
        showToast(`RECHAZADO: El número de personas (${requestedPax}) excede la capacidad máxima de la lancha "${selectedBoatObj.nombre}" (${selectedBoatObj.capacidadMax} personas).`, 'error');
        return;
      }
    }

    // Check if immediate confirmation requires lancha and guide
    if (manualImmediateConfirm) {
      if (!manualBoatId || !manualGuideId) {
        showToast('Para confirmar de inmediato, debe seleccionar una lancha y un guía/capitán autorizados.', 'warning');
        return;
      }
    }

    const uniqueId = 'TBC-' + Math.floor(1000 + Math.random() * 9000);
    
    // Determine details
    const finalAbono = manualImmediateConfirm ? (manualAbonoAmount || total) : 0;
    const finalSaldo = manualImmediateConfirm ? Math.max(0, total - finalAbono) : total;
    const finalEstado = manualImmediateConfirm 
      ? 'confirmada' 
      : (manualPaymentMethod === 'Efectivo' ? 'pendiente_pago' : 'pendiente_validacion');

    if (isSupabaseConfigured && supabase) {
      try {
        const basePayload: any = {
          id: uniqueId,
          client_id: selectedExistingClient?.id || null,
          nombre_cliente: name,
          telefono_cliente: phone,
          email_cliente: email || null,
          tour_id: manualTourId,
          fecha_tour: manualDate,
          hora_salida: manualTime,
          cantidad_adultos: manualAdults,
          cantidad_ninos: manualKids,
          costo_total: total,
          abono: finalAbono,
          saldo_pendiente: finalSaldo,
          estado: finalEstado,
          metodo_pago: manualPaymentMethod,
          lancha_id: manualBoatId || null,
          guia_id: manualGuideId || null,
          comprobante_url: manualReceiptUrl || null,
          comprobante_nombre: manualReceiptName || null
        };

        const { error } = await supabase
          .from('bookings')
          .insert({
            ...basePayload,
            is_custom: isCustom,
            custom_tour_name: isCustom ? tourName : null,
            custom_precio_adulto: isCustom ? precioA : null,
            custom_precio_nino: isCustom ? precioN : null,
            comprobante_tipo: manualReceiptType || null,
            notas_especiales: manualNotes || null
          });

        if (error) {
          console.warn('Fallo al insertar con columnas extendidas, reintentando con columnas básicas...', error);
          const { error: retryError } = await supabase
            .from('bookings')
            .insert(basePayload);
          if (retryError) throw retryError;
        }
      } catch (err: any) {
        console.error('Error insertando manual booking en Supabase:', err);
        const errMsg = err?.message || err?.details || JSON.stringify(err);
        showToast(`Nota: Guardado localmente. Error en Supabase: ${errMsg.substring(0, 80)}.`, 'warning');
      }
    }

    const newBooking: Booking = {
      id: uniqueId,
      clienteId: selectedExistingClient?.id,
      nombreCliente: name,
      telefonoCliente: phone,
      emailCliente: email || undefined,
      tourId: manualTourId,
      isCustom: isCustom,
      customTourName: isCustom ? tourName : undefined,
      customPrecioAdulto: isCustom ? precioA : undefined,
      customPrecioNino: isCustom ? precioN : undefined,
      fechaTour: manualDate,
      horaSalida: manualTime,
      cantidadAdultos: manualAdults,
      cantidadNinos: manualKids,
      costoTotal: total,
      abono: finalAbono,
      saldoPendiente: finalSaldo,
      estado: finalEstado as any,
      metodoPago: manualPaymentMethod,
      lanchaId: manualBoatId || undefined,
      guiaId: manualGuideId || undefined,
      comprobanteUrl: manualReceiptUrl || undefined,
      comprobanteName: manualReceiptName || undefined,
      comprobanteType: manualReceiptType || undefined,
      notasEspeciales: manualNotes || undefined,
      fechaCreacion: new Date().toISOString(),
      pagos: finalAbono > 0 ? [
        {
          id: 'pago-' + Math.floor(1000 + Math.random() * 9000),
          fecha: new Date().toISOString(),
          monto: finalAbono,
          metodo: manualPaymentMethod as any,
          comprobanteUrl: manualReceiptUrl || undefined,
          comprobanteName: manualReceiptName || undefined,
          comprobanteType: manualReceiptType || undefined,
          estado: manualImmediateConfirm ? 'aprobado' : 'pendiente'
        }
      ] : [],
      historialCambios: [
        { 
          fecha: new Date().toISOString(), 
          usuario: persona === 'administrador' ? 'Administrador (Gerente)' : 'Carlos Méndez (Operador)', 
          action: manualImmediateConfirm 
            ? `Reserva manual creada y confirmada directamente con abono de $${finalAbono.toFixed(2)} y lancha/guía asignados.`
            : 'Reserva manual creada por llamada/WhatsApp.' 
        } as any
      ]
    };

    setBookings(prev => [newBooking, ...prev]);
    showToast(`¡Reserva ${uniqueId} ingresada con éxito en el sistema!`, 'success');
    
    // Clear
    setSelectedExistingClient(null);
    setClientName('');
    setClientPhone('');
    setClientEmail('');
    setManualNotes('');
    setManualReceiptName('');
    setManualReceiptUrl('');
    setManualReceiptType('');
    setManualBoatId('');
    setManualGuideId('');
    setManualImmediateConfirm(false);
    setManualAbonoAmount(0);

    if (persona === 'administrador') {
      setAdminSubTab('bookings');
    } else {
      setOperatorSubTab('bookings');
    }
  };


  // --- ADMINISTRADOR PERSONA STATE & LOGIC ---
  const [selectedValidationBooking, setSelectedValidationBooking] = useState<Booking | null>(null);
  const [valAbono, setValAbono] = useState<number>(0);
  const [valBoatId, setValBoatId] = useState<string>('');
  const [valGuideId, setValGuideId] = useState<string>('');
  const [valMessage, setValMessage] = useState<string>('');

  // --- BOOKING EDITING STATES ---
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [editBookingId, setEditBookingId] = useState<string>('');
  const [editNombreCliente, setEditNombreCliente] = useState<string>('');
  const [editTelefonoCliente, setEditTelefonoCliente] = useState<string>('');
  const [editEmailCliente, setEditEmailCliente] = useState<string>('');
  const [editTourId, setEditTourId] = useState<string>('');
  const [editFechaTour, setEditFechaTour] = useState<string>('');
  const [editHoraSalida, setEditHoraSalida] = useState<string>('');
  const [editCantidadAdultos, setEditCantidadAdultos] = useState<number>(0);
  const [editCantidadNinos, setEditCantidadNinos] = useState<number>(0);
  const [editCostoTotal, setEditCostoTotal] = useState<number>(0);
  const [editAbono, setEditAbono] = useState<number>(0);
  const [editEstado, setEditEstado] = useState<BookingStatus>('pendiente_pago');
  const [editLanchaId, setEditLanchaId] = useState<string>('');
  const [editGuiaId, setEditGuiaId] = useState<string>('');
  const [editNotasEspeciales, setEditNotasEspeciales] = useState<string>('');

  // Invoice view state (available globally for any booking)
  const [invoiceBooking, setInvoiceBooking] = useState<Booking | null>(null);

  // Lightbox states for in-app preview of files and transfer screenshots
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxTitle, setLightboxTitle] = useState<string>('');
  
  // Mock communication delivery status
  const [deliveryStatus, setDeliveryStatus] = useState<{
    show: boolean;
    channel: 'WhatsApp' | 'Correo' | null;
    recipient: string;
    bookingId: string;
    loading: boolean;
  }>({
    show: false,
    channel: null,
    recipient: '',
    bookingId: '',
    loading: false
  });

  // Client-side PDF Invoice Generator using jsPDF
  const generateInvoicePDF = (booking: Booking, autoDownload = true): jsPDF => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const tour = tours.find(t => t.id === booking.tourId);
    const isConfirmed = booking.estado === 'confirmada';

    // Styling helpers
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text('TRAVEL BOCA CHICA, S.A.', 14, 20);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text([
      'Servicios Turisticos de Alta Calidad',
      'R.U.C. 155622-4-232145 DV 44',
      'Boca Chica, Chiriqui, Republica de Panama',
      'Soporte: +507 6677-8899'
    ], 14, 25);

    // Invoice Number & Date
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('FACTURA DIGITAL', 196, 20, { align: 'right' });
    doc.setFontSize(12);
    doc.setTextColor(220, 38, 38); // Red
    doc.text(`FAC-${booking.id}`, 196, 25, { align: 'right' });
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Fecha Emision: ${booking.fechaCreacion.split('T')[0]}`, 196, 30, { align: 'right' });

    // Draw separator line
    doc.setDrawColor(226, 232, 240); // slate-200
    doc.setLineWidth(0.5);
    doc.line(14, 45, 196, 45);

    // Client Info Section
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('FACTURADO A:', 14, 52);

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(booking.nombreCliente, 14, 58);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(`Telefono: ${booking.telefonoCliente}`, 14, 63);
    doc.text(`Correo: ${booking.emailCliente || 'No Registrado'}`, 14, 68);

    // Payment Method & Status
    doc.text(`Metodo de Pago: ${booking.metodoPago}`, 120, 58);
    doc.setFont('Helvetica', 'bold');
    doc.text(`Estado: ${booking.estado.toUpperCase()}`, 120, 63);
    doc.setFont('Helvetica', 'normal');

    // Draw Table header
    doc.setFillColor(241, 245, 249); // slate-100
    doc.rect(14, 74, 182, 8, 'F');
    
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('CONCEPTO / DETALLE DEL TOUR', 16, 79.5);
    doc.text('CANTIDAD', 120, 79.5, { align: 'center' });
    doc.text('PRECIO', 150, 79.5, { align: 'right' });
    doc.text('TOTAL', 194, 79.5, { align: 'right' });

    // Table rows
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    let y = 88;

    // Main tour description
    doc.setFont('Helvetica', 'bold');
    doc.text(tour?.nombre || 'Tour en Boca Chica', 16, y);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Fecha del Tour: ${booking.fechaTour} | Hora de Salida: ${booking.horaSalida}`, 16, y + 4);
    
    y += 10;
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);

    // Adults row
    if (booking.cantidadAdultos > 0) {
      doc.text('Pasajeros Adulto', 16, y);
      doc.text(booking.cantidadAdultos.toString(), 120, y, { align: 'center' });
      doc.text(`$${(tour?.precioAdulto || 35).toFixed(2)}`, 150, y, { align: 'right' });
      doc.text(`$${(booking.cantidadAdultos * (tour?.precioAdulto || 35)).toFixed(2)}`, 194, y, { align: 'right' });
      y += 7;
    }

    // Kids row
    if (booking.cantidadNinos > 0) {
      doc.text('Pasajeros Niño', 16, y);
      doc.text(booking.cantidadNinos.toString(), 120, y, { align: 'center' });
      doc.text(`$${(tour?.precioNino || 15).toFixed(2)}`, 150, y, { align: 'right' });
      doc.text(`$${(booking.cantidadNinos * (tour?.precioNino || 15)).toFixed(2)}`, 194, y, { align: 'right' });
      y += 7;
    }

    // Divider line
    doc.setDrawColor(226, 232, 240);
    doc.line(14, y, 196, y);
    y += 6;

    // Financial Summary Block
    doc.setFont('Helvetica', 'normal');
    doc.text('Subtotal Neto:', 130, y);
    doc.text(`$${booking.costoTotal.toFixed(2)}`, 194, y, { align: 'right' });
    y += 5;

    doc.text('Impuesto ITBMS (7% Incl.):', 130, y);
    doc.text('$0.00', 194, y, { align: 'right' });
    y += 5;

    doc.setFont('Helvetica', 'bold');
    doc.text('COSTO TOTAL:', 130, y);
    doc.text(`$${booking.costoTotal.toFixed(2)}`, 194, y, { align: 'right' });
    y += 5;

    doc.setTextColor(16, 185, 129); // green
    doc.text('Monto Abonado:', 130, y);
    doc.text(`$${booking.abono.toFixed(2)}`, 194, y, { align: 'right' });
    y += 5;

    doc.setTextColor(220, 38, 38); // red
    doc.text('SALDO PENDIENTE (Muelle):', 130, y);
    doc.text(`$${booking.saldoPendiente.toFixed(2)}`, 194, y, { align: 'right' });
    y += 10;

    // Additional message
    if (booking.mensajeConfirmacion) {
      doc.setFillColor(240, 253, 244); // light green bg
      doc.rect(14, y, 182, 14, 'F');
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(22, 101, 52); // dark green
      doc.text('COMENTARIO DE VALIDACIÓN:', 18, y + 4.5);
      doc.setFont('Helvetica', 'italic');
      doc.setFontSize(8);
      doc.text(`"${booking.mensajeConfirmacion}"`, 18, y + 9.5);
      y += 18;
    }

    // Logistics assignments info
    if (isConfirmed && booking.lanchaId) {
      const assignedBoat = boats.find(b => b.id === booking.lanchaId);
      const assignedGuide = guides.find(g => g.id === booking.guiaId);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text('LOGÍSTICA AUTORIZADA:', 14, y);
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(`- Lancha de Transporte: ${assignedBoat?.nombre || 'Bote oficial asignado'}`, 14, y + 4.5);
      doc.text(`- Capitán / Guía de Ruta: ${assignedGuide?.nombre || 'Capitán oficial asignado'}`, 14, y + 9);
      y += 16;
    }

    // Stamp / Verification line
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(16, 185, 129);
    doc.text(isConfirmed ? 'DOCUMENTO VALIDADO Y CONFIRMADO' : 'PENDIENTE DE VALIDACION DE ABONO', 14, 250);
    
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Este documento sirve como comprobante de pago oficial de reserva en muelle. Travel Boca Chica S.A.', 14, 255);

    if (autoDownload) {
      doc.save(`Factura_Boca_Chica_FAC-${booking.id}.pdf`);
    }

    return doc;
  };

  // Setup validation state when a booking is selected
  const handleSelectValidation = (booking: Booking) => {
    setSelectedValidationBooking(booking);
    
    // Propose the specific payment amount being audited/validated currently
    const pendingAmount = (booking.pagos || [])
      .filter(p => p.estado === 'pendiente')
      .reduce((sum, p) => sum + p.monto, 0);

    // If there is a pending payment amount, propose that. Otherwise, if there is no previous abono, propose 50%.
    const proposedAbono = pendingAmount > 0
      ? pendingAmount
      : (booking.abono > 0 ? 0 : booking.costoTotal * 0.50);

    setValAbono(proposedAbono);
    setValBoatId(booking.lanchaId || '');
    setValGuideId(booking.guiaId || '');
    setValMessage('');
  };

  // Check if a boat or guide is already booked for that date
  const resourceConflicts = useMemo(() => {
    if (!selectedValidationBooking) return { boatConflict: false, guideConflict: false, conflictingBookingId: '' };
    
    const conflictingBooking = bookings.find(b => 
      b.id !== selectedValidationBooking.id && 
      b.fechaTour === selectedValidationBooking.fechaTour && 
      b.estado === 'confirmada' &&
      ((valBoatId && b.lanchaId === valBoatId) || (valGuideId && b.guiaId === valGuideId))
    );

    return {
      boatConflict: conflictingBooking ? conflictingBooking.lanchaId === valBoatId : false,
      guideConflict: conflictingBooking ? conflictingBooking.guiaId === valGuideId : false,
      conflictingBookingId: conflictingBooking ? conflictingBooking.id : ''
    };
  }, [selectedValidationBooking, valBoatId, valGuideId, bookings]);

  // Existing planned trips on the same date and time
  const existingTrips = useMemo(() => {
    if (!selectedValidationBooking) return [];
    
    const otherConfirmed = bookings.filter(b => 
      b.id !== selectedValidationBooking.id &&
      b.estado === 'confirmada' &&
      b.fechaTour === selectedValidationBooking.fechaTour &&
      b.horaSalida === selectedValidationBooking.horaSalida &&
      b.lanchaId
    );

    const groups: { [lanchaId: string]: { bookings: Booking[], boatId: string, guideId: string } } = {};
    otherConfirmed.forEach(b => {
      const lId = b.lanchaId!;
      if (!groups[lId]) {
        groups[lId] = {
          bookings: [],
          boatId: lId,
          guideId: b.guiaId || ''
        };
      }
      groups[lId].bookings.push(b);
    });

    return Object.values(groups).map(g => {
      const boat = boats.find(b => b.id === g.boatId);
      const guide = guides.find(gd => gd.id === g.guideId);
      const totalPax = g.bookings.reduce((sum, b) => sum + b.cantidadAdultos + b.cantidadNinos, 0);
      return {
        boatId: g.boatId,
        guideId: g.guideId,
        boatName: boat?.nombre || 'Lancha Desconocida',
        guideName: guide?.nombre || 'Sin Guía',
        currentPax: totalPax,
        capacityMax: boat?.capacidadMax || 0,
        clientNames: g.bookings.map(b => b.nombreCliente).join(', ')
      };
    });
  }, [selectedValidationBooking, bookings, boats, guides]);

  // Compute stats for shared boat group to display in validation screen
  const isSharingAccolade = useMemo(() => {
    if (!selectedValidationBooking || !valBoatId) return null;
    const boat = boats.find(b => b.id === valBoatId);
    if (!boat) return null;
    
    // Find other confirmed bookings with this boat on the same date and time
    const matchingBookings = bookings.filter(b => 
      b.id !== selectedValidationBooking.id &&
      b.estado === 'confirmada' &&
      b.fechaTour === selectedValidationBooking.fechaTour &&
      b.horaSalida === selectedValidationBooking.horaSalida &&
      b.lanchaId === valBoatId
    );
    
    if (matchingBookings.length === 0) return null;
    
    const currentPax = matchingBookings.reduce((sum, b) => sum + b.cantidadAdultos + b.cantidadNinos, 0);
    const currentBookingPax = selectedValidationBooking.cantidadAdultos + selectedValidationBooking.cantidadNinos;
    const totalPax = currentPax + currentBookingPax;
    const fits = totalPax <= boat.capacidadMax;
    const guideMatches = valGuideId && matchingBookings.some(b => b.guiaId === valGuideId);
    
    return {
      fits,
      currentPax,
      totalPax,
      capacityMax: boat.capacidadMax,
      guideMatches,
      boatName: boat.nombre,
      matchingCount: matchingBookings.length,
      clientNames: matchingBookings.map(b => b.nombreCliente).join(', ')
    };
  }, [selectedValidationBooking, valBoatId, valGuideId, bookings, boats]);

  // Handle validating and confirming booking
  const handleConfirmValidation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedValidationBooking) return;
    if (!valBoatId || !valGuideId) {
      showToast('Debe asignar una lancha y un guía autorizados para poder confirmar formalmente la reserva.', 'warning');
      return;
    }

    const totalPax = selectedValidationBooking.cantidadAdultos + selectedValidationBooking.cantidadNinos;
    const selectedBoat = boats.find(b => b.id === valBoatId);
    if (selectedBoat && totalPax > selectedBoat.capacidadMax) {
      showToast(`RECHAZADO POR LOGÍSTICA: El número total de personas (${totalPax}) excede la capacidad máxima de la lancha "${selectedBoat.nombre}" (${selectedBoat.capacidadMax} personas). Asigne una lancha con mayor capacidad.`, 'error');
      return;
    }

    let isRealConflict = resourceConflicts.boatConflict || resourceConflicts.guideConflict;

    // Bypass conflict warning if this is a valid Group Share (same boat, same guide, same date and time, and fits within maximum capacity)
    if (isRealConflict && valBoatId && valGuideId && selectedBoat) {
      const matchingSharedBookings = bookings.filter(b => 
        b.id !== selectedValidationBooking.id &&
        b.estado === 'confirmada' &&
        b.fechaTour === selectedValidationBooking.fechaTour &&
        b.horaSalida === selectedValidationBooking.horaSalida &&
        b.lanchaId === valBoatId &&
        b.guiaId === valGuideId
      );
      
      if (matchingSharedBookings.length > 0) {
        const currentPax = matchingSharedBookings.reduce((sum, b) => sum + b.cantidadAdultos + b.cantidadNinos, 0);
        if (currentPax + totalPax <= selectedBoat.capacidadMax) {
          isRealConflict = false; // It is an authorized group share!
        }
      }
    }

    if (isRealConflict) {
      const force = window.confirm('ADVERTENCIA CRÍTICA DE DUPLICIDAD LOGÍSTICA:\nEl recurso seleccionado (Lancha o Guía) ya está asignado a otra reserva CONFIRMADA en la misma fecha.\n\n¿Desea forzar la reserva asumiendo el riesgo de overbooking?');
      if (!force) return;
    }

    const timestamp = new Date().toISOString();
    
    // We update/approve any pending payment in the pagos list using the valAbono value
    const existingPagos = selectedValidationBooking.pagos || [];
    let list = [...existingPagos];
    
    const hasApproved = list.some(p => p.estado === 'aprobado');
    if (!hasApproved && selectedValidationBooking.abono > 0) {
      list.unshift({
        id: 'legacy-pago-1',
        fecha: selectedValidationBooking.fechaCreacion,
        monto: selectedValidationBooking.abono,
        metodo: selectedValidationBooking.metodoPago || 'Yappy',
        comprobanteUrl: selectedValidationBooking.comprobanteUrl,
        comprobanteName: selectedValidationBooking.comprobanteName,
        comprobanteType: selectedValidationBooking.comprobanteType,
        estado: 'aprobado'
      });
    }

    const pendingPayment = list.find(p => p.estado === 'pendiente');
    if (pendingPayment) {
      pendingPayment.monto = valAbono;
      pendingPayment.estado = 'aprobado';
    } else {
      // If no pending payment but they entered a positive amount, we register a new payment
      if (valAbono > 0) {
        list.push({
          id: 'pago-' + Math.floor(1000 + Math.random() * 9000),
          fecha: timestamp,
          monto: valAbono,
          metodo: selectedValidationBooking.metodoPago || 'Yappy',
          estado: 'aprobado',
          comentarios: 'Pago validado y registrado en el panel de auditoría.'
        });
      }
    }

    // Double-check all pending are marked approved
    list = list.map(p => {
      if (p.estado === 'pendiente') {
        return { ...p, estado: 'aprobado' as const };
      }
      return p;
    });

    const finalAbono = list
      .filter(p => p.estado === 'aprobado')
      .reduce((sum, p) => sum + p.monto, 0);
    const finalSaldo = Math.max(0, selectedValidationBooking.costoTotal - finalAbono);
    const isTotalPaid = finalAbono >= selectedValidationBooking.costoTotal;

    if (isSupabaseConfigured && supabase) {
      try {
        const basePayload: any = {
          estado: 'confirmada',
          abono: finalAbono,
          saldo_pendiente: finalSaldo,
          lancha_id: valBoatId,
          guia_id: valGuideId,
          pagos: JSON.stringify(list)
        };

        let { error } = await supabase
          .from('bookings')
          .update({
            ...basePayload,
            mensaje_confirmacion: valMessage || null
          })
          .eq('id', selectedValidationBooking.id);

        if (error) {
          console.warn('Fallo al actualizar con pagos/mensaje_confirmacion, reintentando sin pagos...', error);
          const { pagos, ...basePayloadNoPagos } = basePayload;
          const { error: retryError } = await supabase
            .from('bookings')
            .update({
              ...basePayloadNoPagos,
              mensaje_confirmacion: valMessage || null
            })
            .eq('id', selectedValidationBooking.id);
          if (retryError) throw retryError;
        }
      } catch (err) {
        console.error('Error confirmando validacion en Supabase:', err);
        showToast('Error de conexión al guardar los datos de validación.', 'error');
        return;
      }
    }

    setBookings(prev => prev.map(b => {
      if (b.id === selectedValidationBooking.id) {
        return {
          ...b,
          estado: 'confirmada',
          abono: finalAbono,
          saldoPendiente: finalSaldo,
          lanchaId: valBoatId,
          guiaId: valGuideId,
          pagos: list,
          mensajeConfirmacion: valMessage || undefined,
          historialCambios: [
            ...(b.historialCambios || []),
            { 
              fecha: timestamp, 
              usuario: persona === 'administrador' ? 'Administrador (Gerente)' : 'Carlos Méndez (Operador)', 
              accion: `Reserva VALIDADA y CONFIRMADA. Se registró abono total de $${finalAbono.toFixed(2)} (Saldo pendiente: $${finalSaldo.toFixed(2)}). Asignada lancha "${boats.find(bt => bt.id === valBoatId)?.nombre}" y guía "${guides.find(g => g.id === valGuideId)?.nombre}".${valMessage ? ` Mensaje de validación: "${valMessage}"` : ''}` 
            }
          ]
        };
      }
      return b;
    }));

    showToast('¡Reserva validada y confirmada con éxito! Se han asignado los recursos logísticos y se ha guardado el mensaje de validación.', 'success');
    setSelectedValidationBooking(null);
    setValMessage('');
  };

  const handleRejectValidation = () => {
    if (!selectedValidationBooking) return;
    showConfirm(
      'Rechazar Comprobante de Pago',
      '¿Está seguro de que desea rechazar este comprobante? La reserva volverá a estar pendiente de pago y se notificará al cliente.',
      async () => {
        const timestamp = new Date().toISOString();
        if (isSupabaseConfigured && supabase) {
          try {
            const { error } = await supabase
              .from('bookings')
              .update({
                estado: 'pendiente_pago',
                comprobante_url: null,
                comprobante_nombre: null,
                mensaje_rechazo: valMessage || 'El comprobante cargado contiene inconsistencias o no es legible. Por favor verifique los datos y vuelva a subirlo.'
              })
              .eq('id', selectedValidationBooking.id);

            if (error) throw error;
          } catch (err) {
            console.error('Error rechazando validacion en Supabase:', err);
            showToast('Error de conexión al guardar los datos de rechazo.', 'error');
            return;
          }
        }
        setBookings(prev => prev.map(b => {
          if (b.id === selectedValidationBooking.id) {
            return {
              ...b,
              estado: 'pendiente_pago',
              comprobanteUrl: undefined,
              mensajeRechazo: valMessage || 'El comprobante cargado contiene inconsistencias o no es legible. Por favor verifique los datos y vuelva a subirlo.',
              historialCambios: [
                ...(b.historialCambios || []),
                { 
                  fecha: timestamp, 
                  usuario: persona === 'administrador' ? 'Administrador (Gerente)' : 'Carlos Méndez (Operador)', 
                  accion: `Comprobante de pago RECHAZADO. Motivo: ${valMessage || 'Inconsistencia en los datos de la transferencia'}. El estado vuelve a Pendiente de Pago.` 
                }
              ]
            };
          }
          return b;
        }));
        setSelectedValidationBooking(null);
        setValMessage('');
        showToast('Pago rechazado y cliente notificado.', 'warning');
      }
    );
  };

  // --- BOOKING EDITING HANDLERS ---
  const handleStartEditBooking = (b: Booking) => {
    setEditBookingId(b.id);
    setEditNombreCliente(b.nombreCliente);
    setEditTelefonoCliente(b.telefonoCliente);
    setEditEmailCliente(b.emailCliente || '');
    setEditTourId(b.tourId);
    setEditFechaTour(b.fechaTour);
    setEditHoraSalida(b.horaSalida);
    setEditCantidadAdultos(b.cantidadAdultos);
    setEditCantidadNinos(b.cantidadNinos);
    setEditCostoTotal(b.costoTotal);
    setEditAbono(b.abono);
    setEditEstado(b.estado);
    setEditLanchaId(b.lanchaId || '');
    setEditGuiaId(b.guiaId || '');
    setEditNotasEspeciales(b.notasEspeciales || '');
    setEditingBooking(b);
  };

  useEffect(() => {
    if (!editingBooking) return;
    const tour = tours.find(t => t.id === editTourId);
    if (tour) {
      const calculated = (editCantidadAdultos * tour.precioAdulto) + (editCantidadNinos * tour.precioNino);
      setEditCostoTotal(calculated);
    }
  }, [editTourId, editCantidadAdultos, editCantidadNinos, editingBooking, tours]);

  const handleSaveEditBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;

    if (editEstado === 'confirmada' && (editLanchaId || editGuiaId)) {
      const conflictingBooking = bookings.find(b => 
        b.id !== editBookingId && 
        b.fechaTour === editFechaTour && 
        b.estado === 'confirmada' &&
        ((editLanchaId && b.lanchaId === editLanchaId) || (editGuiaId && b.guiaId === editGuiaId))
      );

      if (conflictingBooking) {
        const selectedBoat = boats.find(b => b.id === editLanchaId);
        let isGroupShareOk = false;
        if (selectedBoat && editLanchaId && editGuiaId && conflictingBooking.lanchaId === editLanchaId && conflictingBooking.guiaId === editGuiaId && conflictingBooking.horaSalida === editHoraSalida) {
          const matchingSharedBookings = bookings.filter(b => 
            b.id !== editBookingId &&
            b.id !== conflictingBooking.id &&
            b.estado === 'confirmada' &&
            b.fechaTour === editFechaTour &&
            b.horaSalida === editHoraSalida &&
            b.lanchaId === editLanchaId &&
            b.guiaId === editGuiaId
          );
          const currentPax = matchingSharedBookings.reduce((sum, b) => sum + b.cantidadAdultos + b.cantidadNinos, 0) + conflictingBooking.cantidadAdultos + conflictingBooking.cantidadNinos;
          const totalNewPax = currentPax + editCantidadAdultos + editCantidadNinos;
          if (totalNewPax <= selectedBoat.capacidadMax) {
            isGroupShareOk = true;
          }
        }

        if (!isGroupShareOk) {
          const force = window.confirm('ADVERTENCIA DE COLISIÓN DE RECURSOS:\nLa lancha o el guía ya están asignados a otra reserva confirmada en la misma fecha.\n\n¿Desea guardar de todos modos asumiendo el riesgo de sobreventa?');
          if (!force) return;
        }
      }
    }

    const finalSaldo = Math.max(0, editCostoTotal - editAbono);
    const timestamp = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('bookings')
          .update({
            nombre_cliente: editNombreCliente,
            telefono_cliente: editTelefonoCliente,
            email_cliente: editEmailCliente || null,
            tour_id: editTourId,
            fecha_tour: editFechaTour,
            hora_salida: editHoraSalida,
            cantidad_adultos: editCantidadAdultos,
            cantidad_ninos: editCantidadNinos,
            costo_total: editCostoTotal,
            abono: editAbono,
            saldo_pendiente: finalSaldo,
            estado: editEstado,
            lancha_id: editLanchaId || null,
            guia_id: editGuiaId || null,
            notas_especiales: editNotasEspeciales || null
          })
          .eq('id', editBookingId);

        if (error) throw error;
      } catch (err) {
        console.error('Error actualizando reserva en Supabase:', err);
        showToast('Error de conexión al guardar los cambios en la base de datos.', 'error');
        return;
      }
    }

    setBookings(prev => prev.map(b => {
      if (b.id === editBookingId) {
        return {
          ...b,
          nombreCliente: editNombreCliente,
          telefonoCliente: editTelefonoCliente,
          emailCliente: editEmailCliente || undefined,
          tourId: editTourId,
          fechaTour: editFechaTour,
          horaSalida: editHoraSalida,
          cantidadAdultos: editCantidadAdultos,
          cantidadNinos: editCantidadNinos,
          costoTotal: editCostoTotal,
          abono: editAbono,
          saldoPendiente: finalSaldo,
          estado: editEstado,
          lanchaId: editLanchaId || undefined,
          guiaId: editGuiaId || undefined,
          notasEspeciales: editNotasEspeciales || undefined,
          historialCambios: [
            ...(b.historialCambios || []),
            {
              fecha: timestamp,
              usuario: persona === 'administrador' ? 'Administrador (Gerente)' : 'Carlos Méndez (Operador)',
              accion: `Reserva editada manualmente. Datos modificados por el personal de backoffice.`
            }
          ]
        };
      }
      return b;
    }));

    showToast(`La reserva ${editBookingId} ha sido modificada con éxito.`, 'success');
    setEditingBooking(null);
  };

  const handleDeleteClient = (clientId: string, clientName: string) => {
    if (persona !== 'administrador') {
      showToast('Acceso Denegado: Solo el Administrador puede eliminar clientes.', 'error');
      return;
    }
    showConfirm(
      'Confirmar Eliminación de Cliente',
      `¿Está seguro de que desea eliminar permanentemente al cliente "${clientName}"? Esta acción no se puede deshacer y borrará su ficha de contacto de la base de datos.`,
      async () => {
        if (isSupabaseConfigured && supabase) {
          try {
            const { error } = await supabase
              .from('clients')
              .delete()
              .eq('id', clientId);
            if (error) throw error;
          } catch (err) {
            console.error('Error eliminando cliente de Supabase:', err);
            showToast('Error de conexión al eliminar el cliente.', 'error');
            return;
          }
        }
        setClients(prev => prev.filter(c => c.id !== clientId));
        showToast(`El cliente "${clientName}" ha sido eliminado con éxito.`, 'success');
        if (editingClientId === clientId) {
          setEditingClientId(null);
          setNewCliName('');
          setNewCliPhone('');
          setNewCliEmail('');
          setNewCliNotes('');
        }
      }
    );
  };


  // --- REPORTS CALCULATIONS ---
  const stats = useMemo(() => {
    // Filter bookings according to reportPeriod and custom dates
    const filteredBookings = bookings.filter(b => {
      if (b.estado === 'cancelada') return false; // Exclude cancelled from sales/stats
      
      const dateStr = b.fechaTour; // "YYYY-MM-DD"
      
      if (reportPeriod === 'today') {
        const todayStr = new Date().toISOString().split('T')[0]; // Current date
        // Note: For mock data experience, we also count TBC-8502 date '2026-07-02' as "today" if it fits,
        // but let's make it match todayStr or the main mock date '2026-07-02'
        return dateStr === todayStr || dateStr === '2026-07-02'; 
      }
      
      if (reportPeriod === 'week') {
        // Range 2026-06-28 to 2026-07-05 covers most mock data
        return dateStr >= '2026-06-28' && dateStr <= '2026-07-05';
      }
      
      if (reportPeriod === 'month') {
        // Month of July/June 2026
        return dateStr.startsWith('2026-07') || dateStr.startsWith('2026-06');
      }
      
      if (reportPeriod === 'custom') {
        const start = reportStartDate;
        const end = reportEndDate;
        if (start && end) {
          return dateStr >= start && dateStr <= end;
        } else if (start) {
          return dateStr >= start;
        } else if (end) {
          return dateStr <= end;
        }
      }
      
      return true; // 'all'
    });

    const totalReservations = filteredBookings.length;
    const totalRevenue = filteredBookings.filter(b => b.estado === 'confirmada').reduce((sum, curr) => sum + curr.abono, 0);
    const pendingValidationCount = filteredBookings.filter(b => b.estado === 'pendiente_validacion').length;
    const pendingCollectAmount = filteredBookings.filter(b => b.estado === 'confirmada').reduce((sum, curr) => sum + curr.saldoPendiente, 0);

    // Sales by day histogram (recaudado / abonos reales)
    const salesByDate: { [key: string]: number } = {};
    filteredBookings.forEach(b => {
      const date = b.fechaTour;
      salesByDate[date] = (salesByDate[date] || 0) + b.abono;
    });

    // Tours popularity
    const toursPopularity: { [key: string]: number } = {};
    filteredBookings.forEach(b => {
      toursPopularity[b.tourId] = (toursPopularity[b.tourId] || 0) + 1;
    });

    const popularToursList = Object.keys(toursPopularity).map(tourId => {
      const t = tours.find(tour => tour.id === tourId);
      return {
        nombre: t ? t.nombre : 'Otro Tour',
        reservas: toursPopularity[tourId]
      };
    }).sort((a, b) => b.reservas - a.reservas);

    // Dynamic metrics for intelligence snippets
    const dayNames = ['Domingos', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábados'];
    const dayCounts = [0, 0, 0, 0, 0, 0, 0];
    
    filteredBookings.forEach(b => {
      if (b.fechaTour) {
        const parts = b.fechaTour.split('-');
        if (parts.length === 3) {
          const year = parseInt(parts[0], 10);
          const month = parseInt(parts[1], 10) - 1;
          const day = parseInt(parts[2], 10);
          const d = new Date(year, month, day);
          const dayOfWeek = d.getDay();
          dayCounts[dayOfWeek]++;
        }
      }
    });

    const totalValidBookings = filteredBookings.length;
    let maxDayIndex = 6; // default to Saturday if empty
    let maxDayPercentage = 0;
    let maxDayCount = 0;

    if (totalValidBookings > 0) {
      maxDayIndex = dayCounts.reduce((maxIdx, currentCount, currentIdx, arr) => 
        currentCount > arr[maxIdx] ? currentIdx : maxIdx, 0
      );
      maxDayCount = dayCounts[maxDayIndex];
      maxDayPercentage = Math.round((maxDayCount / totalValidBookings) * 100);
    }
    const maxDayName = dayNames[maxDayIndex];

    // Occupancy percentage based on average boat capacity (12 pax)
    const totalPax = filteredBookings.reduce((sum, b) => sum + b.cantidadAdultos + b.cantidadNinos, 0);
    const avgPaxPerBooking = totalValidBookings > 0 ? (totalPax / totalValidBookings).toFixed(1) : '0';
    const avgBoatCapacity = 12;
    const occupancyRate = totalValidBookings > 0 ? Math.min(100, Math.round((totalPax / (totalValidBookings * avgBoatCapacity)) * 100)) : 0;

    // Payment methods calculations
    const paymentCounts: { [key: string]: number } = { Yappy: 0, Transferencia: 0, Efectivo: 0 };
    filteredBookings.forEach(b => {
      const method = b.metodoPago || 'Yappy';
      if (method.toLowerCase().includes('yappy')) {
        paymentCounts['Yappy']++;
      } else if (method.toLowerCase().includes('transferencia') || method.toLowerCase().includes('ach')) {
        paymentCounts['Transferencia']++;
      } else {
        paymentCounts['Efectivo']++;
      }
    });

    const totalWithPayments = (paymentCounts['Yappy'] + paymentCounts['Transferencia'] + paymentCounts['Efectivo']);
    let yappyPct = 0;
    let transPct = 0;
    let cashPct = 0;

    if (totalWithPayments > 0) {
      yappyPct = Math.round((paymentCounts['Yappy'] / totalWithPayments) * 100);
      transPct = Math.round((paymentCounts['Transferencia'] / totalWithPayments) * 100);
      cashPct = 100 - yappyPct - transPct;
      if (cashPct < 0) cashPct = 0;
    } else {
      yappyPct = 0;
      transPct = 0;
      cashPct = 0;
    }

    return {
      totalReservations,
      totalRevenue,
      pendingValidationCount,
      pendingCollectAmount,
      salesByDate,
      popularToursList,
      maxDayName,
      maxDayPercentage,
      maxDayCount,
      occupancyRate,
      avgPaxPerBooking,
      yappyPct,
      transPct,
      cashPct
    };
  }, [bookings, tours, reportPeriod, reportStartDate, reportEndDate]);


  return (
    <div className="flex flex-col gap-6" id="interactive-prototype-section">
      
      {/* DIAGNOSTIC AND CONFIGURATION MODAL */}
      {false && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" id="diagnostic-modal">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 flex flex-col gap-6">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-lg">
                  <Server size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Estado de Enlace con Supabase</h3>
                  <p className="text-xs text-slate-500">Diagnóstico técnico de integración y sincronización de base de datos</p>
                </div>
              </div>
              <button 
                onClick={() => setShowDiagnosticModal(false)}
                className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Status Checklist / Indicator */}
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Canal de Conexión</span>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  supabaseConnStatus === 'connected' ? 'bg-emerald-100 text-emerald-800' :
                  supabaseConnStatus === 'checking' ? 'bg-amber-100 text-amber-800' :
                  supabaseConnStatus === 'error' ? 'bg-rose-100 text-rose-800' :
                  'bg-slate-100 text-slate-700'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${
                    supabaseConnStatus === 'connected' ? 'bg-emerald-500' :
                    supabaseConnStatus === 'checking' ? 'bg-amber-500 animate-ping' :
                    supabaseConnStatus === 'error' ? 'bg-rose-500' :
                    'bg-slate-400'
                  }`} />
                  {supabaseConnStatus === 'connected' ? 'Supabase Activo y Sincronizado' :
                   supabaseConnStatus === 'checking' ? 'Comprobando Canal...' :
                   supabaseConnStatus === 'error' ? 'Fallo en la Sincronización' :
                   'Desconectado (Simulación)'}
                </span>
              </div>

              {/* Masked API Credentials info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-1">
                <div className="bg-white border border-slate-150 p-2.5 rounded-lg flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">URL del Proyecto (VITE_SUPABASE_URL)</span>
                  <span className="text-xs font-mono text-slate-700 truncate">
                    {import.meta.env.VITE_SUPABASE_URL 
                      ? `${import.meta.env.VITE_SUPABASE_URL.substring(0, 22)}...` 
                      : '❌ No configurado'}
                  </span>
                </div>
                <div className="bg-white border border-slate-150 p-2.5 rounded-lg flex flex-col gap-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Llave Anónima (VITE_SUPABASE_ANON_KEY)</span>
                  <span className="text-xs font-mono text-slate-700 truncate">
                    {import.meta.env.VITE_SUPABASE_ANON_KEY 
                      ? `${import.meta.env.VITE_SUPABASE_ANON_KEY.substring(0, 15)}...` 
                      : '❌ No configurado'}
                  </span>
                </div>
              </div>

              {/* Error explanation if present */}
              {supabaseConnStatus === 'error' && (
                <div className="bg-rose-50 border border-rose-100 p-3.5 rounded-lg flex flex-col gap-1.5 text-xs text-rose-900">
                  <div className="flex items-center gap-1.5 font-bold text-rose-800">
                    <AlertCircle size={14} />
                    <span>Detalles Técnicos del Error:</span>
                  </div>
                  <code className="bg-white/60 p-2 rounded border border-rose-200/50 font-mono text-[10px] break-all block max-h-24 overflow-y-auto">
                    {supabaseErrorDetails}
                  </code>
                  <p className="mt-1 text-[11px] leading-relaxed">
                    {supabaseErrorDetails.toLowerCase().includes('relation') ? (
                      <strong>💡 Causa Común:</strong>
                    ) : (
                      <strong>💡 Sugerencia:</strong>
                    )}
                    {supabaseErrorDetails.toLowerCase().includes('relation') 
                      ? " Las tablas no han sido creadas en tu proyecto de Supabase. Copia el script SQL de abajo, ve a Supabase SQL Editor, pégalo y presiona RUN." 
                      : " Revisa que tus variables de entorno VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el panel de secretos sean correctas y que hayas reiniciado el servidor de desarrollo."}
                  </p>
                </div>
              )}
            </div>

            {/* Checklist Paso a Paso */}
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">¿Cómo conectar tu base de datos Supabase Real?</h4>
              
              <div className="flex flex-col gap-2.5 text-xs">
                <div className="flex gap-2.5 items-start">
                  <div className="w-5 h-5 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">1</div>
                  <div>
                    <span className="font-bold text-slate-800 block">Crea un proyecto en Supabase</span>
                    <p className="text-slate-500 mt-0.5">Regístrate gratis en <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-sky-600 hover:underline font-semibold">supabase.com</a> y crea un nuevo proyecto llamado <strong>Travel Boca Chica</strong>.</p>
                  </div>
                </div>

                <div className="flex gap-2.5 items-start">
                  <div className="w-5 h-5 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">2</div>
                  <div className="w-full">
                    <span className="font-bold text-slate-800 block">Ejecuta el Script SQL en el Panel de Supabase</span>
                    <p className="text-slate-500 mt-0.5 mb-2">Ve a la sección <strong>SQL Editor</strong> en tu panel de Supabase, crea un nuevo archivo de consulta ("New Query"), pega el siguiente código y presiona <strong>RUN</strong>:</p>
                    
                    {/* Copyable SQL Schema */}
                    <div className="relative border border-slate-200 rounded-lg overflow-hidden bg-slate-900 text-slate-100 text-[10px] font-mono p-3">
                      <div className="absolute right-2 top-2 z-10">
                        <button
                          onClick={() => {
                            const sqlText = `-- Esquema Relacional de Travel Boca Chica para Supabase
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.tours (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    duracion VARCHAR(50) NOT NULL,
    precio_adulto NUMERIC(10, 2) NOT NULL,
    precio_nino NUMERIC(10, 2) NOT NULL,
    capacidad_maxima INT NOT NULL,
    imagen TEXT,
    imagenes TEXT[] DEFAULT '{}'::text[]
);

CREATE TABLE IF NOT EXISTS public.boats (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    capacidad INT NOT NULL,
    estado VARCHAR(30) DEFAULT 'disponible' CHECK (estado IN ('disponible', 'en_mantenimiento', 'en_viaje')) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.guides (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20),
    estado VARCHAR(30) DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo', 'en_viaje')) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.bookings (
    id VARCHAR(50) PRIMARY KEY,
    client_id UUID REFERENCES public.clients(id) ON DELETE RESTRICT,
    nombre_cliente VARCHAR(150) NOT NULL,
    telefono_cliente VARCHAR(50) NOT NULL,
    email_cliente VARCHAR(100),
    tour_id VARCHAR(50) REFERENCES public.tours(id) ON DELETE RESTRICT NOT NULL,
    fecha_tour DATE NOT NULL,
    hora_salida VARCHAR(10) NOT NULL,
    cantidad_adultos INT DEFAULT 1 NOT NULL,
    cantidad_ninos INT DEFAULT 0 NOT NULL,
    costo_total NUMERIC(10, 2) NOT NULL,
    abono NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    saldo_pendiente NUMERIC(10, 2) NOT NULL,
    estado VARCHAR(30) DEFAULT 'pendiente_pago' CHECK (estado IN ('pendiente_pago', 'pendiente_validacion', 'confirmada', 'cancelada')) NOT NULL,
    metodo_pago VARCHAR(50) DEFAULT 'Yappy',
    comprobante_url TEXT,
    comprobante_nombre VARCHAR(255),
    mensaje_rechazo TEXT,
    lancha_id VARCHAR(50) REFERENCES public.boats(id) ON DELETE SET NULL,
    guia_id VARCHAR(50) REFERENCES public.guides(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.change_history (
    id BIGSERIAL PRIMARY KEY,
    booking_id VARCHAR(50) REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL,
    fecha TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    usuario VARCHAR(100) NOT NULL,
    accion TEXT NOT NULL
);

-- DESACTIVAR RLS (Row Level Security) para pruebas libres en Prototipo
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.tours DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.boats DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.guides DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_history DISABLE ROW LEVEL SECURITY;

-- SI YA TENÍAS LAS TABLAS CREADAS, EJECUTA ESTO PARA AGREGAR EL SOPORTE DE MÚLTIPLES IMÁGENES:
-- ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS imagenes TEXT[] DEFAULT '{}'::text[];
`;
                            navigator.clipboard.writeText(sqlText);
                            showToast('Código SQL copiado al portapapeles.', 'success');
                          }}
                          className="px-2 py-1 bg-slate-800 text-slate-300 rounded border border-slate-700 hover:bg-slate-700 flex items-center gap-1 transition-all"
                          title="Copiar SQL"
                        >
                          <Copy size={11} />
                          <span>Copiar SQL</span>
                        </button>
                      </div>
                      <div className="max-h-40 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800 pr-12 whitespace-pre leading-normal text-[9px]">
{`-- 1. Clientes
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Tours
CREATE TABLE IF NOT EXISTS public.tours (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    duracion VARCHAR(50) NOT NULL,
    precio_adulto NUMERIC(10, 2) NOT NULL,
    precio_nino NUMERIC(10, 2) NOT NULL,
    capacidad_maxima INT NOT NULL,
    imagen TEXT,
    imagenes TEXT[] DEFAULT '{}'::text[]
);

-- 3. Lanchas
CREATE TABLE IF NOT EXISTS public.boats (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    capacidad INT NOT NULL,
    estado VARCHAR(30) DEFAULT 'disponible' CHECK (estado IN ('disponible', 'en_mantenimiento', 'en_viaje')) NOT NULL
);

-- 4. Guías
CREATE TABLE IF NOT EXISTS public.guides (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20),
    estado VARCHAR(30) DEFAULT 'activo' CHECK (estado IN ('activo', 'inactivo', 'en_viaje')) NOT NULL
);

-- 5. Reservas (Bookings)
CREATE TABLE IF NOT EXISTS public.bookings (
    id VARCHAR(50) PRIMARY KEY,
    client_id UUID REFERENCES public.clients(id) ON DELETE RESTRICT,
    nombre_cliente VARCHAR(150) NOT NULL,
    telefono_cliente VARCHAR(50) NOT NULL,
    email_cliente VARCHAR(100),
    tour_id VARCHAR(50) REFERENCES public.tours(id) ON DELETE RESTRICT NOT NULL,
    fecha_tour DATE NOT NULL,
    hora_salida VARCHAR(10) NOT NULL,
    cantidad_adultos INT DEFAULT 1 NOT NULL,
    cantidad_ninos INT DEFAULT 0 NOT NULL,
    costo_total NUMERIC(10, 2) NOT NULL,
    abono NUMERIC(10, 2) DEFAULT 0.00 NOT NULL,
    saldo_pendiente NUMERIC(10, 2) NOT NULL,
    estado VARCHAR(30) DEFAULT 'pendiente_pago' CHECK (estado IN ('pendiente_pago', 'pendiente_validacion', 'confirmada', 'cancelada')) NOT NULL,
    metodo_pago VARCHAR(50) DEFAULT 'Yappy',
    comprobante_url TEXT,
    comprobante_nombre VARCHAR(255),
    mensaje_rechazo TEXT,
    lancha_id VARCHAR(50) REFERENCES public.boats(id) ON DELETE SET NULL,
    guia_id VARCHAR(50) REFERENCES public.guides(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. Historial de Cambios
CREATE TABLE IF NOT EXISTS public.change_history (
    id BIGSERIAL PRIMARY KEY,
    booking_id VARCHAR(50) REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL,
    fecha TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    usuario VARCHAR(100) NOT NULL,
    accion TEXT NOT NULL
);

-- DESACTIVAR RLS (Row Level Security) para pruebas libres en Prototipo
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.tours DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.boats DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.guides DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.change_history DISABLE ROW LEVEL SECURITY;

-- SI YA TENÍAS LAS TABLAS CREADAS, EJECUTA ESTO PARA AGREGAR EL SOPORTE DE MÚLTIPLES IMÁGENES:
-- ALTER TABLE public.tours ADD COLUMN IF NOT EXISTS imagenes TEXT[] DEFAULT '{}'::text[];`}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2.5 items-start">
                  <div className="w-5 h-5 rounded-full bg-sky-50 text-sky-600 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">3</div>
                  <div>
                    <span className="font-bold text-slate-800 block">Configura las credenciales en AI Studio Secrets</span>
                    <p className="text-slate-500 mt-0.5">
                      Ve a la configuración de tu proyecto en el menú de la izquierda, abre la sección <strong>Secrets / Configuración</strong> de AI Studio y agrega estas dos variables copiadas desde la sección de configuración (API Settings) de tu proyecto de Supabase:
                    </p>
                    <ul className="list-disc list-inside mt-1.5 space-y-1 text-slate-600 pl-1 font-mono text-[11px]">
                      <li><strong className="text-slate-800">VITE_SUPABASE_URL</strong>: Tu URL de proyecto</li>
                      <li><strong className="text-slate-800">VITE_SUPABASE_ANON_KEY</strong>: Tu llave pública anónima</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end border-t border-slate-100 pt-4 gap-2">
              <button
                onClick={() => {
                  setShowDiagnosticModal(false);
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-all"
              >
                Cerrar Diagnóstico
              </button>
            </div>

          </div>
        </div>
      )}

      {/* PERSONA ENVIRONMENT CONTAINER */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 md:p-6 shadow-inner">
        
        {/* ========================================================================= */}
        {/* A. CLIENTE INVITADO VIEW */}
        {/* ========================================================================= */}
        {persona === 'cliente_invitado' && (
          <div className="flex flex-col gap-6" id="client-view-container">
            {/* Header / Sub-navigation */}
            <div className="flex flex-col sm:flex-row items-center justify-between bg-white border border-slate-200/80 p-4 rounded-xl shadow-sm gap-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-600 animate-pulse"></span>
                <span className="text-sm font-bold text-slate-900">Catálogo de Excursiones en Línea</span>
              </div>
              {/* Mobile Navigation Dropdown */}
              <div className="w-full sm:hidden relative">
                <select
                  value={showLoginPortal ? 'login' : clientSubTab}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === 'login') {
                      setShowLoginPortal(true);
                    } else {
                      setShowLoginPortal(false);
                      setClientSubTab(value as any);
                    }
                  }}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs py-2.5 px-4 rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-500 appearance-none"
                >
                  <option value="about">🏠 Quiénes Somos</option>
                  <option value="catalog">⛵ Tours Disponibles</option>
                  <option value="booking_form">📝 Reservar en Línea</option>
                  <option value="track">🔍 Consultar Reserva</option>
                  <option value="login">🔐 Acceso de Personal</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500">
                  <ChevronDown size={14} />
                </div>
              </div>

              {/* Desktop Navigation Tabs */}
              <div className="hidden sm:flex flex-row items-center gap-1.5 w-auto justify-end">
                <button
                  onClick={() => {
                    setClientSubTab('about');
                    setShowLoginPortal(false);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    clientSubTab === 'about' && !showLoginPortal ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                  id="client-subtab-about"
                >
                  Quiénes Somos
                </button>
                <button
                  onClick={() => {
                    setClientSubTab('catalog');
                    setShowLoginPortal(false);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    clientSubTab === 'catalog' && !showLoginPortal ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                  id="client-subtab-catalog"
                >
                  Tours Disponibles
                </button>
                <button
                  onClick={() => {
                    setClientSubTab('booking_form');
                    setShowLoginPortal(false);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    clientSubTab === 'booking_form' && !showLoginPortal ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                  id="client-subtab-form"
                >
                  Reservar en Línea
                </button>
                <button
                  onClick={() => {
                    setClientSubTab('track');
                    setShowLoginPortal(false);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    clientSubTab === 'track' && !showLoginPortal ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                  id="client-subtab-track"
                >
                  Consultar Reserva
                </button>
                
                <div className="h-5 w-px bg-slate-200 mx-1"></div>
                
                <button
                  onClick={() => {
                    setShowLoginPortal(prev => !prev);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    showLoginPortal ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                  id="btn-goto-login-portal"
                >
                  <Lock size={12} />
                  Acceso Personal
                </button>
              </div>
            </div>

            {/* Render Login Portal if requested */}
            {showLoginPortal ? (
              <div className="max-w-md mx-auto w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xl animate-fade-in my-4 text-xs">
                {showForgotPassword ? (
                  // FORGOT PASSWORD / RECOVERY VIEW (STEP-BY-STEP OTP)
                  <div>
                    {forgotPasswordStep === 'email' && (
                      <div>
                        <div className="text-center mb-6">
                          <div className="w-12 h-12 bg-amber-50 text-amber-600 border border-amber-200 rounded-full flex items-center justify-center mx-auto mb-3">
                            <HelpCircle size={20} />
                          </div>
                          <h3 className="font-bold text-lg text-slate-950">¿Olvidaste tu contraseña?</h3>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            Ingresa tu correo registrado para recibir un código de verificación por correo electrónico.
                          </p>
                        </div>

                        {loginError && (
                          <div className="p-3 bg-rose-50 text-rose-800 border border-rose-100 rounded-lg text-xs mb-4 flex gap-1.5 items-start">
                            <AlertCircle size={14} className="shrink-0 mt-0.5" />
                            <span className="font-medium">{loginError}</span>
                          </div>
                        )}

                        <form onSubmit={async (e) => {
                          e.preventDefault();
                          setLoginError('');
                          
                          if (!forgotPasswordEmail.trim()) {
                            setLoginError('Por favor, ingresa tu correo electrónico.');
                            return;
                          }

                          if (isSupabaseConfigured && supabase) {
                            setForgotPasswordLoading(true);
                            try {
                              const { error } = await supabase.auth.resetPasswordForEmail(forgotPasswordEmail.trim(), {
                                redirectTo: window.location.origin
                              });

                              if (error) {
                                setLoginError(error.message);
                              } else {
                                setForgotPasswordStep('code');
                                showToast('Código de recuperación enviado. Revisa tu correo.', 'success');
                              }
                            } catch (err: any) {
                              console.error('Error reset password:', err);
                              setLoginError('Ocurrió un error inesperado al enviar el correo.');
                            } finally {
                              setForgotPasswordLoading(false);
                            }
                          } else {
                            setLoginError('Supabase no está configurado. Configure las variables de entorno para usar esta función.');
                          }
                        }} className="flex flex-col gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Correo Electrónico</label>
                            <input 
                              type="email" 
                              placeholder="usuario@dominio.com"
                              value={forgotPasswordEmail}
                              onChange={(e) => setForgotPasswordEmail(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                              required
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={forgotPasswordLoading}
                            className="w-full py-2.5 bg-slate-950 hover:bg-slate-850 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow"
                          >
                            <FileText size={14} />
                            {forgotPasswordLoading ? 'Enviando código...' : 'Enviar código de recuperación'}
                          </button>
                        </form>
                      </div>
                    )}

                    {forgotPasswordStep === 'code' && (
                      <div>
                        <div className="text-center mb-6">
                          <div className="w-12 h-12 bg-blue-50 text-blue-600 border border-blue-200 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Lock size={20} />
                          </div>
                          <h3 className="font-bold text-lg text-slate-950 font-sans">Verifica tu correo</h3>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            Hemos enviado un código de recuperación a <strong className="text-slate-800">{forgotPasswordEmail}</strong>. 
                            Por favor, ingresa el código de 6 dígitos que recibiste.
                          </p>
                        </div>

                        {loginError && (
                          <div className="p-3 bg-rose-50 text-rose-800 border border-rose-100 rounded-lg text-xs mb-4 flex gap-1.5 items-start">
                            <AlertCircle size={14} className="shrink-0 mt-0.5" />
                            <span className="font-medium">{loginError}</span>
                          </div>
                        )}

                        <form onSubmit={async (e) => {
                          e.preventDefault();
                          setLoginError('');

                          if (!forgotPasswordCode.trim() || forgotPasswordCode.trim().length < 6) {
                            setLoginError('Por favor, ingresa el código de 6 dígitos completo.');
                            return;
                          }

                          if (isSupabaseConfigured && supabase) {
                            setForgotPasswordLoading(true);
                            try {
                              const { data, error } = await supabase.auth.verifyOtp({
                                email: forgotPasswordEmail.trim(),
                                token: forgotPasswordCode.trim(),
                                type: 'recovery'
                              });

                              if (error) {
                                setLoginError(error.message === 'Token has expired' || error.message.includes('invalid') ? 'El código ingresado es incorrecto o ha expirado. Por favor, solicite uno nuevo o inténtelo de nuevo.' : error.message);
                              } else if (data.session) {
                                setForgotPasswordStep('new_password');
                                showToast('Código verificado con éxito. Establece tu nueva contraseña.', 'success');
                              } else {
                                setLoginError('Ocurrió un error inesperado al verificar el código.');
                              }
                            } catch (err: any) {
                              console.error('Error verifying recovery code:', err);
                              setLoginError('Ocurrió un error inesperado al verificar el código.');
                            } finally {
                              setForgotPasswordLoading(false);
                            }
                          } else {
                            setLoginError('Supabase no está configurado.');
                          }
                        }} className="flex flex-col gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Código de 6 dígitos</label>
                            <input 
                              type="text" 
                              maxLength={6}
                              placeholder="000000"
                              value={forgotPasswordCode}
                              onChange={(e) => setForgotPasswordCode(e.target.value.replace(/\D/g, ''))}
                              className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-center tracking-widest text-lg font-bold text-slate-800 font-mono"
                              required
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={forgotPasswordLoading}
                            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow"
                          >
                            <Check size={14} />
                            {forgotPasswordLoading ? 'Verificando código...' : 'Verificar código'}
                          </button>
                        </form>

                        <div className="mt-4 text-center">
                          <button
                            type="button"
                            onClick={async () => {
                              setLoginError('');
                              setForgotPasswordLoading(true);
                              try {
                                const { error } = await supabase.auth.resetPasswordForEmail(forgotPasswordEmail.trim(), {
                                  redirectTo: window.location.origin
                                });
                                if (error) {
                                  setLoginError(error.message);
                                } else {
                                  showToast('Hemos reenviado el código a tu correo.', 'info');
                                }
                              } catch (err) {
                                setLoginError('Error al reenviar el código.');
                              } finally {
                                setForgotPasswordLoading(false);
                              }
                            }}
                            className="text-blue-600 hover:text-blue-800 font-bold transition-colors text-xs"
                          >
                            ¿No recibiste el código? Reenviar código
                          </button>
                        </div>
                      </div>
                    )}

                    {forgotPasswordStep === 'new_password' && (
                      <div>
                        <div className="text-center mb-6">
                          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Unlock size={20} />
                          </div>
                          <h3 className="font-bold text-lg text-slate-950 font-sans">Establecer nueva contraseña</h3>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                            Por favor, ingresa tu nueva contraseña de acceso.
                          </p>
                        </div>

                        {loginError && (
                          <div className="p-3 bg-rose-50 text-rose-800 border border-rose-100 rounded-lg text-xs mb-4 flex gap-1.5 items-start">
                            <AlertCircle size={14} className="shrink-0 mt-0.5" />
                            <span className="font-medium">{loginError}</span>
                          </div>
                        )}

                        <form onSubmit={async (e) => {
                          e.preventDefault();
                          setLoginError('');

                          if (resetPasswordValue !== resetPasswordConfirmValue) {
                            setLoginError('Las contraseñas no coinciden.');
                            return;
                          }

                          if (resetPasswordValue.length < 6) {
                            setLoginError('La contraseña debe tener al menos 6 caracteres.');
                            return;
                          }

                          if (isSupabaseConfigured && supabase) {
                            setForgotPasswordLoading(true);
                            try {
                              const { error } = await supabase.auth.updateUser({
                                password: resetPasswordValue
                              });

                              if (error) {
                                setLoginError(error.message);
                              } else {
                                // Sign out to clear any temporary recovery session
                                await supabase.auth.signOut();
                                setForgotPasswordStep('email');
                                setForgotPasswordCode('');
                                setForgotPasswordEmail('');
                                setResetPasswordValue('');
                                setResetPasswordConfirmValue('');
                                setShowForgotPassword(false);
                                showToast('Contraseña actualizada con éxito. Por favor inicia sesión.', 'success');
                              }
                            } catch (err: any) {
                              console.error('Error updating password:', err);
                              setLoginError('Ocurrió un error inesperado al actualizar la contraseña.');
                            } finally {
                              setForgotPasswordLoading(false);
                            }
                          } else {
                            setLoginError('Supabase no está configurado.');
                          }
                        }} className="flex flex-col gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Nueva Contraseña</label>
                            <input 
                              type="password" 
                              placeholder="Mínimo 6 caracteres"
                              value={resetPasswordValue}
                              onChange={(e) => setResetPasswordValue(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                              required
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Confirmar Contraseña</label>
                            <input 
                              type="password" 
                              placeholder="Mínimo 6 caracteres"
                              value={resetPasswordConfirmValue}
                              onChange={(e) => setResetPasswordConfirmValue(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                              required
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={forgotPasswordLoading}
                            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow"
                          >
                            <Check size={14} />
                            {forgotPasswordLoading ? 'Actualizando...' : 'Guardar nueva contraseña'}
                          </button>
                        </form>
                      </div>
                    )}

                    <div className="flex flex-col gap-2 mt-4 text-center border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setShowForgotPassword(false);
                          setLoginError('');
                          setForgotPasswordSuccess(false);
                          setForgotPasswordStep('email');
                          setForgotPasswordCode('');
                        }}
                        className="text-slate-600 hover:text-slate-900 text-xs font-bold transition-colors cursor-pointer"
                      >
                        ← Regresar al inicio de sesión
                      </button>
                    </div>
                  </div>
                ) : (
                  // STANDARD LOGIN VIEW
                  <div>
                    <div className="text-center mb-6">
                      <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-700 mb-3 border border-slate-200">
                        <Lock size={20} />
                      </div>
                      <h3 className="font-bold text-xl text-slate-950">Acceso de Personal</h3>
                      <p className="text-xs text-slate-500 mt-1">Ingresa tus credenciales autorizadas de Travel Boca Chica</p>
                    </div>

                    {loginError && (
                      <div className="p-3.5 bg-rose-50 text-rose-800 border border-rose-100 rounded-lg text-xs mb-4 flex gap-1.5 items-start">
                        <AlertCircle size={14} className="shrink-0 mt-0.5" />
                        <span className="font-medium">{loginError}</span>
                      </div>
                    )}

                    <form onSubmit={async (e) => {
                      e.preventDefault();
                      setLoginError('');

                      if (isSupabaseConfigured && supabase) {
                        try {
                          const { data, error } = await supabase.auth.signInWithPassword({
                            email: loginEmail,
                            password: loginPassword
                          });

                          if (error) {
                            let msg = error.message;
                            if (msg.toLowerCase().includes('invalid login credentials') || msg.toLowerCase().includes('credentials') || msg.toLowerCase().includes('not found')) {
                              msg = 'El correo electrónico o la contraseña son incorrectos.';
                            } else if (msg.toLowerCase().includes('email not confirmed')) {
                              msg = 'Por favor confirme su correo electrónico antes de iniciar sesión.';
                            } else {
                              msg = 'No se pudo iniciar sesión. Por favor verifique sus datos.';
                            }
                            setLoginError(msg);
                            return;
                          }

                          if (data.user) {
                            const emailLower = loginEmail.toLowerCase();
                            if (emailLower.includes('admin') || data.user.user_metadata?.role === 'administrador') {
                              setPersona('administrador');
                              setAdminSubTab('dashboard');
                            } else {
                              setPersona('operador');
                              setOperatorSubTab('dashboard');
                            }
                            setShowLoginPortal(false);
                            showToast('Sesión iniciada correctamente.', 'success');
                          }
                        } catch (err: any) {
                          console.error('Error in login auth:', err);
                          setLoginError('Ocurrió un error inesperado al iniciar sesión.');
                        }
                      } else {
                        setLoginError('Supabase no está configurado. Por favor, configure las variables de entorno VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en AI Studio Secrets.');
                      }
                    }} className="flex flex-col gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Correo Electrónico</label>
                        <input 
                          type="email" 
                          placeholder="usuario@dominio.com"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                          required
                        />
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-xs font-semibold text-slate-600">Contraseña</label>
                        </div>
                        <input 
                          type="password" 
                          placeholder="••••••••"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-slate-950 hover:bg-slate-850 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow"
                      >
                        <Unlock size={14} />
                        Iniciar Sesión
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowLoginPortal(false);
                          setLoginError('');
                        }}
                        className="text-center text-slate-500 hover:text-slate-800 text-xs font-semibold mt-2 cursor-pointer"
                      >
                        Cancelar y Volver
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* View switcher */}
                {clientSubTab === 'about' && (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-sm flex flex-col gap-6 md:gap-8 max-w-4xl mx-auto">
                    {/* Hero Intro */}
                    <div className="flex flex-col md:flex-row items-center gap-6 pb-6 border-b border-slate-100">
                      <div className="flex-1 flex flex-col gap-3.5 text-center md:text-left">
                        <span className="inline-flex self-center md:self-start px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-sky-50 text-sky-700 border border-sky-100">
                          Operador Oficial Autorizado
                        </span>
                        <h3 className="font-extrabold text-slate-900 text-2xl md:text-3xl leading-tight tracking-tight">
                          Travel Boca Chica
                        </h3>
                        <p className="text-slate-600 text-sm md:text-base leading-relaxed">
                          Travel Boca Chica es una empresa líder de gestión de reservas turísticas del <strong>Golfo de Chiriquí</strong>. Facilitamos y optimizamos toda la logística para que disfrute de una aventura marina incomparable, conectándole con capitanes certificados, lanchas seguras y las islas más paradisíacas de la región.
                        </p>
                      </div>
                      <div className="w-full md:w-80 shrink-0 aspect-[4/3] rounded-xl overflow-hidden shadow-md">
                        <img 
                          src={bocaChicaImg} 
                          alt="Golfo de Chiriquí Boca Chica" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>

                    {/* Features Bento Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col gap-2">
                        <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center text-sm">
                          ⛵
                        </div>
                        <h4 className="font-bold text-slate-800 text-sm">Flota Certificada</h4>
                        <p className="text-xs text-slate-500 leading-normal">
                          Acceso a lanchas inspeccionadas con chalecos salvavidas y todas las medidas de seguridad reglamentarias.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col gap-2">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm">
                          👤
                        </div>
                        <h4 className="font-bold text-slate-800 text-sm">Capitanes Locales</h4>
                        <p className="text-xs text-slate-500 leading-normal">
                          Nuestros guías y capitanes son expertos locales con años de experiencia navegando las aguas de Chiriquí.
                        </p>
                      </div>

                      <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col gap-2">
                        <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-sm">
                          💳
                        </div>
                        <h4 className="font-bold text-slate-800 text-sm">Reserva y Pago Ágil</h4>
                        <p className="text-xs text-slate-500 leading-normal">
                          Realice abonos seguros vía ACH o Yappy con validación directa de comprobantes en tiempo real por WhatsApp.
                        </p>
                      </div>
                    </div>

                    {/* Quick Info & Call To Actions */}
                    <div className="bg-sky-50/70 border border-sky-100/80 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="text-center sm:text-left">
                        <h4 className="font-bold text-slate-900 text-sm">¿Listo para explorar el Golfo de Chiriquí?</h4>
                        <p className="text-xs text-slate-600 mt-0.5">Explore nuestras excursiones disponibles y reserve su cupo hoy mismo.</p>
                      </div>
                      <div className="flex gap-2.5 shrink-0">
                        <button
                          onClick={() => setClientSubTab('catalog')}
                          className="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-lg transition-colors shadow flex items-center gap-1.5 cursor-pointer"
                        >
                          <Compass size={14} />
                          Ver Excursiones
                        </button>
                        <button
                          onClick={() => setClientSubTab('booking_form')}
                          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors shadow flex items-center gap-1.5 cursor-pointer"
                        >
                          <Calendar size={14} />
                          Reservar Directo
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {clientSubTab === 'catalog' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {tours.map((tour) => (
                  <div key={tour.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col">
                    <ImageCarousel 
                      images={tour.imagenes || (tour.imagen ? [tour.imagen] : [])} 
                      className="h-48 w-full" 
                      autoPlay={true} 
                      autoPlayInterval={4500} 
                    />
                    <div className="p-5 flex flex-col flex-1 gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-slate-900 text-lg leading-tight">{tour.nombre}</h4>
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          <Clock size={12} />
                          {tour.duracion}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 line-clamp-3">{tour.descripcion}</p>
                      
                      <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          <div className="text-xs text-slate-400">Precios desde</div>
                          <div className="flex items-baseline gap-1">
                            <span className="text-xl font-black text-slate-900">${tour.precioAdulto.toFixed(2)}</span>
                            <span className="text-xs text-slate-400">Adulto</span>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedTourId(tour.id);
                            setClientSubTab('booking_form');
                          }}
                          className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
                          id={`btn-tour-reserve-${tour.id}`}
                        >
                          <Calendar size={13} />
                          Reservar Ahora
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {clientSubTab === 'booking_form' && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm max-w-4xl mx-auto w-full">
                <div className="flex items-center gap-2 mb-6 pb-4 border-b">
                  <Sparkles className="text-sky-500" size={20} />
                  <div>
                    <h4 className="font-bold text-slate-900 text-lg">Formulario de Reserva como Invitado</h4>
                    <p className="text-xs text-slate-400">No se requiere registrar cuenta. Se le asignará un código único para seguimiento.</p>
                  </div>
                </div>

                <form onSubmit={handleClientBookingSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Left Column - Details */}
                  <div className="md:col-span-7 flex flex-col gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Seleccionar Tour Turístico</label>
                      <select 
                        value={selectedTourId} 
                        onChange={(e) => setSelectedTourId(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                        id="client-form-tour"
                      >
                        {tours.map(t => (
                          <option key={t.id} value={t.id}>{t.nombre} (Adultos: ${t.precioAdulto} / Niños: ${t.precioNino})</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Fecha del Tour</label>
                        <input 
                          type="date" 
                          value={selectedDate}
                          onChange={(e) => setSelectedDate(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                          id="client-form-date"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Hora de Salida</label>
                        <select 
                          value={selectedTime}
                          onChange={(e) => setSelectedTime(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                          id="client-form-time"
                        >
                          <option value="07:30">07:30 AM</option>
                          <option value="08:30">08:30 AM</option>
                          <option value="09:00">09:00 AM</option>
                          <option value="10:00">10:00 AM</option>
                        </select>
                      </div>
                    </div>

                     <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-2">Cantidad de Adultos</label>
                        <div className="flex items-center gap-1.5 justify-center sm:justify-start">
                          <button
                            type="button"
                            onClick={() => setNumAdults(prev => Math.max(1, (Number(prev) || 1) - 1))}
                            className="w-8.5 h-8.5 flex items-center justify-center bg-white border border-slate-200 text-slate-700 font-extrabold rounded-lg text-base hover:bg-slate-100 hover:border-slate-300 active:scale-95 transition-all cursor-pointer shadow-sm select-none"
                          >
                            -
                          </button>
                          <input 
                            type="number" 
                            min="1" 
                            max="20"
                            value={numAdults}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '') {
                                setNumAdults('');
                              } else {
                                const parsed = parseInt(val, 10);
                                if (!isNaN(parsed)) {
                                  setNumAdults(parsed);
                                }
                              }
                            }}
                            onBlur={() => {
                              const val = Number(numAdults);
                              if (isNaN(val) || val < 1) {
                                setNumAdults(1);
                              } else if (val > 20) {
                                setNumAdults(20);
                              }
                            }}
                            className="w-12 h-8.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 font-black text-center font-mono focus:border-sky-500 focus:ring-1 focus:ring-sky-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            id="client-form-adults"
                          />
                          <button
                            type="button"
                            onClick={() => setNumAdults(prev => Math.min(20, (Number(prev) || 1) + 1))}
                            className="w-8.5 h-8.5 flex items-center justify-center bg-white border border-slate-200 text-slate-700 font-extrabold rounded-lg text-base hover:bg-slate-100 hover:border-slate-300 active:scale-95 transition-all cursor-pointer shadow-sm select-none"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-2">Cantidad de Niños</label>
                        <div className="flex items-center gap-1.5 justify-center sm:justify-start">
                          <button
                            type="button"
                            onClick={() => setNumKids(prev => Math.max(0, (Number(prev) || 0) - 1))}
                            className="w-8.5 h-8.5 flex items-center justify-center bg-white border border-slate-200 text-slate-700 font-extrabold rounded-lg text-base hover:bg-slate-100 hover:border-slate-300 active:scale-95 transition-all cursor-pointer shadow-sm select-none"
                          >
                            -
                          </button>
                          <input 
                            type="number" 
                            min="0" 
                            max="20"
                            value={numKids}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '') {
                                setNumKids('');
                              } else {
                                const parsed = parseInt(val, 10);
                                if (!isNaN(parsed)) {
                                  setNumKids(parsed);
                                }
                              }
                            }}
                            onBlur={() => {
                              const val = Number(numKids);
                              if (isNaN(val) || val < 0) {
                                setNumKids(0);
                              } else if (val > 20) {
                                setNumKids(20);
                              }
                            }}
                            className="w-12 h-8.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 font-black text-center font-mono focus:border-sky-500 focus:ring-1 focus:ring-sky-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            id="client-form-kids"
                          />
                          <button
                            type="button"
                            onClick={() => setNumKids(prev => Math.min(20, (Number(prev) || 0) + 1))}
                            className="w-8.5 h-8.5 flex items-center justify-center bg-white border border-slate-200 text-slate-700 font-extrabold rounded-lg text-base hover:bg-slate-100 hover:border-slate-300 active:scale-95 transition-all cursor-pointer shadow-sm select-none"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex flex-col gap-3">
                      <h5 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Datos de Contacto</h5>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Nombre Completo (Turista Principal)</label>
                        <input 
                          type="text" 
                          placeholder="Ej. Patricia Villalaz"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800 focus:bg-white"
                          id="client-form-name"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 mb-1">Teléfono Móvil (WhatsApp)</label>
                          <input 
                            type="tel" 
                            placeholder="Ej. +507 6891-1122"
                            value={clientPhone}
                            onChange={(e) => setClientPhone(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800 focus:bg-white"
                            id="client-form-phone"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 mb-1">Correo Electrónico (Opcional)</label>
                          <input 
                            type="email" 
                            placeholder="Ej. patricia@example.com"
                            value={clientEmail}
                            onChange={(e) => setClientEmail(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800 focus:bg-white"
                            id="client-form-email"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Notas Especiales o Requerimientos de Salud</label>
                        <textarea 
                          placeholder="Ej. Alergia a mariscos, viajan niños de 3 años, asistencia silla de ruedas, etc."
                          value={clientNotes}
                          onChange={(e) => setClientNotes(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800 h-20 focus:bg-white"
                          id="client-form-notes"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Column - Summary & Method */}
                  <div className="md:col-span-5 bg-slate-50 border border-slate-100 rounded-xl p-5 flex flex-col gap-4">
                    <h5 className="font-bold text-slate-800 text-sm pb-2 border-b">Desglose de Cotización</h5>
                    
                    <div className="flex flex-col gap-2 text-sm text-slate-600">
                      <div className="flex justify-between">
                        <span>Adultos ({numAdults} x ${selectedTour.precioAdulto})</span>
                        <span className="font-mono text-slate-900">${costCalculations.costAdults.toFixed(2)}</span>
                      </div>
                      {numKids > 0 && (
                        <div className="flex justify-between">
                          <span>Niños ({numKids} x ${selectedTour.precioNino})</span>
                          <span className="font-mono text-slate-900">${costCalculations.costKids.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between pt-2 border-t font-bold text-base text-slate-900">
                        <span>Costo Total</span>
                        <span className="font-mono">${costCalculations.total.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg flex gap-2">
                      <AlertCircle className="text-amber-500 shrink-0 mt-0.5" size={16} />
                      <div className="text-xs text-amber-900">
                        <span className="font-bold">Abono Mínimo (50%):</span> Se requiere transferir un abono de <span className="font-mono font-bold">${costCalculations.abonoMinimo.toFixed(2)}</span> para asegurar la reserva. El saldo restante se paga el día del tour.
                      </div>
                    </div>

                    <div className="pt-2">
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Método de Pago para el Abono</label>
                      <div className="flex flex-col gap-2">
                        <label className="flex items-center gap-2 p-2.5 bg-white border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors">
                          <input 
                            type="radio" 
                            name="payment_method" 
                            checked={clientPaymentMethod === 'Yappy'}
                            onChange={() => setClientPaymentMethod('Yappy')}
                            className="text-sky-600"
                            id="radio-payment-yappy"
                          />
                          <div>
                            <span className="text-xs font-bold text-slate-900 block">Yappy (@travelbocachica)</span>
                            <span className="text-[10px] text-slate-400">Directorio de Yappy o celular</span>
                          </div>
                        </label>
                        <label className="flex items-center gap-2 p-2.5 bg-white border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors">
                          <input 
                            type="radio" 
                            name="payment_method" 
                            checked={clientPaymentMethod === 'ACH'}
                            onChange={() => setClientPaymentMethod('ACH')}
                            className="text-sky-600"
                            id="radio-payment-ach"
                          />
                          <div>
                            <span className="text-xs font-bold text-slate-900 block">Transferencia ACH</span>
                            <span className="text-[10px] text-slate-400">Banco General - Cuenta corriente</span>
                          </div>
                        </label>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 mt-4 bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2"
                      id="btn-client-form-submit"
                    >
                      <CheckCircle2 size={16} />
                      Enviar y Solicitar Reserva
                    </button>
                  </div>
                </form>
              </div>
            )}

            {clientSubTab === 'success' && justCreatedBooking && (
              <div className="bg-white border border-emerald-100 rounded-2xl p-6 md:p-8 shadow-md max-w-2xl mx-auto w-full text-center flex flex-col items-center gap-6">
                <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 animate-bounce">
                  <CheckCircle2 size={36} />
                </div>

                <div>
                  <h4 className="font-black text-slate-900 text-2xl">¡Petición de Reserva Registrada!</h4>
                  <p className="text-sm text-slate-500 mt-1">Hemos recibido sus datos para el tour. Su código de reserva único de seguimiento es:</p>
                  <div className="mt-4 inline-block px-6 py-3 bg-slate-950 text-emerald-400 font-mono text-2xl font-black rounded-lg border border-slate-800 tracking-wider shadow-inner" id="success-booking-id">
                    {justCreatedBooking.id}
                  </div>
                </div>

                <div className="w-full bg-slate-50 border border-slate-200 rounded-xl p-5 text-left flex flex-col gap-4 shadow-sm">
                  <div className="flex items-center gap-2 pb-1 border-b border-slate-200">
                    <DollarSign className="text-emerald-600 shrink-0" size={18} />
                    <h5 className="font-bold text-slate-950 text-sm">Instrucciones para Asegurar su Reserva</h5>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="bg-white border border-slate-200 p-3 rounded-lg">
                      <span className="text-[10px] text-slate-400 block font-semibold uppercase tracking-wider">Costo Total del Tour</span>
                      <span className="text-base font-black text-slate-800 font-mono">${justCreatedBooking.costoTotal.toFixed(2)}</span>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg">
                      <span className="text-[10px] text-emerald-600 block font-semibold uppercase tracking-wider">Abono Mínimo Requerido (50%)</span>
                      <span className="text-base font-black text-emerald-700 font-mono">${(justCreatedBooking.costoTotal * 0.50).toFixed(2)}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    Para que el administrador valide su cupo y autorice el zarpe, debe realizar el abono del 50% (<span className="font-mono font-bold">${(justCreatedBooking.costoTotal * 0.50).toFixed(2)}</span>) utilizando el método seleccionado:
                  </p>
                  
                  <div className="p-3 bg-white border border-slate-200 rounded-lg font-mono text-xs whitespace-pre-line text-slate-700">
                    {PAYMENT_METHODS[justCreatedBooking.metodoPago].detalles}
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-900 flex gap-2">
                    <AlertCircle className="text-blue-600 shrink-0 mt-0.5" size={16} />
                    <div>
                      <span className="font-bold block">💡 NOTA DE DESCRIPCIÓN REQUERIDA:</span>
                      En la descripción o comentario al realizar su Yappy o transferencia, por favor escriba exactamente:
                      <div className="mt-1.5 p-2 bg-blue-100 border border-blue-200 font-bold font-mono text-xs rounded text-blue-950 inline-block">
                        Abono de {justCreatedBooking.nombreCliente}
                      </div>
                    </div>
                  </div>
                  
                  <p className="text-xs text-slate-500 italic">
                    {PAYMENT_METHODS[justCreatedBooking.metodoPago].instrucciones}
                  </p>
                </div>

                {/* Receipt Upload area inside success */}
                <div className="w-full pt-4 border-t flex flex-col gap-4 text-left">
                  <h5 className="font-bold text-slate-900 text-sm">Subir Comprobante de Pago de Forma Inmediata</h5>
                  
                  <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center cursor-pointer hover:border-sky-500 hover:bg-slate-50 transition-all relative">
                    <input 
                      type="file" 
                      accept="image/*,application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setMockFileName(file.name);
                            setCustomFileUrl(reader.result as string);
                            setCustomFileType(file.type);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="text-slate-400" size={28} />
                      {mockFileName ? (
                        <div>
                          <span className="text-xs font-bold text-slate-800 block truncate max-w-xs">{mockFileName}</span>
                          <span className="text-[10px] text-slate-400 block">{customFileType || 'Archivo de pago'}</span>
                        </div>
                      ) : (
                        <div>
                          <span className="text-xs font-bold text-slate-600 block">Arrastre o haga clic para subir comprobante</span>
                          <span className="text-[10px] text-slate-400 block">Soporta imágenes (PNG, JPG) o documentos PDF</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end items-center">
                    {mockFileName && (
                      <button
                        type="button"
                        onClick={() => {
                          setMockFileName('');
                          setCustomFileUrl('');
                          setCustomFileType('');
                        }}
                        className="text-xs text-rose-600 hover:underline font-semibold"
                      >
                        Remover
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => handleUploadReceipt(justCreatedBooking.id, customFileUrl, mockFileName, customFileType)}
                    disabled={uploadProgress || !mockFileName}
                    className={`w-full py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                      !mockFileName 
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                    id="btn-upload-receipt-success"
                  >
                    <Upload size={14} />
                    {uploadProgress ? 'Enviando archivo...' : 'Enviar Comprobante al Administrador'}
                  </button>
                </div>

                <button 
                  onClick={() => {
                    setSearchCode(justCreatedBooking.id);
                    setSearchPhone(justCreatedBooking.telefonoCliente);
                    setClientSubTab('track');
                    // Find it in state to display
                    const updated = bookings.find(b => b.id === justCreatedBooking.id);
                    if (updated) setTrackedBooking(updated);
                  }}
                  className="text-sky-600 hover:text-sky-800 text-xs font-bold flex items-center gap-1"
                  id="btn-goto-track-success"
                >
                  <Eye size={14} />
                  Ir a consultar estado actual de mi reserva
                </button>
              </div>
            )}

            {clientSubTab === 'track' && (
              <div className="max-w-xl mx-auto w-full flex flex-col gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                  <h4 className="font-bold text-slate-900 text-lg mb-4 text-center">Consultar Mi Estado de Reserva</h4>
                  <form onSubmit={handleSearchBooking} className="flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Código de Reserva</label>
                        <input 
                          type="text" 
                          placeholder="Ej. TBC-8501" 
                          value={searchCode}
                          onChange={(e) => setSearchCode(e.target.value)}
                          className="w-full bg-slate-50 border p-2.5 rounded-lg font-mono text-sm uppercase text-slate-800 focus:bg-white"
                          id="search-booking-code"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Teléfono de Contacto</label>
                        <input 
                          type="text" 
                          placeholder="Ej. 6234-5678" 
                          value={searchPhone}
                          onChange={(e) => setSearchPhone(e.target.value)}
                          className="w-full bg-slate-50 border p-2.5 rounded-lg text-sm text-slate-800 focus:bg-white"
                          id="search-booking-phone"
                          required
                        />
                      </div>
                    </div>
                    <button 
                      type="submit" 
                      className="py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5"
                      id="btn-search-booking-submit"
                    >
                      <Search size={14} />
                      Buscar Registro
                    </button>
                  </form>

                  {trackError && (
                    <div className="p-3 bg-rose-50 text-rose-800 border border-rose-100 rounded-lg text-xs mt-3 flex gap-1.5">
                      <AlertCircle size={14} className="shrink-0 mt-0.5" />
                      <span>{trackError}</span>
                    </div>
                  )}
                </div>

                {trackedBooking && (
                  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col gap-4 animate-fade-in" id="tracked-booking-result">
                    <div className="flex justify-between items-center pb-3 border-b">
                      <div>
                        <span className="text-xs text-slate-400">Reserva de</span>
                        <h5 className="font-bold text-slate-900 text-sm">{trackedBooking.nombreCliente}</h5>
                      </div>
                      <span className={`px-2.5 py-1 rounded text-xs font-bold uppercase ${
                        trackedBooking.estado === 'confirmada' ? 'bg-emerald-100 text-emerald-800' :
                        trackedBooking.estado === 'pendiente_validacion' ? 'bg-amber-100 text-amber-800' :
                        trackedBooking.estado === 'cancelada' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-800'
                      }`} id="tracked-booking-status-badge">
                        {trackedBooking.estado === 'confirmada' ? 'Confirmada' :
                         trackedBooking.estado === 'pendiente_validacion' ? 'Pendiente Validación' :
                         trackedBooking.estado === 'cancelada' ? 'Cancelada' : 'Pendiente Pago'}
                      </span>
                    </div>

                    {/* Timeline Tracker widget */}
                    <div className="py-2">
                      <h6 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Línea de Tiempo del Estado</h6>
                      <div className="flex items-center justify-between relative">
                        {/* Connecting Line */}
                        <div className="absolute left-6 right-6 top-4 h-0.5 bg-slate-200 -z-0"></div>
                        <div className="absolute left-6 top-4 h-0.5 bg-sky-500 -z-0 transition-all" style={{
                          width: trackedBooking.estado === 'confirmada' ? '100%' : 
                                 trackedBooking.estado === 'pendiente_validacion' ? '50%' : '0%'
                        }}></div>

                        {/* Steps */}
                        <div className="flex flex-col items-center gap-1 z-10 relative">
                          <div className={`w-8.5 h-8.5 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                            trackedBooking.estado !== 'cancelada' ? 'bg-sky-500 text-white border-sky-500' : 'bg-slate-200 text-slate-400 border-slate-200'
                          }`}>1</div>
                          <span className="text-[10px] font-bold text-slate-500">Reservado</span>
                        </div>

                        <div className="flex flex-col items-center gap-1 z-10 relative">
                          <div className={`w-8.5 h-8.5 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                            trackedBooking.estado === 'pendiente_validacion' || trackedBooking.estado === 'confirmada'
                              ? 'bg-sky-500 text-white border-sky-500' 
                              : 'bg-white text-slate-400 border-slate-200'
                          }`}>2</div>
                          <span className="text-[10px] font-bold text-slate-500">Pago Recibido</span>
                        </div>

                        <div className="flex flex-col items-center gap-1 z-10 relative">
                          <div className={`w-8.5 h-8.5 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                            trackedBooking.estado === 'confirmada' 
                              ? 'bg-emerald-500 text-white border-emerald-500' 
                              : 'bg-white text-slate-400 border-slate-200'
                          }`}>3</div>
                          <span className="text-[10px] font-bold text-slate-500">Confirmado</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs">
                      <div>
                        <span className="text-slate-400 block font-semibold">Tour</span>
                        <span className="text-slate-800 font-bold">{tours.find(t => t.id === trackedBooking.tourId)?.nombre}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold">Fecha y Hora</span>
                        <span className="text-slate-800 font-bold">{trackedBooking.fechaTour} a las {trackedBooking.horaSalida}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold">Pasajeros</span>
                        <span className="text-slate-800 font-bold">{trackedBooking.cantidadAdultos} Adultos / {trackedBooking.cantidadNinos} Niños</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold">Costo Total</span>
                        <span className="text-slate-800 font-bold font-mono">${trackedBooking.costoTotal.toFixed(2)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold">Monto Abonado</span>
                        <span className="text-emerald-700 font-black font-mono">${trackedBooking.abono.toFixed(2)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold">Saldo Pendiente (Muelle)</span>
                        <span className="text-rose-600 font-black font-mono">${trackedBooking.saldoPendiente.toFixed(2)}</span>
                      </div>
                      {trackedBooking.lanchaId && (
                        <div>
                          <span className="text-slate-400 block font-semibold">⛵ Lancha Asignada</span>
                          <span className="text-slate-800 font-bold">{boats.find(b => b.id === trackedBooking.lanchaId)?.nombre || 'Asignada'}</span>
                        </div>
                      )}
                      {trackedBooking.guiaId && (
                        <div>
                          <span className="text-slate-400 block font-semibold">👤 Guía / Capitán</span>
                          <span className="text-slate-800 font-bold">{guides.find(g => g.id === trackedBooking.guiaId)?.nombre || 'Asignado'}</span>
                        </div>
                      )}
                    </div>

                    {(() => {
                      const displayPagos: Pago[] = [...(trackedBooking.pagos || [])].map(p => ({
                        ...p,
                        comprobanteUrl: undefined,
                        comprobanteName: undefined,
                        comprobanteType: undefined
                      }));
                      if (displayPagos.length === 0 && trackedBooking.comprobanteUrl) {
                        displayPagos.push({
                          id: 'legacy-pago-1',
                          fecha: trackedBooking.fechaCreacion,
                          monto: trackedBooking.abono || (trackedBooking.costoTotal * 0.5),
                          metodo: trackedBooking.metodoPago || 'Yappy',
                          estado: trackedBooking.estado === 'pendiente_validacion' ? 'pendiente' : 'aprobado'
                        });
                      }

                      return (
                        <div className="flex flex-col gap-4">
                          {trackedBooking.estado === 'confirmada' && (
                            <div className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-lg text-xs flex flex-col gap-1.5 shadow-sm">
                              <div className="flex items-center gap-1 font-bold">
                                <CheckCircle2 size={14} className="text-emerald-600" />
                                <span>¡RESERVA CONFIRMADA Y LISTA PARA EL ZARPE!</span>
                              </div>
                              <p className="leading-relaxed font-normal">
                                Su pago ha sido verificado. Presente este código <strong className="font-mono">{trackedBooking.id}</strong> en el muelle de Boca Chica.
                              </p>
                              <div className="mt-2 pt-2 border-t border-emerald-100 grid grid-cols-2 gap-1 text-[11px] font-semibold text-emerald-800">
                                <div>⛵ Lancha: <span className="font-bold text-slate-800">{boats.find(b => b.id === trackedBooking.lanchaId)?.nombre || 'Asignada'}</span></div>
                                <div>👤 Guía / Capitán: <span className="font-bold text-slate-800">{guides.find(g => g.id === trackedBooking.guiaId)?.nombre || 'Asignado'}</span></div>
                              </div>
                            </div>
                          )}

                          {trackedBooking.estado === 'pendiente_pago' && (
                            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex flex-col gap-1">
                              <span className="font-bold block">Reserva Pendiente de Pago:</span>
                              <p className="leading-relaxed">Por favor, proceda a realizar un abono de al menos el 50% para asegurar su reserva. Utilice las opciones de abajo para registrar su abono.</p>
                            </div>
                          )}

                          {trackedBooking.estado === 'pendiente_validacion' && (
                            <div className="p-3 bg-blue-50 text-blue-900 border border-blue-100 rounded-lg text-xs flex gap-1.5">
                              <Clock size={16} className="text-blue-500 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold block">Comprobante en Validación</span>
                                <span className="font-normal block mt-0.5">El administrador está verificando sus transferencias. Esto suele tomar menos de 1 hora.</span>
                              </div>
                            </div>
                          )}

                          {/* Historial de Abonos */}
                          <div className="bg-white border rounded-xl p-4 flex flex-col gap-3">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">HISTORIAL DE ABONOS Y COBROS</span>
                            {displayPagos.length === 0 ? (
                              <div className="text-center py-4 text-slate-400 text-xs italic">
                                No se han registrado abonos para esta reserva todavía.
                              </div>
                            ) : (
                              <div className="flex flex-col gap-2">
                                {displayPagos.map((pago, idx) => (
                                  <div key={pago.id || idx} className="p-3 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between text-xs">
                                    <div className="flex flex-col gap-0.5">
                                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                                        <span>Abono #{idx + 1}:</span>
                                        <span className="font-mono text-emerald-600 font-extrabold">${pago.monto.toFixed(2)}</span>
                                      </div>
                                      <div className="text-[10px] text-slate-400">
                                        Método: <span className="font-semibold text-slate-600">{pago.metodo}</span> | Fecha: {new Date(pago.fecha).toLocaleDateString()}
                                      </div>
                                      {pago.comentarios && (
                                        <div className="text-[10px] text-slate-500 italic mt-0.5">
                                          "{pago.comentarios}"
                                        </div>
                                      )}
                                      {pago.estado === 'rechazado' && pago.mensajeRechazo && (
                                        <div className="text-[10px] text-rose-600 font-semibold mt-1 bg-rose-50 p-1 rounded border border-rose-100">
                                          Motivo de Rechazo: "{pago.mensajeRechazo}"
                                        </div>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                                        pago.estado === 'aprobado' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                                        pago.estado === 'rechazado' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                                        'bg-amber-100 text-amber-800 border border-amber-200'
                                      }`}>
                                        {pago.estado === 'aprobado' ? 'Aprobado' :
                                         pago.estado === 'rechazado' ? 'Rechazado' : 'Pendiente'}
                                      </span>
                                      {/* Document view removed for customers as requested */}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Información de saldo pendiente */}
                          {trackedBooking.saldoPendiente > 0 && trackedBooking.estado !== 'cancelada' && (
                            <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-center text-[11px] text-slate-500 font-medium leading-relaxed">
                              Por favor, salde el saldo deudor pendiente de <strong className="font-mono text-rose-600 font-bold">${trackedBooking.saldoPendiente.toFixed(2)}</strong> directamente en el muelle el día de su viaje en efectivo o mediante el método coordinado con el administrador.
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    <div className="border-t border-slate-100 pt-3 flex flex-col sm:flex-row gap-2 justify-between items-center mt-2">
                      <span className="text-[11px] text-slate-500 font-semibold text-center sm:text-left">¿Desea descargar o revisar su comprobante de facturación?</span>
                      <button
                        onClick={() => setInvoiceBooking(trackedBooking)}
                        className="w-full sm:w-auto px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        id="btn-track-view-invoice"
                      >
                        <FileText size={14} />
                        <span>Ver Factura Digital</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    )}


        {/* ========================================================================= */}
        {/* B. OPERADOR VIEW */}
        {/* ========================================================================= */}
        {persona === 'operador' && (
          <div className="flex flex-col gap-6" id="operator-view-container">
            {/* Header / Sub-navigation */}
            <div className="flex flex-col sm:flex-row items-center justify-between bg-slate-900 text-white p-4 rounded-xl shadow-md gap-4">
              <div className="flex items-center gap-2">
                <Compass className="text-amber-400" size={20} />
                <div>
                  <span className="text-sm font-bold block">Backoffice: Panel del Operador</span>
                  <span className="text-[10px] text-amber-200 block">Bienvenido, Carlos Méndez</span>
                </div>
              </div>
              {/* Mobile Navigation Dropdown */}
              <div className="w-full sm:hidden relative">
                <select
                  value={operatorSubTab}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === 'logout') {
                      setPersona('cliente_invitado');
                      setLoginEmail('');
                      setLoginPassword('');
                      showToast('Sesión de Operador cerrada correctamente. Volviendo a la vista de cliente.', 'info');
                    } else {
                      if (value === 'new_manual') {
                        setSelectedExistingClient(null);
                      }
                      setOperatorSubTab(value as any);
                    }
                  }}
                  className="w-full bg-slate-800 border border-slate-700 text-amber-400 font-bold text-xs py-2.5 px-4 rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400 appearance-none"
                >
                  <option value="dashboard">📊 Resumen Diario</option>
                  <option value="validation">💰 Validación Pagos ({bookings.filter(b => b.estado === 'pendiente_validacion').length})</option>
                  <option value="bookings">📅 Agenda de Reservas</option>
                  <option value="new_manual">➕ Nueva Reserva (Llamada/WA)</option>
                  <option value="clients">👥 Directorio Clientes</option>
                  <option value="logout">🚪 Cerrar Sesión</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-amber-400">
                  <ChevronDown size={14} />
                </div>
              </div>

              {/* Desktop Navigation Tabs */}
              <div className="hidden sm:flex flex-row items-center gap-1 w-auto">
                <button
                  onClick={() => setOperatorSubTab('dashboard')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    operatorSubTab === 'dashboard' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="op-subtab-dashboard"
                >
                  Resumen Diario
                </button>
                <button
                  onClick={() => setOperatorSubTab('validation')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    operatorSubTab === 'validation' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="op-subtab-val"
                >
                  Validación Pagos ({bookings.filter(b => b.estado === 'pendiente_validacion').length})
                </button>
                <button
                  onClick={() => setOperatorSubTab('bookings')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    operatorSubTab === 'bookings' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="op-subtab-bookings"
                >
                  Agenda de Reservas
                </button>
                <button
                  onClick={() => {
                    setSelectedExistingClient(null);
                    setOperatorSubTab('new_manual');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    operatorSubTab === 'new_manual' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="op-subtab-new"
                >
                  Nueva Reserva (Llamada/WA)
                </button>
                <button
                  onClick={() => setOperatorSubTab('clients')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    operatorSubTab === 'clients' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="op-subtab-clients"
                >
                  Directorio Clientes
                </button>
                <div className="w-[1px] h-6 bg-white/20 self-center mx-1"></div>
                <button
                  onClick={() => {
                    setPersona('cliente_invitado');
                    setLoginEmail('');
                    setLoginPassword('');
                    showToast('Sesión de Operador cerrada correctamente. Volviendo a la vista de cliente.', 'info');
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center gap-1 cursor-pointer"
                  id="op-subtab-logout"
                  title="Salir al Portal Público"
                >
                  <LogOut size={13} />
                  <span>Salir</span>
                </button>
              </div>
            </div>

            {/* Operator sub-views */}
            {operatorSubTab === 'dashboard' && (
              <div className="flex flex-col gap-6">
                {/* Stats Widgets */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white border p-4 rounded-xl shadow-sm">
                    <span className="text-xs text-slate-400 block font-semibold">Total Reservas</span>
                    <span className="text-2xl font-black text-slate-900 block mt-1">{bookings.length}</span>
                  </div>
                  <div className="bg-white border p-4 rounded-xl shadow-sm">
                    <span className="text-xs text-slate-400 block font-semibold">Por Validar</span>
                    <span className="text-2xl font-black text-amber-600 block mt-1">
                      {bookings.filter(b => b.estado === 'pendiente_validacion').length}
                    </span>
                  </div>
                  <div className="bg-white border p-4 rounded-xl shadow-sm">
                    <span className="text-xs text-slate-400 block font-semibold">Confirmadas</span>
                    <span className="text-2xl font-black text-emerald-600 block mt-1">
                      {bookings.filter(b => b.estado === 'confirmada').length}
                    </span>
                  </div>
                  <div className="bg-white border p-4 rounded-xl shadow-sm">
                    <span className="text-xs text-slate-400 block font-semibold">Clientes en DB</span>
                    <span className="text-2xl font-black text-sky-600 block mt-1">{clients.length}</span>
                  </div>
                </div>

                {/* Conflict Alert Simulation Banner for Carlos */}
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex gap-3 shadow-sm">
                  <AlertCircle className="text-amber-500 shrink-0 mt-1" size={24} />
                  <div>
                    <h5 className="font-bold text-amber-900 text-sm">Prevención Inteligente de Conflictos (Overbooking)</h5>
                    <p className="text-xs text-amber-800 leading-relaxed mt-1">
                      Para mitigar el problema histórico de la libreta, el simulador analiza en tiempo real las reservas para alertarte de colisiones. Para verlo en acción, ve a **Nueva Reserva** y crea una reserva con datos de un cliente en la misma fecha de un tour que ya esté lleno, o simula como **Administrador** y trata de asignar la misma lancha al mismo día. El sistema alertará visualmente de inmediato.
                    </p>
                  </div>
                </div>

                {/* Today's agenda snippet */}
                <div className="bg-white border rounded-xl p-5 shadow-sm">
                  <h4 className="font-bold text-slate-900 text-sm mb-4">Reservas Críticas Recientes</h4>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 font-bold">
                          <th className="p-2.5">Código</th>
                          <th className="p-2.5">Cliente</th>
                          <th className="p-2.5">Fecha</th>
                          <th className="p-2.5">Tour</th>
                          <th className="p-2.5">Costo</th>
                          <th className="p-2.5">Abonado</th>
                          <th className="p-2.5">Método</th>
                          <th className="p-2.5">Estado</th>
                          <th className="p-2.5 text-center">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {bookings.slice(0, 5).map(b => (
                          <tr key={b.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-mono font-bold text-slate-900">{b.id}</td>
                            <td className="p-2.5">{b.nombreCliente}<br/><span className="text-[10px] text-slate-400">{b.telefonoCliente}</span></td>
                            <td className="p-2.5">{b.fechaTour} {b.horaSalida}</td>
                            <td className="p-2.5 truncate max-w-[150px]">{tours.find(t => t.id === b.tourId)?.nombre}</td>
                            <td className="p-2.5 font-mono font-bold">${b.costoTotal.toFixed(2)}</td>
                            <td className="p-2.5 font-mono text-emerald-700 font-bold">${b.abono.toFixed(2)}</td>
                            <td className="p-2.5">{b.metodoPago}</td>
                            <td className="p-2.5">
                              {b.mensajeRechazo ? (
                                <div className="flex flex-col gap-0.5 items-center">
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 uppercase whitespace-nowrap">
                                    Pago Rechazado
                                  </span>
                                  <span className="text-[9px] text-rose-600 font-medium italic max-w-[120px] truncate block text-center" title={b.mensajeRechazo}>
                                    "{b.mensajeRechazo}"
                                  </span>
                                </div>
                              ) : (
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  b.estado === 'confirmada' ? 'bg-emerald-100 text-emerald-800' :
                                  b.estado === 'pendiente_validacion' ? 'bg-amber-100 text-amber-800' :
                                  b.estado === 'cancelada' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-800'
                                }`}>{b.estado}</span>
                              )}
                            </td>
                            <td className="p-2.5 text-center flex items-center justify-center gap-0.5">
                              {b.comprobanteUrl && (
                                <button
                                  onClick={() => {
                                    setLightboxUrl(b.comprobanteUrl!);
                                    setLightboxTitle(b.comprobanteName || `Comprobante-${b.id}`);
                                  }}
                                  className="p-1.5 hover:bg-indigo-50 rounded-lg text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer"
                                  title="Ver Comprobante de Transferencia"
                                  id={`btn-view-receipt-${b.id}`}
                                >
                                  <Eye size={13} />
                                </button>
                              )}
                              {b.estado === 'confirmada' && b.saldoPendiente > 0 && (
                                <button
                                  onClick={() => handleSettlePendingBalance(b.id)}
                                  className="p-1.5 hover:bg-emerald-50 rounded-lg text-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer"
                                  title="Registrar Pago Completo (Liquidar)"
                                  id={`btn-settle-${b.id}`}
                                >
                                  <DollarSign size={13} />
                                </button>
                              )}
                              <button
                                onClick={() => setInvoiceBooking(b)}
                                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-800 transition-colors"
                                title="Ver Factura"
                                id={`btn-summary-invoice-${b.id}`}
                              >
                                <FileText size={13} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {operatorSubTab === 'bookings' && (
              <div className="bg-white border rounded-xl p-5 shadow-sm flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b">
                  <h4 className="font-bold text-slate-900 text-sm">Buscador y Agenda de Reservas</h4>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-2.5 top-2.5 text-slate-400" size={15} />
                    <input 
                      type="text" 
                      placeholder="Buscar por código, nombre o cel..."
                      value={opSearchTerm}
                      onChange={(e) => setOpSearchTerm(e.target.value)}
                      className="w-full bg-slate-50 border pl-8 pr-3 py-1.5 rounded-lg text-xs"
                      id="op-search-bookings-input"
                    />
                  </div>
                </div>

                {/* Filtros de Estado */}
                <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-2">Filtrar por Estado:</span>
                  {[
                    { id: 'todas', label: 'Todas las Reservas', color: 'bg-slate-100 text-slate-800' },
                    { id: 'confirmadas', label: 'Confirmadas 🟢', color: 'bg-emerald-50 text-emerald-800' },
                    { id: 'rechazadas', label: 'Pagos Rechazados 🔴', color: 'bg-rose-50 text-rose-800' },
                    { id: 'pendientes_validacion', label: 'Pendiente Validación 🟡', color: 'bg-amber-50 text-amber-800' },
                    { id: 'pendientes_pago', label: 'Pendiente Pago ⚪', color: 'bg-slate-50 text-slate-600' },
                    { id: 'canceladas', label: 'Canceladas ✖️', color: 'bg-slate-100 text-slate-500' }
                  ].map(tab => {
                    const active = opStatusFilter === tab.id;
                    const count = tab.id === 'todas' ? bookings.length :
                                  tab.id === 'confirmadas' ? bookings.filter(b => b.estado === 'confirmada').length :
                                  tab.id === 'rechazadas' ? bookings.filter(b => !!b.mensajeRechazo).length :
                                  tab.id === 'pendientes_validacion' ? bookings.filter(b => b.estado === 'pendiente_validacion').length :
                                  tab.id === 'pendientes_pago' ? bookings.filter(b => b.estado === 'pendiente_pago' && !b.mensajeRechazo).length :
                                  bookings.filter(b => b.estado === 'cancelada').length;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setOpStatusFilter(tab.id as any)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all border cursor-pointer ${
                          active 
                            ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-sm font-extrabold' 
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                        id={`op-filter-status-${tab.id}`}
                      >
                        {tab.label} <span className={`ml-1 text-[10px] px-1.5 py-0.2 rounded-full ${active ? 'bg-amber-500 text-slate-950' : 'bg-slate-200/60 text-slate-500'}`}>{count}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 font-bold">
                        <th className="p-3">Código</th>
                        <th className="p-3">Cliente / Teléfono</th>
                        <th className="p-3">Tour / Fecha</th>
                        <th className="p-3 text-center">Pasajeros</th>
                        <th className="p-3 text-right">Total</th>
                        <th className="p-3 text-right">Abonado</th>
                        <th className="p-3 text-right">Pendiente</th>
                        <th className="p-3 text-center">Estado</th>
                        <th className="p-3 text-center">Logística</th>
                        <th className="p-3 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {(() => {
                        let lastDate = '';
                        return opFilteredBookings.map(b => {
                          const showHeader = b.fechaTour !== lastDate;
                          lastDate = b.fechaTour;
                          const tour = getTourForBooking(b);
                          const dateObj = new Date(b.fechaTour + 'T00:00:00');
                          const formattedDate = dateObj.toLocaleDateString('es-ES', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          });

                          return (
                            <React.Fragment key={b.id}>
                              {showHeader && (
                                <tr className="bg-amber-50/50 font-bold border-y border-amber-100">
                                  <td colSpan={10} className="p-2.5 pl-4 text-xs text-slate-700">
                                    <div className="flex items-center gap-2">
                                      <Calendar size={14} className="text-amber-500" />
                                      <span className="capitalize">{formattedDate}</span>
                                      <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-mono font-normal">
                                        {opFilteredBookings.filter(x => x.fechaTour === b.fechaTour).length} {opFilteredBookings.filter(x => x.fechaTour === b.fechaTour).length === 1 ? 'reserva' : 'reservas'}
                                      </span>
                                    </div>
                                  </td>
                                </tr>
                              )}
                              <tr className="hover:bg-slate-50">
                                <td className="p-3 font-mono font-bold text-slate-900">{b.id}</td>
                                <td className="p-3">
                                  <span className="font-bold text-slate-800">{b.nombreCliente}</span>
                                  <div className="text-slate-400 mt-0.5">{b.telefonoCliente}</div>
                                </td>
                                <td className="p-3">
                                  <span className="font-bold text-slate-700">{tour?.nombre}</span>
                                  <div className="text-slate-400 mt-0.5">{b.fechaTour} ({b.horaSalida})</div>
                                </td>
                                <td className="p-3 text-center">
                                  <span className="font-bold text-slate-800">{b.cantidadAdultos + b.cantidadNinos}</span>
                                  <div className="text-[10px] text-slate-400">({b.cantidadAdultos}A / {b.cantidadNinos}N)</div>
                                </td>
                                <td className="p-3 text-right font-mono font-bold">${b.costoTotal.toFixed(2)}</td>
                                <td className="p-3 text-right font-mono text-emerald-700 font-bold">${b.abono.toFixed(2)}</td>
                                <td className="p-3 text-right">
                                  <div className="flex flex-col items-end">
                                    <span className="font-mono text-rose-600 font-bold">${b.saldoPendiente.toFixed(2)}</span>
                                    {b.estado !== 'cancelada' && b.saldoPendiente > 0 && (
                                      <button
                                        onClick={() => {
                                          setOperatorPaymentBooking(b);
                                          setOpPayAmount(b.saldoPendiente);
                                          setOpPayMethod('Efectivo');
                                          setOpPayNotes('');
                                          setOpPayFileUrl('');
                                          setOpPayFileName('');
                                          setOpPayFileType('');
                                        }}
                                        className="mt-1 px-1.5 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[9.5px] font-bold flex items-center gap-0.5 transition-all cursor-pointer shadow-sm hover:scale-105"
                                        title="Registrar Abono o Saldar Deuda"
                                        id={`btn-col-settle-${b.id}`}
                                      >
                                        <DollarSign size={10} />
                                        Registrar Pago
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="p-3 text-center">
                                  {b.mensajeRechazo ? (
                                    <div className="flex flex-col gap-0.5 items-center">
                                      <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 uppercase whitespace-nowrap">
                                        Pago Rechazado
                                      </span>
                                      <span className="text-[9px] text-rose-600 font-medium italic max-w-[130px] truncate block text-center" title={b.mensajeRechazo}>
                                        "{b.mensajeRechazo}"
                                      </span>
                                    </div>
                                  ) : (
                                    <span className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase ${
                                      b.estado === 'confirmada' ? 'bg-emerald-100 text-emerald-800' :
                                      b.estado === 'pendiente_validacion' ? 'bg-amber-100 text-amber-800' :
                                      b.estado === 'cancelada' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-800'
                                    }`}>{b.estado}</span>
                                  )}
                                </td>
                                <td className="p-3 text-center font-semibold text-slate-600">
                                  {b.lanchaId ? (
                                    <div className="flex flex-col items-center gap-0.5">
                                      <span className="bg-slate-100 text-[10px] px-1.5 py-0.5 rounded text-slate-700 font-bold">⛵ {boats.find(bt => bt.id === b.lanchaId)?.nombre}</span>
                                      <span className="text-[9px] text-slate-400">👤 {guides.find(g => g.id === b.guiaId)?.nombre}</span>
                                    </div>
                                  ) : (
                                    <span className="text-rose-500 font-bold text-[10px]">Sin lancha</span>
                                  )}
                                </td>
                                <td className="p-3 text-center flex items-center justify-center gap-0.5">
                                  {b.comprobanteUrl && (
                                    <button
                                      onClick={() => {
                                        setLightboxUrl(b.comprobanteUrl!);
                                        setLightboxTitle(b.comprobanteName || `Comprobante-${b.id}`);
                                      }}
                                      className="p-1.5 hover:bg-indigo-50 rounded-lg text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer"
                                      title="Ver Comprobante de Transferencia"
                                      id={`btn-view-receipt-agenda-${b.id}`}
                                    >
                                      <Eye size={13} />
                                    </button>
                                  )}
                                  {b.estado === 'confirmada' && b.saldoPendiente > 0 && (
                                    <button
                                      onClick={() => handleSettlePendingBalance(b.id)}
                                      className="p-1.5 hover:bg-emerald-50 rounded-lg text-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer"
                                      title="Registrar Pago Completo (Liquidar)"
                                      id={`btn-settle-agenda-${b.id}`}
                                    >
                                      <DollarSign size={13} />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => setInvoiceBooking(b)}
                                    className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-800 transition-colors"
                                    title="Ver Factura"
                                    id={`btn-agenda-invoice-${b.id}`}
                                  >
                                    <FileText size={13} />
                                  </button>
                                  {b.estado !== 'cancelada' && (
                                    <button
                                      onClick={() => handleCancelBooking(b.id)}
                                      className="p-1.5 hover:bg-amber-50 rounded-lg text-amber-600 hover:text-amber-700 transition-colors"
                                      title="Cancelar Reserva"
                                      id={`btn-agenda-cancel-${b.id}`}
                                    >
                                      <Ban size={13} />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleStartEditBooking(b)}
                                    className="p-1.5 hover:bg-amber-50 rounded-lg text-amber-600 hover:text-amber-700 transition-colors cursor-pointer"
                                    title="Editar Reserva"
                                    id={`btn-op-agenda-edit-${b.id}`}
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                  {persona === 'administrador' && (
                                    <button
                                      onClick={() => handleDeleteBooking(b.id)}
                                      className="p-1.5 hover:bg-rose-50 rounded-lg text-rose-600 hover:text-rose-700 transition-colors cursor-pointer"
                                      title="Eliminar Reserva (Solo Admin)"
                                      id={`btn-op-agenda-delete-${b.id}`}
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            </React.Fragment>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {operatorSubTab === 'new_manual' && (
              <div className="bg-white border rounded-xl p-6 shadow-sm max-w-4xl mx-auto w-full">
                <div className="pb-4 border-b mb-4 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Registrar Nueva Reserva Manual</h4>
                    <p className="text-xs text-slate-400">Ingreso de llamada telefónica o WhatsApp. Se asocia a clientes registrados para evitar duplicidad.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Left panel - select customer */}
                  <div className="md:col-span-5 border-r md:pr-6">
                    <h5 className="font-bold text-xs text-slate-500 mb-3 uppercase tracking-wider">Asociar Cliente de la Base de Datos</h5>
                    
                    <div className="relative mb-3">
                      <Search className="absolute left-2 top-2.5 text-slate-400" size={14} />
                      <input 
                        type="text" 
                        placeholder="Buscar cliente existente..."
                        value={manualClientSearch}
                        onChange={(e) => setManualClientSearch(e.target.value)}
                        className="w-full bg-slate-50 border pl-7 pr-3 py-1.5 rounded-lg text-xs"
                        id="op-manual-search-client-input"
                      />
                    </div>

                    <div className="border rounded-lg max-h-48 overflow-y-auto divide-y text-xs">
                      {clients
                        .filter(c => c.nombre.toLowerCase().includes(manualClientSearch.toLowerCase()) || c.telefono.includes(manualClientSearch))
                        .map(c => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedExistingClient(c)}
                            className={`w-full text-left p-2 hover:bg-amber-50 transition-colors flex flex-col ${
                              selectedExistingClient?.id === c.id ? 'bg-amber-100 border-l-4 border-amber-500' : ''
                            }`}
                            id={`btn-select-existing-client-${c.id}`}
                          >
                            <span className="font-bold text-slate-800">{c.nombre}</span>
                            <span className="text-[10px] text-slate-500">{c.telefono} | {c.email || 'Sin correo'}</span>
                          </button>
                        ))
                      }
                    </div>

                    {selectedExistingClient ? (
                      <div className="mt-4 p-3 bg-emerald-50 border border-emerald-100 rounded-lg text-xs text-emerald-950">
                        <strong>Cliente Enlazado:</strong> {selectedExistingClient.nombre}<br/>
                        <strong>Teléfono:</strong> {selectedExistingClient.telefono}
                        <button 
                          onClick={() => setSelectedExistingClient(null)}
                          className="block text-rose-600 hover:underline mt-1 font-bold text-[10px]"
                        >
                          Desasociar cliente
                        </button>
                      </div>
                    ) : (
                      <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-900 leading-normal">
                        <strong>¿Cliente Nuevo?</strong> Si no encuentras al cliente en la lista, puedes darlo de alta primero en la pestaña **Directorio Clientes** o ingresar sus datos rápidos directamente.
                      </div>
                    )}
                  </div>

                  {/* Right panel - booking details */}
                  <div className="md:col-span-7">
                    <form onSubmit={handleManualBookingSubmit} className="flex flex-col gap-4">
                      {!selectedExistingClient && (
                        <div className="p-3 bg-slate-50 border rounded-lg flex flex-col gap-2">
                          <span className="text-[10px] font-bold uppercase text-slate-400">Datos Rápidos de Cliente Nuevo</span>
                          <div className="grid grid-cols-2 gap-2">
                            <input 
                              type="text" 
                              placeholder="Nombre" 
                              value={clientName}
                              onChange={(e) => setClientName(e.target.value)}
                              className="bg-white border px-2 py-1.5 rounded text-xs"
                              id="op-manual-new-name"
                              required={!selectedExistingClient}
                            />
                            <input 
                              type="text" 
                              placeholder="Teléfono" 
                              value={clientPhone}
                              onChange={(e) => setClientPhone(e.target.value)}
                              className="bg-white border px-2 py-1.5 rounded text-xs"
                              id="op-manual-new-phone"
                              required={!selectedExistingClient}
                            />
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tour / Plan</label>
                          <select 
                            value={manualTourId}
                            onChange={(e) => setManualTourId(e.target.value)}
                            className="w-full bg-slate-50 border p-2 rounded text-xs font-medium"
                            id="op-manual-tour"
                          >
                            {tours.map(t => (
                              <option key={t.id} value={t.id}>{t.nombre} (${t.precioAdulto} / ${t.precioNino})</option>
                            ))}
                            <option value="custom" className="font-bold text-sky-700">★ PLAN PERSONALIZADO (Manual) ★</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Fecha Tour</label>
                          <input 
                            type="date"
                            value={manualDate}
                            onChange={(e) => setManualDate(e.target.value)}
                            className="w-full bg-slate-50 border p-2 rounded text-xs"
                            id="op-manual-date"
                          />
                        </div>
                      </div>

                      {manualTourId === 'custom' && (
                        <div className="p-3 bg-amber-50/50 rounded-lg border border-amber-200/60 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div className="sm:col-span-1">
                            <label className="block text-[10px] font-bold text-amber-800 uppercase mb-1">Nombre del Tour</label>
                            <input 
                              type="text"
                              value={customTourName}
                              onChange={(e) => setCustomTourName(e.target.value)}
                              placeholder="Ej: Tour Privado de Pesca"
                              className="w-full bg-white border p-1.5 rounded text-xs"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-amber-800 uppercase mb-1">Precio Adulto ($)</label>
                            <input 
                              type="number"
                              min="0"
                              value={customPrecioAdulto}
                              onChange={(e) => setCustomPrecioAdulto(parseFloat(e.target.value) || 0)}
                              className="w-full bg-white border p-1.5 rounded text-xs text-center"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-amber-800 uppercase mb-1">Precio Niño ($)</label>
                            <input 
                              type="number"
                              min="0"
                              value={customPrecioNino}
                              onChange={(e) => setCustomPrecioNino(parseFloat(e.target.value) || 0)}
                              className="w-full bg-white border p-1.5 rounded text-xs text-center"
                              required
                            />
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Hora Salida</label>
                          <select 
                            value={manualTime}
                            onChange={(e) => setManualTime(e.target.value)}
                            className="w-full bg-slate-50 border p-2 rounded text-xs"
                            id="op-manual-time"
                          >
                            <option value="07:30">07:30</option>
                            <option value="08:30">08:30</option>
                            <option value="09:00">09:00</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Adultos</label>
                          <input 
                            type="number"
                            min="1"
                            max="25"
                            value={manualAdults}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '') {
                                setManualAdults('');
                              } else {
                                const parsed = parseInt(val, 10);
                                if (!isNaN(parsed)) {
                                  setManualAdults(parsed);
                                }
                              }
                            }}
                            onBlur={() => {
                              const val = Number(manualAdults);
                              if (isNaN(val) || val < 1) {
                                setManualAdults(1);
                              } else if (val > 25) {
                                setManualAdults(25);
                              }
                            }}
                            className="w-full bg-slate-50 border p-2 rounded text-xs text-center"
                            id="op-manual-adults"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Niños</label>
                          <input 
                            type="number"
                            min="0"
                            max="25"
                            value={manualKids}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '') {
                                setManualKids('');
                              } else {
                                const parsed = parseInt(val, 10);
                                if (!isNaN(parsed)) {
                                  setManualKids(parsed);
                                }
                              }
                            }}
                            onBlur={() => {
                              const val = Number(manualKids);
                              if (isNaN(val) || val < 0) {
                                setManualKids(0);
                              } else if (val > 25) {
                                setManualKids(25);
                              }
                            }}
                            className="w-full bg-slate-50 border p-2 rounded text-xs text-center"
                            id="op-manual-kids"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Método de Pago</label>
                          <select 
                            value={manualPaymentMethod}
                            onChange={(e) => setManualPaymentMethod(e.target.value as any)}
                            className="w-full bg-slate-50 border p-2 rounded text-xs"
                            id="op-manual-payment"
                          >
                            <option value="Efectivo">Efectivo en Muelle</option>
                            <option value="Yappy">Yappy</option>
                            <option value="ACH">ACH</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Observaciones</label>
                          <input 
                            type="text"
                            placeholder="Ej. Lleva hielera..."
                            value={manualNotes}
                            onChange={(e) => setManualNotes(e.target.value)}
                            className="w-full bg-slate-50 border p-2 rounded text-xs"
                            id="op-manual-notes"
                          />
                        </div>
                      </div>

                      {/* OPTIONAL RECEIPT UPLOAD (Only for ACH/Yappy) */}
                      {manualPaymentMethod !== 'Efectivo' && (
                        <div className="p-3 bg-slate-100 rounded-lg border border-slate-200 flex flex-col gap-2">
                          <label className="block text-[10px] font-black text-slate-700 uppercase flex items-center gap-1">
                            <Upload size={12} className="text-indigo-600" />
                            Comprobante de Pago (Opcional)
                          </label>
                          <span className="text-[9.5px] text-slate-500 leading-normal">
                            El cliente pagó por {manualPaymentMethod}. Puede subir una captura o archivo de pago de forma opcional en este momento:
                          </span>
                          <div className="flex items-center gap-3">
                            <input 
                              type="file" 
                              accept="image/*,application/pdf"
                              onChange={handleManualReceiptFileChange}
                              className="hidden" 
                              id="manual-receipt-file-input"
                            />
                            <label 
                              htmlFor="manual-receipt-file-input"
                              className="px-3 py-1.5 bg-white border border-slate-300 hover:border-slate-400 rounded text-xs font-bold text-slate-700 cursor-pointer flex items-center gap-1 transition-all"
                            >
                              <Upload size={12} />
                              Seleccionar Archivo
                            </label>
                            {manualReceiptName ? (
                              <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded">
                                <FileText size={12} className="text-emerald-600" />
                                <span className="text-[10px] font-bold text-emerald-800 truncate max-w-[150px]">{manualReceiptName}</span>
                                <button 
                                  type="button" 
                                  onClick={() => {
                                    setManualReceiptName('');
                                    setManualReceiptUrl('');
                                    setManualReceiptType('');
                                  }}
                                  className="text-rose-500 hover:text-rose-700 text-xs font-bold ml-1"
                                >
                                  ×
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-400">Ningún archivo seleccionado (Pago pendiente de verificación)</span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* ASIGNACIÓN DE RECURSOS Y CONFIRMACIÓN INMEDIATA (Opcional - Grupo Compartido / Lancha Directa) */}
                      <div className="p-3 bg-slate-100 rounded-lg border border-slate-200 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black text-slate-700 uppercase flex items-center gap-1">
                            <Anchor size={12} className="text-sky-600" />
                            Logística y Asignación Directa (Opcional)
                          </span>
                          <label className="flex items-center gap-1 text-[10px] font-bold text-indigo-700 cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={manualImmediateConfirm} 
                              onChange={(e) => setManualImmediateConfirm(e.target.checked)}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            ¿Confirmar de inmediato?
                          </label>
                        </div>

                        {/* List other confirmed trips for this date & hour to facilitate group sharing */}
                        {(() => {
                          const otherConfirmed = bookings.filter(b => 
                            b.estado === 'confirmada' &&
                            b.fechaTour === manualDate &&
                            b.horaSalida === manualTime &&
                            b.lanchaId
                          );

                          if (otherConfirmed.length === 0) return null;

                          // Group by lanchaId
                          const groups: { [lId: string]: { name: string, guide: string, max: number, current: number, clients: string[] } } = {};
                          otherConfirmed.forEach(b => {
                            const lId = b.lanchaId!;
                            if (!groups[lId]) {
                              const bName = boats.find(boat => boat.id === lId)?.nombre || 'Lancha';
                              const gName = guides.find(gd => gd.id === b.guiaId)?.nombre || 'Guía';
                              const bMax = boats.find(boat => boat.id === lId)?.capacidadMax || 100;
                              groups[lId] = { name: bName, guide: gName, max: bMax, current: 0, clients: [] };
                            }
                            groups[lId].current += b.cantidadAdultos + b.cantidadNinos;
                            groups[lId].clients.push(b.nombreCliente);
                          });

                          return (
                            <div className="bg-indigo-50/50 p-2 rounded border border-indigo-100/80 flex flex-col gap-1.5">
                              <span className="text-[9.5px] font-bold text-indigo-950 block">👥 Unir a viaje compartido disponible para esta fecha/hora:</span>
                              {Object.entries(groups).map(([lId, g]) => {
                                const totalNewPax = manualAdults + manualKids;
                                const fits = g.current + totalNewPax <= g.max;
                                return (
                                  <div key={lId} className="bg-white border p-1.5 rounded flex items-center justify-between text-[10px]">
                                    <div>
                                      <span className="font-bold block text-slate-800">⛵ {g.name} <span className="font-normal text-slate-400">(Cap: {g.max})</span></span>
                                      <span className="text-slate-500 block text-[9px]">Capitán: {g.guide} | Ocupados: <span className={fits ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>{g.current}/{g.max}</span></span>
                                    </div>
                                    {fits ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setManualBoatId(lId);
                                          // Find matching guide
                                          const matchingBooking = otherConfirmed.find(b => b.lanchaId === lId);
                                          if (matchingBooking?.guiaId) {
                                            setManualGuideId(matchingBooking.guiaId);
                                          }
                                          showToast(`Copiado lancha y capitán de viaje compartido en ${g.name}.`, 'info');
                                        }}
                                        className="px-1.5 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded text-[8.5px] transition-colors"
                                      >
                                        Unirse
                                      </button>
                                    ) : (
                                      <span className="text-[8px] uppercase font-bold text-rose-500">Lleno</span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Asignar Lancha (Zarpe)</label>
                            <select 
                              value={manualBoatId}
                              onChange={(e) => setManualBoatId(e.target.value)}
                              className="w-full bg-white border p-1.5 rounded text-[11px]"
                            >
                              <option value="">-- SELECCIONAR --</option>
                              {boats.map(bt => (
                                <option key={bt.id} value={bt.id} disabled={bt.estado === 'mantenimiento'}>
                                  {bt.nombre} (Cap: {bt.capacidadMax}) {bt.estado === 'mantenimiento' ? '[MANTENIMIENTO]' : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Asignar Capitán / Guía</label>
                            <select 
                              value={manualGuideId}
                              onChange={(e) => setManualGuideId(e.target.value)}
                              className="w-full bg-white border p-1.5 rounded text-[11px]"
                            >
                              <option value="">-- SELECCIONAR --</option>
                              {guides.map(g => (
                                <option key={g.id} value={g.id}>{g.nombre}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {manualImmediateConfirm && (
                          <div className="p-2 bg-emerald-50 border border-emerald-100 rounded flex flex-col gap-1 text-[10px]">
                            <span className="font-bold text-emerald-800">💰 Registro de Abono Inmediato:</span>
                            <div className="flex items-center gap-2">
                              <span className="text-slate-500">Monto del abono recibido:</span>
                              <div className="relative">
                                <span className="absolute left-1.5 top-1 text-slate-400 font-bold">$</span>
                                <input 
                                  type="number"
                                  value={manualAbonoAmount || ''}
                                  onChange={(e) => setManualAbonoAmount(parseFloat(e.target.value) || 0)}
                                  placeholder={((manualAdults * (manualTourId === 'custom' ? customPrecioAdulto : (tours.find(t => t.id === manualTourId)?.precioAdulto || 0))) + (manualKids * (manualTourId === 'custom' ? customPrecioNino : (tours.find(t => t.id === manualTourId)?.precioNino || 0)))).toFixed(2)}
                                  className="pl-4 pr-1.5 py-0.5 border rounded bg-white font-mono font-bold text-xs text-slate-800 w-24"
                                />
                              </div>
                            </div>
                            <span className="text-[8.5px] text-emerald-700">Deje en blanco para registrar el pago completo (100%).</span>
                          </div>
                        )}
                      </div>

                      {/* Dynamic Price Summary Box */}
                      {(() => {
                        let priceA = 0;
                        let priceN = 0;
                        let tName = '';
                        if (manualTourId === 'custom') {
                          priceA = customPrecioAdulto;
                          priceN = customPrecioNino;
                          tName = customTourName || 'Tour Personalizado';
                        } else {
                          const tour = tours.find(t => t.id === manualTourId);
                          priceA = tour?.precioAdulto || 0;
                          priceN = tour?.precioNino || 0;
                          tName = tour?.nombre || '';
                        }
                        const totalCalculated = (manualAdults * priceA) + (manualKids * priceN);
                        return (
                          <div className="p-3 bg-slate-50 border rounded-lg flex items-center justify-between">
                            <div>
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">Resumen del Costo</span>
                              <span className="text-xs font-semibold text-slate-700">{tName}</span>
                              <span className="text-[10px] text-slate-500 block">
                                {manualAdults} {manualAdults === 1 ? 'Adulto' : 'Adultos'} x ${priceA} | {manualKids} {manualKids === 1 ? 'Niño' : 'Niños'} x ${priceN}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">Costo Total</span>
                              <span className="text-lg font-mono font-bold text-slate-900">${totalCalculated.toFixed(2)}</span>
                            </div>
                          </div>
                        );
                      })()}

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5"
                        id="btn-op-manual-submit"
                      >
                        <Plus size={14} />
                        Crear Reserva en la Base de Datos
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {operatorSubTab === 'clients' && (
              <div className="bg-white border rounded-xl p-5 shadow-sm flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Left: Quick Form to register/edit client */}
                  <div className="md:col-span-5 border-r md:pr-6">
                    <h4 className="font-bold text-slate-900 text-sm mb-4">
                      {editingClientId ? 'Editar Ficha de Cliente Registrado' : 'Registrar Ficha de Cliente Nuevo'}
                    </h4>
                    <form onSubmit={handleCreateClientManual} className="flex flex-col gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Nombre Completo</label>
                        <input 
                          type="text" 
                          placeholder="Patricia Villalaz"
                          value={newCliName}
                          onChange={(e) => setNewCliName(e.target.value)}
                          className="w-full bg-slate-50 border p-2 rounded text-xs"
                          id="op-new-client-name"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Celular de Contacto</label>
                        <input 
                          type="text" 
                          placeholder="+507 6891-1122"
                          value={newCliPhone}
                          onChange={(e) => setNewCliPhone(e.target.value)}
                          className="w-full bg-slate-50 border p-2 rounded text-xs"
                          id="op-new-client-phone"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Correo Electrónico (Opcional)</label>
                        <input 
                          type="email" 
                          placeholder="patricia@gmail.com"
                          value={newCliEmail}
                          onChange={(e) => setNewCliEmail(e.target.value)}
                          className="w-full bg-slate-50 border p-2 rounded text-xs"
                          id="op-new-client-email"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Notas Médicas o Logísticas Históricas</label>
                        <textarea 
                          placeholder="Ej. Silla de ruedas, alergias, prefiere lanchas techadas..."
                          value={newCliNotes}
                          onChange={(e) => setNewCliNotes(e.target.value)}
                          className="w-full bg-slate-50 border p-2 rounded text-xs h-16"
                          id="op-new-client-notes"
                        />
                      </div>

                      <div className="flex gap-2">
                        {editingClientId && (
                          <button 
                            type="button" 
                            onClick={() => {
                              setEditingClientId(null);
                              setNewCliName('');
                              setNewCliPhone('');
                              setNewCliEmail('');
                              setNewCliNotes('');
                              showToast('Edición cancelada.', 'info');
                            }}
                            className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors"
                          >
                            Cancelar
                          </button>
                        )}
                        <button 
                          type="submit" 
                          className="flex-[2] py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1"
                          id="btn-op-create-client"
                        >
                          <UserPlus size={14} />
                          {editingClientId ? 'Actualizar Cliente' : 'Guardar Cliente'}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Right: Client List table */}
                  <div className="md:col-span-7">
                    <h4 className="font-bold text-slate-900 text-sm mb-4">Directorio de Clientes Centralizado</h4>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 font-bold">
                            <th className="p-2">Nombre</th>
                            <th className="p-2">Teléfono</th>
                            <th className="p-2">Correo</th>
                            <th className="p-2">Fecha Alta</th>
                            <th className="p-2">Notas</th>
                            <th className="p-2 text-right">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {clients.map(c => (
                            <tr key={c.id} className={`hover:bg-slate-50 transition-colors ${editingClientId === c.id ? 'bg-amber-50/50' : ''}`}>
                              <td className="p-2 font-bold text-slate-800">{c.nombre}</td>
                              <td className="p-2 font-mono">{c.telefono}</td>
                              <td className="p-2 text-slate-500">{c.email || '-'}</td>
                              <td className="p-2 font-mono text-[10px] text-slate-400">{c.fechaRegistro}</td>
                              <td className="p-2 max-w-[120px] truncate text-slate-400" title={c.notas}>{c.notas || '-'}</td>
                              <td className="p-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingClientId(c.id);
                                    setNewCliName(c.nombre);
                                    setNewCliPhone(c.telefono);
                                    setNewCliEmail(c.email || '');
                                    setNewCliNotes(c.notas || '');
                                    showToast(`Ficha de ${c.nombre} cargada en formulario.`, 'info');
                                  }}
                                  className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 font-extrabold text-[10px] rounded transition-all"
                                >
                                  Editar
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {operatorSubTab === 'validation' && (
              <div className="flex flex-col gap-6" id="op-validation-view">
                <div className="bg-white border rounded-xl p-5 shadow-sm">
                  <h4 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-1.5">
                    <FileCheck className="text-amber-500" size={16} />
                    Módulo de Auditoría y Validación de Transferencias (Operador)
                  </h4>
                  
                  {bookings.filter(b => b.estado === 'pendiente_validacion').length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-sm">
                      <FileCheck className="mx-auto text-slate-300 mb-2" size={32} />
                      ¡Buen trabajo! No quedan comprobantes de pago por validar en el sistema.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                      {/* Left side: validation queue */}
                      <div className="md:col-span-5 border-r md:pr-6 flex flex-col gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Bandeja de Entrada ({bookings.filter(b => b.estado === 'pendiente_validacion').length})</span>
                        {bookings.filter(b => b.estado === 'pendiente_validacion').map(b => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => handleSelectValidation(b)}
                            className={`w-full text-left p-3 rounded-lg border transition-all flex flex-col gap-1 ${
                              selectedValidationBooking?.id === b.id ? 'bg-amber-50 border-amber-500 shadow-sm' : 'hover:bg-slate-50'
                            }`}
                            id={`btn-queue-booking-op-${b.id}`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-black text-slate-900">{b.id}</span>
                              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-100 text-[9px] font-bold">{b.metodoPago}</span>
                            </div>
                            <span className="font-bold text-xs text-slate-700">{b.nombreCliente}</span>
                            <span className="text-[10px] text-slate-400">{b.fechaTour} | {b.telefonoCliente}</span>
                          </button>
                        ))}
                      </div>

                      {/* Right side: auditor panel */}
                      <div className="md:col-span-7">
                        {selectedValidationBooking ? (
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
                            <div className="border-b pb-3 flex justify-between items-start">
                              <div>
                                <h5 className="font-black text-slate-900 text-sm">Auditor de Pago: {selectedValidationBooking.id}</h5>
                                <p className="text-[10px] text-slate-400 mt-0.5">Cargado el {selectedValidationBooking.fechaCreacion.split('T')[0]}</p>
                                <div className="mt-1.5 flex flex-wrap gap-1">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-indigo-100 text-indigo-800 border border-indigo-200">
                                    📅 Fecha del viaje: {selectedValidationBooking.fechaTour}
                                  </span>
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                    ⏰ Salida: {selectedValidationBooking.horaSalida}
                                  </span>
                                </div>
                              </div>
                              <span className="text-xs font-bold bg-white px-2.5 py-1 rounded border">Costo Total: <span className="font-mono text-slate-900 font-bold">${selectedValidationBooking.costoTotal.toFixed(2)}</span></span>
                            </div>

                             {/* Comprobante de Pago Adjuntado */}
                             <div>
                               <span className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Comprobante de Pago Adjuntado</span>
                               {selectedValidationBooking.comprobanteUrl ? (
                                 <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col gap-3 shadow-sm">
                                   <div className="flex items-center justify-between border-b pb-2">
                                     <div className="flex items-center gap-1.5">
                                       <FileText size={16} className="text-indigo-600" />
                                       <span className="text-xs font-bold text-slate-800 truncate max-w-[180px]">
                                         {selectedValidationBooking.comprobanteName || 'comprobante_pago.png'}
                                       </span>
                                     </div>
                                     <div className="flex items-center gap-1.5">
                                       <button
                                         type="button"
                                         onClick={() => {
                                           showConfirm(
                                             'Eliminar Comprobante',
                                             '¿Desea eliminar el comprobante de pago adjunto de esta reserva de forma permanente para dejarlo limpio? Esto no borrará los datos del pasajero.',
                                             async () => {
                                               const bId = selectedValidationBooking.id;
                                               setBookings(prev => prev.map(b => b.id === bId ? {
                                                 ...b,
                                                 comprobanteUrl: undefined,
                                                 comprobanteName: undefined,
                                                 comprobanteType: undefined
                                               } : b));
                                               
                                               if (isSupabaseConfigured && supabase) {
                                                 try {
                                                   const { error } = await supabase.from('bookings').update({
                                                     comprobante_url: null,
                                                     comprobante_nombre: null
                                                   }).eq('id', bId);
                                                   if (error) throw error;
                                                 } catch (err: any) {
                                                   console.error('Error al actualizar en Supabase:', err);
                                                 }
                                               }
                                               showToast('Comprobante eliminado con éxito.', 'success');
                                               setSelectedValidationBooking(null);
                                             }
                                           );
                                         }}
                                         className="text-rose-600 hover:bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100 transition-all flex items-center gap-1 cursor-pointer"
                                         title="Borrar Comprobante"
                                       >
                                         <Trash2 size={11} />
                                         <span className="text-[9.5px] font-bold">Borrar</span>
                                       </button>
                                       <span className="text-[9px] font-black uppercase bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-100">
                                         {selectedValidationBooking.metodoPago}
                                       </span>
                                     </div>
                                   </div>

                                   {/* Render PDF vs Image */}
                                   {selectedValidationBooking.comprobanteType?.startsWith('application/pdf') || 
                                    selectedValidationBooking.comprobanteName?.endsWith('.pdf') ||
                                    selectedValidationBooking.comprobanteUrl.startsWith('data:application/pdf') ? (
                                     <div className="bg-slate-50 border rounded-lg p-4 flex flex-col items-center gap-2 text-center">
                                       <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                                         <File size={24} />
                                       </div>
                                       <div>
                                         <span className="text-xs font-bold text-slate-700 block">Archivo de Pago PDF</span>
                                         <span className="text-[10px] text-slate-400 block mt-0.5">Soportado en navegadores estándar</span>
                                       </div>
                                       <button
                                         type="button"
                                         onClick={() => {
                                           setLightboxUrl(selectedValidationBooking.comprobanteUrl!);
                                           setLightboxTitle(selectedValidationBooking.comprobanteName || `Comprobante-${selectedValidationBooking.id}`);
                                         }}
                                         className="mt-1 px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded transition-colors flex items-center gap-1 cursor-pointer"
                                       >
                                         <Eye size={12} />
                                         Visualizar PDF completo
                                       </button>
                                     </div>
                                   ) : (
                                     <div className="flex flex-col gap-2">
                                       <div className="relative border rounded-lg overflow-hidden bg-slate-100 max-h-[160px] flex items-center justify-center group">
                                         <img 
                                           src={selectedValidationBooking.comprobanteUrl} 
                                           alt="Comprobante de pago" 
                                           className="object-contain max-h-[150px] w-full"
                                           referrerPolicy="no-referrer"
                                         />
                                         <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                           <button 
                                             type="button"
                                             onClick={() => {
                                               setLightboxUrl(selectedValidationBooking.comprobanteUrl!);
                                               setLightboxTitle(selectedValidationBooking.comprobanteName || `Comprobante-${selectedValidationBooking.id}`);
                                             }}
                                             className="px-2.5 py-1.5 bg-white text-slate-900 font-bold text-[10px] rounded shadow-md flex items-center gap-1 hover:bg-slate-50 cursor-pointer"
                                           >
                                             <Eye size={11} />
                                             Ver tamaño completo
                                           </button>
                                         </div>
                                       </div>
                                       <div className="text-[10px] text-slate-400 text-center">
                                         Pase el cursor sobre la imagen para ampliar o ver en tamaño completo.
                                       </div>
                                     </div>
                                   )}
                                   
                                   {/* Bank Metadata Overlay */}
                                   <div className="bg-slate-50 p-2.5 rounded text-[10px] text-slate-500 font-mono flex flex-col gap-1 border border-slate-100">
                                     <div><span className="font-bold text-slate-700">Entidad:</span> Banco General Panamá (Simulado ACH/Yappy)</div>
                                     <div><span className="font-bold text-slate-700">Origen:</span> {selectedValidationBooking.nombreCliente}</div>
                                     <div><span className="font-bold text-slate-700">Código de Referencia:</span> {selectedValidationBooking.id}-REF</div>
                                   </div>
                                 </div>
                               ) : (
                                 <div className="bg-slate-100 text-slate-400 p-8 text-center rounded-lg text-xs">
                                   No hay comprobante cargado.
                                 </div>
                               )}
                             </div>

                             {/* Auditor Assign Forms */}
                             <form onSubmit={handleConfirmValidation} className="flex flex-col gap-4 border-t pt-4">
                               <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                 <div>
                                   <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">1. Asignar Lancha Turística</label>
                                   <select
                                     value={valBoatId}
                                     onChange={(e) => setValBoatId(e.target.value)}
                                     className={`w-full bg-white border p-2 rounded text-xs font-semibold ${resourceConflicts.boatConflict ? 'border-amber-400 text-amber-900 bg-amber-50' : 'text-slate-800'}`}
                                     id="op-validation-select-boat"
                                     required
                                   >
                                     <option value="">-- Seleccionar Lancha --</option>
                                     {boats.map(bt => (
                                       <option key={bt.id} value={bt.id}>
                                         ⛵ {bt.nombre} (Cap: {bt.capacidadMax} pax) - {bt.estado === 'mantenimiento' ? '🔧 Mantenimiento' : '✓ Activa'}
                                       </option>
                                     ))}
                                   </select>
                                   {resourceConflicts.boatConflict && (
                                     <span className="text-[9.5px] text-amber-600 font-bold block mt-1">⚠️ ¡Alerta! Esta lancha ya está asignada en esta fecha.</span>
                                   )}
                                 </div>

                                 <div>
                                   <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">2. Asignar Guía / Capitán</label>
                                   <select
                                     value={valGuideId}
                                     onChange={(e) => setValGuideId(e.target.value)}
                                     className={`w-full bg-white border p-2 rounded text-xs font-semibold ${resourceConflicts.guideConflict ? 'border-amber-400 text-amber-900 bg-amber-50' : 'text-slate-800'}`}
                                     id="op-validation-select-guide"
                                     required
                                   >
                                     <option value="">-- Seleccionar Capitán --</option>
                                     {guides.map(g => (
                                       <option key={g.id} value={g.id}>
                                         👤 {g.nombre} - {g.estado === 'ocupado' ? '🔴 Ocupado' : '🟢 Libre'}
                                       </option>
                                     ))}
                                   </select>
                                   {resourceConflicts.guideConflict && (
                                     <span className="text-[9.5px] text-amber-600 font-bold block mt-1">⚠️ ¡Alerta! Este guía ya está asignado en esta fecha.</span>
                                   )}
                                 </div>
                                </div>

                               {/* INFORMACIÓN DE PASAJEROS Y CAPACIDAD DE LANCHAS */}
                               <div className="bg-sky-50 border border-sky-100 rounded-lg p-3 text-xs flex flex-col gap-1.5 shadow-sm">
                                 <div className="flex justify-between items-center">
                                   <span className="font-bold text-slate-700 flex items-center gap-1">
                                     👥 Pasajeros de la Reserva: <span className="text-sky-800 font-extrabold text-sm font-mono">{selectedValidationBooking.cantidadAdultos + selectedValidationBooking.cantidadNinos} personas</span>
                                   </span>
                                   <span className="text-[10px] text-slate-500 font-medium">({selectedValidationBooking.cantidadAdultos} Adultos, {selectedValidationBooking.cantidadNinos} Niños)</span>
                                 </div>
                                 {valBoatId && (
                                   <div className="flex justify-between items-center border-t border-sky-100/70 pt-1.5 mt-0.5">
                                     <span className="font-bold text-slate-700 flex items-center gap-1">
                                       ⛵ Lancha Asignada: <span className="text-slate-800 font-extrabold">{boats.find(b => b.id === valBoatId)?.nombre || 'Indefinida'}</span>
                                     </span>
                                     <span className="text-[10px] font-bold bg-white text-slate-700 border px-1.5 py-0.5 rounded">
                                       Capacidad Lancha: <span className="font-mono text-emerald-600 font-extrabold">{boats.find(b => b.id === valBoatId)?.capacidadMax || 0} personas</span>
                                     </span>
                                   </div>
                                 )}
                               </div>

                               {/* SUGERENCIAS DE VIAJES COMPARTIDOS EXISTENTES */}
                               {existingTrips.length > 0 && (
                                 <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-lg flex flex-col gap-2 shadow-sm">
                                   <div className="flex items-center gap-1">
                                     <Sparkles className="text-indigo-600 animate-pulse shrink-0" size={13} />
                                     <span className="text-[10px] font-bold text-indigo-950 uppercase">💡 Viajes Programados Existentes (Grupo Compartido):</span>
                                   </div>
                                   <span className="text-[9.5px] text-indigo-800 leading-normal">
                                     Hay otras lanchas confirmadas saliendo el <strong>{selectedValidationBooking.fechaTour}</strong> a las <strong>{selectedValidationBooking.horaSalida}</strong>. Puedes asignar este mismo grupo si la capacidad lo permite:
                                   </span>
                                   <div className="flex flex-col gap-1.5 mt-1">
                                     {existingTrips.map(trip => {
                                       const totalNewPax = selectedValidationBooking.cantidadAdultos + selectedValidationBooking.cantidadNinos;
                                       const canFit = trip.currentPax + totalNewPax <= trip.capacityMax;
                                       return (
                                         <div 
                                           key={trip.boatId} 
                                           className="bg-white border border-slate-200 rounded-md p-2 flex items-center justify-between hover:border-indigo-400 transition-colors"
                                         >
                                           <div className="flex flex-col">
                                             <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                                               ⛵ {trip.boatName} <span className="font-mono text-[9.5px] font-normal text-slate-500">(Cap: {trip.capacityMax})</span>
                                             </span>
                                             <span className="text-[9.5px] text-slate-500">
                                               Capitán: {trip.guideName} | Ocupación: <span className={`font-mono font-bold ${canFit ? 'text-emerald-600' : 'text-rose-600'}`}>{trip.currentPax}/{trip.capacityMax}</span>
                                             </span>
                                             <span className="text-[8.5px] text-slate-400 italic truncate max-w-[200px]">En viaje: {trip.clientNames}</span>
                                           </div>
                                           {canFit ? (
                                             <button
                                               type="button"
                                               onClick={() => {
                                                 setValBoatId(trip.boatId);
                                                 setValGuideId(trip.guideId);
                                                 showToast(`Asignado en grupo compartido con lancha ${trip.boatName}.`, 'success');
                                               }}
                                               className="px-2.5 py-1 bg-indigo-100 hover:bg-indigo-200 text-indigo-900 font-bold text-[10px] rounded transition-all cursor-pointer"
                                             >
                                               Agrupar aquí
                                             </button>
                                           ) : (
                                             <span className="text-[9.5px] text-rose-500 font-bold">Lancha Llena</span>
                                           )}
                                         </div>
                                       );
                                     })}
                                   </div>
                                 </div>
                               )}

                               <div>
                                 <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Monto Validado del Abono ($)</label>
                                 <input
                                   type="number"
                                   min="0"
                                   step="any"
                                   value={valAbono}
                                   onChange={(e) => setValAbono(parseFloat(e.target.value) || 0)}
                                   className="w-full bg-white border p-2 rounded text-xs font-mono font-bold text-emerald-800"
                                   id="op-validation-val-abono-input"
                                   required
                                 />
                                 <span className="text-[9.5px] text-slate-400 mt-1 block">Modifique si la transferencia real recibida difiere del abono solicitado.</span>
                               </div>

                               <div>
                                 <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Comentario para el Cliente (Mensaje de Confirmación / Rechazo)</label>
                                 <textarea
                                   placeholder="Ej: Hola! Hemos confirmado tu pago de $45 y reservado la lancha Don Lucho. Nos vemos el sábado a las 8 AM en el muelle público de Boca Chica."
                                   value={valMessage}
                                   onChange={(e) => setValMessage(e.target.value)}
                                   className="w-full bg-white border p-2 rounded text-xs h-16 text-slate-800"
                                   id="op-validation-val-message-input"
                                 />
                               </div>

                               <div className="flex gap-2 border-t pt-3 mt-1">
                                 <button
                                   type="button"
                                   onClick={handleRejectValidation}
                                   className="flex-1 py-2 bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                   id="btn-op-reject-validation-action"
                                 >
                                   <XCircle size={14} />
                                   Rechazar Pago
                                 </button>
                                 <button
                                   type="submit"
                                   className="flex-[2] py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                   id="btn-op-confirm-validation-action"
                                 >
                                   <CheckCircle2 size={14} />
                                   Confirmar y Registrar Reserva
                                 </button>
                               </div>
                             </form>
                          </div>
                        ) : (
                          <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400 bg-slate-50 border border-dashed rounded-xl">
                            <FileCheck size={36} className="text-slate-300 mb-2" />
                            <span className="text-xs font-bold block text-slate-500">Ninguna Reserva Seleccionada</span>
                            <span className="text-[10px] text-slate-400 max-w-[200px] mt-1">Selecciona una reserva de la bandeja izquierda para auditar su comprobante y asignar lancha.</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}


        {/* ========================================================================= */}
        {/* C. ADMINISTRADOR VIEW */}
        {/* ========================================================================= */}
        {persona === 'administrador' && (
          <div className="flex flex-col gap-6" id="admin-view-container">
            {/* Header / Sub-navigation */}
            <div className="flex flex-col sm:flex-row items-center justify-between bg-emerald-950 text-white p-4 rounded-xl shadow-md gap-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="text-emerald-400" size={20} />
                <div>
                  <span className="text-sm font-bold block">Backoffice: Panel de Gerencia y Finanzas</span>
                  <span className="text-[10px] text-emerald-200 block">Bienvenido, Administrador Principal</span>
                </div>
              </div>
              {/* Mobile Navigation Dropdown */}
              <div className="w-full sm:hidden relative">
                <select
                  value={adminSubTab}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === 'logout') {
                      setPersona('cliente_invitado');
                      setLoginEmail('');
                      setLoginPassword('');
                      showToast('Sesión de Administrador cerrada correctamente. Volviendo a la vista de cliente.', 'info');
                    } else {
                      setAdminSubTab(value as any);
                    }
                  }}
                  className="w-full bg-emerald-900 border border-emerald-800 text-emerald-300 font-bold text-xs py-2.5 px-4 rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-400 appearance-none"
                >
                  <option value="dashboard">📈 Resumen Ejecutivo</option>
                  <option value="validation">💰 Validación Pagos ({bookings.filter(b => b.estado === 'pendiente_validacion').length})</option>
                  <option value="bookings">📅 Agenda Global</option>
                  <option value="new_manual">➕ Nueva Reserva</option>
                  <option value="clients">👥 Clientes</option>
                  <option value="reports">📊 Reportes e Ingresos</option>
                  <option value="resources">⛵ Recursos y Lanchas</option>
                  <option value="logout">🚪 Cerrar Sesión</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-emerald-300">
                  <ChevronDown size={14} />
                </div>
              </div>

              {/* Desktop Navigation Tabs */}
              <div className="hidden sm:flex flex-row items-center gap-1 w-auto">
                <button
                  onClick={() => setAdminSubTab('dashboard')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    adminSubTab === 'dashboard' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="admin-subtab-dashboard"
                >
                  Resumen Ejecutivo
                </button>
                <button
                  onClick={() => setAdminSubTab('validation')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    adminSubTab === 'validation' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="admin-subtab-val"
                >
                  Validación Pagos ({bookings.filter(b => b.estado === 'pendiente_validacion').length})
                </button>
                <button
                  onClick={() => setAdminSubTab('bookings')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    adminSubTab === 'bookings' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="admin-subtab-bookings"
                >
                  Agenda Global
                </button>
                <button
                  onClick={() => setAdminSubTab('new_manual')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    adminSubTab === 'new_manual' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="admin-subtab-new-manual"
                >
                  Nueva Reserva
                </button>
                <button
                  onClick={() => setAdminSubTab('clients')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    adminSubTab === 'clients' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="admin-subtab-clients"
                >
                  Clientes
                </button>
                <button
                  onClick={() => setAdminSubTab('reports')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    adminSubTab === 'reports' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="admin-subtab-reports"
                >
                  Reportes e Ingresos
                </button>
                <button
                  onClick={() => setAdminSubTab('resources')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    adminSubTab === 'resources' ? 'bg-emerald-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                  id="admin-subtab-resources"
                >
                  Recursos y Lanchas
                </button>
                <div className="w-[1px] h-6 bg-white/20 self-center mx-1"></div>
                <button
                  onClick={() => {
                    setPersona('cliente_invitado');
                    setLoginEmail('');
                    setLoginPassword('');
                    showToast('Sesión de Administrador cerrada correctamente. Volviendo a la vista de cliente.', 'info');
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center gap-1 cursor-pointer"
                  id="admin-subtab-logout"
                  title="Salir al Portal Público"
                >
                  <LogOut size={13} />
                  <span>Salir</span>
                </button>
              </div>
            </div>

            {/* Admin sub-views */}
            {adminSubTab === 'dashboard' && (
              <div className="flex flex-col gap-6">
                {/* Stats indicators */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white border p-4 rounded-xl shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Ingresos por Validar</span>
                    <span className="text-2xl font-black text-amber-600 block mt-1">
                      {bookings.filter(b => b.estado === 'pendiente_validacion').length} Reservas
                    </span>
                  </div>
                  <div className="bg-white border p-4 rounded-xl shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Ingresos Recaudados</span>
                    <span className="text-2xl font-black text-emerald-600 block mt-1 font-mono">
                      ${stats.totalRevenue.toFixed(2)}
                    </span>
                  </div>
                  <div className="bg-white border p-4 rounded-xl shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider font-semibold">Cuentas por Cobrar (Muelle)</span>
                    <span className="text-2xl font-black text-indigo-600 block mt-1 font-mono">
                      ${stats.pendingCollectAmount.toFixed(2)}
                    </span>
                  </div>
                  <div className="bg-white border p-4 rounded-xl shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Total Reservas Activas</span>
                    <span className="text-2xl font-black text-slate-900 block mt-1">{stats.totalReservations}</span>
                  </div>
                </div>

                {/* Dashboard logs queue */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Validation alerts */}
                  <div className="bg-white border rounded-xl p-5 shadow-sm">
                    <h4 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-1">
                      <Clock size={16} className="text-amber-500" />
                      Pendientes de Validación Inmediata
                    </h4>
                    <div className="flex flex-col gap-2">
                      {bookings.filter(b => b.estado === 'pendiente_validacion').length === 0 ? (
                        <div className="text-center py-8 text-slate-400 text-xs">
                          No hay comprobantes pendientes de validación en este momento.
                        </div>
                      ) : (
                        bookings.filter(b => b.estado === 'pendiente_validacion').map(b => (
                          <div key={b.id} className="p-3 bg-slate-50 border rounded-lg flex items-center justify-between text-xs hover:bg-slate-100 transition-colors">
                            <div>
                              <span className="font-mono font-bold text-slate-900">{b.id}</span> - <span className="font-bold text-slate-700">{b.nombreCliente}</span>
                              <div className="text-[10px] text-slate-400 mt-0.5">{tours.find(t => t.id === b.tourId)?.nombre || 'Tour no especificado'} | {b.fechaTour}</div>
                            </div>
                            <button
                              onClick={() => {
                                handleSelectValidation(b);
                                setAdminSubTab('validation');
                              }}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded"
                              id={`btn-dashboard-validate-${b.id}`}
                            >
                              Validar Pago
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Resource statuses */}
                  <div className="bg-white border rounded-xl p-5 shadow-sm flex flex-col gap-3">
                    <h4 className="font-bold text-slate-900 text-sm">Estatus Operativo de Lanchas</h4>
                    <div className="flex flex-col gap-1.5 text-xs">
                      {boats.map(bt => (
                        <div key={bt.id} className="flex items-center justify-between p-2 border-b">
                          <span className="font-bold text-slate-700 flex items-center gap-1">
                            <Anchor size={13} className="text-slate-400" />
                            {bt.nombre}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                            bt.estado === 'disponible' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>{bt.estado}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {adminSubTab === 'validation' && (
              <div className="flex flex-col gap-6">
                <div className="bg-white border rounded-xl p-5 shadow-sm">
                  <h4 className="font-bold text-slate-900 text-sm mb-4">Módulo de Auditoría y Validación de Transferencias</h4>
                  
                  {bookings.filter(b => b.estado === 'pendiente_validacion').length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-sm">
                      <FileCheck className="mx-auto text-slate-300 mb-2" size={32} />
                      ¡Buen trabajo! No quedan comprobantes de pago por validar en el sistema.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                      {/* Left side: validation queue */}
                      <div className="md:col-span-5 border-r md:pr-6 flex flex-col gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Bandeja de Entrada ({bookings.filter(b => b.estado === 'pendiente_validacion').length})</span>
                        {bookings.filter(b => b.estado === 'pendiente_validacion').map(b => (
                          <button
                            key={b.id}
                            onClick={() => handleSelectValidation(b)}
                            className={`w-full text-left p-3 rounded-lg border transition-all flex flex-col gap-1 ${
                              selectedValidationBooking?.id === b.id ? 'bg-emerald-50 border-emerald-500 shadow-sm' : 'hover:bg-slate-50'
                            }`}
                            id={`btn-queue-booking-${b.id}`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-black text-slate-900">{b.id}</span>
                              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-100 text-[9px] font-bold">{b.metodoPago}</span>
                            </div>
                            <span className="font-bold text-xs text-slate-700">{b.nombreCliente}</span>
                            <span className="text-[10px] text-slate-400">{b.fechaTour} | {b.telefonoCliente}</span>
                          </button>
                        ))}
                      </div>

                      {/* Right side: auditor panel */}
                      <div className="md:col-span-7">
                        {selectedValidationBooking ? (
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
                            <div className="border-b pb-3 flex justify-between items-start">
                              <div>
                                <h5 className="font-black text-slate-900 text-sm">Auditor de Pago: {selectedValidationBooking.id}</h5>
                                <p className="text-[10px] text-slate-400 mt-0.5">Cargado el {selectedValidationBooking.fechaCreacion.split('T')[0]}</p>
                                <div className="mt-1.5 flex flex-wrap gap-1">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-indigo-100 text-indigo-800 border border-indigo-200">
                                    📅 Fecha del viaje: {selectedValidationBooking.fechaTour}
                                  </span>
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                    ⏰ Salida: {selectedValidationBooking.horaSalida}
                                  </span>
                                </div>
                              </div>
                              <span className="text-xs font-bold bg-white px-2.5 py-1 rounded border">Costo Total: <span className="font-mono text-slate-900 font-bold">${selectedValidationBooking.costoTotal.toFixed(2)}</span></span>
                            </div>

                             {/* Comprobante de Pago Adjuntado */}
                             <div>
                               <span className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Comprobante de Pago Adjuntado</span>
                               {selectedValidationBooking.comprobanteUrl ? (
                                 <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col gap-3 shadow-sm">
                                   <div className="flex items-center justify-between border-b pb-2">
                                     <div className="flex items-center gap-1.5">
                                       <FileText size={16} className="text-emerald-600" />
                                       <span className="text-xs font-bold text-slate-800 truncate max-w-[180px]">
                                         {selectedValidationBooking.comprobanteName || 'comprobante_pago.png'}
                                       </span>
                                     </div>
                                     <div className="flex items-center gap-1.5">
                                       <button
                                         type="button"
                                         onClick={() => {
                                           showConfirm(
                                             'Eliminar Comprobante',
                                             '¿Desea eliminar el comprobante de pago adjunto de esta reserva de forma permanente para dejarlo limpio? Esto no borrará los datos del pasajero.',
                                             async () => {
                                               const bId = selectedValidationBooking.id;
                                               setBookings(prev => prev.map(b => b.id === bId ? {
                                                 ...b,
                                                 comprobanteUrl: undefined,
                                                 comprobanteName: undefined,
                                                 comprobanteType: undefined
                                               } : b));
                                               
                                               if (isSupabaseConfigured && supabase) {
                                                 try {
                                                   const { error } = await supabase.from('bookings').update({
                                                     comprobante_url: null,
                                                     comprobante_nombre: null
                                                   }).eq('id', bId);
                                                   if (error) throw error;
                                                 } catch (err: any) {
                                                   console.error('Error al actualizar en Supabase:', err);
                                                 }
                                               }
                                               showToast('Comprobante eliminado con éxito.', 'success');
                                               setSelectedValidationBooking(null);
                                             }
                                           );
                                         }}
                                         className="text-rose-600 hover:bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100 transition-all flex items-center gap-1 cursor-pointer"
                                         title="Borrar Comprobante"
                                       >
                                         <Trash2 size={11} />
                                         <span className="text-[9.5px] font-bold">Borrar</span>
                                       </button>
                                       <span className="text-[9px] font-black uppercase bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-100">
                                         {selectedValidationBooking.metodoPago}
                                       </span>
                                     </div>
                                   </div>

                                   {/* Render PDF vs Image */}
                                   {selectedValidationBooking.comprobanteType?.startsWith('application/pdf') || 
                                    selectedValidationBooking.comprobanteName?.endsWith('.pdf') ||
                                    selectedValidationBooking.comprobanteUrl.startsWith('data:application/pdf') ? (
                                     <div className="bg-slate-50 border rounded-lg p-4 flex flex-col items-center gap-2 text-center">
                                       <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
                                         <File size={24} />
                                       </div>
                                       <div>
                                         <span className="text-xs font-bold text-slate-700 block">Archivo de Pago PDF</span>
                                         <span className="text-[10px] text-slate-400 block mt-0.5">Soportado en navegadores estándar</span>
                                       </div>
                                       <button
                                         type="button"
                                         onClick={() => {
                                           setLightboxUrl(selectedValidationBooking.comprobanteUrl!);
                                           setLightboxTitle(selectedValidationBooking.comprobanteName || `Comprobante-${selectedValidationBooking.id}`);
                                         }}
                                         className="mt-1 px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] rounded transition-colors flex items-center gap-1 cursor-pointer"
                                       >
                                         <Eye size={12} />
                                         Visualizar PDF completo
                                       </button>
                                     </div>
                                   ) : (
                                     <div className="flex flex-col gap-2">
                                       <div className="relative border rounded-lg overflow-hidden bg-slate-100 max-h-[160px] flex items-center justify-center group">
                                         <img 
                                           src={selectedValidationBooking.comprobanteUrl} 
                                           alt="Comprobante de pago" 
                                           className="object-contain max-h-[150px] w-full"
                                           referrerPolicy="no-referrer"
                                         />
                                         <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                           <button 
                                             type="button"
                                             onClick={() => {
                                               setLightboxUrl(selectedValidationBooking.comprobanteUrl!);
                                               setLightboxTitle(selectedValidationBooking.comprobanteName || `Comprobante-${selectedValidationBooking.id}`);
                                             }}
                                             className="px-2.5 py-1.5 bg-white text-slate-900 font-bold text-[10px] rounded shadow-md flex items-center gap-1 hover:bg-slate-50 cursor-pointer"
                                           >
                                             <Eye size={11} />
                                             Ver tamaño completo
                                           </button>
                                         </div>
                                       </div>
                                       <div className="text-[10px] text-slate-400 text-center">
                                         Pase el cursor sobre la imagen para ampliar o ver en tamaño completo.
                                       </div>
                                     </div>
                                   )}
                                   
                                   {/* Bank Metadata Overlay */}
                                   <div className="bg-slate-50 p-2.5 rounded text-[10px] text-slate-500 font-mono flex flex-col gap-1 border border-slate-100">
                                     <div><span className="font-bold text-slate-700">Entidad:</span> Banco General Panamá (Simulado ACH/Yappy)</div>
                                     <div><span className="font-bold text-slate-700">Origen:</span> {selectedValidationBooking.nombreCliente}</div>
                                     <div><span className="font-bold text-slate-700">Código de Referencia:</span> {selectedValidationBooking.id}-REF</div>
                                   </div>
                                 </div>
                               ) : (
                                 <div className="bg-slate-100 text-slate-400 p-8 text-center rounded-lg text-xs">
                                   No hay comprobante cargado.
                                 </div>
                               )}
                             </div>

                            {/* Historial de Abonos y Comprobantes de esta Reserva */}
                            <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col gap-3 shadow-sm">
                              <span className="block text-[10px] font-bold text-slate-500 uppercase">Detalle de Abonos y Transferencias de esta Reserva</span>
                              <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
                                {(() => {
                                  const pList = [...(selectedValidationBooking.pagos || [])];
                                  if (pList.length === 0 && selectedValidationBooking.comprobanteUrl) {
                                    pList.push({
                                      id: 'legacy-pago-1',
                                      fecha: selectedValidationBooking.fechaCreacion,
                                      monto: selectedValidationBooking.abono || (selectedValidationBooking.costoTotal * 0.5),
                                      metodo: selectedValidationBooking.metodoPago || 'Yappy',
                                      comprobanteUrl: selectedValidationBooking.comprobanteUrl,
                                      comprobanteName: selectedValidationBooking.comprobanteName,
                                      comprobanteType: selectedValidationBooking.comprobanteType,
                                      estado: selectedValidationBooking.estado === 'pendiente_validacion' ? 'pendiente' : 'aprobado'
                                    });
                                  }

                                  if (pList.length === 0) {
                                    return (
                                      <div className="text-center py-2 text-slate-400 text-xs italic">
                                        No se han registrado abonos para esta reserva todavía.
                                      </div>
                                    );
                                  }

                                  return pList.map((p, idx) => {
                                    const isPend = p.estado === 'pendiente';
                                    return (
                                      <div key={p.id || idx} className={`p-2 rounded border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${isPend ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50 border-slate-100'}`}>
                                        <div className="flex flex-col gap-0.5">
                                          <div className="font-bold text-slate-800 flex items-center gap-1.5">
                                            <span>Abono #{idx + 1}:</span>
                                            <span className="font-mono text-emerald-600 font-extrabold">${p.monto.toFixed(2)}</span>
                                            <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold uppercase ${
                                              p.estado === 'aprobado' ? 'bg-emerald-100 text-emerald-800' :
                                              p.estado === 'rechazado' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                                            }`}>
                                              {p.estado === 'pendiente' ? 'pendiente' : p.estado}
                                            </span>
                                          </div>
                                          <div className="text-[10px] text-slate-400">
                                            Método: <span className="font-semibold text-slate-600">{p.metodo}</span> | Fecha: {new Date(p.fecha).toLocaleDateString()}
                                          </div>
                                          {p.comentarios && (
                                            <div className="text-[10px] text-slate-500 italic">
                                              "{p.comentarios}"
                                            </div>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-1.5 self-start sm:self-auto flex-wrap">
                                          {p.comprobanteUrl && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setLightboxUrl(p.comprobanteUrl!);
                                                setLightboxTitle(p.comprobanteName || `Comprobante Abono-${idx + 1}`);
                                              }}
                                              className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-700 border rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                            >
                                              <Eye size={10} />
                                              Ver Comprobante
                                            </button>
                                          )}
                                          {/* Individual approve/reject buttons removed as requested to keep only the bottom form actions */}
                                        </div>
                                      </div>
                                    );
                                  });
                                })()}
                              </div>
                            </div>

                            {/* Logistics and authorization form */}
                            <form onSubmit={handleConfirmValidation} className="flex flex-col gap-3">
                              <div className="grid grid-cols-2 gap-3 bg-slate-100/60 p-3.5 rounded-xl border border-slate-200">
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Monto de Pago Recibido ($)</label>
                                  <input 
                                    type="number" 
                                    step="0.01"
                                    value={valAbono}
                                    onChange={(e) => setValAbono(parseFloat(e.target.value) || 0)}
                                    className="w-full bg-white border p-2 rounded text-xs text-slate-800 font-mono font-bold focus:ring-1 focus:ring-slate-400 focus:outline-none"
                                    id="admin-validate-abono-input"
                                    required
                                  />
                                  <span className="block text-[9px] text-slate-400 mt-1 font-medium leading-normal">
                                    Monto de la transferencia actual que se está validando.
                                  </span>
                                </div>
                                <div className="flex flex-col gap-1 text-xs justify-center pl-2">
                                  <div className="text-[11px] text-slate-500 font-medium leading-normal">
                                    Abono Previo: <strong className="text-slate-700 font-mono">${selectedValidationBooking.abono.toFixed(2)}</strong>
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-medium leading-normal">
                                    Nuevo Abono Total: <strong className="text-emerald-700 font-mono">${(selectedValidationBooking.abono + valAbono).toFixed(2)}</strong>
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-medium leading-normal border-t border-slate-200/60 pt-1 mt-0.5">
                                    Saldo Deudor Resultante: <strong className="text-rose-600 font-mono">${Math.max(0, selectedValidationBooking.costoTotal - (selectedValidationBooking.abono + valAbono)).toFixed(2)}</strong>
                                  </div>
                                </div>
                              </div>

                              {/* INFORMACIÓN DE PASAJEROS Y CAPACIDAD DE LANCHAS (Requerido: ver cantidad de personas y capacidad máxima) */}
                              <div className="bg-sky-50 border border-sky-100 rounded-lg p-3 text-xs flex flex-col gap-1.5 shadow-sm">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-slate-700 flex items-center gap-1">
                                    👥 Pasajeros de la Reserva: <span className="text-sky-800 font-extrabold text-sm font-mono">{selectedValidationBooking.cantidadAdultos + selectedValidationBooking.cantidadNinos} personas</span>
                                  </span>
                                  <span className="text-[10px] text-slate-500 font-medium">({selectedValidationBooking.cantidadAdultos} Adultos, {selectedValidationBooking.cantidadNinos} Niños)</span>
                                </div>
                                {valBoatId && (
                                  <div className="flex justify-between items-center border-t border-sky-100/70 pt-1.5 mt-0.5">
                                    <span className="font-bold text-slate-700 flex items-center gap-1">
                                      ⛵ Lancha Asignada: <span className="text-slate-800 font-extrabold">{boats.find(b => b.id === valBoatId)?.nombre || 'Indefinida'}</span>
                                    </span>
                                    <span className="text-[10px] font-bold bg-white text-slate-700 border px-1.5 py-0.5 rounded">
                                      Capacidad Lancha: <span className="font-mono text-emerald-600 font-extrabold">{boats.find(b => b.id === valBoatId)?.capacidadMax || 0} personas</span>
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* SUGERENCIAS DE VIAJES COMPARTIDOS EXISTENTES */}
                              {existingTrips.length > 0 && (
                                <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-lg flex flex-col gap-2 shadow-sm">
                                  <div className="flex items-center gap-1">
                                    <Sparkles className="text-indigo-600 animate-pulse shrink-0" size={13} />
                                    <span className="text-[10px] font-bold text-indigo-950 uppercase">💡 Viajes Programados Existentes (Grupo Compartido):</span>
                                  </div>
                                  <span className="text-[9.5px] text-indigo-800 leading-normal">
                                    Hay otras lanchas confirmadas saliendo el <strong>{selectedValidationBooking.fechaTour}</strong> a las <strong>{selectedValidationBooking.horaSalida}</strong>. Puedes asignar este mismo grupo si la capacidad lo permite:
                                  </span>
                                  <div className="flex flex-col gap-1.5 mt-1">
                                    {existingTrips.map(trip => {
                                      const totalNewPax = selectedValidationBooking.cantidadAdultos + selectedValidationBooking.cantidadNinos;
                                      const canFit = trip.currentPax + totalNewPax <= trip.capacityMax;
                                      return (
                                        <div 
                                          key={trip.boatId} 
                                          className="bg-white border border-slate-200 rounded-md p-2 flex items-center justify-between hover:border-indigo-400 transition-colors"
                                        >
                                          <div className="flex flex-col">
                                            <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                                              ⛵ {trip.boatName} <span className="font-mono text-[9.5px] font-normal text-slate-500">(Cap: {trip.capacityMax})</span>
                                            </span>
                                            <span className="text-[9.5px] text-slate-500">
                                              Capitán: {trip.guideName} | Ocupación: <span className={`font-mono font-bold ${canFit ? 'text-emerald-600' : 'text-rose-600'}`}>{trip.currentPax}/{trip.capacityMax}</span>
                                            </span>
                                            <span className="text-[8.5px] text-slate-400 italic truncate max-w-[200px]">En viaje: {trip.clientNames}</span>
                                          </div>
                                          {canFit ? (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setValBoatId(trip.boatId);
                                                setValGuideId(trip.guideId);
                                                showToast(`Coordinando con lancha ${trip.boatName} y capitán ${trip.guideName}.`, 'info');
                                              }}
                                              className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[9px] rounded transition-all"
                                            >
                                              Unir a este Viaje
                                            </button>
                                          ) : (
                                            <span className="text-[9px] font-bold text-rose-500 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100">Lleno</span>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              <div className="grid grid-cols-2 gap-3 bg-white p-3 rounded-lg border border-slate-200">
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
                                    <Anchor size={12} className="text-sky-600" />
                                    Asignar Lancha (Zarpe)
                                  </label>
                                  <select 
                                    value={valBoatId} 
                                    onChange={(e) => setValBoatId(e.target.value)}
                                    className="w-full bg-slate-50 border p-1.5 rounded text-xs"
                                    id="admin-validate-boat"
                                    required
                                  >
                                    <option value="">-- SELECCIONAR --</option>
                                    {boats.map(bt => (
                                      <option key={bt.id} value={bt.id} disabled={bt.estado === 'mantenimiento'}>
                                        {bt.nombre} (Cap: {bt.capacidadMax}) {bt.estado === 'mantenimiento' ? '[MANTENIMIENTO]' : ''}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
                                    <UsersRound size={12} className="text-sky-600" />
                                    Asignar Guía / Capitán
                                  </label>
                                  <select 
                                    value={valGuideId} 
                                    onChange={(e) => setValGuideId(e.target.value)}
                                    className="w-full bg-slate-50 border p-1.5 rounded text-xs"
                                    id="admin-validate-guide"
                                    required
                                  >
                                    <option value="">-- SELECCIONAR --</option>
                                    {guides.map(g => (
                                      <option key={g.id} value={g.id}>{g.nombre}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1 text-slate-600">
                                  <Sparkles size={11} className="text-amber-500 animate-pulse" />
                                  Mensaje de Validación / Comentario para el Cliente (Opcional)
                                </label>
                                <textarea
                                  placeholder="Ej: Su abono ha sido verificado con éxito. ¡Todo listo para su aventura en Boca Chica!"
                                  value={valMessage}
                                  onChange={(e) => setValMessage(e.target.value)}
                                  className="w-full bg-white border border-slate-200 p-2 rounded text-xs text-slate-800 h-16 resize-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                                  id="admin-validate-message-input"
                                />
                                <span className="text-[9px] text-slate-400">Este mensaje se incluirá de forma destacada en la factura digital.</span>
                              </div>

                              {/* Alert for conflicts or sharing */}
                              {isSharingAccolade ? (
                                isSharingAccolade.fits ? (
                                  <div className="p-3 bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-lg text-xs flex gap-1.5 shadow-sm font-semibold">
                                    <UsersRound size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                                    <div>
                                      <span className="font-bold text-emerald-800">👥 COORDINACIÓN DE GRUPO COMPARTIDO</span>
                                      <span className="block font-normal mt-0.5 text-[11px] text-emerald-700 leading-relaxed">
                                        Esta lancha (<strong>{isSharingAccolade.boatName}</strong>) ya tiene {isSharingAccolade.matchingCount} viaje(s) confirmado(s) para esta misma fecha y hora con un total de <strong>{isSharingAccolade.currentPax} pasajeros</strong> ({isSharingAccolade.clientNames}).
                                        <br />
                                        Al sumar este nuevo grupo de <strong>{selectedValidationBooking.cantidadAdultos + selectedValidationBooking.cantidadNinos} personas</strong>, el total general será de <strong className="text-emerald-800">{isSharingAccolade.totalPax} de {isSharingAccolade.capacityMax} personas</strong>.
                                        <span className="block mt-1 font-bold text-emerald-800">✅ ¡Capacidad aprobada! Los grupos viajarán juntos en la lancha seleccionada.</span>
                                      </span>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="p-3 bg-rose-50 text-rose-950 border border-rose-200 rounded-lg text-xs flex gap-1.5 shadow-sm font-semibold">
                                    <ShieldAlert size={16} className="text-rose-600 shrink-0 mt-0.5" />
                                    <div>
                                      <span className="font-bold text-rose-800">⚠️ ADVERTENCIA: CAPACIDAD EXCEDIDA EN LANCHA</span>
                                      <span className="block font-normal mt-0.5 text-[11px] text-rose-700 leading-relaxed">
                                        Esta lancha (<strong>{isSharingAccolade.boatName}</strong>) ya tiene {isSharingAccolade.currentPax} pasajeros programados. 
                                        <br />
                                        Si suma este grupo de {selectedValidationBooking.cantidadAdultos + selectedValidationBooking.cantidadNinos} personas, la ocupación total ascenderá a <strong className="text-rose-800">{isSharingAccolade.totalPax} personas</strong>, superando el límite de <strong>{isSharingAccolade.capacityMax} personas</strong> de la lancha.
                                        <span className="block mt-1 font-bold text-rose-800">Por favor, asigne otra lancha con mayor capacidad o reorganice los grupos.</span>
                                      </span>
                                    </div>
                                  </div>
                                )
                              ) : (resourceConflicts.boatConflict || resourceConflicts.guideConflict) ? (
                                <div className="p-3 bg-red-50 text-red-800 border border-red-100 rounded-lg text-xs flex gap-1.5 shadow-sm font-semibold">
                                  <ShieldAlert size={16} className="text-red-600 shrink-0 mt-0.5" />
                                  <div>
                                    <span className="font-bold">ADVERTENCIA CRÍTICA DE DUPLICIDAD LOGÍSTICA</span>
                                    <span className="block font-normal mt-0.5 text-[11px] text-red-700">
                                      La lancha o el guía ya están asignados a la reserva confirmada <strong className="font-mono">{resourceConflicts.conflictingBookingId}</strong> para esa misma fecha. Para evitar colisiones físicas, por favor cambie la lancha/guía o verifique la agenda.
                                    </span>
                                  </div>
                                </div>
                              ) : null}

                              <div className="flex gap-2 mt-2">
                                <button
                                  type="button"
                                  onClick={handleRejectValidation}
                                  className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition-colors"
                                  id="btn-admin-validate-reject"
                                >
                                  Rechazar Pago
                                </button>
                                <button
                                  type="submit"
                                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors"
                                  id="btn-admin-validate-approve"
                                >
                                  Aprobar y Confirmar Reserva
                                </button>
                              </div>
                            </form>
                          </div>
                        ) : (
                          <div className="text-center py-16 text-slate-400 text-xs bg-slate-50 border rounded-xl border-dashed">
                            Seleccione una reserva de la izquierda para abrir el auditor financiero de abonos.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {adminSubTab === 'reports' && (
              <div className="bg-white border rounded-xl p-5 shadow-sm flex flex-col gap-6">
                <div className="pb-4 border-b flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-sm">Reportes Ejecutivos e Inteligencia de Negocio</h4>
                  <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">Datos en Tiempo Real</span>
                </div>

                {/* Filtro por Periodos y Fechas */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <Calendar size={14} className="text-emerald-600" />
                      Filtrar Periodo del Reporte:
                    </span>
                    <span className="text-[10px] text-slate-400">Las métricas e histográfico se recalcularán automáticamente</span>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                    <button
                      onClick={() => setReportPeriod('all')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        reportPeriod === 'all' ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Histórico Total
                    </button>
                    <button
                      onClick={() => setReportPeriod('today')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        reportPeriod === 'today' ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-600 hover:bg-slate-100'
                      }`}
                      title="Muestra hoy (o el día activo en simulador: 2026-07-02)"
                    >
                      Hoy
                    </button>
                    <button
                      onClick={() => setReportPeriod('week')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        reportPeriod === 'week' ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-600 hover:bg-slate-100'
                      }`}
                      title="Rango: 2026-06-28 al 2026-07-05 (Semana inicial)"
                    >
                      Esta Semana
                    </button>
                    <button
                      onClick={() => setReportPeriod('month')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        reportPeriod === 'month' ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-600 hover:bg-slate-100'
                      }`}
                      title="Mes de Junio/Julio 2026"
                    >
                      Este Mes
                    </button>
                    <button
                      onClick={() => setReportPeriod('custom')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        reportPeriod === 'custom' ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Rango Personalizado
                    </button>
                  </div>
                  
                  {reportPeriod === 'custom' && (
                    <div className="flex items-center gap-2 w-full lg:w-auto bg-white p-2 border rounded-lg shadow-sm">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[9px] text-slate-400 font-bold uppercase">Desde</span>
                        <input
                          type="date"
                          value={reportStartDate}
                          onChange={(e) => setReportStartDate(e.target.value)}
                          className="bg-slate-50 border p-1 rounded text-xs text-slate-800 outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[9px] text-slate-400 font-bold uppercase">Hasta</span>
                        <input
                          type="date"
                          value={reportEndDate}
                          onChange={(e) => setReportEndDate(e.target.value)}
                          className="bg-slate-50 border p-1 rounded text-xs text-slate-800 outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Tarjetas de Métricas Recalculadas */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-xl shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Reservas Activas</span>
                    <span className="text-xl font-bold text-slate-800 block mt-1">{stats.totalReservations}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-xl shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Abonos Recaudados</span>
                    <span className="text-xl font-bold text-emerald-600 block mt-1">${stats.totalRevenue.toFixed(2)}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-xl shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider font-semibold text-amber-600">Por Validar</span>
                    <span className="text-xl font-bold text-amber-600 block mt-1">{stats.pendingValidationCount}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-xl shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Saldo por Recaudar (Muelle)</span>
                    <span className="text-xl font-bold text-sky-600 block mt-1">${stats.pendingCollectAmount.toFixed(2)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Left Column - Custom SVG Chart */}
                  <div className="lg:col-span-7 flex flex-col gap-3">
                    <h5 className="font-bold text-xs text-slate-500 uppercase tracking-wider">Histográfico de Recaudación Real por Fecha (Abonos Confirmados)</h5>
                    <div className="bg-slate-900 text-slate-100 rounded-xl p-5 shadow-md flex flex-col justify-between h-64 border border-slate-800">
                      {/* Dynamic Bar Chart Graphic */}
                      <div className="flex-1 flex items-end gap-4 pt-8 pb-1 px-2 overflow-x-auto min-h-[140px] scrollbar-thin scrollbar-thumb-slate-800">
                        {Object.keys(stats.salesByDate).length > 0 ? (
                          Object.keys(stats.salesByDate).sort().map((date, idx) => {
                            const val = stats.salesByDate[date];
                            // Scale heights dynamically
                            const maxVal = Math.max(...(Object.values(stats.salesByDate) as number[]), 1);
                            const heightPercent = Math.max((val / maxVal) * 70, 10); // maximum 70% height to prevent tooltip clipping, minimum 10%
                            return (
                              <div key={idx} className="flex-1 min-w-[55px] flex flex-col items-center gap-1.5 h-full justify-end">
                                <div 
                                  style={{ height: `${heightPercent}%` }}
                                  className="w-full bg-emerald-500 rounded-t relative group transition-all hover:bg-emerald-400 cursor-pointer shadow-[0_0_10px_rgba(16,185,129,0.15)]"
                                >
                                  <span className="absolute -top-7 left-1/2 -translate-x-1/2 text-[9px] font-bold bg-slate-950 text-emerald-300 px-1 py-0.5 rounded border border-slate-800 font-mono whitespace-nowrap opacity-100 group-hover:scale-110 transition-transform z-10 shadow-lg">
                                    ${val.toFixed(0)}
                                  </span>
                                </div>
                                <span className="text-[9px] text-slate-400 font-mono mt-1">{date.slice(5)}</span>
                              </div>
                            );
                          })
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs italic">
                            Sin registros de reservas para este período de consulta.
                          </div>
                        )}
                      </div>
                      <div className="text-[9px] text-slate-500 text-center pt-3 border-t border-slate-800 mt-2">
                        Eje X: Fechas de Tour Planificadas | Eje Y: Ventas Totales Netas Generadas en USD
                      </div>
                    </div>
                  </div>

                  {/* Right Column - Top Tours */}
                  <div className="lg:col-span-5 flex flex-col gap-3">
                    <h5 className="font-bold text-xs text-slate-500 uppercase tracking-wider">Tours Más Demandados</h5>
                    <div className="flex flex-col gap-2">
                      {stats.popularToursList.map((t, idx) => (
                        <div key={idx} className="bg-slate-50 border p-3 rounded-lg flex items-center justify-between text-xs">
                          <div>
                            <span className="font-bold text-slate-800 block">{t.nombre}</span>
                            <span className="text-slate-400 block mt-0.5">Golfo de Chiriquí</span>
                          </div>
                          <span className="px-2.5 py-1 rounded bg-sky-50 text-sky-700 font-mono font-bold">{t.reservas} Reservas</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Additional marketing intelligence snippets */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-5">
                  <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-950">
                    <h6 className="font-bold">Día de Mayor Movimiento</h6>
                    {stats.totalReservations > 0 ? (
                      <p className="mt-1">
                        El día de mayor actividad es el <strong>{stats.maxDayName}</strong>, representando el <strong>{stats.maxDayPercentage}%</strong> de la demanda ({stats.maxDayCount} reservas) en este período.
                      </p>
                    ) : (
                      <p className="mt-1">No hay suficientes reservas para calcular el día de mayor movimiento todavía.</p>
                    )}
                  </div>
                  <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-950">
                    <h6 className="font-bold">Tasa de Ocupación Logística</h6>
                    {stats.totalReservations > 0 ? (
                      <p className="mt-1">
                        Ocupación promedio estimada de <strong>{stats.occupancyRate}%</strong> de la capacidad de las lanchas ({stats.avgPaxPerBooking} personas promedio por viaje).
                      </p>
                    ) : (
                      <p className="mt-1">Registre reservas para calcular la tasa de ocupación promedio por viaje.</p>
                    )}
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800">
                    <h6 className="font-bold">Métodos de Recaudación</h6>
                    {stats.totalReservations > 0 ? (
                      <p className="mt-1">
                        Yappy es el método favorito de pago (<strong>{stats.yappyPct}%</strong>), seguido por ACH / Transferencia (<strong>{stats.transPct}%</strong>) y Efectivo (<strong>{stats.cashPct}%</strong>).
                      </p>
                    ) : (
                      <p className="mt-1">Sin información de métodos de pago registrados en este período.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {adminSubTab === 'resources' && (
              <div className="bg-white border rounded-xl p-5 shadow-sm flex flex-col gap-4">
                <div className="pb-4 border-b">
                  <h4 className="font-bold text-slate-900 text-sm">Administración Logística de Recursos Marítimos</h4>
                  <p className="text-xs text-slate-400">Control de lanchas en mantenimiento preventivo para salvaguardar la seguridad y evitar sobreventas.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Lanchas queue with state edit */}
                  <div className="flex flex-col gap-3">
                    <h5 className="font-bold text-xs text-slate-500 uppercase tracking-wider">Flota de Lanchas</h5>
                    <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
                      {boats.map(bt => {
                        const isEditing = editingBoatId === bt.id;
                        return (
                          <div key={bt.id} className="p-3 bg-slate-50 border rounded-lg flex flex-col gap-2 text-xs">
                            {isEditing ? (
                              <div className="flex flex-col gap-1.5 w-full">
                                <input
                                  type="text"
                                  value={editingBoatName}
                                  onChange={(e) => setEditingBoatName(e.target.value)}
                                  className="w-full bg-white border p-1 rounded text-xs"
                                  placeholder="Nombre de la lancha"
                                />
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-slate-400">Capacidad:</span>
                                  <input
                                    type="number"
                                    value={editingBoatCapacity}
                                    onChange={(e) => setEditingBoatCapacity(parseInt(e.target.value) || 12)}
                                    className="w-16 bg-white border p-1 rounded text-xs"
                                  />
                                </div>
                                <div className="flex gap-2 mt-1 justify-end">
                                  <button
                                    type="button"
                                    onClick={() => setEditingBoatId(null)}
                                    className="px-2 py-1 bg-slate-200 hover:bg-slate-300 rounded font-bold text-[10px]"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveBoatEdit(bt.id)}
                                    className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[10px]"
                                  >
                                    Guardar
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-2 w-full">
                                <div className="flex-1 min-w-0">
                                  <span className="font-bold text-slate-800 flex items-center gap-1 truncate">
                                    <Ship size={14} className="text-slate-400 shrink-0" />
                                    {bt.nombre}
                                  </span>
                                  <span className="text-[10px] text-slate-400 block mt-0.5">Capacidad Max: {bt.capacidadMax} Pasajeros</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <select 
                                    value={bt.estado}
                                    onChange={(e) => {
                                      const newStatus = e.target.value as 'disponible' | 'mantenimiento';
                                      handleUpdateBoatStatus(bt.id, newStatus);
                                    }}
                                    className={`p-1 rounded text-[11px] font-bold border cursor-pointer ${
                                      bt.estado === 'disponible' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                                    }`}
                                    id={`select-boat-status-${bt.id}`}
                                  >
                                    <option value="disponible">Disponible</option>
                                    <option value="mantenimiento">Mantenimiento</option>
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingBoatId(bt.id);
                                      setEditingBoatName(bt.nombre);
                                      setEditingBoatCapacity(bt.capacidadMax);
                                    }}
                                    className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                                    title="Editar Lancha"
                                  >
                                    <Edit2 size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteBoat(bt.id)}
                                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                    title="Eliminar Lancha"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Guides list */}
                  <div className="flex flex-col gap-3">
                    <h5 className="font-bold text-xs text-slate-500 uppercase tracking-wider">Cuerpo de Guías y Capitanes</h5>
                    <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
                      {guides.map(g => {
                        const isEditing = editingGuideId === g.id;
                        return (
                          <div key={g.id} className="p-3 bg-slate-50 border rounded-lg flex flex-col gap-2 text-xs">
                            {isEditing ? (
                              <div className="flex flex-col gap-1.5 w-full">
                                <input
                                  type="text"
                                  value={editingGuideName}
                                  onChange={(e) => setEditingGuideName(e.target.value)}
                                  className="w-full bg-white border p-1 rounded text-xs"
                                  placeholder="Nombre del capitán"
                                />
                                <div className="flex gap-2 mt-1 justify-end">
                                  <button
                                    type="button"
                                    onClick={() => setEditingGuideId(null)}
                                    className="px-2 py-1 bg-slate-200 hover:bg-slate-300 rounded font-bold text-[10px]"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveGuideEdit(g.id)}
                                    className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[10px]"
                                  >
                                    Guardar
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-2 w-full">
                                <span className="font-bold text-slate-800 flex items-center gap-1 truncate">
                                  <User size={14} className="text-slate-400 shrink-0" />
                                  {g.nombre}
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <select
                                    value={g.estado}
                                    onChange={(e) => {
                                      const newStatus = e.target.value as 'disponible' | 'ocupado';
                                      handleUpdateGuideStatus(g.id, newStatus);
                                    }}
                                    className={`p-1 rounded text-[11px] font-bold border cursor-pointer ${
                                      g.estado === 'disponible' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                                    }`}
                                  >
                                    <option value="disponible">Disponible</option>
                                    <option value="ocupado">No Disp.</option>
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingGuideId(g.id);
                                      setEditingGuideName(g.nombre);
                                    }}
                                    className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                                    title="Editar Capitán"
                                  >
                                    <Edit2 size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteGuide(g.id)}
                                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                    title="Eliminar Capitán"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tours/Publicaciones list */}
                  <div className="flex flex-col gap-3">
                    <h5 className="font-bold text-xs text-slate-500 uppercase tracking-wider">Publicaciones de Tours</h5>
                    <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
                      {tours.map(t => (
                        <div key={t.id} className="p-3 bg-slate-50 border rounded-lg flex flex-col gap-1.5 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <span className="font-bold text-slate-800 flex items-center gap-1 truncate" title={t.nombre}>
                                <Package size={14} className="text-emerald-600 shrink-0" />
                                {t.nombre}
                              </span>
                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                {t.duracion} • ${t.precioAdulto} Ad. • ${t.precioNino} Niñ.
                              </span>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTourId(t.id);
                                  setNewTourName(t.nombre);
                                  setNewTourAdultPrice(t.precioAdulto);
                                  setNewTourKidPrice(t.precioNino);
                                  setNewTourDesc(t.descripcion || '');
                                  setNewTourImg(t.imagen || '');
                                  setNewTourImages(t.imagenes || (t.imagen ? [t.imagen] : []));
                                  setNewTourDuration(t.duracion || 'Todo el día');
                                  // Scroll slightly or just let them edit
                                  showToast(`Editando publicación "${t.nombre}". Modifique los campos abajo.`, 'info');
                                }}
                                className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded transition-colors"
                                title="Editar Publicación"
                                id={`btn-edit-tour-${t.id}`}
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTour(t.id)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                title="Eliminar Publicación"
                                id={`btn-delete-tour-${t.id}`}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Nuevos Recursos y Paquetes Forms */}
                <div className="mt-6 border-t pt-6 grid grid-cols-1 lg:grid-cols-3 gap-6 text-slate-800">
                  {/* Form 1: Lancha */}
                  <div className="bg-slate-50 border p-4 rounded-xl flex flex-col gap-3">
                    <div className="flex items-center gap-1.5 pb-2 border-b">
                      <Ship className="text-emerald-700 font-bold" size={16} />
                      <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider">Añadir Nueva Lancha</h5>
                    </div>
                    <form onSubmit={handleCreateBoat} className="flex flex-col gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nombre de Lancha</label>
                        <input
                          type="text"
                          placeholder="Ej. Sabor Isleño"
                          value={newBoatName}
                          onChange={(e) => setNewBoatName(e.target.value)}
                          className="w-full bg-white border p-2 rounded text-xs text-slate-800"
                          id="admin-new-boat-name-input"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Capacidad Máxima (Pasajeros)</label>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={newBoatCapacity}
                          onChange={(e) => setNewBoatCapacity(parseInt(e.target.value) || 12)}
                          className="w-full bg-white border p-2 rounded text-xs font-mono text-slate-800"
                          id="admin-new-boat-capacity-input"
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded transition-colors flex items-center justify-center gap-1 mt-1 cursor-pointer"
                        id="btn-admin-add-boat"
                      >
                        <Plus size={13} /> Agregar Lancha
                      </button>
                    </form>
                  </div>

                  {/* Form 2: Capitán */}
                  <div className="bg-slate-50 border p-4 rounded-xl flex flex-col gap-3">
                    <div className="flex items-center gap-1.5 pb-2 border-b">
                      <User className="text-emerald-700 font-bold" size={16} />
                      <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider">Añadir Nuevo Capitán</h5>
                    </div>
                    <form onSubmit={handleCreateGuide} className="flex flex-col gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nombre Completo del Capitán</label>
                        <input
                          type="text"
                          placeholder="Ej. Don Ismael"
                          value={newGuideName}
                          onChange={(e) => setNewGuideName(e.target.value)}
                          className="w-full bg-white border p-2 rounded text-xs text-slate-800"
                          id="admin-new-guide-name-input"
                          required
                        />
                      </div>
                      <div className="text-[10px] text-slate-400 italic bg-white border p-2 rounded leading-normal mt-1">
                        Nota: Los capitanes registrados estarán inmediatamente disponibles para ser asignados a las reservas confirmadas por los operadores.
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded transition-colors flex items-center justify-center gap-1 mt-1 cursor-pointer"
                        id="btn-admin-add-guide"
                      >
                        <Plus size={13} /> Registrar Capitán
                      </button>
                    </form>
                  </div>

                  {/* Form 3: Tour/Paquete */}
                  <div className={`border p-4 rounded-xl flex flex-col gap-3 transition-colors ${editingTourId ? 'bg-amber-50/50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex items-center gap-1.5 pb-2 border-b">
                      <Package className={editingTourId ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold'} size={16} />
                      <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wider">
                        {editingTourId ? 'Editar Paquete Turístico' : 'Añadir Nuevo Paquete Turístico'}
                      </h5>
                    </div>
                    <form onSubmit={handleCreateTour} className="flex flex-col gap-2.5">
                      <div>
                        <input
                          type="text"
                          placeholder="Nombre del Tour (Ej. Tour de Avistamiento)"
                          value={newTourName}
                          onChange={(e) => setNewTourName(e.target.value)}
                          className="w-full bg-white border p-2 rounded text-xs text-slate-800 font-medium"
                          id="admin-new-tour-name-input"
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Precio Adulto ($)</label>
                          <input
                            type="number"
                            min="1"
                            value={newTourAdultPrice}
                            onChange={(e) => setNewTourAdultPrice(parseFloat(e.target.value) || 0)}
                            className="w-full bg-white border p-2 rounded text-xs font-mono text-slate-800"
                            id="admin-new-tour-adult-price"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Precio Niño ($)</label>
                          <input
                            type="number"
                            min="0"
                            value={newTourKidPrice}
                            onChange={(e) => setNewTourKidPrice(parseFloat(e.target.value) || 0)}
                            className="w-full bg-white border p-2 rounded text-xs font-mono text-slate-800"
                            id="admin-new-tour-kid-price"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <input
                          type="text"
                          placeholder="Descripción breve..."
                          value={newTourDesc}
                          onChange={(e) => setNewTourDesc(e.target.value)}
                          className="w-full bg-white border p-2 rounded text-xs text-slate-800"
                          id="admin-new-tour-desc"
                        />
                      </div>
                      <div className="flex flex-col gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Duración del Tour</label>
                          <input
                            type="text"
                            placeholder="Ej. 4 Horas, Todo el día"
                            value={newTourDuration}
                            onChange={(e) => setNewTourDuration(e.target.value)}
                            className="w-full bg-white border p-2 rounded text-xs text-slate-800"
                            id="admin-new-tour-duration"
                          />
                        </div>

                        {/* Drag and Drop Uploader */}
                        <div className="flex flex-col gap-2 bg-white border border-slate-200 p-3 rounded-xl shadow-sm">
                          <div className="flex justify-between items-center">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Imágenes del Tour (Máx 4)</label>
                            <span className="text-[10px] font-extrabold text-sky-600 font-mono bg-sky-50 px-1.5 py-0.5 rounded border border-sky-100">{newTourImages.length} / 4</span>
                          </div>

                          <div 
                            onDragOver={(e) => { e.preventDefault(); }}
                            onDrop={async (e) => {
                              e.preventDefault();
                              const files = Array.from(e.dataTransfer.files) as File[];
                              await handleImageFiles(files);
                            }}
                            className="border border-dashed border-slate-200 hover:border-sky-400 bg-slate-50 hover:bg-slate-50/50 p-4 rounded-lg flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-all duration-200 group"
                            onClick={() => document.getElementById('tour-file-uploader')?.click()}
                          >
                            <Upload size={18} className="text-slate-400 group-hover:text-sky-500 group-hover:scale-115 transition-transform duration-200" />
                            <span className="text-xs font-semibold text-slate-600">Suelte hasta 4 imágenes aquí o haga clic</span>
                            <span className="text-[9px] text-slate-400 font-medium">Formatos soportados: JPG, PNG, WEBP (Compresión Automática)</span>
                            <input 
                              type="file" 
                              id="tour-file-uploader" 
                              multiple 
                              accept="image/*" 
                              className="hidden" 
                              onChange={async (e) => {
                                const files = e.target.files ? (Array.from(e.target.files) as File[]) : [];
                                await handleImageFiles(files);
                              }}
                            />
                          </div>

                          {/* Fallback Paste URL input */}
                          <div className="flex flex-col gap-1 mt-1">
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">O agregue una URL externa</span>
                            <div className="flex gap-1">
                              <input
                                type="text"
                                placeholder="Pegar URL de Imagen (Opcional)"
                                value={newTourImg}
                                onChange={(e) => setNewTourImg(e.target.value)}
                                className="flex-1 bg-slate-50 border p-1.5 rounded text-[11px] text-slate-800 focus:bg-white"
                                id="admin-new-tour-image"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (newTourImg.trim()) {
                                    if (newTourImages.length >= 4) {
                                      showToast('Solo se permiten hasta 4 imágenes por tour.', 'error');
                                      return;
                                    }
                                    setNewTourImages(prev => [...prev, newTourImg.trim()]);
                                    setNewTourImg('');
                                    showToast('Imagen por URL agregada al carrusel.', 'success');
                                  } else {
                                    showToast('Pegue una URL de imagen válida primero.', 'warning');
                                  }
                                }}
                                className="px-3 bg-slate-900 text-white rounded text-xs hover:bg-slate-850 font-bold transition-colors cursor-pointer"
                              >
                                Añadir
                              </button>
                            </div>
                          </div>

                          {/* Interactive preview of the carousel inside editing form */}
                          {newTourImages.length > 0 && (
                            <div className="flex flex-col gap-1.5 mt-2 pt-2 border-t border-slate-100">
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Vista Previa del Carrusel (Interactiva)</span>
                              <ImageCarousel images={newTourImages} className="h-28 rounded-lg border shadow-inner w-full" autoPlay={false} />
                            </div>
                          )}

                          {/* Grid of thumbnails with individual delete actions */}
                          {newTourImages.length > 0 && (
                            <div className="grid grid-cols-4 gap-1.5 mt-1 pt-1.5">
                              {newTourImages.map((img, index) => (
                                <div key={index} className="relative aspect-[4/3] rounded border border-slate-100 overflow-hidden bg-slate-100 group">
                                  <img src={img} className="w-full h-full object-cover" alt="" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNewTourImages(prev => prev.filter((_, i) => i !== index));
                                      showToast('Imagen eliminada de la lista.', 'info');
                                    }}
                                    className="absolute top-1 right-1 w-4 h-4 bg-slate-900/80 hover:bg-rose-600 text-white flex items-center justify-center rounded-full text-xs transition-colors shadow"
                                    title="Eliminar de la lista"
                                  >
                                    &times;
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 mt-1">
                        {editingTourId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTourId(null);
                              setNewTourName('');
                              setNewTourAdultPrice(35);
                              setNewTourKidPrice(15);
                              setNewTourDesc('');
                              setNewTourImg('');
                              setNewTourDuration('Todo el día');
                            }}
                            className="flex-1 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded transition-colors text-center cursor-pointer"
                          >
                            Cancelar
                          </button>
                        )}
                        <button
                          type="submit"
                          className={`py-2 px-4 font-bold text-xs rounded transition-colors flex items-center justify-center gap-1 cursor-pointer flex-1 ${
                            editingTourId 
                              ? 'bg-amber-600 hover:bg-amber-700 text-white' 
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                          id="btn-admin-add-tour"
                        >
                          {editingTourId ? (
                            <>Guardar Cambios</>
                          ) : (
                            <>
                              <Plus size={13} /> Crear Paquete
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {adminSubTab === 'bookings' && (
              <div className="bg-white border rounded-xl p-5 shadow-sm flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Buscador y Agenda de Reservas (Administrador)</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">Gestión operativa, logística de lanchas, y control de pagos.</p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-2.5 top-2.5 text-slate-400" size={15} />
                    <input 
                      type="text" 
                      placeholder="Buscar por código, nombre o cel..."
                      value={opSearchTerm}
                      onChange={(e) => setOpSearchTerm(e.target.value)}
                      className="w-full bg-slate-50 border pl-8 pr-3 py-1.5 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                      id="admin-search-bookings-input"
                    />
                  </div>
                </div>

                {/* Sub-tabs Agenda */}
                <div className="flex border-b border-slate-100 -mt-2">
                  <button
                    onClick={() => setAgendaSubTab('tabla')}
                    className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                      agendaSubTab === 'tabla'
                        ? 'border-emerald-600 text-emerald-600 font-extrabold'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>📅 Agenda de Reservas</span>
                  </button>
                  <button
                    onClick={() => setAgendaSubTab('comprobantes')}
                    className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                      agendaSubTab === 'comprobantes'
                        ? 'border-emerald-600 text-emerald-600 font-extrabold'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>📸 Comprobantes y Abonos por Fecha</span>
                    <span className="bg-emerald-100 text-emerald-800 text-[9.5px] px-1.5 py-0.2 rounded-full">
                      {allPayments.length}
                    </span>
                  </button>
                </div>

                {agendaSubTab === 'tabla' && (
                  <>
                    {/* Filtros de Estado */}
                <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-2">Filtrar por Estado:</span>
                  {[
                    { id: 'todas', label: 'Todas las Reservas', color: 'bg-slate-100 text-slate-800' },
                    { id: 'confirmadas', label: 'Confirmadas 🟢', color: 'bg-emerald-50 text-emerald-800' },
                    { id: 'rechazadas', label: 'Pagos Rechazados 🔴', color: 'bg-rose-50 text-rose-800' },
                    { id: 'pendientes_validacion', label: 'Pendiente Validación 🟡', color: 'bg-amber-50 text-amber-800' },
                    { id: 'pendientes_pago', label: 'Pendiente Pago ⚪', color: 'bg-slate-50 text-slate-600' },
                    { id: 'canceladas', label: 'Canceladas ✖️', color: 'bg-slate-100 text-slate-500' }
                  ].map(tab => {
                    const active = opStatusFilter === tab.id;
                    const count = tab.id === 'todas' ? bookings.length :
                                  tab.id === 'confirmadas' ? bookings.filter(b => b.estado === 'confirmada').length :
                                  tab.id === 'rechazadas' ? bookings.filter(b => !!b.mensajeRechazo).length :
                                  tab.id === 'pendientes_validacion' ? bookings.filter(b => b.estado === 'pendiente_validacion').length :
                                  tab.id === 'pendientes_pago' ? bookings.filter(b => b.estado === 'pendiente_pago' && !b.mensajeRechazo).length :
                                  bookings.filter(b => b.estado === 'cancelada').length;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setOpStatusFilter(tab.id as any)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all border cursor-pointer ${
                          active 
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm font-extrabold' 
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                        id={`admin-filter-status-${tab.id}`}
                      >
                        {tab.label} <span className={`ml-1 text-[10px] px-1.5 py-0.2 rounded-full ${active ? 'bg-emerald-700 text-emerald-100' : 'bg-slate-200/60 text-slate-500'}`}>{count}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 font-bold">
                        <th className="p-3">Código</th>
                        <th className="p-3">Cliente / Teléfono</th>
                        <th className="p-3">Tour / Fecha</th>
                        <th className="p-3 text-center">Pasajeros</th>
                        <th className="p-3 text-right">Total</th>
                        <th className="p-3 text-right">Abonado</th>
                        <th className="p-3 text-right">Pendiente</th>
                        <th className="p-3 text-center">Estado</th>
                        <th className="p-3 text-center">Logística</th>
                        <th className="p-3 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {(() => {
                        let lastDate = '';
                        return opFilteredBookings.map(b => {
                          const showHeader = b.fechaTour !== lastDate;
                          lastDate = b.fechaTour;
                          const tour = getTourForBooking(b);
                          const dateObj = new Date(b.fechaTour + 'T00:00:00');
                          const formattedDate = dateObj.toLocaleDateString('es-ES', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          });

                          return (
                            <React.Fragment key={b.id}>
                              {showHeader && (
                                <tr className="bg-emerald-50/40 font-bold border-y border-emerald-100/80">
                                  <td colSpan={10} className="p-2.5 pl-4 text-xs text-slate-700">
                                    <div className="flex items-center gap-2">
                                      <Calendar size={14} className="text-emerald-500" />
                                      <span className="capitalize">{formattedDate}</span>
                                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-mono font-normal">
                                        {opFilteredBookings.filter(x => x.fechaTour === b.fechaTour).length} {opFilteredBookings.filter(x => x.fechaTour === b.fechaTour).length === 1 ? 'reserva' : 'reservas'}
                                      </span>
                                    </div>
                                  </td>
                                </tr>
                              )}
                              <tr className="hover:bg-slate-50">
                                <td className="p-3 font-mono font-bold text-slate-900">{b.id}</td>
                                <td className="p-3">
                                  <span className="font-bold text-slate-800">{b.nombreCliente}</span>
                                  <div className="text-slate-400 mt-0.5">{b.telefonoCliente}</div>
                                </td>
                                <td className="p-3">
                                  <span className="font-bold text-slate-700">{tour?.nombre}</span>
                                  <div className="text-slate-400 mt-0.5">{b.fechaTour} ({b.horaSalida})</div>
                                </td>
                                <td className="p-3 text-center">
                                  <span className="font-bold text-slate-800">{b.cantidadAdultos + b.cantidadNinos}</span>
                                  <div className="text-[10px] text-slate-400">({b.cantidadAdultos}A / {b.cantidadNinos}N)</div>
                                </td>
                                <td className="p-3 text-right font-mono font-bold">${b.costoTotal.toFixed(2)}</td>
                                <td className="p-3 text-right font-mono text-emerald-700 font-bold">${b.abono.toFixed(2)}</td>
                                <td className="p-3 text-right">
                                  <div className="flex flex-col items-end">
                                    <span className="font-mono text-rose-600 font-bold">${b.saldoPendiente.toFixed(2)}</span>
                                    {b.estado !== 'cancelada' && b.saldoPendiente > 0 && (
                                      <button
                                        onClick={() => {
                                          setOperatorPaymentBooking(b);
                                          setOpPayAmount(b.saldoPendiente);
                                          setOpPayMethod('Efectivo');
                                          setOpPayNotes('');
                                          setOpPayFileUrl('');
                                          setOpPayFileName('');
                                          setOpPayFileType('');
                                        }}
                                        className="mt-1 px-1.5 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[9.5px] font-bold flex items-center gap-0.5 transition-all cursor-pointer shadow-sm hover:scale-105"
                                        title="Registrar Abono o Saldar Deuda"
                                        id={`btn-col-settle-${b.id}`}
                                      >
                                        <DollarSign size={10} />
                                        Registrar Pago
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="p-3 text-center">
                                  {b.mensajeRechazo ? (
                                    <div className="flex flex-col gap-0.5 items-center">
                                      <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 uppercase whitespace-nowrap">
                                        Pago Rechazado
                                      </span>
                                      <span className="text-[9px] text-rose-600 font-medium italic max-w-[130px] truncate block text-center" title={b.mensajeRechazo}>
                                        "{b.mensajeRechazo}"
                                      </span>
                                    </div>
                                  ) : (
                                    <span className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold uppercase ${
                                      b.estado === 'confirmada' ? 'bg-emerald-100 text-emerald-800' :
                                      b.estado === 'pendiente_validacion' ? 'bg-amber-100 text-amber-800' :
                                      b.estado === 'cancelada' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-800'
                                    }`}>{b.estado}</span>
                                  )}
                                </td>
                                <td className="p-3 text-center font-semibold text-slate-600">
                                  {b.lanchaId ? (
                                    <div className="flex flex-col items-center gap-0.5">
                                      <span className="bg-slate-100 text-[10px] px-1.5 py-0.5 rounded text-slate-700 font-bold">⛵ {boats.find(bt => bt.id === b.lanchaId)?.nombre}</span>
                                      <span className="text-[9px] text-slate-400">👤 {guides.find(g => g.id === b.guiaId)?.nombre}</span>
                                    </div>
                                  ) : (
                                    <span className="text-rose-500 font-bold text-[10px]">Sin lancha</span>
                                  )}
                                </td>
                                <td className="p-3 text-center flex items-center justify-center gap-0.5">
                                  {b.comprobanteUrl && (
                                    <button
                                      onClick={() => {
                                        setLightboxUrl(b.comprobanteUrl!);
                                        setLightboxTitle(b.comprobanteName || `Comprobante-${b.id}`);
                                      }}
                                      className="p-1.5 hover:bg-indigo-50 rounded-lg text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer"
                                      title="Ver Comprobante de Transferencia"
                                      id={`btn-admin-view-receipt-agenda-${b.id}`}
                                    >
                                      <Eye size={13} />
                                    </button>
                                  )}
                                  {b.estado === 'confirmada' && b.saldoPendiente > 0 && (
                                    <button
                                      onClick={() => handleSettlePendingBalance(b.id)}
                                      className="p-1.5 hover:bg-emerald-50 rounded-lg text-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer"
                                      title="Registrar Pago Completo (Liquidar)"
                                      id={`btn-admin-settle-agenda-${b.id}`}
                                    >
                                      <DollarSign size={13} />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => setInvoiceBooking(b)}
                                    className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 hover:text-slate-800 transition-colors"
                                    title="Ver Factura"
                                    id={`btn-admin-agenda-invoice-${b.id}`}
                                  >
                                    <FileText size={13} />
                                  </button>
                                  {b.estado !== 'cancelada' && (
                                    <button
                                      onClick={() => handleCancelBooking(b.id)}
                                      className="p-1.5 hover:bg-amber-50 rounded-lg text-amber-600 hover:text-amber-700 transition-colors"
                                      title="Cancelar Reserva"
                                      id={`btn-admin-agenda-cancel-${b.id}`}
                                    >
                                      <Ban size={13} />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleStartEditBooking(b)}
                                    className="p-1.5 hover:bg-amber-50 rounded-lg text-amber-600 hover:text-amber-700 transition-colors cursor-pointer"
                                    title="Editar Reserva"
                                    id={`btn-admin-agenda-edit-${b.id}`}
                                  >
                                    <Edit2 size={13} />
                                  </button>
                                  {persona === 'administrador' && (
                                    <button
                                      onClick={() => handleDeleteBooking(b.id)}
                                      className="p-1.5 hover:bg-rose-50 rounded-lg text-rose-600 hover:text-rose-700 transition-colors cursor-pointer"
                                      title="Eliminar Reserva"
                                      id={`btn-admin-agenda-delete-${b.id}`}
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            </React.Fragment>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {agendaSubTab === 'comprobantes' && (
              <div className="flex flex-col gap-4 mt-1 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200 shadow-inner">
                  <div>
                    <span className="text-xs font-black text-slate-700 uppercase tracking-wider block">Historial y Galería de Abonos</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Muestra todas las imágenes de transferencias y pagos en efectivo agrupados por fecha.</span>
                  </div>
                  <div className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full font-mono flex items-center gap-1.5 self-start sm:self-auto shadow-sm">
                    💰 Total Transacciones: {allPayments.length}
                  </div>
                </div>

                {allPayments.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-sm italic border border-dashed rounded-xl bg-white">
                    No se encontraron registros de abonos o imágenes de comprobantes.
                  </div>
                ) : (
                  <div className="flex flex-col gap-6">
                    {sortedPaymentDates.map(dateKey => {
                      const dateObj = new Date(dateKey + 'T00:00:00');
                      const formattedDate = dateObj.toLocaleDateString('es-ES', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      });

                      const dayPayments = paymentsGroupedByDate[dateKey];

                      return (
                        <div key={dateKey} className="border border-slate-200 rounded-xl p-4 bg-slate-50/40 flex flex-col gap-3 shadow-sm">
                          <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                            <span className="font-extrabold text-xs text-slate-700 capitalize flex items-center gap-1.5">
                              <Calendar size={13} className="text-emerald-600" />
                              {formattedDate}
                            </span>
                            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-mono">
                              {dayPayments.length} {dayPayments.length === 1 ? 'registro' : 'registros'}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                            {dayPayments.map((p, pIdx) => {
                              const isCash = p.metodo.toLowerCase() === 'efectivo';
                              return (
                                <div 
                                  key={`${p.bookingId}-${pIdx}`} 
                                  className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col gap-2.5"
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex flex-col">
                                      <button 
                                        type="button"
                                        title="Ver reserva en la tabla" 
                                        onClick={() => {
                                          setOpSearchTerm(p.bookingId);
                                          setAgendaSubTab('tabla');
                                        }}
                                        className="font-mono font-black text-slate-900 text-xs text-left hover:text-emerald-600 hover:underline cursor-pointer"
                                      >
                                        Reserva {p.bookingId}
                                      </button>
                                      <span className="text-[9px] text-slate-400 mt-0.5">Viaje: {p.fechaTour}</span>
                                    </div>
                                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${
                                      isCash ? 'bg-amber-100 text-amber-800 border-amber-200' :
                                      p.metodo === 'Yappy' ? 'bg-sky-100 text-sky-800 border-sky-200' :
                                      'bg-indigo-100 text-indigo-800 border-indigo-200'
                                    }`}>
                                      {p.metodo}
                                    </span>
                                  </div>

                                  <div className="text-xs text-slate-700">
                                    Cliente: <strong className="text-slate-900 font-bold">{p.clienteNombre}</strong>
                                  </div>

                                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 mt-auto">
                                    <div className="flex flex-col">
                                      <span className="text-[9px] text-slate-400">Monto del Abono</span>
                                      <span className="font-mono font-black text-emerald-600 text-xs">${p.monto.toFixed(2)}</span>
                                    </div>
                                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                      p.estadoPago === 'aprobado' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                      p.estadoPago === 'rechazado' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                                      'bg-amber-50 text-amber-700 border border-amber-100'
                                    }`}>
                                      {p.estadoPago === 'aprobado' ? 'Aprobado' :
                                       p.estadoPago === 'rechazado' ? 'Rechazado' : 'Pendiente'}
                                    </span>
                                  </div>

                                  {/* Image preview vs Cash card design */}
                                  {isCash ? (
                                    <div className="bg-amber-50/40 border border-amber-200/30 rounded-lg p-3 text-center flex flex-col items-center justify-center gap-1 mt-1">
                                      <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shadow-sm">
                                        <DollarSign size={15} />
                                      </div>
                                      <span className="text-[10px] font-black text-amber-800">Recibido en Efectivo</span>
                                      <p className="text-[9px] text-amber-700/80 leading-snug">
                                        Pago registrado el {new Date(p.fecha).toLocaleDateString()}.
                                      </p>
                                    </div>
                                  ) : p.comprobanteUrl ? (
                                    <div className="mt-1 relative border rounded overflow-hidden bg-slate-100 aspect-video flex items-center justify-center group shadow-sm">
                                      <img 
                                        src={p.comprobanteUrl} 
                                        alt={p.comprobanteName} 
                                        className="object-contain max-h-full max-w-full"
                                        referrerPolicy="no-referrer"
                                      />
                                      <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <button 
                                          type="button"
                                          onClick={() => {
                                            setLightboxUrl(p.comprobanteUrl!);
                                            setLightboxTitle(p.comprobanteName || `Comprobante-${p.bookingId}`);
                                          }}
                                          className="px-2 py-1 bg-white text-slate-900 font-bold text-[9px] rounded shadow-md flex items-center gap-1 hover:bg-slate-50 cursor-pointer"
                                        >
                                          <Eye size={10} />
                                          Ampliar Imagen
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="bg-slate-50 border border-dashed rounded-lg p-3 text-center text-[10px] text-slate-400 mt-1 italic">
                                      Sin imagen de transferencia adjunta.
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

            {adminSubTab === 'new_manual' && (
              <div className="bg-white border rounded-xl p-6 shadow-sm max-w-4xl mx-auto w-full">
                <div className="pb-4 border-b mb-4 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Registrar Nueva Reserva Manual (Administrador)</h4>
                    <p className="text-xs text-slate-400">Ingreso de llamada telefónica o WhatsApp. Se asocia a clientes registrados para evitar duplicidad.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Left panel - select customer */}
                  <div className="md:col-span-5 border-r md:pr-6">
                    <h5 className="font-bold text-xs text-slate-500 mb-3 uppercase tracking-wider">Asociar Cliente de la Base de Datos</h5>
                    
                    <div className="relative mb-3">
                      <Search className="absolute left-2 top-2.5 text-slate-400" size={14} />
                      <input 
                        type="text" 
                        placeholder="Buscar cliente existente..."
                        value={manualClientSearch}
                        onChange={(e) => setManualClientSearch(e.target.value)}
                        className="w-full bg-slate-50 border pl-7 pr-3 py-1.5 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                        id="admin-manual-search-client-input"
                      />
                    </div>

                    <div className="border rounded-lg max-h-48 overflow-y-auto divide-y text-xs">
                      {clients
                        .filter(c => c.nombre.toLowerCase().includes(manualClientSearch.toLowerCase()) || c.telefono.includes(manualClientSearch))
                        .map(c => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedExistingClient(c)}
                            className={`w-full text-left p-2 hover:bg-emerald-50 transition-colors flex flex-col ${
                              selectedExistingClient?.id === c.id ? 'bg-emerald-50 border-l-4 border-emerald-500' : ''
                            }`}
                            id={`btn-admin-select-existing-client-${c.id}`}
                          >
                            <span className="font-bold text-slate-800">{c.nombre}</span>
                            <span className="text-[10px] text-slate-500">{c.telefono} | {c.email || 'Sin correo'}</span>
                          </button>
                        ))
                      }
                    </div>

                    {selectedExistingClient ? (
                      <div className="mt-4 p-3 bg-emerald-50 border border-emerald-100 rounded-lg text-xs text-emerald-950">
                        <strong>Cliente Enlazado:</strong> {selectedExistingClient.nombre}<br/>
                        <strong>Teléfono:</strong> {selectedExistingClient.telefono}
                        <button 
                          onClick={() => setSelectedExistingClient(null)}
                          className="block text-rose-600 hover:underline mt-1 font-bold text-[10px]"
                        >
                          Desasociar cliente
                        </button>
                      </div>
                    ) : (
                      <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-900 leading-normal">
                        <strong>¿Cliente Nuevo?</strong> Si no encuentras al cliente en la lista, puedes darlo de alta primero en la pestaña <strong>Clientes</strong> o ingresar sus datos rápidos directamente a la derecha.
                      </div>
                    )}
                  </div>

                  {/* Right panel - Booking information form */}
                  <div className="md:col-span-7">
                    <form onSubmit={handleManualBookingSubmit} className="flex flex-col gap-4">
                      {!selectedExistingClient && (
                        <div className="p-3 bg-slate-50 border rounded-lg flex flex-col gap-2">
                          <span className="text-[10px] font-bold uppercase text-slate-400">Datos Rápidos de Cliente Nuevo</span>
                          <div className="grid grid-cols-2 gap-2">
                            <input 
                              type="text" 
                              placeholder="Nombre" 
                              value={clientName}
                              onChange={(e) => setClientName(e.target.value)}
                              className="bg-white border px-2 py-1.5 rounded text-xs text-slate-800"
                              id="admin-manual-new-name"
                              required={!selectedExistingClient}
                            />
                            <input 
                              type="text" 
                              placeholder="Teléfono" 
                              value={clientPhone}
                              onChange={(e) => setClientPhone(e.target.value)}
                              className="bg-white border px-2 py-1.5 rounded text-xs text-slate-800"
                              id="admin-manual-new-phone"
                              required={!selectedExistingClient}
                            />
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Seleccionar Tour / Excursión</label>
                          <select 
                            value={manualTourId} 
                            onChange={(e) => setManualTourId(e.target.value)}
                            className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800 font-medium"
                            id="admin-manual-tour"
                          >
                            {tours.map(t => (
                              <option key={t.id} value={t.id}>{t.nombre} (${t.precioAdulto} / ${t.precioNino})</option>
                            ))}
                            <option value="custom" className="font-bold text-emerald-700">★ PLAN PERSONALIZADO (Manual) ★</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Fecha Tour</label>
                          <input 
                            type="date" 
                            value={manualDate}
                            onChange={(e) => setManualDate(e.target.value)}
                            className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800"
                            id="admin-manual-date"
                          />
                        </div>
                      </div>

                      {manualTourId === 'custom' && (
                        <div className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-200/60 grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div className="sm:col-span-1">
                            <label className="block text-[10px] font-bold text-emerald-800 uppercase mb-1">Nombre del Tour</label>
                            <input 
                              type="text"
                              value={customTourName}
                              onChange={(e) => setCustomTourName(e.target.value)}
                              placeholder="Ej: Tour Privado VIP"
                              className="w-full bg-white border p-1.5 rounded text-xs"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-emerald-800 uppercase mb-1">Precio Adulto ($)</label>
                            <input 
                              type="number"
                              min="0"
                              value={customPrecioAdulto}
                              onChange={(e) => setCustomPrecioAdulto(parseFloat(e.target.value) || 0)}
                              className="w-full bg-white border p-1.5 rounded text-xs text-center"
                              required
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-emerald-800 uppercase mb-1">Precio Niño ($)</label>
                            <input 
                              type="number"
                              min="0"
                              value={customPrecioNino}
                              onChange={(e) => setCustomPrecioNino(parseFloat(e.target.value) || 0)}
                              className="w-full bg-white border p-1.5 rounded text-xs text-center"
                              required
                            />
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Hora Salida</label>
                          <select 
                            value={manualTime} 
                            onChange={(e) => setManualTime(e.target.value)}
                            className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800"
                            id="admin-manual-time"
                          >
                            <option value="07:30">07:30</option>
                            <option value="08:30">08:30</option>
                            <option value="09:00">09:00</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Adultos</label>
                          <input 
                            type="number"
                            min="1"
                            max="25"
                            value={manualAdults}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '') {
                                setManualAdults('');
                              } else {
                                const parsed = parseInt(val, 10);
                                if (!isNaN(parsed)) {
                                  setManualAdults(parsed);
                                }
                              }
                            }}
                            onBlur={() => {
                              const val = Number(manualAdults);
                              if (isNaN(val) || val < 1) {
                                setManualAdults(1);
                              } else if (val > 25) {
                                setManualAdults(25);
                              }
                            }}
                            className="w-full bg-slate-50 border p-2 rounded text-xs text-center text-slate-800"
                            id="admin-manual-adults"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Niños</label>
                          <input 
                            type="number"
                            min="0"
                            max="25"
                            value={manualKids}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '') {
                                setManualKids('');
                              } else {
                                const parsed = parseInt(val, 10);
                                if (!isNaN(parsed)) {
                                  setManualKids(parsed);
                                }
                              }
                            }}
                            onBlur={() => {
                              const val = Number(manualKids);
                              if (isNaN(val) || val < 0) {
                                setManualKids(0);
                              } else if (val > 25) {
                                setManualKids(25);
                              }
                            }}
                            className="w-full bg-slate-50 border p-2 rounded text-xs text-center text-slate-800"
                            id="admin-manual-kids"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Método de Pago</label>
                          <select 
                            value={manualPaymentMethod}
                            onChange={(e) => setManualPaymentMethod(e.target.value as any)}
                            className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800"
                            id="admin-manual-payment"
                          >
                            <option value="Efectivo">Efectivo en Muelle</option>
                            <option value="Yappy">Yappy</option>
                            <option value="ACH">ACH</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Observaciones</label>
                          <input 
                            type="text"
                            placeholder="Ej. Lleva hielera, comida..."
                            value={manualNotes}
                            onChange={(e) => setManualNotes(e.target.value)}
                            className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800"
                            id="admin-manual-notes"
                          />
                        </div>
                      </div>

                      {/* OPTIONAL RECEIPT UPLOAD (Only for ACH/Yappy) */}
                      {manualPaymentMethod !== 'Efectivo' && (
                        <div className="p-3 bg-slate-100 rounded-lg border border-slate-200 flex flex-col gap-2">
                          <label className="block text-[10px] font-black text-slate-700 uppercase flex items-center gap-1">
                            <Upload size={12} className="text-indigo-600" />
                            Comprobante de Pago (Opcional)
                          </label>
                          <span className="text-[9.5px] text-slate-500 leading-normal">
                            El cliente pagó por {manualPaymentMethod}. Puede subir una captura o archivo de pago de forma opcional en este momento:
                          </span>
                          <div className="flex items-center gap-3">
                            <input 
                              type="file" 
                              accept="image/*,application/pdf"
                              onChange={handleManualReceiptFileChange}
                              className="hidden" 
                              id="admin-manual-receipt-file-input"
                            />
                            <label 
                              htmlFor="admin-manual-receipt-file-input"
                              className="px-3 py-1.5 bg-white border border-slate-300 hover:border-slate-400 rounded text-xs font-bold text-slate-700 cursor-pointer flex items-center gap-1 transition-all"
                            >
                              <Upload size={12} />
                              Seleccionar Archivo
                            </label>
                            {manualReceiptName ? (
                              <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-100 px-2 py-1 rounded">
                                <FileText size={12} className="text-emerald-600" />
                                <span className="text-[10px] font-bold text-emerald-800 truncate max-w-[150px]">{manualReceiptName}</span>
                                <button 
                                  type="button" 
                                  onClick={() => {
                                    setManualReceiptName('');
                                    setManualReceiptUrl('');
                                    setManualReceiptType('');
                                  }}
                                  className="text-rose-500 hover:text-rose-700 text-xs font-bold ml-1"
                                >
                                  ×
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-400">Ningún archivo seleccionado (Pago pendiente de verificación)</span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* ASIGNACIÓN DE RECURSOS Y CONFIRMACIÓN INMEDIATA (Opcional - Grupo Compartido / Lancha Directa) */}
                      <div className="p-3 bg-slate-100 rounded-lg border border-slate-200 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black text-slate-700 uppercase flex items-center gap-1">
                            <Anchor size={12} className="text-sky-600" />
                            Logística y Asignación Directa (Opcional)
                          </span>
                          <label className="flex items-center gap-1 text-[10px] font-bold text-indigo-700 cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={manualImmediateConfirm} 
                              onChange={(e) => setManualImmediateConfirm(e.target.checked)}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            ¿Confirmar de inmediato?
                          </label>
                        </div>

                        {/* List other confirmed trips for this date & hour to facilitate group sharing */}
                        {(() => {
                          const otherConfirmed = bookings.filter(b => 
                            b.estado === 'confirmada' &&
                            b.fechaTour === manualDate &&
                            b.horaSalida === manualTime &&
                            b.lanchaId
                          );

                          if (otherConfirmed.length === 0) return null;

                          // Group by lanchaId
                          const groups: { [lId: string]: { name: string, guide: string, max: number, current: number, clients: string[] } } = {};
                          otherConfirmed.forEach(b => {
                            const lId = b.lanchaId!;
                            if (!groups[lId]) {
                              const bName = boats.find(boat => boat.id === lId)?.nombre || 'Lancha';
                              const gName = guides.find(gd => gd.id === b.guiaId)?.nombre || 'Guía';
                              const bMax = boats.find(boat => boat.id === lId)?.capacidadMax || 100;
                              groups[lId] = { name: bName, guide: gName, max: bMax, current: 0, clients: [] };
                            }
                            groups[lId].current += b.cantidadAdultos + b.cantidadNinos;
                            groups[lId].clients.push(b.nombreCliente);
                          });

                          return (
                            <div className="bg-indigo-50/50 p-2 rounded border border-indigo-100/80 flex flex-col gap-1.5">
                              <span className="text-[9.5px] font-bold text-indigo-950 block">👥 Unir a viaje compartido disponible para esta fecha/hora:</span>
                              {Object.entries(groups).map(([lId, g]) => {
                                const totalNewPax = manualAdults + manualKids;
                                const fits = g.current + totalNewPax <= g.max;
                                return (
                                  <div key={lId} className="bg-white border p-1.5 rounded flex items-center justify-between text-[10px]">
                                    <div>
                                      <span className="font-bold block text-slate-800">⛵ {g.name} <span className="font-normal text-slate-400">(Cap: {g.max})</span></span>
                                      <span className="text-slate-500 block text-[9px]">Capitán: {g.guide} | Ocupados: <span className={fits ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>{g.current}/{g.max}</span></span>
                                    </div>
                                    {fits ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setManualBoatId(lId);
                                          // Find matching guide
                                          const matchingBooking = otherConfirmed.find(b => b.lanchaId === lId);
                                          if (matchingBooking?.guiaId) {
                                            setManualGuideId(matchingBooking.guiaId);
                                          }
                                          showToast(`Copiado lancha y capitán de viaje compartido en ${g.name}.`, 'info');
                                        }}
                                        className="px-1.5 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded text-[8.5px] transition-colors"
                                      >
                                        Unirse
                                      </button>
                                    ) : (
                                      <span className="text-[8px] uppercase font-bold text-rose-500">Lleno</span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Asignar Lancha (Zarpe)</label>
                            <select 
                              value={manualBoatId}
                              onChange={(e) => setManualBoatId(e.target.value)}
                              className="w-full bg-white border p-1.5 rounded text-[11px]"
                            >
                              <option value="">-- SELECCIONAR --</option>
                              {boats.map(bt => (
                                <option key={bt.id} value={bt.id} disabled={bt.estado === 'mantenimiento'}>
                                  {bt.nombre} (Cap: {bt.capacidadMax}) {bt.estado === 'mantenimiento' ? '[MANTENIMIENTO]' : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Asignar Capitán / Guía</label>
                            <select 
                              value={manualGuideId}
                              onChange={(e) => setManualGuideId(e.target.value)}
                              className="w-full bg-white border p-1.5 rounded text-[11px]"
                            >
                              <option value="">-- SELECCIONAR --</option>
                              {guides.map(g => (
                                <option key={g.id} value={g.id}>{g.nombre}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {manualImmediateConfirm && (
                          <div className="p-2 bg-emerald-50 border border-emerald-100 rounded flex flex-col gap-1 text-[10px]">
                            <span className="font-bold text-emerald-800">💰 Registro de Abono Inmediato:</span>
                            <div className="flex items-center gap-2">
                              <span className="text-slate-500">Monto del abono recibido:</span>
                              <div className="relative">
                                <span className="absolute left-1.5 top-1 text-slate-400 font-bold">$</span>
                                <input 
                                  type="number"
                                  value={manualAbonoAmount || ''}
                                  onChange={(e) => setManualAbonoAmount(parseFloat(e.target.value) || 0)}
                                  placeholder={((manualAdults * (manualTourId === 'custom' ? customPrecioAdulto : (tours.find(t => t.id === manualTourId)?.precioAdulto || 0))) + (manualKids * (manualTourId === 'custom' ? customPrecioNino : (tours.find(t => t.id === manualTourId)?.precioNino || 0)))).toFixed(2)}
                                  className="pl-4 pr-1.5 py-0.5 border rounded bg-white font-mono font-bold text-xs text-slate-800 w-24"
                                />
                              </div>
                            </div>
                            <span className="text-[8.5px] text-emerald-700">Deje en blanco para registrar el pago completo (100%).</span>
                          </div>
                        )}
                      </div>

                      {/* Dynamic Price Summary Box */}
                      {(() => {
                        let priceA = 0;
                        let priceN = 0;
                        let tName = '';
                        if (manualTourId === 'custom') {
                          priceA = customPrecioAdulto;
                          priceN = customPrecioNino;
                          tName = customTourName || 'Tour Personalizado';
                        } else {
                          const tour = tours.find(t => t.id === manualTourId);
                          priceA = tour?.precioAdulto || 0;
                          priceN = tour?.precioNino || 0;
                          tName = tour?.nombre || '';
                        }
                        const totalCalculated = (manualAdults * priceA) + (manualKids * priceN);
                        return (
                          <div className="p-3 bg-slate-50 border rounded-lg flex items-center justify-between">
                            <div>
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">Resumen del Costo</span>
                              <span className="text-xs font-semibold text-slate-700">{tName}</span>
                              <span className="text-[10px] text-slate-500 block">
                                {manualAdults} {manualAdults === 1 ? 'Adulto' : 'Adultos'} x ${priceA} | {manualKids} {manualKids === 1 ? 'Niño' : 'Niños'} x ${priceN}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">Costo Total</span>
                              <span className="text-lg font-mono font-bold text-slate-900">${totalCalculated.toFixed(2)}</span>
                            </div>
                          </div>
                        );
                      })()}

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                        id="btn-admin-manual-submit"
                      >
                        <Plus size={14} />
                        Crear Reserva en la Base de Datos
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {adminSubTab === 'clients' && (
              <div className="bg-white border rounded-xl p-5 shadow-sm flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Left: Quick Form to register/edit client */}
                  <div className="md:col-span-5 border-r md:pr-6">
                    <h4 className="font-bold text-slate-900 text-sm mb-4">
                      {editingClientId ? 'Editar Ficha de Cliente Registrado (Administrador)' : 'Registrar Ficha de Cliente Nuevo'}
                    </h4>
                    <form onSubmit={handleCreateClientManual} className="flex flex-col gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Nombre Completo</label>
                        <input 
                          type="text" 
                          placeholder="Patricia Villalaz"
                          value={newCliName}
                          onChange={(e) => setNewCliName(e.target.value)}
                          className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800"
                          id="admin-new-client-name"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Celular de Contacto</label>
                        <input 
                          type="text" 
                          placeholder="+507 6891-1122"
                          value={newCliPhone}
                          onChange={(e) => setNewCliPhone(e.target.value)}
                          className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800"
                          id="admin-new-client-phone"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Correo Electrónico (Opcional)</label>
                        <input 
                          type="email" 
                          placeholder="patricia@gmail.com"
                          value={newCliEmail}
                          onChange={(e) => setNewCliEmail(e.target.value)}
                          className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800"
                          id="admin-new-client-email"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Notas Médicas o Logísticas Históricas</label>
                        <textarea 
                          placeholder="Ej. Silla de ruedas, alergias, prefiere lanchas techadas..."
                          value={newCliNotes}
                          onChange={(e) => setNewCliNotes(e.target.value)}
                          className="w-full bg-slate-50 border p-2 rounded text-xs h-16 text-slate-800"
                          id="admin-new-client-notes"
                        />
                      </div>

                      <div className="flex gap-2">
                        {editingClientId && (
                          <button 
                            type="button" 
                            onClick={() => {
                              setEditingClientId(null);
                              setNewCliName('');
                              setNewCliPhone('');
                              setNewCliEmail('');
                              setNewCliNotes('');
                              showToast('Edición cancelada.', 'info');
                            }}
                            className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors"
                          >
                            Cancelar
                          </button>
                        )}
                        <button 
                          type="submit" 
                          className="flex-[2] py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
                          id="btn-admin-create-client"
                        >
                          <UserPlus size={14} />
                          {editingClientId ? 'Actualizar Cliente' : 'Guardar Cliente'}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Right: Client List table */}
                  <div className="md:col-span-7">
                    <h4 className="font-bold text-slate-900 text-sm mb-4">Directorio de Clientes Centralizado</h4>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 font-bold">
                            <th className="p-2">Nombre</th>
                            <th className="p-2">Teléfono</th>
                            <th className="p-2">Correo</th>
                            <th className="p-2">Fecha Alta</th>
                            <th className="p-2">Notas</th>
                            <th className="p-2 text-right">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {clients.map(c => (
                            <tr key={c.id} className={`hover:bg-slate-50 transition-colors ${editingClientId === c.id ? 'bg-emerald-50/50' : ''}`}>
                              <td className="p-2 font-bold text-slate-800">{c.nombre}</td>
                              <td className="p-2 font-mono">{c.telefono}</td>
                              <td className="p-2 text-slate-500">{c.email || '-'}</td>
                              <td className="p-2 font-mono text-[10px] text-slate-400">{c.fechaRegistro}</td>
                              <td className="p-2 max-w-[120px] truncate text-slate-400" title={c.notas}>{c.notas || '-'}</td>
                              <td className="p-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingClientId(c.id);
                                    setNewCliName(c.nombre);
                                    setNewCliPhone(c.telefono);
                                    setNewCliEmail(c.email || '');
                                    setNewCliNotes(c.notas || '');
                                    showToast(`Ficha de ${c.nombre} cargada en formulario.`, 'info');
                                  }}
                                  className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-extrabold text-[10px] rounded transition-all"
                                >
                                  Editar
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* INVOICE MODAL (FACTURA DIGITAL DE RESERVA) */}
        {/* ========================================================================= */}
        {invoiceBooking && (() => {
          const tour = tours.find(t => t.id === invoiceBooking.tourId);
          const isConfirmed = invoiceBooking.estado === 'confirmada';
          
          const handleSendWhatsApp = () => {
            if (!isConfirmed) return;
            
            // Set loading delivery state
            setDeliveryStatus({
              show: true,
              channel: 'WhatsApp',
              recipient: invoiceBooking.telefonoCliente,
              bookingId: invoiceBooking.id,
              loading: true
            });
            
            // Simulate short network delay
            setTimeout(() => {
              setDeliveryStatus(prev => ({ ...prev, loading: false }));
              
              const messageText = `¡Hola ${invoiceBooking.nombreCliente}! Le saludamos de Travel Boca Chica ⛵. Confirmamos los detalles de pago de su reserva con código *${invoiceBooking.id}* para el tour *${tour?.nombre || 'recorrido'}* el día *${invoiceBooking.fechaTour}*:\n\n📊 Resumen de Pago:\n- Costo Total: $${invoiceBooking.costoTotal.toFixed(2)} USD\n- Abono Recibido: $${invoiceBooking.abono.toFixed(2)} USD\n- Saldo Pendiente: $${invoiceBooking.saldoPendiente.toFixed(2)} USD (a pagar el día del tour en muelle).\n\n${invoiceBooking.mensajeConfirmacion ? `💬 Mensaje Adicional: "${invoiceBooking.mensajeConfirmacion}"\n\n` : ''}Puede descargar su factura digital en PDF o dar seguimiento a sus pagos ingresando su código en nuestro portal web.\n\n¡Gracias por confiar en nosotros!`;
              
              // Open real whatsapp api
              const cleanPhone = invoiceBooking.telefonoCliente.replace(/\D/g, '');
              const waUrl = `https://api.whatsapp.com/send?phone=${encodeURIComponent(cleanPhone)}&text=${encodeURIComponent(messageText)}`;
              window.open(waUrl, '_blank');
            }, 1200);
          };

          const handleSendEmail = () => {
            if (!isConfirmed) return;
            
            const emailRecipient = invoiceBooking.emailCliente || 'correo_cliente@ejemplo.com';
            
            setDeliveryStatus({
              show: true,
              channel: 'Correo',
              recipient: emailRecipient,
              bookingId: invoiceBooking.id,
              loading: true
            });
            
            setTimeout(() => {
              setDeliveryStatus(prev => ({ ...prev, loading: false }));
              
              // Compose and open mailto
              const subject = `Confirmación de Reserva y Pago FAC-${invoiceBooking.id} - Travel Boca Chica`;
              const body = `Estimado(a) ${invoiceBooking.nombreCliente},\n\nConfirmamos los detalles correspondientes a su reserva para el tour "${tour?.nombre || 'recorrido'}".\n\nDetalles de la Reserva:\n- Código: ${invoiceBooking.id}\n- Fecha: ${invoiceBooking.fechaTour}\n- Costo Total: $${invoiceBooking.costoTotal.toFixed(2)} USD\n- Abono recibido: $${invoiceBooking.abono.toFixed(2)} USD\n- Saldo pendiente a pagar el día del tour: $${invoiceBooking.saldoPendiente.toFixed(2)} USD\n\n${invoiceBooking.mensajeConfirmacion ? `Mensaje del Administrador: "${invoiceBooking.mensajeConfirmacion}"\n\n` : ''}Puede ver y descargar su comprobante completo en formato PDF ingresando con su código en nuestro portal web.\n\n¡Le esperamos para disfrutar de una excelente experiencia!\n\nAtentamente,\nTravel Boca Chica, S.A.`;
              
              const mailtoUrl = `mailto:${encodeURIComponent(emailRecipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
              window.open(mailtoUrl, '_blank');
            }, 1200);
          };

          return (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in" id="invoice-modal-overlay">
              <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden flex flex-col my-8">
                {/* Modal Header */}
                <div className="bg-slate-900 text-white p-4 flex justify-between items-center">
                  <div className="flex items-center gap-1.5">
                    <FileText className="text-amber-400" size={18} />
                    <span className="font-bold text-xs uppercase tracking-wider">Factura de Reserva Digital</span>
                  </div>
                  <button 
                    onClick={() => setInvoiceBooking(null)}
                    className="p-1 hover:bg-white/10 rounded-full text-slate-300 transition-colors cursor-pointer"
                    id="btn-close-invoice"
                  >
                    <Plus size={18} className="rotate-45" />
                  </button>
                </div>

                {/* Printable Invoice Container */}
                <div className="p-6 flex-1 overflow-y-auto flex flex-col gap-6" id="printable-invoice-content">
                  {/* Company Info Header */}
                  <div className="flex justify-between items-start border-b pb-4">
                    <div>
                      <h4 className="font-black text-slate-900 text-base tracking-tight">TRAVEL BOCA CHICA, S.A.</h4>
                      <p className="text-[10px] text-slate-500 uppercase leading-relaxed font-semibold mt-0.5">
                        Servicios Turísticos de Alta Calidad<br/>
                        R.U.C. 155622-4-232145 DV 44<br/>
                        Boca Chica, Chiriquí, República de Panamá<br/>
                        Soporte: +507 6677-8899
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold bg-slate-100 text-slate-700 uppercase tracking-widest border border-slate-200">PRO-FORMA INVOICE</span>
                      <h5 className="font-mono font-black text-slate-900 text-sm mt-1.5">FAC-{invoiceBooking.id}</h5>
                      <p className="text-[9px] text-slate-400 mt-0.5">Emisión: {invoiceBooking.fechaCreacion.split('T')[0]}</p>
                    </div>
                  </div>

                  {/* Client Info Block */}
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Facturado A:</span>
                      <strong className="text-slate-800 font-bold block mt-0.5 text-[13px]">{invoiceBooking.nombreCliente}</strong>
                      <span className="text-[11px] text-slate-500 block mt-0.5">📞 {invoiceBooking.telefonoCliente}</span>
                    </div>
                    <div className="text-right flex flex-col justify-between">
                      <div>
                        <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Correo Electrónico:</span>
                        <input
                          type="email"
                          placeholder="Ingresar correo electrónico"
                          value={invoiceBooking.emailCliente || ''}
                          onChange={(e) => {
                            const newMail = e.target.value;
                            setBookings(prev => prev.map(b => b.id === invoiceBooking.id ? { ...b, emailCliente: newMail || undefined } : b));
                            setInvoiceBooking(prev => prev ? { ...prev, emailCliente: newMail || undefined } : null);
                          }}
                          className="text-[11px] text-slate-800 bg-white border border-slate-200 rounded px-2 py-1 w-full font-medium mt-1 outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-right sm:text-left"
                        />
                      </div>
                      <div className="mt-2">
                        <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">Método de Pago:</span>
                        <span className="font-bold text-emerald-800 text-[10px] uppercase bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded inline-block mt-0.5">{invoiceBooking.metodoPago}</span>
                      </div>
                    </div>
                  </div>

                  {/* Invoice Detail Table */}
                  <div>
                    <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Detalle de Servicios Contratados</span>
                    <div className="border rounded-lg overflow-hidden text-xs">
                      <table className="w-full">
                        <thead className="bg-slate-100 border-b text-slate-700 font-bold">
                          <tr>
                            <th className="p-2 text-left">Concepto</th>
                            <th className="p-2 text-center">Cant.</th>
                            <th className="p-2 text-right">Precio Unit.</th>
                            <th className="p-2 text-right">Importe</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y text-slate-600">
                          <tr>
                            <td className="p-2">
                              <span className="font-bold text-slate-800 block">{tour?.nombre || 'Tour en Boca Chica'}</span>
                              <span className="text-[10px] text-slate-400 block mt-0.5">📅 Fecha: {invoiceBooking.fechaTour} | ⏰ Hora: {invoiceBooking.horaSalida}</span>
                            </td>
                            <td className="p-2 text-center">-</td>
                            <td className="p-2 text-right">-</td>
                            <td className="p-2 text-right font-medium">-</td>
                          </tr>
                          {invoiceBooking.cantidadAdultos > 0 && (
                            <tr>
                              <td className="p-2 pl-4 text-slate-500 font-medium">↳ Pasajes de Adulto</td>
                              <td className="p-2 text-center font-semibold">{invoiceBooking.cantidadAdultos}</td>
                              <td className="p-2 text-right font-mono">${(tour?.precioAdulto || 35).toFixed(2)}</td>
                              <td className="p-2 text-right font-mono font-bold text-slate-700">${(invoiceBooking.cantidadAdultos * (tour?.precioAdulto || 35)).toFixed(2)}</td>
                            </tr>
                          )}
                          {invoiceBooking.cantidadNinos > 0 && (
                            <tr>
                              <td className="p-2 pl-4 text-slate-500 font-medium">↳ Pasajes de Niño</td>
                              <td className="p-2 text-center font-semibold">{invoiceBooking.cantidadNinos}</td>
                              <td className="p-2 text-right font-mono">${(tour?.precioNino || 15).toFixed(2)}</td>
                              <td className="p-2 text-right font-mono font-bold text-slate-700">${(invoiceBooking.cantidadNinos * (tour?.precioNino || 15)).toFixed(2)}</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Financial Summary & Status Seal */}
                  <div className="relative border-t pt-4 grid grid-cols-2 gap-4">
                    {/* Seal Watermark based on confirmation */}
                    <div className="absolute top-1/2 left-1/4 -translate-y-1/2 -translate-x-1/2 rotate-12 opacity-15 pointer-events-none select-none">
                      {isConfirmed ? (
                        <div className="border-4 border-emerald-600 text-emerald-600 rounded-lg p-2 font-black text-center text-sm tracking-widest uppercase">
                          VALIDADO<br/>CONFIRMADO
                        </div>
                      ) : (
                        <div className="border-4 border-amber-500 text-amber-500 rounded-lg p-2 font-black text-center text-xs tracking-widest uppercase">
                          PENDIENTE<br/>DE ABONO
                        </div>
                      )}
                    </div>

                    {/* Logistics assignments */}
                    <div className="text-[10px] text-slate-500 leading-normal">
                      <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Asignación Logística Autorizada:</span>
                      {isConfirmed && invoiceBooking.lanchaId ? (
                        <div className="bg-slate-50 p-2 rounded border border-slate-200 flex flex-col gap-1 font-semibold text-slate-700">
                          <div>⛵ Lancha: <span className="text-slate-900 font-bold">{boats.find(b => b.id === invoiceBooking.lanchaId)?.nombre}</span></div>
                          <div>👤 Capitán / Guía: <span className="text-slate-900 font-bold">{guides.find(g => g.id === invoiceBooking.guiaId)?.nombre}</span></div>
                        </div>
                      ) : (
                        <div className="italic text-slate-400 mt-1 bg-amber-50/50 p-2 rounded border border-dashed border-amber-100 text-slate-500">
                          Pendiente de asignación oficial de lancha y capitán tras confirmarse abono.
                        </div>
                      )}
                    </div>

                    {/* Financial Summary */}
                    <div className="flex flex-col gap-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400 font-medium">Subtotal Neto:</span>
                        <span className="font-mono text-slate-600">${invoiceBooking.costoTotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between border-b pb-1.5">
                        <span className="text-slate-400 font-medium">Impuestos (7% ITBMS):</span>
                        <span className="font-mono text-slate-500">Incluido / Exento</span>
                      </div>
                      <div className="flex justify-between">
                        <strong className="text-slate-800 font-bold">COSTO TOTAL:</strong>
                        <strong className="font-mono text-slate-900 font-bold">${invoiceBooking.costoTotal.toFixed(2)}</strong>
                      </div>
                      <div className="flex justify-between text-emerald-700">
                        <strong className="font-bold">Monto Abonado:</strong>
                        <strong className="font-mono font-black">${invoiceBooking.abono.toFixed(2)}</strong>
                      </div>
                      <div className="flex justify-between text-rose-600 bg-rose-50 p-1.5 rounded border border-rose-100 font-bold text-[11px] mt-1">
                        <span>SALDO DEUDOR:</span>
                        <span className="font-mono">${invoiceBooking.saldoPendiente.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Confirmation Message Display (if present) */}
                  {invoiceBooking.mensajeConfirmacion && (
                    <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl text-xs flex gap-1.5 items-start">
                      <Sparkles size={16} className="text-emerald-600 shrink-0 mt-0.5 animate-pulse" />
                      <div>
                        <span className="font-bold text-emerald-800 block">Mensaje de Validación de Administración:</span>
                        <p className="text-emerald-700 italic mt-0.5 leading-normal">"{invoiceBooking.mensajeConfirmacion}"</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Delivery & Action Buttons (Footer) */}
                <div className="bg-slate-50 p-4 border-t flex flex-col gap-3">
                  {/* Delivery permissions condition check */}
                  {isConfirmed ? (
                    <div>
                      <span className="block text-[9.5px] font-black text-slate-400 uppercase tracking-widest mb-1.5 text-center">ENVIAR COMPROBANTE AL CLIENTE</span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={handleSendWhatsApp}
                          className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                          id="btn-invoice-send-whatsapp"
                        >
                          <Phone size={13} />
                          <span>Enviar a WhatsApp</span>
                        </button>
                        <button
                          onClick={handleSendEmail}
                          className="py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                          id="btn-invoice-send-email"
                        >
                          <Inbox size={13} />
                          <span>Enviar por Correo</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-100 rounded-xl text-slate-500 text-[10.5px] leading-relaxed flex gap-1.5 border border-slate-200">
                      <AlertCircle size={15} className="text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-slate-600 block">Opciones de Envío Desactivadas</span>
                        El envío de facturas y confirmaciones vía WhatsApp o Correo está <strong className="text-slate-700">bloqueado</strong> hasta que la administración verifique y valide formalmente el comprobante de pago.
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={() => generateInvoicePDF(invoiceBooking, true)}
                      className="flex-1 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      id="btn-invoice-print"
                    >
                      <FileText size={13} />
                      <span>Imprimir / PDF</span>
                    </button>
                    <button
                      onClick={() => setInvoiceBooking(null)}
                      className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                      id="btn-invoice-close-bottom"
                    >
                      Cerrar Factura
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* RESTABLECER CONTRASEÑA MODAL (RECOVERY FLOW) */}
        {/* ========================================================================= */}
        {showResetPasswordModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 overflow-y-auto animate-fade-in" id="reset-password-modal-overlay">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden flex flex-col my-8 animate-scale-in text-xs">
              {/* Modal Header */}
              <div className="bg-slate-950 text-white p-4 flex justify-between items-center">
                <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px]">
                  <Unlock className="text-amber-400" size={16} />
                  <span>Restablecer Contraseña</span>
                </div>
                <button 
                  onClick={async () => {
                    if (isSupabaseConfigured && supabase) {
                      await supabase.auth.signOut();
                    }
                    setShowResetPasswordModal(false);
                  }}
                  className="p-1 hover:bg-white/10 rounded-full text-slate-300 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={async (e) => {
                e.preventDefault();
                setLoginError('');

                if (resetPasswordValue !== resetPasswordConfirmValue) {
                  setLoginError('Las contraseñas no coinciden.');
                  return;
                }

                if (resetPasswordValue.length < 6) {
                  setLoginError('La contraseña debe tener al menos 6 caracteres.');
                  return;
                }

                if (isSupabaseConfigured && supabase) {
                  setResetPasswordLoading(true);
                  try {
                    const { error } = await supabase.auth.updateUser({
                      password: resetPasswordValue
                    });

                    if (error) {
                      setLoginError(error.message);
                    } else {
                      // Sign out to enforce logging in with the brand new password
                      await supabase.auth.signOut();
                      setShowResetPasswordModal(false);
                      setResetPasswordValue('');
                      setResetPasswordConfirmValue('');
                      showToast('Contraseña restablecida con éxito. Inicia sesión con tus nuevas credenciales.', 'success');
                      setShowLoginPortal(true);
                      setShowForgotPassword(false);
                    }
                  } catch (err: any) {
                    console.error('Error updating password:', err);
                    setLoginError('Ocurrió un error inesperado al actualizar la contraseña.');
                  } finally {
                    setResetPasswordLoading(false);
                  }
                } else {
                  setLoginError('Supabase no está configurado.');
                }
              }} className="p-6 flex flex-col gap-4">
                <p className="text-slate-600 leading-relaxed">
                  Estás a un paso de recuperar el acceso. Ingresa tu nueva contraseña a continuación.
                </p>

                {loginError && (
                  <div className="p-3 bg-rose-50 text-rose-800 border border-rose-100 rounded-lg text-xs flex gap-1.5 items-start">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span className="font-medium">{loginError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nueva Contraseña</label>
                  <input 
                    type="password" 
                    placeholder="Mínimo 6 caracteres"
                    value={resetPasswordValue}
                    onChange={(e) => setResetPasswordValue(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Confirmar Nueva Contraseña</label>
                  <input 
                    type="password" 
                    placeholder="Repite la contraseña"
                    value={resetPasswordConfirmValue}
                    onChange={(e) => setResetPasswordConfirmValue(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg text-sm text-slate-800"
                    required
                  />
                </div>

                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (isSupabaseConfigured && supabase) {
                        await supabase.auth.signOut();
                      }
                      setShowResetPasswordModal(false);
                    }}
                    className="flex-1 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-lg transition-colors cursor-pointer text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={resetPasswordLoading}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow cursor-pointer text-xs"
                  >
                    <Check size={14} />
                    {resetPasswordLoading ? 'Guardando...' : 'Establecer Contraseña'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* REGISTRAR ABONO / PAGO MANUAL MODAL */}
        {/* ========================================================================= */}
        {operatorPaymentBooking && (() => {
          const displayPagos: Pago[] = [...(operatorPaymentBooking.pagos || [])];
          if (displayPagos.length === 0 && operatorPaymentBooking.comprobanteUrl) {
            displayPagos.push({
              id: 'legacy-pago-1',
              fecha: operatorPaymentBooking.fechaCreacion,
              monto: operatorPaymentBooking.abono,
              metodo: operatorPaymentBooking.metodoPago,
              comprobanteUrl: operatorPaymentBooking.comprobanteUrl,
              comprobanteName: operatorPaymentBooking.comprobanteName,
              comprobanteType: operatorPaymentBooking.comprobanteType,
              estado: 'aprobado'
            });
          }

          return (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in" id="operator-payment-modal-overlay">
              <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden flex flex-col my-8 animate-scale-in">
                {/* Modal Header */}
                <div className="bg-slate-900 text-white p-4 flex justify-between items-center">
                  <div className="flex items-center gap-1.5">
                    <DollarSign className="text-emerald-400" size={18} />
                    <span className="font-bold text-xs uppercase tracking-wider">Registrar Abono / Cobro Manual</span>
                  </div>
                  <button 
                    onClick={() => setOperatorPaymentBooking(null)}
                    className="p-1 hover:bg-white/10 rounded-full text-slate-300 transition-colors cursor-pointer"
                  >
                    <Plus size={18} className="rotate-45" />
                  </button>
                </div>

                {/* Body */}
                <div className="p-6 flex-1 overflow-y-auto flex flex-col gap-5 text-xs">
                  {/* Summary card */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-3 gap-3 text-center">
                    <div>
                      <span className="text-slate-400 font-semibold uppercase text-[9px] block">Costo Total</span>
                      <strong className="text-slate-900 text-sm font-mono">${operatorPaymentBooking.costoTotal.toFixed(2)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold uppercase text-[9px] block">Abonado</span>
                      <strong className="text-emerald-600 text-sm font-mono">${operatorPaymentBooking.abono.toFixed(2)}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold uppercase text-[9px] block">Saldo Restante</span>
                      <strong className="text-rose-600 text-sm font-mono">${operatorPaymentBooking.saldoPendiente.toFixed(2)}</strong>
                    </div>
                  </div>

                  <div className="text-slate-700">
                    Reserva para <strong className="font-bold text-slate-900">{operatorPaymentBooking.nombreCliente}</strong> (Tel: {operatorPaymentBooking.telefonoCliente}) para el día {operatorPaymentBooking.fechaTour}.
                  </div>

                  {/* Payment History inside Operator view */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Historial de Pagos</span>
                    {displayPagos.length === 0 ? (
                      <p className="text-slate-400 italic text-center py-2">No hay pagos previos registrados.</p>
                    ) : (
                      <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto pr-1">
                        {displayPagos.map((p, index) => (
                          <div key={p.id || index} className="p-2 bg-slate-50 border border-slate-150 rounded-lg flex justify-between items-center text-[11px]">
                            <div>
                              <span className="font-bold">Pago #{index + 1}: </span>
                              <span className="font-mono text-emerald-600 font-bold">${p.monto.toFixed(2)}</span>
                              <span className="text-slate-400"> vía {p.metodo}</span>
                              <span className="text-slate-400 block text-[9.5px]">Fecha: {new Date(p.fecha).toLocaleDateString()}</span>
                              {p.comentarios && <span className="text-slate-500 italic block text-[9.5px]">"{p.comentarios}"</span>}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase ${
                                p.estado === 'aprobado' ? 'bg-emerald-100 text-emerald-800' :
                                p.estado === 'rechazado' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                {p.estado}
                              </span>
                              {p.comprobanteUrl && (
                                <button
                                  onClick={() => {
                                    setLightboxUrl(p.comprobanteUrl || '');
                                    setLightboxTitle(`Pago #${index + 1} - ${p.metodo}`);
                                  }}
                                  className="p-1 hover:bg-slate-200 rounded text-slate-600 transition-colors"
                                  title="Ver comprobante"
                                >
                                  <Eye size={12} />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Form */}
                  <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ingresar Nuevo Pago</span>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-500 font-semibold mb-1">Monto del Pago (USD)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          max={operatorPaymentBooking.saldoPendiente}
                          value={opPayAmount || ''}
                          onChange={(e) => setOpPayAmount(Math.min(operatorPaymentBooking.saldoPendiente, parseFloat(e.target.value) || 0))}
                          className="w-full bg-white border border-slate-200 p-2 rounded-lg font-mono text-slate-800 text-xs focus:ring-1 focus:ring-slate-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-500 font-semibold mb-1">Método de Pago</label>
                        <select
                          value={opPayMethod}
                          onChange={(e) => setOpPayMethod(e.target.value as any)}
                          className="w-full bg-white border border-slate-200 p-2 rounded-lg text-slate-800 text-xs focus:outline-none"
                        >
                          <option value="Efectivo">Efectivo</option>
                          <option value="Yappy">Yappy</option>
                          <option value="ACH">Transferencia ACH</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Adjuntar Comprobante (Opcional)</label>
                      <div className="border-2 border-dashed border-slate-200 rounded-lg p-2 text-center relative hover:bg-slate-50 transition-all">
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setOpPayFileName(file.name);
                                setOpPayFileUrl(reader.result as string);
                                setOpPayFileType(file.type);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div className="text-[10px] text-slate-500 flex items-center justify-center gap-1">
                          <Upload size={14} />
                          {opPayFileName ? (
                            <span className="font-bold text-slate-800 truncate max-w-xs">{opPayFileName}</span>
                          ) : (
                            <span>Subir imagen o archivo de pago</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Notas / Referencia de Pago</label>
                      <textarea
                        value={opPayNotes}
                        onChange={(e) => setOpPayNotes(e.target.value)}
                        placeholder="Ej. Recibido por efectivo en muelle..."
                        className="w-full bg-white border border-slate-200 p-2 rounded-lg text-slate-800 h-14 resize-none focus:outline-none text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Footer buttons */}
                <div className="bg-slate-50 border-t p-4 flex gap-2">
                  <button
                    onClick={() => setOperatorPaymentBooking(null)}
                    className="flex-1 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Cerrar
                  </button>
                  <button
                    onClick={() => handleRecordOperatorPayment(
                      operatorPaymentBooking.id,
                      opPayAmount,
                      opPayMethod,
                      opPayFileUrl,
                      opPayFileName,
                      opPayFileType,
                      opPayNotes
                    )}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Registrar Pago
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ========================================================================= */}
        {/* DELIVERY PROGRESS/STATUS ALERT COMPONENT */}
        {/* ========================================================================= */}
        {deliveryStatus.show && (
          <div className="fixed bottom-4 right-4 bg-slate-900 text-white border border-slate-800 rounded-xl p-4 shadow-2xl z-[60] max-w-sm w-full animate-slide-up flex gap-3 items-start">
            {deliveryStatus.loading ? (
              <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin shrink-0 mt-0.5"></div>
            ) : (
              <CheckCircle2 size={20} className="text-emerald-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <h6 className="font-bold text-xs text-slate-200">
                {deliveryStatus.loading 
                  ? `Preparando envío por ${deliveryStatus.channel}...` 
                  : `¡Factura enviada con éxito!`}
              </h6>
              <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">
                {deliveryStatus.loading 
                  ? `Se está empaquetando el recibo FAC-${deliveryStatus.bookingId} para enviarse a: ${deliveryStatus.recipient}.`
                  : `El comprobante formal FAC-${deliveryStatus.bookingId} ha sido despachado por el canal de ${deliveryStatus.channel} al destinatario: ${deliveryStatus.recipient}.`}
              </p>
              {!deliveryStatus.loading && (
                <button
                  onClick={() => setDeliveryStatus(prev => ({ ...prev, show: false }))}
                  className="mt-2 text-[9px] font-bold text-amber-400 hover:underline cursor-pointer"
                >
                  Entendido / Cerrar Notificación
                </button>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* CUSTOM CONFIRMATION DIALOG (IFRAME-PROOF) */}
        {/* ========================================================================= */}
        {confirmDialog.show && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in animate-duration-150" id="custom-confirm-overlay">
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-sm w-full overflow-hidden p-5 flex flex-col gap-4 animate-scale-in">
              <div className="flex gap-3 items-start">
                <div className="w-10 h-10 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <AlertCircle className="text-amber-600" size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{confirmDialog.title}</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-normal">{confirmDialog.message}</p>
                </div>
              </div>
              <div className="flex gap-2 justify-end mt-2">
                <button
                  onClick={() => confirmDialog.onCancel ? confirmDialog.onCancel() : setConfirmDialog(prev => ({ ...prev, show: false }))}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  id="btn-confirm-cancel"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmDialog.onConfirm}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  id="btn-confirm-accept"
                >
                  Aceptar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* CUSTOM TOAST NOTIFICATION (IFRAME-PROOF) */}
        {/* ========================================================================= */}
        {toast.show && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[110] max-w-md w-full px-4 animate-slide-down" id="custom-toast-container">
            <div className={`p-4 rounded-xl shadow-2xl border flex gap-3 items-start ${
              toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
              toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' :
              toast.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-800' :
              'bg-blue-50 border-blue-200 text-blue-800'
            }`}>
              {toast.type === 'success' && <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={18} />}
              {toast.type === 'error' && <AlertCircle className="text-rose-600 shrink-0 mt-0.5" size={18} />}
              {toast.type === 'warning' && <AlertCircle className="text-amber-600 shrink-0 mt-0.5" size={18} />}
              {toast.type === 'info' && <AlertCircle className="text-blue-600 shrink-0 mt-0.5" size={18} />}
              <div className="flex-1">
                <p className="text-xs font-bold leading-normal">{toast.message}</p>
              </div>
              <button 
                onClick={() => setToast(prev => ({ ...prev, show: false }))}
                className="text-slate-400 hover:text-slate-600 font-bold text-xs cursor-pointer px-1"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL FOR EDITING EXISTING BOOKING */}
        {/* ========================================================================= */}
        {editingBooking && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[115] flex items-center justify-center p-4 overflow-y-auto" id="edit-booking-modal-overlay">
            <div className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-scale-in">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-900 text-white">
                <div className="flex items-center gap-2">
                  <Compass className="text-amber-400" size={18} />
                  <span className="font-bold text-sm">Editar Reserva Registrada: {editingBooking.id}</span>
                </div>
                <button
                  onClick={() => setEditingBooking(null)}
                  className="p-2 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer"
                  type="button"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveEditBooking} className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Client Info */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Nombre del Turista / Cliente</label>
                    <input
                      type="text"
                      value={editNombreCliente}
                      onChange={(e) => setEditNombreCliente(e.target.value)}
                      className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800 font-bold"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Teléfono (WhatsApp)</label>
                    <input
                      type="text"
                      value={editTelefonoCliente}
                      onChange={(e) => setEditTelefonoCliente(e.target.value)}
                      className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800 font-mono"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Correo Electrónico (Opcional)</label>
                    <input
                      type="email"
                      value={editEmailCliente}
                      onChange={(e) => setEditEmailCliente(e.target.value)}
                      className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800"
                    />
                  </div>

                  {/* Date & Tour */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Paquete / Destino Turístico</label>
                    <select
                      value={editTourId}
                      onChange={(e) => setEditTourId(e.target.value)}
                      className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800 font-bold"
                      required
                    >
                      {tours.map(t => (
                        <option key={t.id} value={t.id}>🏖️ {t.titulo} (${t.precioAdulto}/ad, ${t.precioNino}/niño)</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Fecha Programada</label>
                    <input
                      type="date"
                      value={editFechaTour}
                      onChange={(e) => setEditFechaTour(e.target.value)}
                      className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800 font-bold font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Hora de Salida</label>
                    <select
                      value={editHoraSalida}
                      onChange={(e) => setEditHoraSalida(e.target.value)}
                      className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800 font-bold"
                      required
                    >
                      <option value="07:00">07:00 AM</option>
                      <option value="07:30">07:30 AM</option>
                      <option value="08:00">08:00 AM (Recomendado)</option>
                      <option value="08:30">08:30 AM</option>
                      <option value="09:00">09:00 AM</option>
                      <option value="09:30">09:30 AM</option>
                      <option value="10:00">10:00 AM</option>
                    </select>
                  </div>

                  {/* Pax Quantities */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Adultos</label>
                      <input
                        type="number"
                        min="1"
                        value={editCantidadAdultos}
                        onChange={(e) => setEditCantidadAdultos(parseInt(e.target.value) || 1)}
                        className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800 font-bold font-mono text-center"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">Niños</label>
                      <input
                        type="number"
                        min="0"
                        value={editCantidadNinos}
                        onChange={(e) => setEditCantidadNinos(parseInt(e.target.value) || 0)}
                        className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800 font-bold font-mono text-center"
                        required
                      />
                    </div>
                  </div>

                  {/* Total Cost & Abono */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Costo Total Calculado ($)</label>
                    <input
                      type="number"
                      step="any"
                      value={editCostoTotal}
                      onChange={(e) => setEditCostoTotal(parseFloat(e.target.value) || 0)}
                      className="w-full bg-amber-50 border border-amber-200 p-2 rounded text-xs text-slate-800 font-bold font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Monto de Abono Recibido ($)</label>
                    <input
                      type="number"
                      step="any"
                      value={editAbono}
                      onChange={(e) => setEditAbono(parseFloat(e.target.value) || 0)}
                      className="w-full bg-slate-50 border p-2 rounded text-xs text-emerald-800 font-bold font-mono"
                      required
                    />
                  </div>

                  {/* Booking Status */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Estado de la Reserva</label>
                    <select
                      value={editEstado}
                      onChange={(e) => setEditEstado(e.target.value as any)}
                      className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800 font-bold"
                      required
                    >
                      <option value="pendiente_pago">⏳ Pendiente de Pago</option>
                      <option value="pendiente_validacion">🔍 Pendiente de Validación</option>
                      <option value="confirmada">🟢 Confirmada y Programada</option>
                      <option value="cancelada">🔴 Cancelada</option>
                    </select>
                  </div>

                  {/* Resource Assignments */}
                  {editEstado === 'confirmada' ? (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Asignar Lancha Turística</label>
                        <select
                          value={editLanchaId}
                          onChange={(e) => setEditLanchaId(e.target.value)}
                          className="w-full bg-white border p-2 rounded text-xs text-slate-800 font-semibold border-indigo-200 focus:ring-indigo-500"
                        >
                          <option value="">-- Seleccionar Lancha --</option>
                          {boats.map(bt => (
                            <option key={bt.id} value={bt.id}>⛵ {bt.nombre} (Cap: {bt.capacidadMax} pax)</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Asignar Capitán / Guía</label>
                        <select
                          value={editGuiaId}
                          onChange={(e) => setEditGuiaId(e.target.value)}
                          className="w-full bg-white border p-2 rounded text-xs text-slate-800 font-semibold border-indigo-200 focus:ring-indigo-500"
                        >
                          <option value="">-- Seleccionar Capitán --</option>
                          {guides.map(g => (
                            <option key={g.id} value={g.id}>👤 {g.nombre}</option>
                          ))}
                        </select>
                      </div>
                    </>
                  ) : (
                    <div className="sm:col-span-2 bg-slate-50 p-2.5 rounded text-[10px] text-slate-500 italic">
                      Las lanchas y capitanes solo se asignan para reservas en estado **Confirmada**.
                    </div>
                  )}

                  {/* Special Notes */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-500 mb-1">Notas Médicas / Alergias / Indicaciones Especiales</label>
                    <textarea
                      value={editNotasEspeciales}
                      onChange={(e) => setEditNotasEspeciales(e.target.value)}
                      placeholder="Ej. Silla de ruedas, alergias alimentarias, prefiere lanchas techadas..."
                      className="w-full bg-slate-50 border p-2 rounded text-xs text-slate-800 h-16"
                    />
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex justify-end gap-2 border-t pt-4 mt-2">
                  <button
                    type="button"
                    onClick={() => setEditingBooking(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
                  >
                    Guardar Cambios
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* LIGHTBOX FOR RECEIPT / SCREENSHOT PREVIEW */}
        {/* ========================================================================= */}
        {lightboxUrl && (
          <div className="fixed inset-0 bg-slate-900/85 backdrop-blur-md z-[120] flex flex-col items-center justify-center p-4 animate-fade-in" id="lightbox-overlay">
            <div className="bg-slate-950 text-white rounded-2xl shadow-2xl border border-slate-800 max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-scale-in">
              <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900">
                <div className="flex items-center gap-2">
                  <FileText className="text-indigo-400" size={18} />
                  <span className="font-bold text-sm text-slate-100 truncate max-w-[250px] sm:max-w-md">{lightboxTitle || 'Comprobante de Pago'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={lightboxUrl}
                    download={lightboxTitle || 'comprobante.png'}
                    className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold"
                    title="Descargar archivo"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download size={15} />
                    <span className="hidden sm:inline">Descargar</span>
                  </a>
                  <button
                    onClick={() => setLightboxUrl(null)}
                    className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <div className="p-6 flex-1 overflow-auto flex items-center justify-center bg-slate-900/50">
                {lightboxUrl.startsWith('data:application/pdf') || lightboxUrl.endsWith('.pdf') ? (
                  <div className="w-full h-[60vh] flex flex-col items-center justify-center gap-4">
                    <FileText size={48} className="text-indigo-400 animate-bounce" />
                    <p className="text-sm text-slate-300 text-center max-w-md">
                      El comprobante está guardado en formato PDF. Puede descargarlo directamente para verlo o abrirlo en una nueva ventana.
                    </p>
                    <a
                      href={lightboxUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <Eye size={14} />
                      Abrir PDF en nueva pestaña
                    </a>
                  </div>
                ) : (
                  <img
                    src={lightboxUrl}
                    alt={lightboxTitle || 'Comprobante'}
                    className="max-h-[65vh] max-w-full object-contain rounded-lg border border-slate-800 shadow-2xl"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
