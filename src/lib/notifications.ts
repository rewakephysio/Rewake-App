import { format, parseISO } from 'date-fns';
import { Booking } from '../types';
import { clinic } from '../data/content';

/**
 * WhatsApp messages from the clinic to patients.
 *
 * These open WhatsApp (wa.me) with the text prefilled and the admin taps Send.
 * To switch to fully automatic sending later, replace the body of `deliver`
 * (e.g. call a Cloud Function) — the message builders and callers stay the same.
 *
 * New-booking alerts to the clinic are sent automatically by the Cloud
 * Function in functions/index.js, not from here.
 */

export type NotificationKind = 'confirmed' | 'cancelled';

/** Normalises an Indian number to the digits wa.me expects (country code, no +). */
export function toWhatsAppNumber(phone: string) {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.length === 10 ? `91${digits}` : digits;
}

function prettyDate(date: string) {
  try {
    return format(parseISO(date), 'EEEE, d MMMM yyyy');
  } catch {
    return date;
  }
}

function bookingPageUrl() {
  return `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}/book`;
}

export function buildMessage(kind: NotificationKind, booking: Booking, physioName: string) {
  const when = `${prettyDate(booking.date)}, ${booking.start_time} – ${booking.end_time}`;

  switch (kind) {
    case 'confirmed':
      return [
        `Hello ${booking.patient_name},`,
        '',
        `Your physiotherapy appointment at ${clinic.name} is confirmed. ✅`,
        '',
        // *text* shows as bold in WhatsApp
        `Date: *${prettyDate(booking.date)}*`,
        `Time: *${booking.start_time} – ${booking.end_time}*`,
        `Physio: *${physioName}*`,
        '',
        `Address: ${clinic.addressLine}, ${clinic.addressArea}`,
        `Location: ${clinic.mapsUrl}`,
        '',
        'Please reply to this message if you need to make any change. See you soon!',
      ].join('\n');

    case 'cancelled':
      return [
        `Hello ${booking.patient_name},`,
        '',
        `We're sorry — the slot you requested (${when}) has already been taken by another patient.`,
        '',
        'We apologise for the inconvenience caused.',
        '',
        `Please select any available slot here: ${bookingPageUrl()}`,
        '',
        `Or reply to this message and we'll help you find a time.`,
        '',
        `— ${clinic.name}`,
      ].join('\n');
  }
}

export function whatsAppLink(phone: string, message: string) {
  return `https://wa.me/${toWhatsAppNumber(phone)}?text=${encodeURIComponent(message)}`;
}

/** Sends one message. Returns false if the browser blocked the WhatsApp window. */
function deliver(phone: string, message: string): boolean {
  const win = window.open(whatsAppLink(phone, message), '_blank');
  return win !== null;
}

/** Tells the patient their booking was approved or cancelled. */
export function notifyPatient(kind: 'confirmed' | 'cancelled', booking: Booking, physioName: string) {
  return deliver(booking.patient_phone, buildMessage(kind, booking, physioName));
}

