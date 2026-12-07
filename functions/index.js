/**
 * Sends the clinic a WhatsApp message whenever a patient books, using
 * CallMeBot (https://www.callmebot.com/blog/free-api-whatsapp-messages/).
 *
 * The CallMeBot key is stored as a Firebase secret, never in the website:
 *   firebase functions:secrets:set CALLMEBOT_API_KEY
 */
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { defineSecret } from 'firebase-functions/params';
import { logger } from 'firebase-functions';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

/** WhatsApp number that receives the alerts. It must be the phone that activated CallMeBot. */
const CLINIC_WHATSAPP = '+919074634870';

/** The app's Firestore database (not the "(default)" one). */
const DATABASE_ID = 'physio-db';

/**
 * Must match the location of the physio-db database
 * (Firebase Console → Firestore → physio-db → Location).
 * nam5 → us-central1, eur3 → europe-west1, otherwise use the same region name.
 */
const DATABASE_REGION = 'us-central1';

const CALLMEBOT_API_KEY = defineSecret('CALLMEBOT_API_KEY');

initializeApp();
const db = getFirestore(DATABASE_ID);

function prettyDate(isoDate) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

async function physioName(physioId) {
  if (!physioId || physioId === 'any') return 'Any available physio';
  const snap = await db.collection('physios').doc(physioId).get();
  return snap.exists ? snap.get('name') : 'Any available physio';
}

function buildMessage(b, physio) {
  return [
    '🔔 New booking request – Rewake Physio',
    '',
    `Patient: ${b.patient_name}`,
    `Phone: ${b.patient_phone}`,
    `When: ${prettyDate(b.date)}, ${b.start_time} – ${b.end_time}`,
    `Physio: ${physio}`,
    `Condition: ${b.ailment}`,
    ...(b.notes ? [`Notes: ${b.notes}`] : []),
    '',
    'Approve or reject it in the admin dashboard.',
  ].join('\n');
}

export const notifyClinicOfBooking = onDocumentCreated(
  {
    document: 'bookings/{bookingId}',
    database: DATABASE_ID,
    region: DATABASE_REGION,
    secrets: [CALLMEBOT_API_KEY],
    timeoutSeconds: 30,
    maxInstances: 5,
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;
    const booking = snap.data();
    if (booking.status !== 'pending') return;

    const text = buildMessage(booking, await physioName(booking.physio_id));
    const url = 'https://api.callmebot.com/whatsapp.php?' + new URLSearchParams({
      phone: CLINIC_WHATSAPP,
      text,
      apikey: CALLMEBOT_API_KEY.value(),
    });

    let ok = false;
    let detail = '';
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
      detail = (await res.text()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
      // CallMeBot can answer 200 with an error message in the body.
      ok = res.ok && !/\berror\b|invalid|not (yet )?activated/i.test(detail);
    } catch (err) {
      detail = err instanceof Error ? err.message : String(err);
    }

    if (ok) {
      logger.info('Clinic notified on WhatsApp', { bookingId: event.params.bookingId });
    } else {
      logger.error('CallMeBot failed', { bookingId: event.params.bookingId, detail });
    }

    // Recorded on the booking so the admin dashboard can show whether the alert went out.
    await snap.ref.update(
      ok
        ? { clinic_alert_sent_at: FieldValue.serverTimestamp(), clinic_alert_error: FieldValue.delete() }
        : { clinic_alert_error: detail || 'Unknown error' }
    );
  }
);
