import {
  Activity, HeartPulse, Bone, Baby, Accessibility, Dumbbell, type LucideIcon,
} from 'lucide-react';

/** Set to true to show the case study page again (navbar, footer and its URLs). */
export const showCaseStudy = false;

/** Google accounts that get admin access. Keep in sync with isAdminEmail() in firestore.rules. */
export const adminEmails = ['bineesh.m@gmail.com', 'rewakephysiotherapy@gmail.com'];

export const isAdminEmail = (email?: string | null) =>
  !!email && adminEmails.includes(email.toLowerCase());

export const clinic = {
  name: 'Rewake Physio & Rehab',
  phoneDisplay: '+91 90746 34870',
  phoneHref: 'tel:+919074634870',
  email: 'rewakephysiotherapy@gmail.com',
  addressLine: 'Highschool Padi, Melattur Road',
  addressArea: 'Pandikkad, PIN 676521, Kerala',
  hours: 'Mon–Sat, 9:30am–5:30pm',
  /**
   * Google Maps link sent to patients with their booking confirmation.
   * For an exact pin: open the clinic in Google Maps → Share → Copy link, and paste it here.
   */
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent('Rewake Physio & Rehab, Highschool Padi, Melattur Road, Pandikkad, Kerala 676521'),
};

export interface Service {
  icon: LucideIcon;
  title: string;
  desc: string;
}

export const services: Service[] = [
  { icon: Dumbbell, title: 'Sports Injury Rehab', desc: 'Get back in the game with targeted recovery programs for athletes.' },
  { icon: Bone, title: 'Post-Surgery Recovery', desc: 'Structured rehabilitation to rebuild strength and mobility safely.' },
  { icon: Activity, title: 'Chronic Pain Management', desc: 'Long-term relief for back, neck, and joint pain through guided therapy.' },
  { icon: Baby, title: 'Pediatric Physiotherapy', desc: 'Gentle, playful therapy supporting healthy development in children.' },
  { icon: Accessibility, title: 'Geriatric Care', desc: 'Keeping seniors mobile, independent, and confident in daily life.' },
  { icon: HeartPulse, title: 'Neuro Rehabilitation', desc: 'Specialized care for stroke recovery and neurological conditions.' },
];

export interface Testimonial {
  name: string;
  rating: number;
  text: string;
  context: string;
}

// PLACEHOLDER testimonials — replace with real Google reviews from the
// clinic's business profile (name, rating, text).
export const testimonials: Testimonial[] = [
  {
    name: 'Muhammed S.',
    rating: 5,
    text: 'Excellent treatment and very friendly staff. My back pain improved within a few sessions. Highly recommend Rewake to anyone in Pandikkad.',
    context: 'Back pain treatment',
  },
  {
    name: 'Fathima R.',
    rating: 5,
    text: 'Very professional physios who take time to explain everything. The exercises they gave me made a real difference after my knee surgery.',
    context: 'Post-surgery recovery',
  },
  {
    name: 'Anoop K.',
    rating: 5,
    text: 'Clean facility, easy booking, and genuine care. My father is walking comfortably again after his sessions here. Thank you Rewake team!',
    context: 'Geriatric care',
  },
];

export const bookingSteps = [
  { num: 1, title: 'Pick a date & physio', desc: 'Choose a day that suits you and your preferred therapist — or let us assign one.' },
  { num: 2, title: 'Choose a time slot', desc: 'See real-time availability and grab a slot that fits your schedule.' },
  { num: 3, title: 'Confirm your details', desc: 'Just your name and phone number — no account or registration needed.' },
];

/** Booking engine defaults — shared by the booking page and the case study. */
export const bookingRules = {
  clinicStart: '09:30',
  clinicEnd: '17:30',
  slotMinutes: 60, // 1-hour slots: 9:30, 10:30 … 16:30
  bookableDays: 6, // working days shown in the date picker (Sundays are skipped)
  closedDay: 'Sunday',
};
