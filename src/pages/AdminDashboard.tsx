import React, { useState, useEffect, useRef } from 'react';
import { collection, query, orderBy, onSnapshot, updateDoc, doc, deleteDoc, where, getDoc, getDocs, addDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Booking, Physio, Slot } from '../types';
import { format, parseISO } from 'date-fns';
import { 
  Search, Filter, Download, MessageCircle, CheckCircle, XCircle, 
  Calendar, User, Phone, ClipboardList, Clock, MoreVertical, 
  Loader2, Trash2, Edit2, LogOut, LayoutDashboard, Users, Settings, AlertCircle, Bell, Hourglass
} from 'lucide-react';
import { notifyPatient } from '../lib/notifications';
import { phoneError, formatIndianMobile } from '../lib/validation';
import { cn, initials } from '../lib/utils';
import { Badge, Pill, bookingStatusTone, SegmentedControl, ChoiceChip } from '../components/ui';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { motion, AnimatePresence } from 'motion/react';

interface AdminDashboardProps {
  user: any;
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export default function AdminDashboard({ user }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'bookings' | 'physios' | 'slots'>('bookings');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [physios, setPhysios] = useState<Physio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [statusFilter, setStatusFilter] = useState<'all' | Booking['status']>('all');
  const [alertPermission, setAlertPermission] = useState<NotificationPermission | 'unsupported'>(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  );
  const initialBookingsLoaded = useRef(false);
  const [isAddPhysioModalOpen, setIsAddPhysioModalOpen] = useState(false);
  const [newPhysio, setNewPhysio] = useState({
    name: '',
    specialization: '',
    phone: '',
    working_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    working_hours: { start: '09:30', end: '17:30' },
    scheduleType: 'daily' as 'daily' | 'weekly'
  });
  const [editingPhysioId, setEditingPhysioId] = useState<string | null>(null);
  /** A physio edit/delete that would leave existing bookings without their physio, waiting for confirmation. */
  const [physioConflict, setPhysioConflict] = useState<{
    action: 'edit' | 'delete';
    physioName: string;
    removedDays: string[];
    affected: Booking[];
    proceed: () => Promise<void>;
  } | null>(null);
  const [isResolvingConflict, setIsResolvingConflict] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditBookingModalOpen, setIsEditBookingModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const DAILY_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const emptyPhysioForm = () => ({
    name: '',
    specialization: '',
    phone: '',
    working_days: [...DAILY_DAYS],
    working_hours: { start: '09:30', end: '17:30' },
    scheduleType: 'daily' as 'daily' | 'weekly'
  });

  const openAddPhysio = () => {
    setEditingPhysioId(null);
    setNewPhysio(emptyPhysioForm());
    setIsAddPhysioModalOpen(true);
  };

  const openEditPhysio = (p: Physio) => {
    const isDaily =
      p.working_days.length === DAILY_DAYS.length &&
      DAILY_DAYS.every(d => p.working_days.includes(d));
    setEditingPhysioId(p.id);
    setNewPhysio({
      name: p.name,
      specialization: p.specialization,
      phone: p.phone,
      working_days: [...p.working_days],
      working_hours: { ...p.working_hours },
      scheduleType: isDaily ? 'daily' : 'weekly'
    });
    setIsAddPhysioModalOpen(true);
  };

  /** Upcoming pending/confirmed bookings with this physio, optionally only on the given weekdays. */
  const upcomingBookingsFor = (physioId: string, onlyDays?: string[]) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return bookings
      .filter(b =>
        b.physio_id === physioId &&
        (b.status === 'pending' || b.status === 'confirmed') &&
        b.date >= today &&
        (!onlyDays || onlyDays.includes(format(parseISO(b.date), 'EEEE')))
      )
      .sort((a, b) => `${a.date} ${a.start_time}`.localeCompare(`${b.date} ${b.start_time}`));
  };

  const savePhysio = async (physioData: Omit<Physio, 'id' | 'is_active'>, physioId: string | null) => {
    try {
      if (physioId) {
        await updateDoc(doc(db, 'physios', physioId), physioData);
        toast.success('Physio updated successfully!');
      } else {
        await addDoc(collection(db, 'physios'), { ...physioData, is_active: true });
      }
      setIsAddPhysioModalOpen(false);
      setEditingPhysioId(null);
      setNewPhysio(emptyPhysioForm());
    } catch (err) {
      console.error("Error saving physio:", err);
      alert("Failed to save physiotherapist. Please try again.");
      try {
        handleFirestoreError(err, OperationType.WRITE, physioId ? `physios/${physioId}` : 'physios');
      } catch (e) {}
    }
  };

  const handleAddPhysio = async (e: React.FormEvent) => {
    e.preventDefault();
    const physioData = {
      name: newPhysio.name,
      specialization: newPhysio.specialization,
      phone: newPhysio.phone,
      working_days: newPhysio.scheduleType === 'daily'
        ? [...DAILY_DAYS]
        : newPhysio.working_days,
      working_hours: newPhysio.working_hours,
    };
    const physioId = editingPhysioId;

    if (physioId) {
      // Only days taken away in this edit matter — not days the physio already didn't work.
      const before = physios.find(p => p.id === physioId)?.working_days ?? [];
      const removedDays = before.filter(d => !physioData.working_days.includes(d));
      const affected = removedDays.length > 0 ? upcomingBookingsFor(physioId, removedDays) : [];
      if (affected.length > 0) {
        setPhysioConflict({
          action: 'edit',
          physioName: physioData.name,
          removedDays: [...new Set(affected.map(b => format(parseISO(b.date), 'EEEE')))],
          affected,
          proceed: () => savePhysio(physioData, physioId),
        });
        return;
      }
    }

    setIsSaving(true);
    await savePhysio(physioData, physioId);
    setIsSaving(false);
  };

  const toggleDay = (day: string) => {
    setNewPhysio(prev => ({
      ...prev,
      working_days: prev.working_days.includes(day)
        ? prev.working_days.filter(d => d !== day)
        : [...prev.working_days, day]
    }));
  };

  useEffect(() => {
    setLoading(true);
    setError(null);

    const q = query(collection(db, 'bookings'), orderBy('created_at', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
      setBookings(data);
      setLoading(false);

      // Alert on bookings that arrive while the dashboard is open (skip the first load).
      if (initialBookingsLoaded.current) {
        snapshot.docChanges()
          .filter(change => change.type === 'added' && !change.doc.metadata.hasPendingWrites)
          .map(change => ({ id: change.doc.id, ...change.doc.data() } as Booking))
          .filter(b => b.status === 'pending')
          .forEach(announceNewBooking);
      }
      initialBookingsLoaded.current = true;
    }, (err) => {
      console.error("Firestore error (bookings):", err);
      if (err.message.includes('insufficient permissions')) {
        setError("You do not have permission to view bookings. Please ensure you are logged in with an admin account.");
      } else {
        setError(`Error loading bookings: ${err.message}`);
      }
      setLoading(false);
      try {
        handleFirestoreError(err, OperationType.LIST, 'bookings');
      } catch (e) {}
    });

    const tQ = query(collection(db, 'physios'));
    const tUnsubscribe = onSnapshot(tQ, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Physio));
      setPhysios(data);
    }, (err) => {
      console.error("Firestore error (physios):", err);
      try {
        handleFirestoreError(err, OperationType.LIST, 'physios');
      } catch (e) {}
    });

    return () => {
      unsubscribe();
      tUnsubscribe();
    };
  }, []);

  const handleLogout = () => auth.signOut();

  const isDuplicateBooking = (booking: Booking) => {
    return bookings.some(b => 
      b.id !== booking.id && 
      b.patient_phone === booking.patient_phone && 
      (b as any).date === (booking as any).date &&
      b.status !== 'cancelled'
    );
  };

  const filteredBookings = bookings.filter(b => {
    const matchesSearch = b.patient_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         b.patient_phone.includes(searchTerm) ||
                         b.ailment.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDate = !filterDate || (b as any).date === filterDate;
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    return matchesSearch && matchesDate && matchesStatus;
  });

  const pendingCount = bookings.filter(b => b.status === 'pending').length;

  const physioNameFor = (booking: Booking) =>
    booking.physio_id === 'any'
      ? 'Any Available Physio'
      : physios.find(p => p.id === booking.physio_id)?.name || 'Any Available Physio';

  function announceNewBooking(booking: Booking) {
    const text = `${booking.patient_name} · ${booking.date} at ${booking.start_time}`;
    toast.info('New booking request', { description: text, duration: 10000 });
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification('New booking request – Rewake', { body: text, tag: booking.id });
    }
  }

  const enableDesktopAlerts = async () => {
    if (typeof Notification === 'undefined') return;
    const result = await Notification.requestPermission();
    setAlertPermission(result);
    if (result === 'granted') toast.success('Desktop alerts turned on for new bookings.');
    else toast.error('Desktop alerts are blocked. You can allow them in your browser settings.');
  };

  const showPendingRequests = () => {
    setActiveTab('bookings');
    setStatusFilter('pending');
    setFilterDate('');
  };

  /** Gives the booking's place back to its slot so another patient can take it. */
  const releaseSlot = async (booking: Booking) => {
    try {
      const snap = await getDocs(query(collection(db, 'slots'), where('date', '==', booking.date)));
      const slotDoc = snap.docs.find(d => d.data().start_time === booking.start_time);
      if (!slotDoc) return;
      const slot = slotDoc.data() as Slot;
      await updateDoc(slotDoc.ref, {
        available_capacity: Math.min(slot.slot_capacity, slot.available_capacity + 1),
      });
    } catch (error) {
      console.error('Could not release slot:', error);
    }
  };

  const approveBooking = async (booking: Booking) => {
    // Open WhatsApp first, while the click still counts as a user action (pop-up blockers).
    const opened = notifyPatient('confirmed', booking, physioNameFor(booking));
    try {
      await updateDoc(doc(db, 'bookings', booking.id), {
        status: 'confirmed',
        ...(opened && { confirmation_sent_at: new Date().toISOString() }),
      });
      if (opened) toast.success(`Approved. Tap Send in WhatsApp to notify ${booking.patient_name}.`);
      else toast.warning('Approved, but your browser blocked WhatsApp. Allow pop-ups, then use the WhatsApp button.');
    } catch (error) {
      console.error('Approve error:', error);
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
    }
  };

  const cancelBooking = async (booking: Booking) => {
    const verb = booking.status === 'pending' ? 'Reject' : 'Cancel';
    if (!window.confirm(`${verb} ${booking.patient_name}'s booking on ${booking.date} at ${booking.start_time}? WhatsApp will open with an apology asking them to choose another slot.`)) {
      return;
    }
    const opened = notifyPatient('cancelled', booking, physioNameFor(booking));
    try {
      await updateDoc(doc(db, 'bookings', booking.id), {
        status: 'cancelled',
        ...(opened && { cancellation_sent_at: new Date().toISOString() }),
      });
      await releaseSlot(booking);
      if (opened) toast.success(`${verb}ed. Tap Send in WhatsApp to notify ${booking.patient_name}.`);
      else toast.warning(`${verb}ed, but your browser blocked WhatsApp. Allow pop-ups, then use the WhatsApp button.`);
    } catch (error) {
      console.error('Cancel error:', error);
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
    }
  };

  /** Re-opens the message that matches the booking's current status. */
  const resendWhatsApp = async (booking: Booking) => {
    const kind = booking.status === 'cancelled' ? 'cancelled' : 'confirmed';
    if (!notifyPatient(kind, booking, physioNameFor(booking))) {
      toast.error('Your browser blocked WhatsApp. Please allow pop-ups for this site.');
      return;
    }
    const field = kind === 'cancelled' ? 'cancellation_sent_at' : 'confirmation_sent_at';
    try {
      await updateDoc(doc(db, 'bookings', booking.id), { [field]: new Date().toISOString() });
    } catch (error) {
      console.error('Could not record WhatsApp send:', error);
    }
  };

  const updateBookingStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'bookings', id), { status });
      toast.success(`Booking ${status} successfully!`);
    } catch (error) {
      console.error("Update error:", error);
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${id}`);
    }
  };

  const handleEditBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    if (phoneError(editingBooking.patient_phone)) {
      document.getElementById('edit-booking-phone')?.focus();
      return;
    }
    setIsSaving(true);
    try {
      const { id, ...data } = editingBooking;
      await updateDoc(doc(db, 'bookings', id), {
        ...data,
        patient_phone: formatIndianMobile(data.patient_phone),
      });
      setIsEditBookingModalOpen(false);
      setEditingBooking(null);
      toast.success('Booking updated successfully!');
    } catch (error) {
      console.error("Edit booking error:", error);
      alert("Failed to update booking. Please try again.");
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${editingBooking.id}`);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteBooking = async (booking: Booking) => {
    const id = booking.id;
    if (window.confirm("Are you sure you want to delete this booking?")) {
      try {
        await deleteDoc(doc(db, 'bookings', id));
        if (booking.status === 'pending' || booking.status === 'confirmed') await releaseSlot(booking);
        toast.success('Booking deleted successfully!');
      } catch (error) {
        console.error("Delete error:", error);
        handleFirestoreError(error, OperationType.DELETE, `bookings/${id}`);
      }
    }
  };

  const removePhysio = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'physios', id));
      toast.success('Physio removed successfully!');
    } catch (error) {
      console.error("Delete error:", error);
      handleFirestoreError(error, OperationType.DELETE, `physios/${id}`);
    }
  };

  const deletePhysio = async (id: string, name: string) => {
    const affected = upcomingBookingsFor(id);
    if (affected.length > 0) {
      setPhysioConflict({ action: 'delete', physioName: name, removedDays: [], affected, proceed: () => removePhysio(id) });
      return;
    }
    if (window.confirm(`Are you sure you want to remove ${name}?`)) await removePhysio(id);
  };

  const confirmPhysioConflict = async () => {
    if (!physioConflict) return;
    setIsResolvingConflict(true);
    try {
      await physioConflict.proceed();
    } finally {
      setIsResolvingConflict(false);
      setPhysioConflict(null);
    }
  };

  const exportToExcel = () => {
    const data = filteredBookings.map(b => ({
      Date: (b as any).date,
      Time: `${(b as any).start_time} - ${(b as any).end_time}`,
      Patient: b.patient_name,
      Phone: b.patient_phone,
      Physio: b.physio_id === 'any' ? 'Any' : physios.find(p => p.id === b.physio_id)?.name || 'Unknown',
      Ailment: b.ailment,
      Status: b.status,
      Notes: b.notes || ''
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Bookings");
    XLSX.writeFile(wb, `RewakePhysio_Bookings_${filterDate || 'All'}.xlsx`);
  };

  const sendAllConfirmations = async () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const todayBookings = bookings.filter(b => (b as any).date === today && b.status === 'confirmed');
    
    if (todayBookings.length === 0) {
      toast.error("No confirmed bookings found for today.");
      return;
    }

    if (window.confirm(`This will open ${todayBookings.length} WhatsApp tabs. Your browser might block popups. Continue?`)) {
      for (let i = 0; i < todayBookings.length; i++) {
        notifyPatient('confirmed', todayBookings[i], physioNameFor(todayBookings[i]));
        // Small delay to prevent browser from blocking multiple popups
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      toast.success(`Sent ${todayBookings.length} WhatsApp confirmations!`);
    }
  };

  return (
    <div className="flex flex-col md:flex-row min-h-[calc(100vh-4rem)]">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-ink-900 text-ink-400 p-6 space-y-8">
        <div className="flex items-center space-x-3 text-white mb-10">
          <div className="bg-primary-500 p-2 rounded-xl">
            <LayoutDashboard className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-lg">Admin Panel</span>
        </div>

        {/* Signed-in admin */}
        <div className="flex items-center gap-3 bg-ink-800 rounded-xl p-3" title={user?.email ?? undefined}>
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt=""
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded-full shrink-0 object-cover"
            />
          ) : (
            <span className="h-10 w-10 rounded-full shrink-0 bg-primary-700 text-white flex items-center justify-center text-sm font-bold" aria-hidden="true">
              {initials(user?.displayName || user?.email || 'A')}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Signed in as</p>
            {user?.displayName && (
              <p className="text-sm font-bold text-white truncate">{user.displayName}</p>
            )}
            <p className={cn('truncate', user?.displayName ? 'text-xs text-ink-300' : 'text-sm font-bold text-white')}>
              {user?.email}
            </p>
          </div>
        </div>

        <nav className="space-y-2">
          <button
            onClick={() => setActiveTab('bookings')}
            className={cn(
              "w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
              activeTab === 'bookings' ? "bg-primary-700 text-white shadow-lg" : "hover:bg-ink-800 hover:text-white"
            )}
          >
            <ClipboardList className="h-5 w-5" />
            <span>Bookings</span>
            {pendingCount > 0 && (
              <span
                className="ml-auto min-w-6 h-6 px-2 rounded-full bg-warning-400 text-ink-900 text-xs font-bold flex items-center justify-center"
                aria-label={`${pendingCount} waiting for approval`}
              >
                {pendingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('physios')}
            className={cn(
              "w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
              activeTab === 'physios' ? "bg-primary-700 text-white shadow-lg" : "hover:bg-ink-800 hover:text-white"
            )}
          >
            <Users className="h-5 w-5" />
            <span>Physios</span>
          </button>
          <button
            onClick={() => setActiveTab('slots')}
            className={cn(
              "w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
              activeTab === 'slots' ? "bg-primary-700 text-white shadow-lg" : "hover:bg-ink-800 hover:text-white"
            )}
          >
            <Settings className="h-5 w-5" />
            <span>Slot Management</span>
          </button>
        </nav>

        <div className="pt-10 border-t border-ink-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium hover:bg-danger-600 hover:text-white transition-all"
          >
            <LogOut className="h-5 w-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow p-6 md:p-10 bg-paper overflow-auto">
        {error && (
          <div className="mb-8 bg-danger-50 border border-danger-600/20 p-6 rounded-2xl flex items-start space-x-4">
            <AlertCircle className="h-6 w-6 text-danger-700 flex-shrink-0" />
            <div className="flex-grow">
              <h3 className="font-bold text-danger-700">Access Denied</h3>
              <p className="text-danger-700 text-sm">{error}</p>
              <p className="text-danger-700 text-xs mt-2">Logged in as: {user.email}</p>
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="bg-danger-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-danger-700 transition-all"
            >
              Retry
            </button>
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <h2 className="font-display text-3xl font-semibold text-ink-900">Booking Management</h2>
                <p className="text-ink-500">View and manage all patient appointments.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                {alertPermission === 'default' && (
                  <button
                    onClick={enableDesktopAlerts}
                    className="bg-white border border-ink-200 text-ink-700 px-4 py-2 rounded-xl text-sm font-bold hover:bg-ink-50 transition-all flex items-center"
                  >
                    <Bell className="mr-2 h-4 w-4" />
                    Turn On Desktop Alerts
                  </button>
                )}
                <button
                  onClick={sendAllConfirmations}
                  className="bg-primary-50 text-primary-700 border border-primary-100 px-4 py-2 rounded-xl text-sm font-bold hover:bg-primary-100 transition-all flex items-center"
                >
                  <MessageCircle className="mr-2 h-4 w-4" />
                  Send All Today's Confirmations
                </button>
                <button
                  onClick={exportToExcel}
                  className="bg-white border border-ink-200 text-ink-700 px-4 py-2 rounded-xl text-sm font-bold hover:bg-ink-50 transition-all flex items-center"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Export Excel
                </button>
              </div>
            </div>

            {pendingCount > 0 && statusFilter !== 'pending' && (
              <div className="bg-warning-50 border border-warning-700/15 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center gap-4">
                <Hourglass className="h-6 w-6 text-warning-700 shrink-0" />
                <p className="text-sm text-ink-700 flex-grow">
                  <span className="font-bold text-ink-900">
                    {pendingCount} booking {pendingCount === 1 ? 'request is' : 'requests are'} waiting for approval.
                  </span>{' '}
                  Approving or rejecting opens WhatsApp with the message to the patient ready to send.
                </p>
                <button
                  onClick={showPendingRequests}
                  className="bg-ink-900 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-ink-800 transition-all whitespace-nowrap"
                >
                  Review Requests
                </button>
              </div>
            )}

            {/* Filters */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-ink-100 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
              <div className="relative">
                <Search className="absolute left-4 top-3 h-5 w-5 text-ink-400" />
                <input
                  type="text"
                  placeholder="Search patient, ailment..."
                  className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-ink-200 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="relative">
                <Calendar className="absolute left-4 top-3 h-5 w-5 text-ink-400" />
                <input
                  type="date"
                  className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-ink-200 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                />
              </div>
              <select
                aria-label="Filter by status"
                className="w-full px-4 py-2.5 rounded-xl border border-ink-200 focus:ring-2 focus:ring-primary-500 outline-none transition-all bg-white"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending approval{pendingCount ? ` (${pendingCount})` : ''}</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <div className="flex items-center space-x-3">
                <Filter className="h-5 w-5 text-ink-400" />
                <span className="text-sm text-ink-500">Showing {filteredBookings.length} results</span>
              </div>
            </div>

            {/* Bookings Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-ink-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-ink-50 border-b border-ink-100">
                      <th className="px-6 py-4 text-xs font-bold text-ink-500 uppercase tracking-wider">Patient</th>
                      <th className="px-6 py-4 text-xs font-bold text-ink-500 uppercase tracking-wider">Date & Time</th>
                      <th className="px-6 py-4 text-xs font-bold text-ink-500 uppercase tracking-wider">Physio</th>
                      <th className="px-6 py-4 text-xs font-bold text-ink-500 uppercase tracking-wider">Ailment</th>
                      <th className="px-6 py-4 text-xs font-bold text-ink-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-xs font-bold text-ink-500 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center">
                          <Loader2 className="h-8 w-8 text-primary-700 animate-spin mx-auto" />
                        </td>
                      </tr>
                    ) : filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-ink-400">
                          No bookings found for the selected criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((booking) => (
                        <tr key={booking.id} className="hover:bg-ink-50 transition-colors group">
                          <td className="px-6 py-4">
                            <div className="flex items-center">
                              <span className="h-10 w-10 rounded-full mr-3 bg-ink-100 text-ink-600 flex items-center justify-center text-sm font-bold shrink-0" aria-hidden="true">
                                {initials(booking.patient_name)}
                              </span>
                              <div>
                                <div className="flex items-center space-x-2">
                                  <p className="font-bold text-ink-900">{booking.patient_name}</p>
                                  {isDuplicateBooking(booking) && (
                                    <Badge variant="warning" size="sm" icon={AlertCircle}>Duplicate</Badge>
                                  )}
                                </div>
                                <p className="text-xs text-ink-500">{booking.patient_phone}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm font-medium text-ink-900">{(booking as any).date}</p>
                            <p className="text-xs text-ink-500">{(booking as any).start_time} - {(booking as any).end_time}</p>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm text-ink-700">
                              {booking.physio_id === 'any' ? 'Any' : physios.find(p => p.id === booking.physio_id)?.name || 'Unknown'}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-ink-600">{booking.ailment}</span>
                          </td>
                          <td className="px-6 py-4">
                            <Pill tone={bookingStatusTone[booking.status] ?? 'neutral'} dot={booking.status === 'pending'} pulse={booking.status === 'pending'}>
                              {booking.status === 'pending' ? 'Pending approval' : booking.status}
                            </Pill>
                            {booking.status === 'pending' && booking.clinic_alert_error && (
                              <p className="mt-1.5 text-xs text-danger-700 flex items-center gap-1" title={booking.clinic_alert_error}>
                                <AlertCircle className="h-3 w-3" />
                                WhatsApp alert to clinic failed
                              </p>
                            )}
                            {(() => {
                              const sentAt = booking.status === 'cancelled' ? booking.cancellation_sent_at
                                : booking.status === 'confirmed' || booking.status === 'completed' ? booking.confirmation_sent_at
                                : undefined;
                              return sentAt ? (
                                <p className="mt-1.5 text-xs text-ink-500 flex items-center gap-1" title="When WhatsApp was opened with this message">
                                  <MessageCircle className="h-3 w-3" />
                                  WhatsApp sent {format(new Date(sentAt), 'd MMM, HH:mm')}
                                </p>
                              ) : null;
                            })()}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end space-x-2 transition-opacity">
                              <a
                                href={`tel:${booking.patient_phone}`}
                                className="p-2 text-primary-700 hover:bg-primary-50 rounded-xl transition-colors"
                                title={`Call ${booking.patient_name}`}
                              >
                                <Phone className="h-5 w-5" />
                              </a>
                              <button
                                onClick={() => {
                                  setEditingBooking(booking);
                                  setIsEditBookingModalOpen(true);
                                }}
                                className="p-2 text-ink-600 hover:bg-ink-100 rounded-xl transition-colors"
                                title="Edit Booking"
                              >
                                <Edit2 className="h-5 w-5" />
                              </button>
                              {booking.status === 'pending' && (
                                <>
                                  <button
                                    onClick={() => approveBooking(booking)}
                                    className="px-3 py-2 bg-primary-700 text-white text-xs font-bold rounded-xl hover:bg-primary-800 transition-colors flex items-center"
                                    title="Approve and send confirmation on WhatsApp"
                                  >
                                    <CheckCircle className="h-4 w-4 mr-1.5" />
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => cancelBooking(booking)}
                                    className="px-3 py-2 text-danger-700 border border-danger-600/20 text-xs font-bold rounded-xl hover:bg-danger-50 transition-colors flex items-center"
                                    title="Reject and send apology on WhatsApp"
                                  >
                                    <XCircle className="h-4 w-4 mr-1.5" />
                                    Reject
                                  </button>
                                </>
                              )}
                              {(booking.status === 'confirmed' || booking.status === 'cancelled') && (
                                <button
                                  onClick={() => resendWhatsApp(booking)}
                                  className="p-2 text-primary-700 hover:bg-primary-50 rounded-xl transition-colors"
                                  title={booking.status === 'cancelled' ? 'Resend apology on WhatsApp' : 'Resend confirmation on WhatsApp'}
                                >
                                  <MessageCircle className="h-5 w-5" />
                                </button>
                              )}
                              {booking.status === 'confirmed' && (
                                <>
                                  <button
                                    onClick={() => updateBookingStatus(booking.id, 'completed')}
                                    className="p-2 text-primary-700 hover:bg-primary-50 rounded-xl transition-colors"
                                    title="Mark Completed"
                                  >
                                    <CheckCircle className="h-5 w-5" />
                                  </button>
                                  <button
                                    onClick={() => cancelBooking(booking)}
                                    className="p-2 text-danger-700 hover:bg-danger-50 rounded-xl transition-colors"
                                    title="Cancel and send apology on WhatsApp"
                                  >
                                    <XCircle className="h-5 w-5" />
                                  </button>
                                </>
                              )}
                              <button
                                onClick={() => deleteBooking(booking)}
                                className="p-2 text-ink-400 hover:bg-ink-100 rounded-xl transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="h-5 w-5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'physios' && (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-3xl font-semibold text-ink-900">Physios</h2>
                <p className="text-ink-500">Manage your clinical staff and their schedules.</p>
              </div>
              <button
                onClick={openAddPhysio}
                className="bg-primary-700 text-white px-6 py-3 rounded-xl font-bold hover:bg-primary-800 transition-all flex items-center"
              >
                <Users className="mr-2 h-5 w-5" />
                Add Physio
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {physios.map(p => (
                <div key={p.id} className="bg-white p-8 rounded-2xl shadow-sm border border-ink-100 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-6">
                    <div className="h-16 w-16 rounded-2xl bg-primary-700 text-white flex items-center justify-center font-display text-xl font-semibold" aria-hidden="true">
                      {initials(p.name)}
                    </div>
                    <Pill tone={p.is_active ? 'success' : 'neutral'} dot>
                      {p.is_active ? 'Active' : 'Inactive'}
                    </Pill>
                  </div>
                  <h3 className="text-xl font-bold text-ink-900 mb-1">{p.name}</h3>
                  <p className="text-sm text-primary-700 font-medium mb-6">{p.specialization}</p>
                  
                  <div className="space-y-4 text-sm text-ink-600">
                    <div className="flex items-center">
                      <Phone className="h-4 w-4 mr-3 text-ink-400" />
                      {p.phone}
                    </div>
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-3 text-ink-400" />
                      {p.working_days.join(', ')}
                    </div>
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 mr-3 text-ink-400" />
                      {p.working_hours.start} - {p.working_hours.end}
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-ink-50 flex justify-end space-x-3">
                    <button
                      onClick={() => openEditPhysio(p)}
                      className="p-2 text-ink-400 hover:bg-ink-50 rounded-xl transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => deletePhysio(p.id, p.name)}
                      className="p-2 text-danger-600 hover:bg-danger-50 rounded-xl transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'slots' && (
          <div className="space-y-8">
             <div>
                <h2 className="font-display text-3xl font-semibold text-ink-900">Slot Management</h2>
                <p className="text-ink-500">Configure clinic hours and manage appointment slots.</p>
              </div>
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-ink-100">
                <p className="text-ink-600">Slot management features are integrated into the booking flow. Admin specific overrides (blocking slots, manual slots) will be available in the next update.</p>
              </div>
          </div>
        )}

        {/* Add Physio Modal */}
        <AnimatePresence>
          {isAddPhysioModalOpen && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsAddPhysioModalOpen(false)}
                className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden"
              >
                <div className="p-8 border-b border-ink-100 flex items-center justify-between">
                  <h3 className="text-2xl font-bold text-ink-900">{editingPhysioId ? 'Edit Physiotherapist' : 'Add New Physiotherapist'}</h3>
                  <button 
                    onClick={() => setIsAddPhysioModalOpen(false)}
                    className="p-2 hover:bg-ink-100 rounded-full transition-colors"
                  >
                    <XCircle className="h-6 w-6 text-ink-400" />
                  </button>
                </div>

                <form onSubmit={handleAddPhysio} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-ink-700">Full Name</label>
                    <input
                      required
                      type="text"
                      value={newPhysio.name}
                      onChange={e => setNewPhysio(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl border border-ink-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                      placeholder="Dr. John Doe"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-ink-700">Specialization</label>
                      <input
                        required
                        type="text"
                        value={newPhysio.specialization}
                        onChange={e => setNewPhysio(prev => ({ ...prev, specialization: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-ink-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                        placeholder="Sports Medicine"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-ink-700">Phone Number</label>
                      <input
                        required
                        type="tel"
                        value={newPhysio.phone}
                        onChange={e => setNewPhysio(prev => ({ ...prev, phone: e.target.value }))}
                        className="w-full px-4 py-3 rounded-xl border border-ink-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-sm font-semibold text-ink-700 block">Service Time</label>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center space-x-3 bg-ink-50 p-3 rounded-xl border border-ink-100">
                        <Clock className="h-5 w-5 text-ink-400" />
                        <input
                          type="time"
                          value={newPhysio.working_hours.start}
                          onChange={e => setNewPhysio(prev => ({ 
                            ...prev, 
                            working_hours: { ...prev.working_hours, start: e.target.value } 
                          }))}
                          className="bg-transparent outline-none text-ink-900 font-medium"
                        />
                      </div>
                      <div className="flex items-center space-x-3 bg-ink-50 p-3 rounded-xl border border-ink-100">
                        <Clock className="h-5 w-5 text-ink-400" />
                        <input
                          type="time"
                          value={newPhysio.working_hours.end}
                          onChange={e => setNewPhysio(prev => ({ 
                            ...prev, 
                            working_hours: { ...prev.working_hours, end: e.target.value } 
                          }))}
                          className="bg-transparent outline-none text-ink-900 font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <span className="text-sm font-semibold text-ink-700 block">Schedule Basis</span>
                    <SegmentedControl
                      label="Schedule basis"
                      options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }]}
                      value={newPhysio.scheduleType}
                      onChange={(v) => setNewPhysio(prev => ({ ...prev, scheduleType: v }))}
                    />

                    {newPhysio.scheduleType === 'weekly' && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {daysOfWeek.map(day => (
                          <ChoiceChip
                            key={day}
                            selected={newPhysio.working_days.includes(day)}
                            onClick={() => toggleDay(day)}
                            aria-label={day}
                          >
                            {day.substring(0, 3)}
                          </ChoiceChip>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 flex space-x-4">
                    <button
                      type="button"
                      onClick={() => setIsAddPhysioModalOpen(false)}
                      className="flex-1 py-4 px-6 rounded-xl font-bold text-ink-600 hover:bg-ink-50 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="flex-1 py-4 px-6 rounded-xl font-bold bg-ink-900 text-white hover:bg-ink-800 transition-all shadow-xl disabled:opacity-50 flex items-center justify-center"
                    >
                      {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : (editingPhysioId ? 'Update Physio' : 'Save Physio')}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Confirm physio change that affects existing bookings */}
        <AnimatePresence>
          {physioConflict && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => !isResolvingConflict && setPhysioConflict(null)}
                className="absolute inset-0 bg-ink-900/50 backdrop-blur-sm"
              />
              <motion.div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="physio-conflict-title"
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
              >
                <div className="p-8 pb-6 flex items-start gap-4">
                  <div className="bg-warning-50 p-3 rounded-xl shrink-0">
                    <AlertCircle className="h-6 w-6 text-warning-700" />
                  </div>
                  <div>
                    <h3 id="physio-conflict-title" className="text-xl font-bold text-ink-900 mb-2">
                      {physioConflict.affected.length} upcoming {physioConflict.affected.length === 1 ? 'booking is' : 'bookings are'} affected
                    </h3>
                    <p className="text-sm text-ink-600">
                      {physioConflict.action === 'delete'
                        ? <>Patients have booked <span className="font-bold text-ink-900">{physioConflict.physioName}</span>. If you remove this physio, these bookings will have no physio assigned.</>
                        : <>You removed <span className="font-bold text-ink-900">{physioConflict.removedDays.join(', ') || 'some days'}</span> from {physioConflict.physioName}'s working days, but patients have already booked them on those days.</>}
                    </p>
                  </div>
                </div>

                <ul className="mx-8 mb-6 max-h-56 overflow-y-auto custom-scrollbar border border-ink-100 rounded-xl divide-y divide-ink-100">
                  {physioConflict.affected.map(b => (
                    <li key={b.id} className="px-4 py-3 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="font-bold text-ink-900">{b.patient_name}</p>
                        <p className="text-xs text-ink-500">{b.patient_phone}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-ink-900">{format(parseISO(b.date), 'EEE, d MMM')}</p>
                        <p className="text-xs text-ink-500">{b.start_time} – {b.end_time} · {b.status === 'pending' ? 'Pending' : 'Confirmed'}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <p className="mx-8 mb-6 text-xs text-ink-500">
                  The bookings won't be cancelled automatically. Afterwards, reassign or cancel them from the Bookings tab. Cancelling sends the patient an apology on WhatsApp.
                </p>

                <div className="px-8 pb-8 flex flex-col-reverse sm:flex-row gap-3">
                  <button
                    type="button"
                    autoFocus
                    disabled={isResolvingConflict}
                    onClick={() => setPhysioConflict(null)}
                    className="flex-1 py-3 px-6 rounded-xl font-bold text-ink-700 border border-ink-200 hover:bg-ink-50 transition-all disabled:opacity-50"
                  >
                    Go Back
                  </button>
                  <button
                    type="button"
                    disabled={isResolvingConflict}
                    onClick={confirmPhysioConflict}
                    className="flex-1 py-3 px-6 rounded-xl font-bold bg-danger-600 text-white hover:bg-danger-700 transition-all disabled:opacity-50 flex items-center justify-center"
                  >
                    {isResolvingConflict
                      ? <Loader2 className="h-5 w-5 animate-spin" />
                      : physioConflict.action === 'delete' ? 'Remove Anyway' : 'Save Anyway'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Edit Booking Modal */}
        <AnimatePresence>
          {isEditBookingModalOpen && editingBooking && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsEditBookingModalOpen(false)}
                className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative bg-white w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden"
              >
                <div className="p-8 border-b border-ink-100 flex items-center justify-between">
                  <h3 className="text-2xl font-bold text-ink-900">Edit Patient Details</h3>
                  <button 
                    onClick={() => setIsEditBookingModalOpen(false)}
                    className="p-2 hover:bg-ink-100 rounded-full transition-colors"
                  >
                    <XCircle className="h-6 w-6 text-ink-400" />
                  </button>
                </div>

                <form onSubmit={handleEditBooking} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-ink-700">Patient Name</label>
                    <input
                      required
                      type="text"
                      value={editingBooking.patient_name}
                      onChange={e => setEditingBooking(prev => prev ? ({ ...prev, patient_name: e.target.value }) : null)}
                      className="w-full px-4 py-3 rounded-xl border border-ink-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="edit-booking-phone" className="text-sm font-semibold text-ink-700">Phone Number</label>
                    <input
                      id="edit-booking-phone"
                      required
                      type="tel"
                      inputMode="tel"
                      value={editingBooking.patient_phone}
                      onChange={e => setEditingBooking(prev => prev ? ({ ...prev, patient_phone: e.target.value }) : null)}
                      aria-invalid={phoneError(editingBooking.patient_phone) ? true : undefined}
                      aria-describedby={phoneError(editingBooking.patient_phone) ? 'edit-booking-phone-error' : undefined}
                      className={cn(
                        "w-full px-4 py-3 rounded-xl border focus:ring-2 focus:border-transparent outline-none transition-all",
                        phoneError(editingBooking.patient_phone) ? "border-danger-600 focus:ring-danger-600" : "border-ink-200 focus:ring-primary-500"
                      )}
                    />
                    {phoneError(editingBooking.patient_phone) && (
                      <p id="edit-booking-phone-error" className="text-sm font-semibold text-danger-700 flex items-center gap-1.5">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        {phoneError(editingBooking.patient_phone)}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-ink-700">Ailment / Condition</label>
                    <input
                      required
                      type="text"
                      value={editingBooking.ailment}
                      onChange={e => setEditingBooking(prev => prev ? ({ ...prev, ailment: e.target.value }) : null)}
                      className="w-full px-4 py-3 rounded-xl border border-ink-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-ink-700">Notes</label>
                    <textarea
                      rows={3}
                      value={editingBooking.notes || ''}
                      onChange={e => setEditingBooking(prev => prev ? ({ ...prev, notes: e.target.value }) : null)}
                      className="w-full px-4 py-3 rounded-xl border border-ink-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                    />
                  </div>

                  <div className="pt-4 flex space-x-4">
                    <button
                      type="button"
                      onClick={() => setIsEditBookingModalOpen(false)}
                      className="flex-1 py-4 px-6 rounded-xl font-bold text-ink-600 hover:bg-ink-50 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="flex-1 py-4 px-6 rounded-xl font-bold bg-ink-900 text-white hover:bg-ink-800 transition-all shadow-xl disabled:opacity-50 flex items-center justify-center"
                    >
                      {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Update Details'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
