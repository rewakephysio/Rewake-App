/**
 * Case study content — copy, facts, token tables and image paths only (no JSX).
 * Token values here mirror src/index.css and Tailwind v4.2.2's default theme.
 * The page reads the live CSS variable where one exists and shows this value
 * only as a fallback, so a drift between this file and the CSS is visible.
 */
import {
  Search, Users, CalendarCheck, MessageCircle, LayoutDashboard,
  ShieldCheck, Eye, Keyboard, Type, Layers, MousePointerClick,
  ListChecks, Image as ImageIcon, CircleSlash, Rows3, BadgeCheck,
  type LucideIcon,
} from 'lucide-react';

export const CASE_STUDY_YEAR = 2026;

export const images = {
  hero: 'hero-physio.jpg',
  cta: 'about-clinic.jpg',
  desktopCapture: 'case-study/desktop-home.jpg',
  storyboardBig: 'case-study/storyboard-big-picture.jpg',
  storyboardClose: 'case-study/storyboard-close-up.jpg',
};

export const meta = {
  product: 'Rewake Physio & Rehab',
  tagline: 'A clinic booking flow that feels as calm as the clinic.',
  summary:
    'Rewake is a single-clinic physiotherapy practice in Pandikkad, Kerala, whose patients book on phones between work and family. This redesign turned a generic template into a two-step, sign-up-free booking flow on a deliberately small design system.',
  facts: [
    { label: 'Role', value: 'Product design & front-end build' },
    { label: 'Platform', value: 'Responsive web — mobile-first patients, desktop admin' },
    { label: 'Stack', value: 'React 19 · Tailwind CSS v4 · Firebase' },
    { label: 'Market', value: 'Pandikkad, Malappuram — Kerala, India' },
  ],
  primaryAction: 'Book a session',
};

/** Product facts shown as floating chips — each is enforced by the code. */
export const heroStats = [
  { value: '2 steps', label: 'from home screen to confirmed' },
  { value: '0 sign-ups', label: 'patients never create an account' },
];

export const toc = [
  { id: 'overview', label: 'Overview' },
  { id: 'research', label: 'Research' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'storyboards', label: 'Storyboards' },
  { id: 'findings', label: 'Findings' },
  { id: 'screens', label: 'Screens' },
  { id: 'design-system', label: 'Design system' },
  { id: 'accessibility', label: 'Accessibility' },
  { id: 'takeaways', label: 'Takeaways' },
];

export const sections = {
  overview: {
    eyebrow: 'Overview',
    title: 'One clinic, one job: get people into a session',
    subtitle: 'Every screen either answers a patient question or moves them one step closer to a booked slot.',
  },
  research: {
    eyebrow: 'Research',
    title: 'Who we designed for, and what got in their way',
    subtitle: 'A requirements review, a heuristic audit and a small-screen walkthrough shaped every decision below.',
  },
  architecture: {
    eyebrow: 'Information architecture',
    title: 'Six branches, and every one leads back to Book',
    subtitle: 'The site is shallow on purpose: no screen is more than one tap from the booking flow.',
  },
  storyboards: {
    eyebrow: 'Storyboards',
    title: 'From a sore knee to a confirmed Thursday slot',
    subtitle: 'Two sketches — the real-world journey and the thumb journey — kept the flow grounded in context.',
  },
  findings: {
    eyebrow: 'Usability findings',
    title: 'Four problems the walkthrough surfaced, four specific fixes',
    subtitle: 'Each finding names the evidence; each response names the exact UI change that shipped.',
  },
  screens: {
    eyebrow: 'Screens',
    title: 'The flow, end to end, on the devices patients actually use',
    subtitle: 'A real desktop capture, the mobile journey in order, and three production cards rendered live.',
  },
  designSystem: {
    eyebrow: 'Design system',
    title: 'A deliberately small system: one accent, one neutral ramp, three radii',
    subtitle: 'Every value on this page is a real theme token read from the running app — nothing is mocked.',
  },
  accessibility: {
    eyebrow: 'Accessibility',
    title: 'Contrast is computed, not claimed',
    subtitle: 'The ratios below are calculated in your browser from the live token values each time this page renders.',
  },
  takeaways: {
    eyebrow: 'Takeaways',
    title: 'What held up, and what comes next',
    subtitle: 'The redesign shipped; these are the lessons and the next five pieces of work.',
  },
};

export const overview = {
  body:
    'Rewake Physio & Rehab treats sports injuries, post-surgery recovery, chronic pain, children and older adults from a single clinic on Melattur Road. Before this work, booking meant a phone call during clinic hours or a generic template site whose booking link sat among five equal menu items. The goal was simple to state: a patient on a mid-range Android phone should get from "my knee hurts" to "I have a slot on Thursday" without an account, a password or a callback — and the clinic should see that booking the moment it lands.',
  loops: [
    { icon: Search, verb: 'Discover', copy: 'The home page answers "can they treat this?" with six service cards before asking for anything.' },
    { icon: Users, verb: 'Choose', copy: 'Patients pick a date and a physio — or "Any available physio" when they just want the soonest slot.' },
    { icon: CalendarCheck, verb: 'Book', copy: 'Live slot availability and a summary strip mean nobody submits a time they did not intend.' },
    { icon: MessageCircle, verb: 'Confirm', copy: 'Staff send a prefilled WhatsApp confirmation, the channel patients already check most.' },
    { icon: LayoutDashboard, verb: 'Manage', copy: 'The admin dashboard streams bookings in real time with status, search, and Excel export.' },
  ] as { icon: LucideIcon; verb: string; copy: string }[],
};

export const research = {
  method:
    'No formal interviews were run for this release, and this page does not pretend otherwise. Research combined a review of the clinic’s Business Requirements Document (v1.0, April 2026), a heuristic audit of the existing build against Nielsen’s ten heuristics, and a complete booking walkthrough on a 360px-wide Android viewport.',
  painPoints: [
    { title: 'The header asked the wrong question', body: 'A "User / Admin" role switcher sat where patients look for the main action, while Book was one of five equal text links.' },
    { title: 'Progress without names', body: 'The booking stepper showed only 1–2–3, so on step two nothing said personal details came next.' },
    { title: 'An empty time-slot step', body: 'With no physios seeded the slot grid rendered blank, and after one stored booking every other time on that date vanished.' },
    { title: 'Contact details you could not tap', body: 'The clinic phone number and email were plain text, so mobile users had to copy them by hand.' },
  ],
  persona: {
    initials: 'SK',
    name: 'Shameera K.',
    age: 41,
    occupation: 'Primary-school teacher',
    location: 'Pandikkad, Malappuram',
    label: 'Proto-persona — assembled from the BRD and the clinic context; to be validated in interviews.',
    quote: 'I just want to see which afternoon is free and get a WhatsApp saying it’s fixed — not wait on hold between classes.',
    goals: [
      'Book around school hours from her phone, in one sitting',
      'Know which physio she will see and what they specialise in',
      'Receive a confirmation she can forward to family',
    ],
    frustrations: [
      'Calling during the day when the line is busy or she is teaching',
      'Sites that demand an account and password for a single visit',
      'Not knowing whether a booking actually went through',
    ],
  },
  journey: [
    { stage: 'Trigger', action: 'Knee pain after a fall on the school stairs; asks family, searches for a physio nearby.', emotion: 'Anxious', tone: 'warning', opportunity: 'Lead with services and reassurance, with a call button one tap away.' },
    { stage: 'Explore', action: 'Scans services and physio profiles to check the clinic treats knees.', emotion: 'Unsure', tone: 'neutral', opportunity: 'Show specialisation, working days and hours on every physio card.' },
    { stage: 'Book', action: 'Picks Thursday, "Any available physio" and the 15:00 slot.', emotion: 'Focused', tone: 'brand', opportunity: 'Labelled steps, remaining-capacity badges and hidden past times.' },
    { stage: 'Confirm', action: 'Enters name and phone, taps Confirm, sees the booked screen.', emotion: 'Relieved', tone: 'success', opportunity: 'Summary before commit, phone validation, and a printable confirmation.' },
    { stage: 'Attend', action: 'Receives the clinic’s WhatsApp confirmation and arrives for the session.', emotion: 'Confident', tone: 'success', opportunity: 'Automated day-before reminders — the top item in next steps.' },
  ] as { stage: string; action: string; emotion: string; tone: 'warning' | 'neutral' | 'brand' | 'success'; opportunity: string }[],
};

export const architecture = {
  intro:
    'Six top-level branches mirror the routes in the router. Book is the only branch styled in brand cyan because it is the only branch every other branch points to — hero buttons, physio cards, the header, the footer and the raised centre button in the mobile bottom nav.',
  root: 'rewake app',
  branches: [
    { label: 'Home', kind: 'support', children: ['Hero & call', 'Services', 'How it works', 'Testimonials'] },
    { label: 'About', kind: 'support', children: ['Clinic story', 'Values', 'Stats'] },
    { label: 'Physios', kind: 'support', children: ['Physio cards', '→ Book a session'] },
    { label: 'Book', kind: 'primary', children: ['1 · Date, physio & slot', '2 · Your details', 'Confirmed'] },
    { label: 'Contact', kind: 'support', children: ['Call', 'Email', 'Visit', 'Message form'] },
    { label: 'Admin', kind: 'staff', children: ['Google sign-in', 'Bookings', 'Physios', 'Slots'] },
  ] as { label: string; kind: 'primary' | 'support' | 'staff'; children: string[] }[],
  insight: 'Because every branch ends in the same two-step flow, a patient learns the booking pattern once and meets it identically from any entry point.',
};

export const storyboards = [
  {
    id: 'big-picture',
    title: 'Big picture',
    image: images.storyboardBig,
    alt: 'Six-panel sketch: Shameera feels knee pain at school, searches at home, books on her phone, gets a WhatsApp confirmation and attends a session.',
    frames: [
      'Shameera twists her knee on the school stairs during a break.',
      'That evening at home, she searches for a physio near Pandikkad on her phone.',
      'The home page lists knee and post-injury care, with same-week slots.',
      'She books Thursday 15:00 with any available physio — no account needed.',
      'Clinic staff send a WhatsApp confirmation she forwards to her husband.',
      'On Thursday a physio guides her through her first strengthening session.',
    ],
  },
  {
    id: 'close-up',
    title: 'Close-up',
    image: images.storyboardClose,
    alt: 'Six-panel sketch of a thumb moving through the booking screens on a phone.',
    frames: [
      'Her thumb taps the raised Book button in the centre of the bottom nav.',
      'She taps "Thu 1" in the date row; today is marked so she can orient.',
      'She keeps "Any available physio" selected — the soonest slot matters most.',
      'She taps 15:00, which shows "1 left"; earlier times today are hidden.',
      'She types her name and number; the summary strip shows what she picked.',
      '"You’re booked!" confirms the date, time and physio, with a print option.',
    ],
  },
];

export const findings = [
  {
    finding: 'In the original header a "User / Admin" dropdown occupied the primary-action position, and Book was one of five equal-weight text links with nothing to set it apart.',
    response: 'Replaced the switcher with a filled "Book Now" button, moved admin to a 20px shield icon, and raised Book as the centre action in the mobile bottom nav.',
  },
  {
    finding: 'The stepper showed bare numbers (1–2–3); on the time-slot step there was no cue that personal details were next, or how far away confirmation was.',
    response: 'Labelled every step — "Appointment" (date, physio & slot), "Your Details" — with check marks on completed steps and a summary strip on step two.',
  },
  {
    finding: 'The slot step rendered empty when the physio roster was empty, and once a date had one stored booking every other time disappeared from the grid.',
    response: 'Always generate the 09:00–17:00 grid of 90-minute slots, overlay stored slots by start time, hide past times today, and show an empty state with a way back.',
  },
  {
    finding: 'The phone field accepted any text, so a mistyped number silently meant the WhatsApp confirmation could never reach the patient.',
    response: 'Validate a 10-digit mobile on blur, show the error in danger-700 with an icon, and link it to the input through aria-describedby.',
  },
];

export const screens = {
  desktopCaption: 'Home page at 1440px — a real capture of the production build, not a mockup.',
  desktopUrl: 'rewake.app',
  mobileIntro: 'The primary flow in journey order, followed by the two screens where the booking pays off.',
  specimensIntro: 'Three production cards imported from src/components and rendered live with sample data.',
};

/* ------------------------------------------------------------------ */
/* Design system — values mirror src/index.css and Tailwind v4.2.2    */
/* ------------------------------------------------------------------ */

export interface Swatch { token: string; hex: string; usage: string; dark?: boolean }

export const colourGroups: { name: string; note: string; swatches: Swatch[] }[] = [
  {
    name: 'Brand',
    note: 'One accent hue, anchored to the logo cyan #05A9CE. Text and buttons use 700 and up.',
    swatches: [
      { token: '--color-primary-50', hex: '#ecf9fc', usage: 'Selected tiles, brand pills, summary strips' },
      { token: '--color-primary-100', hex: '#d0f1f8', usage: 'Pill borders, icon halos' },
      { token: '--color-primary-300', hex: '#6dd1e8', usage: 'Numbers and eyebrows on dark surfaces' },
      { token: '--color-primary-500', hex: '#05a9ce', usage: 'Logo cyan — decorative only, never text', dark: true },
      { token: '--color-primary-600', hex: '#048cac', usage: 'Focus ring, flow connectors', dark: true },
      { token: '--color-primary-700', hex: '#04708a', usage: 'Primary buttons, links, eyebrows', dark: true },
      { token: '--color-primary-800', hex: '#06586c', usage: 'Hover state, pill text', dark: true },
    ],
  },
  {
    name: 'Neutrals',
    note: 'One cool ramp anchored to the logo near-black #050708. ink-400 is the lightest text step.',
    swatches: [
      { token: '--color-paper', hex: '#f7fafb', usage: 'Page background' },
      { token: '--color-ink-100', hex: '#e3e7e9', usage: 'Card borders and dividers' },
      { token: '--color-ink-400', hex: '#627177', usage: 'Captions and hints', dark: true },
      { token: '--color-ink-500', hex: '#4f5d64', usage: 'Secondary body copy', dark: true },
      { token: '--color-ink-700', hex: '#2c353a', usage: 'Form labels, strong body', dark: true },
      { token: '--color-ink-900', hex: '#0c1113', usage: 'Headings, footer, dark bands', dark: true },
    ],
  },
  {
    name: 'Status',
    note: 'Three hues, each with one text-safe shade.',
    swatches: [
      { token: '--color-success-700', hex: '#047857', usage: 'Completed bookings, active physios', dark: true },
      { token: '--color-warning-400', hex: '#fbbf24', usage: 'Star ratings (paired with a text label)' },
      { token: '--color-warning-700', hex: '#b45309', usage: 'Duplicate-booking badge text', dark: true },
      { token: '--color-danger-600', hex: '#dc2626', usage: 'Error borders, retry button', dark: true },
      { token: '--color-danger-700', hex: '#b91c1c', usage: 'Error messages, cancelled status', dark: true },
    ],
  },
  {
    name: 'Status tints',
    note: 'Backgrounds for status pills and alerts.',
    swatches: [
      { token: '--color-success-50', hex: '#ecfdf5', usage: 'Completed pill background' },
      { token: '--color-warning-50', hex: '#fffbeb', usage: 'Duplicate badge background' },
      { token: '--color-danger-50', hex: '#fef2f2', usage: 'Error alert and cancelled pill' },
    ],
  },
];

export const typeface = {
  display: { family: 'Fraunces', token: '--font-display', note: 'A soft optical-size serif for headings — warm without feeling clinical.' },
  sans: { family: 'Plus Jakarta Sans', token: '--font-sans', note: 'A geometric sans with open counters that stays legible at 12px on low-DPI Android screens.' },
  weights: [
    { weight: 400, name: 'Regular', usage: 'Body copy' },
    { weight: 600, name: 'Semibold', usage: 'Display headings, nav links' },
    { weight: 700, name: 'Bold', usage: 'Buttons, labels, eyebrows' },
    { weight: 800, name: 'Extrabold', usage: 'Card titles, key values' },
  ],
};

/** Each row's className is exactly what the product uses for that role. */
export const typeScale = [
  { role: 'Display', token: 'text-6xl', size: '3.75rem / 60px', weight: 600, lineHeight: '1.1', tracking: '0', family: 'display', className: 'font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.1]', sample: 'Move better. Live pain-free.' },
  { role: 'Page title', token: 'text-5xl', size: '3rem / 48px', weight: 600, lineHeight: '1', tracking: '0', family: 'display', className: 'font-display text-4xl md:text-5xl font-semibold', sample: 'Book your session' },
  { role: 'Section title', token: 'text-4xl', size: '2.25rem / 36px', weight: 600, lineHeight: '1.11', tracking: '0', family: 'display', className: 'font-display text-3xl md:text-4xl font-semibold', sample: 'What our patients say' },
  { role: 'Card title', token: 'text-lg', size: '1.125rem / 18px', weight: 800, lineHeight: '1.56', tracking: '0', family: 'sans', className: 'text-lg font-extrabold', sample: 'Post-Surgery Recovery' },
  { role: 'Body', token: 'text-base', size: '1rem / 16px', weight: 400, lineHeight: '1.625', tracking: '0', family: 'sans', className: 'text-base leading-relaxed', sample: 'Personalized physiotherapy in Pandikkad, Kerala.' },
  { role: 'Caption', token: 'text-sm', size: '0.875rem / 14px', weight: 400, lineHeight: '1.43', tracking: '0', family: 'sans', className: 'text-sm', sample: 'Showing availability for Thursday, October 1st' },
  { role: 'Eyebrow', token: 'text-xs', size: '0.75rem / 12px', weight: 700, lineHeight: '1.33', tracking: '0.1em', family: 'sans', className: 'text-xs font-bold uppercase tracking-widest', sample: 'Online booking' },
  { role: 'Button', token: 'text-sm', size: '0.875rem / 14px', weight: 700, lineHeight: '1.43', tracking: '0', family: 'sans', className: 'text-sm font-bold', sample: 'Confirm Booking' },
];

/** Tailwind v4 base unit: --spacing = 0.25rem. Steps are multiples of it. */
export const spacingScale = [
  { step: 1, px: 4, usage: 'Icon-to-text in badges' },
  { step: 2, px: 8, usage: 'Icon gap inside buttons' },
  { step: 3, px: 12, usage: 'Chip rows, list spacing' },
  { step: 4, px: 16, usage: 'Input padding, page gutter on mobile' },
  { step: 5, px: 20, usage: 'Compact card padding' },
  { step: 6, px: 24, usage: 'Card grid gaps' },
  { step: 8, px: 32, usage: 'Roomy card padding' },
  { step: 12, px: 48, usage: 'Section header to content' },
  { step: 20, px: 80, usage: 'Vertical section padding' },
];

export const radii = [
  { token: '--radius-xl', className: 'rounded-xl', value: '0.75rem / 12px', usage: 'Inputs, icon badges, badges' },
  { token: '--radius-2xl', className: 'rounded-2xl', value: '1rem / 16px', usage: 'Cards, slot tiles, stat chips' },
  { token: '--radius-4xl', className: 'rounded-4xl', value: '2rem / 32px', usage: 'Hero media, booking panel, CTA band' },
  { token: 'rounded-full', className: 'rounded-full', value: '9999px', usage: 'Buttons, pills, avatars' },
];

export const elevation = {
  philosophy: 'Borders first, no shadow by default. A shadow means the element floats above the page or is the one thing to press.',
  levels: [
    { level: 0, name: 'Flat', className: 'border border-ink-100', token: 'border ink-100', value: '1px solid #e3e7e9', usage: 'Every resting card' },
    { level: 1, name: 'Raised', className: 'border border-ink-100 shadow-sm', token: '--shadow-sm', value: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)', usage: 'Step cards, active segment' },
    { level: 2, name: 'Pressable', className: 'shadow-lg shadow-primary-200', token: '--shadow-lg', value: '0 10px 15px -3px, 0 4px 6px -4px — tinted primary-200', usage: 'Primary buttons, card hover' },
    { level: 3, name: 'Floating', className: 'shadow-xl', token: '--shadow-xl', value: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)', usage: 'Stat chips, modals, booked screen' },
    { level: 4, name: 'Hero', className: 'shadow-2xl', token: '--shadow-2xl', value: '0 25px 50px -12px rgb(0 0 0 / 0.25)', usage: 'Hero photography, device frames' },
  ],
};

export const buttonStates = [
  { name: 'Hover', body: 'Primary deepens from primary-700 to primary-800 over 150ms; secondary swaps its border to primary-400.' },
  { name: 'Focus', body: 'A 2px primary-600 outline with a 2px offset — 3.9:1 against white — on keyboard focus only.' },
  { name: 'Active', body: 'Every button scales to 0.98 while pressed, so taps register even before navigation.' },
];

export const motion = [
  { token: '--default-transition-duration', value: '150ms · cubic-bezier(0.4, 0, 0.2, 1)', source: 'CSS', usage: 'Hover colour, border and lift on every interactive element', demo: 'hover' },
  { token: 'motionTokens.enter', value: '600ms · ease-out (0, 0, 0.2, 1)', source: 'src/lib/motion.ts', usage: 'Hero and About entrance: fade up 16px', demo: 'enter' },
  { token: 'motionTokens.stagger', value: '80ms per item', source: 'src/lib/motion.ts', usage: 'Physio cards cascade in on the team page', demo: 'stagger' },
  { token: '--animate-spin', value: '1s linear infinite', source: 'CSS', usage: 'Loading slots, saving a booking, signing in', demo: 'spin' },
] as { token: string; value: string; source: string; usage: string; demo: 'hover' | 'enter' | 'stagger' | 'spin' }[];

export const patterns = [
  { icon: Type, name: 'Eyebrow + statement heading', body: 'A 12px uppercase eyebrow over a Fraunces headline opens every section, on every page.' },
  { icon: Layers, name: 'Icon card grid', body: 'Services, values and contact methods share one card: icon badge, extrabold title, one line.' },
  { icon: ImageIcon, name: 'Photo with floating chips', body: 'Real clinic photography carries white stat chips at its corners to add facts without clutter.' },
  { icon: MousePointerClick, name: 'Selection tile with check', body: 'Physio choices and time slots use a 2px border that turns brand on select, plus a check.' },
  { icon: ListChecks, name: 'Summary before commit', body: 'A tinted strip restates date, time and physio above the final form, with a Change link.' },
  { icon: CircleSlash, name: 'Empty state with a way back', body: 'When nothing is available, say so plainly and offer the next action and the phone number.' },
] as { icon: LucideIcon; name: string; body: string }[];

export const breakpoints = [
  { name: 'base', min: '0', behaviour: 'Single column, bottom nav with a raised Book button, 16px gutters.' },
  { name: 'sm', min: '640px', behaviour: 'Service cards go two-up; hero buttons sit side by side.' },
  { name: 'md', min: '768px', behaviour: 'Steps, testimonials and footer go three- and four-up.' },
  { name: 'lg', min: '1024px', behaviour: 'Desktop nav replaces the bottom nav; hero splits into two columns.' },
  { name: 'xl', min: '1280px', behaviour: 'Content caps at max-w-7xl (80rem) and centres.' },
];

export const accessibility = {
  icon: ShieldCheck,
  commitments: [
    { icon: Eye, text: 'Every text pair meets 4.5:1. The audit darkened ink-400 from #6C7B83 (4.2:1 on paper) to #627177 (4.8:1).' },
    { icon: Keyboard, text: 'A visible 2px primary-600 focus ring on every control; the audit moved it off primary-500, which was 2.8:1.' },
    { icon: BadgeCheck, text: 'Every input has a programmatic label, and errors are tied to their field with aria-describedby and aria-invalid.' },
    { icon: Rows3, text: 'Motion respects prefers-reduced-motion in both CSS transitions and motion/react entrances.' },
  ] as { icon: LucideIcon; text: string }[],
  footnote: 'WCAG 2.2 AA: 4.5:1 for normal text, 3:1 for large text (24px, or 18.66px bold) and for UI components such as focus indicators.',
  /** fg / bg are CSS variable names; ratios are computed live on the page. */
  pairs: [
    { name: 'Headings on paper', fg: '--color-ink-900', bg: '--color-paper', level: 'normal', sample: 'Book your session' },
    { name: 'Body on white', fg: '--color-ink-500', bg: '#ffffff', level: 'normal', sample: 'Three quick steps' },
    { name: 'Captions on paper', fg: '--color-ink-400', bg: '--color-paper', level: 'normal', sample: 'Book up to 7 days ahead' },
    { name: 'Primary button', fg: '#ffffff', bg: '--color-primary-700', level: 'normal', sample: 'Book Now' },
    { name: 'Links on white', fg: '--color-primary-700', bg: '#ffffff', level: 'normal', sample: 'Start your booking' },
    { name: 'Brand pill', fg: '--color-primary-800', bg: '--color-primary-50', level: 'normal', sample: 'Confirmed' },
    { name: 'Stats on dark', fg: '--color-primary-300', bg: '--color-ink-900', level: 'large', sample: '2k+' },
    { name: 'Error message', fg: '--color-danger-700', bg: '--color-danger-50', level: 'normal', sample: 'Cancelled' },
    { name: 'Success pill', fg: '--color-success-700', bg: '--color-success-50', level: 'normal', sample: 'Completed' },
    { name: 'Warning badge', fg: '--color-warning-700', bg: '--color-warning-50', level: 'normal', sample: 'Duplicate' },
    { name: 'Focus ring', fg: '--color-primary-600', bg: '#ffffff', level: 'ui', sample: 'Focus' },
  ] as { name: string; fg: string; bg: string; level: 'normal' | 'large' | 'ui'; sample: string }[],
};

export const takeaways = [
  'A small token set turned the rebrand to the logo colours into a find-and-replace, not a rewrite.',
  'The worst usability problem was a data bug, not a layout choice — the slot grid needed fixing before it needed styling.',
  'Contrast audits should change tokens, not components: one hex edit fixed every caption in the app.',
  'Building the case study from production components exposed drift that screenshots would have hidden.',
];

export const nextSteps = [
  'Validate the proto-persona with five patient interviews at the clinic front desk.',
  'Send automated WhatsApp reminders the day before each session.',
  'Wrap booking creation and the capacity decrement in a single Firestore transaction.',
  'Give patients a reschedule-or-cancel link in their confirmation message.',
  'Replace placeholder testimonials with verified Google reviews.',
];

export const cta = {
  title: 'See it working, then book a real slot',
  body: 'Everything on this page is running in the app you are using right now.',
  primary: 'Open the app',
  secondary: 'Start booking',
};
