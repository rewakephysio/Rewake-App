import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, serverTimestamp, getDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Physio, Slot } from '../types';
import { getBookableDays, generateSlots } from '../lib/slotUtils';
import { format, parseISO } from 'date-fns';
import { CheckCircle2, Calendar, User, Phone, ClipboardList, Clock, ArrowRight, ArrowLeft, Loader2, Users, Check, Printer, Hourglass, ChevronDown } from 'lucide-react';
import { cn, initials } from '../lib/utils';
import { toast } from 'sonner';
import { Button, SectionHeader, TextField, TextArea } from '../components/ui';
import { bookingRules, clinic } from '../data/content';
import { phoneError, formatIndianMobile } from '../lib/validation';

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

const stepLabels = [
  { label: 'Appointment', icon: Calendar },
  { label: 'Your Details', icon: ClipboardList },
];


export default function BookAppointment() {
  const [step, setStep] = useState(1);
  const [physios, setPhysios] = useState<Physio[]>([]);
  const [physiosLoaded, setPhysiosLoaded] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [selectedPhysio, setSelectedPhysio] = useState<string>('any');
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [loading, setLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [openPanel, setOpenPanel] = useState<'date' | 'physio' | 'slot'>('date');

  const [formData, setFormData] = useState({
    patient_name: '',
    patient_phone: '',
    ailment: '',
    notes: '',
  });

  const bookableDays = getBookableDays(bookingRules.bookableDays);

  // Only physios who work on the selected weekday (e.g. "Monday") can be booked for it.
  const selectedWeekday = format(parseISO(selectedDate), 'EEEE');
  const physiosOn = (weekday: string) => physios.filter(p => p.working_days?.includes(weekday));
  const availablePhysios = physiosOn(selectedWeekday);
  // No physio works on the selected day, so it can't be booked.
  const dayUnavailable = physiosLoaded && availablePhysios.length === 0;

  // If the chosen physio doesn't work on the newly picked date, fall back to "any".
  useEffect(() => {
    if (selectedPhysio !== 'any' && !availablePhysios.some(p => p.id === selectedPhysio)) {
      setSelectedPhysio('any');
    }
  }, [selectedDate, physios]);

  useEffect(() => {
    const fetchPhysios = async () => {
      try {
        const q = query(collection(db, 'physios'), where('is_active', '==', true));
        const snapshot = await getDocs(q);
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Physio));
        setPhysios(data);
        setPhysiosLoaded(true);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'physios');
      }
    };
    fetchPhysios();
  }, []);

  useEffect(() => {
    const fetchSlots = async () => {
      setLoading(true);
      try {
        const q = query(collection(db, 'slots'), where('date', '==', selectedDate));
        const snapshot = await getDocs(q);
        const existingSlots = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Slot));

        // Always build the full day grid, then overlay any stored slot records
        // so partially-booked days still show every time option. Capacity falls
        // back to 1 so booking keeps working even before physios are seeded.
        const capacity = Math.max(availablePhysios.length, 1);
        const generated = generateSlots(selectedDate, bookingRules.clinicStart, bookingRules.clinicEnd, bookingRules.slotMinutes, capacity);
        // A stored record only counts if it is the same slot (same start AND end), so
        // records left over from an older slot length never show up or block a time.
        let all = generated.map(
          gen => existingSlots.find(s => s.start_time === gen.start_time && s.end_time === gen.end_time) ?? gen
        );

        // Hide times that have already passed today
        if (selectedDate === format(new Date(), 'yyyy-MM-dd')) {
          const now = format(new Date(), 'HH:mm');
          all = all.filter(s => s.start_time > now);
        }

        setSlots(all as Slot[]);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'slots');
      } finally {
        setLoading(false);
      }
    };

    fetchSlots();
  }, [selectedDate, physios]);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || dayUnavailable) return;
    if (phoneError(formData.patient_phone)) {
      setPhoneTouched(true);
      document.getElementById('patient-phone')?.focus();
      return;
    }

    setLoading(true);
    try {
      // 1. Save Booking
      const bookingData = {
        ...formData,
        patient_phone: formatIndianMobile(formData.patient_phone),
        physio_id: selectedPhysio,
        slot_id: selectedSlot.id || 'generated',
        date: selectedDate,
        start_time: selectedSlot.start_time,
        end_time: selectedSlot.end_time,
        status: 'pending' as const,
        created_at: new Date().toISOString(),
      };

      await addDoc(collection(db, 'bookings'), bookingData);
      toast.success('Booking request sent!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'bookings');
    }

    try {
      // 2. Update Slot Capacity (if slot exists in DB)
      if (selectedSlot.id) {
        const slotRef = doc(db, 'slots', selectedSlot.id);
        const slotSnap = await getDoc(slotRef);
        if (slotSnap.exists()) {
          const currentData = slotSnap.data();
          await updateDoc(slotRef, {
            available_capacity: Math.max(0, currentData.available_capacity - 1)
          });
        }
      } else {
        // If it was a generated slot, create it in DB with reduced capacity
        await addDoc(collection(db, 'slots'), {
          date: selectedDate,
          start_time: selectedSlot.start_time,
          end_time: selectedSlot.end_time,
          slot_capacity: selectedSlot.slot_capacity,
          available_capacity: selectedSlot.slot_capacity - 1,
          is_blocked: false,
        });
      }

      setBookingSuccess(true);
    } catch (error) {
      console.error("Booking error:", error);
      if (error instanceof Error && error.message.includes('insufficient permissions')) {
        handleFirestoreError(error, OperationType.WRITE, 'slots');
      }
      alert("Failed to book appointment. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const selectedPhysioName = selectedPhysio === 'any'
    ? 'Any Available Physio'
    : physios.find(p => p.id === selectedPhysio)?.name;

  if (bookingSuccess) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20">
        <div className="bg-white p-8 md:p-12 rounded-4xl shadow-xl border border-ink-100 text-center">
          <div className="bg-primary-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-8">
            <Hourglass className="h-10 w-10 text-primary-700" />
          </div>
          <h2 className="font-display text-3xl font-semibold text-ink-900 mb-2">Request received!</h2>
          <p className="text-ink-500 mb-10">
            The clinic will review your booking and confirm it on WhatsApp at{' '}
            <span className="font-bold text-ink-700">{formData.patient_phone}</span>.
          </p>

          <div className="bg-paper rounded-2xl p-8 text-left mb-10 border border-ink-100">
            <h3 className="text-xs font-bold text-ink-400 uppercase tracking-widest mb-6">Appointment Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
              {[
                { label: 'Patient', value: formData.patient_name },
                { label: 'Phone', value: formData.patient_phone },
                { label: 'Date', value: format(new Date(selectedDate), 'EEEE, MMMM do, yyyy') },
                { label: 'Time', value: `${selectedSlot?.start_time} – ${selectedSlot?.end_time}` },
                { label: 'Physiotherapist', value: selectedPhysioName },
                { label: 'Condition', value: formData.ailment },
              ].map(item => (
                <div key={item.label}>
                  <p className="text-xs text-ink-400 font-bold uppercase tracking-wider mb-1">{item.label}</p>
                  <p className="text-ink-900 font-bold">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button variant="secondary" icon={Printer} onClick={() => window.print()} className="w-full sm:w-auto">
              Print Details
            </Button>
            <Button to="/" className="w-full sm:w-auto">Return Home</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 pt-4 pb-8 sm:py-14 lg:py-20">
      {/* Mobile: compact title + progress, so the form starts near the top of the screen */}
      <div className="sm:hidden mb-4 px-1">
        <div className="flex items-baseline justify-between gap-3 mb-2">
          <h1 className="font-display text-2xl font-semibold text-ink-900">Book your session</h1>
          <span className="text-xs font-bold text-ink-500 whitespace-nowrap">Step {step} of {stepLabels.length}</span>
        </div>
        <div
          className="flex gap-1.5"
          role="progressbar"
          aria-label="Booking progress"
          aria-valuemin={1}
          aria-valuemax={stepLabels.length}
          aria-valuenow={step}
          aria-valuetext={`Step ${step} of ${stepLabels.length}: ${stepLabels[step - 1].label}`}
        >
          {stepLabels.map((s, idx) => (
            <div
              key={s.label}
              className={cn('h-1.5 flex-1 rounded-full transition-colors', idx < step ? 'bg-primary-600' : 'bg-ink-200')}
            />
          ))}
        </div>
        <p className="mt-1.5 text-xs font-semibold text-primary-800">{stepLabels[step - 1].label}</p>
      </div>

      {/* Tablet & desktop: full header */}
      <SectionHeader
        as="h1"
        size="page"
        eyebrow="Online booking"
        title="Book your session"
        subtitle="Two quick steps — no account needed."
        className="hidden sm:block mb-10"
      />

      {/* Labeled Progress Stepper */}
      <div className="hidden sm:flex items-start justify-center mb-12">
        {stepLabels.map((s, idx) => {
          const stepNum = idx + 1;
          const done = step > stepNum;
          const active = step === stepNum;
          return (
            <div key={s.label} className="flex items-start">
              <div className="flex flex-col items-center w-24 sm:w-28">
                <div className={cn(
                  'w-11 h-11 rounded-full flex items-center justify-center font-bold transition-all border-2',
                  done ? 'bg-primary-700 border-primary-700 text-white'
                    : active ? 'bg-white border-primary-700 text-primary-800 shadow-md shadow-primary-100'
                    : 'bg-white border-ink-200 text-ink-400'
                )}>
                  {done ? <Check className="h-5 w-5" /> : stepNum}
                </div>
                <span className={cn(
                  'mt-2 text-xs font-bold text-center leading-tight',
                  active || done ? 'text-ink-900' : 'text-ink-400'
                )}>
                  {s.label}
                </span>
              </div>
              {stepNum < stepLabels.length && (
                <div className={cn(
                  'w-10 sm:w-20 h-0.5 mt-5 rounded-full transition-colors',
                  step > stepNum ? 'bg-primary-600' : 'bg-ink-200'
                )} />
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-3xl sm:rounded-4xl shadow-xl shadow-ink-100/60 border border-ink-100 overflow-hidden">
        {/* Step 1: Date, Physio & Time Slot — accordion */}
        {step === 1 && (
          <>
            {/* Panel 1: Date */}
            <div className="border-b border-ink-100">
              <button
                type="button"
                onClick={() => setOpenPanel('date')}
                className="w-full flex items-center gap-4 px-5 py-4 sm:px-8 sm:py-5 text-left hover:bg-ink-50/50 transition-colors"
                aria-expanded={openPanel === 'date'}
              >
                <span className={cn(
                  'h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                  openPanel === 'date' ? 'bg-primary-700 text-white' : 'bg-primary-50 text-primary-700'
                )}>
                  <Calendar className="h-5 w-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-ink-900">Choose a date</p>
                  {openPanel !== 'date' && (
                    <p className="text-xs text-primary-700 font-semibold mt-0.5">
                      {format(parseISO(selectedDate), 'EEEE, d MMMM')}
                    </p>
                  )}
                </div>
                <ChevronDown className={cn('h-5 w-5 text-ink-400 transition-transform shrink-0', openPanel === 'date' && 'rotate-180')} />
              </button>
              {openPanel === 'date' && (
                <div className="px-5 pb-5 sm:px-8 sm:pb-7">
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {bookableDays.map((day) => {
                      const dateStr = format(day, 'yyyy-MM-dd');
                      const isToday = dateStr === format(new Date(), 'yyyy-MM-dd');
                      const noPhysio = physiosLoaded && physiosOn(format(day, 'EEEE')).length === 0;
                      return (
                        <button
                          key={dateStr}
                          onClick={() => {
                            setSelectedDate(dateStr);
                            setSelectedSlot(null);
                            setOpenPanel('physio');
                          }}
                          className={cn(
                            'py-3 px-1 rounded-xl border-2 text-center transition-all',
                            selectedDate === dateStr
                              ? noPhysio
                                ? 'bg-ink-100 border-ink-400 text-ink-500'
                                : 'bg-primary-700 border-primary-700 text-white shadow-md shadow-primary-200'
                              : noPhysio
                                ? 'border-ink-50 bg-ink-50 text-ink-400 hover:border-ink-200'
                                : 'border-ink-100 bg-white text-ink-600 hover:border-primary-300'
                          )}
                          aria-label={`${format(day, 'EEEE, d MMMM')}${noPhysio ? ' – no physio available' : ''}`}
                        >
                          <p className="text-[10px] font-bold uppercase tracking-wide opacity-80">{format(day, 'EEE')}</p>
                          <p className="text-lg font-extrabold leading-tight">{format(day, 'd')}</p>
                          <p className="text-[10px] font-semibold opacity-70">{noPhysio ? 'No physio' : isToday ? 'Today' : format(day, 'MMM')}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Panel 2: Physio */}
            <div className="border-b border-ink-100">
              <button
                type="button"
                onClick={() => !dayUnavailable && physiosLoaded && setOpenPanel('physio')}
                disabled={!physiosLoaded || dayUnavailable}
                className="w-full flex items-center gap-4 px-5 py-4 sm:px-8 sm:py-5 text-left hover:bg-ink-50/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                aria-expanded={openPanel === 'physio'}
              >
                <span className={cn(
                  'h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                  openPanel === 'physio' ? 'bg-primary-700 text-white' : 'bg-primary-50 text-primary-700'
                )}>
                  <Users className="h-5 w-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-ink-900">Choose a physio</p>
                  {openPanel !== 'physio' && (
                    <p className="text-xs text-primary-700 font-semibold mt-0.5">{selectedPhysioName}</p>
                  )}
                </div>
                <ChevronDown className={cn('h-5 w-5 text-ink-400 transition-transform shrink-0', openPanel === 'physio' && 'rotate-180')} />
              </button>
              {openPanel === 'physio' && (
                <div className="px-5 pb-5 sm:px-8 sm:pb-7 space-y-2.5">
                  {dayUnavailable ? (
                    <p role="status" className="text-sm text-ink-600 bg-warning-50 border border-warning-700/15 rounded-xl px-4 py-3">
                      No physio is available on {selectedWeekday}s. Please choose another date.
                    </p>
                  ) : (
                    <>
                      <button
                        onClick={() => { setSelectedPhysio('any'); setOpenPanel('slot'); }}
                        className={cn(
                          'w-full p-4 rounded-xl border-2 text-left flex items-center transition-all',
                          selectedPhysio === 'any'
                            ? 'bg-primary-50 border-primary-600 text-primary-900'
                            : 'border-ink-100 bg-white text-ink-600 hover:border-primary-300'
                        )}
                      >
                        <span className="h-10 w-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center mr-3 shrink-0">
                          <Users className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="font-bold">Any available physio</p>
                          <p className="text-xs opacity-70">We'll match you with the best fit</p>
                        </div>
                        {selectedPhysio === 'any' && <Check className="h-5 w-5 text-primary-700 ml-auto" />}
                      </button>
                      {availablePhysios.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => { setSelectedPhysio(p.id); setOpenPanel('slot'); }}
                          className={cn(
                            'w-full p-4 rounded-xl border-2 text-left flex items-center transition-all',
                            selectedPhysio === p.id
                              ? 'bg-primary-50 border-primary-600 text-primary-900'
                              : 'border-ink-100 bg-white text-ink-600 hover:border-primary-300'
                          )}
                        >
                          <span className="h-10 w-10 rounded-full bg-ink-800 text-white flex items-center justify-center mr-3 text-sm font-bold shrink-0">
                            {initials(p.name)}
                          </span>
                          <div>
                            <p className="font-bold">{p.name}</p>
                            <p className="text-xs opacity-70">{p.specialization}</p>
                          </div>
                          {selectedPhysio === p.id && <Check className="h-5 w-5 text-primary-700 ml-auto" />}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Panel 3: Time Slot */}
            <div>
              <button
                type="button"
                onClick={() => !dayUnavailable && physiosLoaded && setOpenPanel('slot')}
                disabled={!physiosLoaded || dayUnavailable}
                className="w-full flex items-center gap-4 px-5 py-4 sm:px-8 sm:py-5 text-left hover:bg-ink-50/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                aria-expanded={openPanel === 'slot'}
              >
                <span className={cn(
                  'h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                  openPanel === 'slot' ? 'bg-primary-700 text-white' : 'bg-primary-50 text-primary-700'
                )}>
                  <Clock className="h-5 w-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-ink-900">Choose a time slot</p>
                  {openPanel !== 'slot' && selectedSlot && (
                    <p className="text-xs text-primary-700 font-semibold mt-0.5">
                      {selectedSlot.start_time} – {selectedSlot.end_time}
                    </p>
                  )}
                </div>
                <ChevronDown className={cn('h-5 w-5 text-ink-400 transition-transform shrink-0', openPanel === 'slot' && 'rotate-180')} />
              </button>
              {openPanel === 'slot' && (
                <div className="px-5 pb-5 sm:px-8 sm:pb-7">
                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 text-primary-600 animate-spin" />
                    </div>
                  ) : slots.length === 0 ? (
                    <div className="text-center py-8 bg-paper rounded-2xl border border-ink-100">
                      <Calendar className="h-8 w-8 text-ink-300 mx-auto mb-3" />
                      <p className="font-bold text-ink-700 mb-1">No slots left for this date</p>
                      <p className="text-sm text-ink-400">Please pick another day, or call us at {clinic.phoneDisplay}.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                      {slots.map((slot, idx) => {
                        const unavailable = slot.available_capacity === 0 || slot.is_blocked;
                        const selected = selectedSlot?.start_time === slot.start_time;
                        return (
                          <button
                            key={idx}
                            disabled={unavailable}
                            onClick={() => setSelectedSlot(slot)}
                            className={cn(
                              'py-3 px-1 rounded-xl border-2 text-center transition-all',
                              selected
                                ? 'bg-primary-700 border-primary-700 text-white shadow-md shadow-primary-200'
                                : unavailable
                                  ? 'bg-ink-50 border-ink-50 text-ink-300 cursor-not-allowed'
                                  : 'border-ink-100 bg-white text-ink-700 hover:border-primary-400'
                            )}
                          >
                            <p className="text-[10px] font-bold uppercase tracking-wide opacity-80">
                              {unavailable ? 'Full' : `${slot.available_capacity} left`}
                            </p>
                            <p className="text-base font-extrabold leading-tight">{slot.start_time}</p>
                            <p className="text-[10px] font-semibold opacity-70">{slot.end_time}</p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-5 py-4 sm:px-8 sm:py-6 border-t border-ink-100 flex justify-end">
              <Button size="lg" iconRight={ArrowRight} disabled={!physiosLoaded || dayUnavailable || !selectedSlot} onClick={() => setStep(2)}>
                Your Details
              </Button>
            </div>
          </>
        )}

        {/* Step 2: Patient Details */}
        {step === 2 && (
          <div className="p-4 sm:p-8 md:p-12">
            <h3 className="text-lg sm:text-xl md:text-2xl font-extrabold text-ink-900 mb-5 sm:mb-8 flex items-center">
              <ClipboardList className="mr-3 h-6 w-6 text-primary-700" />
              Almost done — your details
            </h3>

            {/* Booking Summary — shown up front so users confirm what they picked */}
            <div className="bg-primary-50 border border-primary-100 p-4 sm:p-5 rounded-2xl mb-5 sm:mb-8 flex flex-wrap gap-x-8 gap-y-3 text-sm">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary-700" />
                <span className="font-bold text-ink-900">{format(new Date(selectedDate), 'EEE, MMM do')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary-700" />
                <span className="font-bold text-ink-900">{selectedSlot?.start_time} – {selectedSlot?.end_time}</span>
              </div>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-primary-700" />
                <span className="font-bold text-ink-900">{selectedPhysioName}</span>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="ml-auto text-primary-800 font-bold underline underline-offset-2 hover:text-primary-600 transition-colors"
              >
                Change
              </button>
            </div>

            <form onSubmit={handleBooking} className="space-y-4 sm:space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                <TextField
                  id="patient-name"
                  label="Full Name"
                  icon={User}
                  required
                  type="text"
                  autoComplete="name"
                  placeholder="Your full name"
                  value={formData.patient_name}
                  onChange={(e) => setFormData({ ...formData, patient_name: e.target.value })}
                />
                <TextField
                  id="patient-phone"
                  label="Phone Number"
                  icon={Phone}
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  hint="We'll send your confirmation on WhatsApp."
                  error={phoneTouched ? phoneError(formData.patient_phone) : undefined}
                  value={formData.patient_phone}
                  onBlur={() => setPhoneTouched(true)}
                  onChange={(e) => setFormData({ ...formData, patient_phone: e.target.value })}
                />
              </div>

              <TextField
                id="patient-ailment"
                label="Ailment / Condition"
                required
                type="text"
                placeholder="e.g., Lower Back Pain, Sports Injury"
                value={formData.ailment}
                onChange={(e) => setFormData({ ...formData, ailment: e.target.value })}
              />

              <TextArea
                id="patient-notes"
                label="Additional Notes"
                optional
                placeholder="Any specific details you'd like to share..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />

              <div className="pt-2 flex justify-between items-center">
                <Button variant="ghost" icon={ArrowLeft} onClick={() => setStep(1)}>Back</Button>
                <Button type="submit" size="lg" icon={CheckCircle2} loading={loading}>
                  Confirm Booking
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
