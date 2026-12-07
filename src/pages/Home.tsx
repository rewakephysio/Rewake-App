import { ArrowRight, Clock, Users, CalendarCheck, Phone } from 'lucide-react';
import { motion } from 'motion/react';
import { Button, Pill, SectionHeader, StatChip, StepItem, Card } from '../components/ui';
import ServiceCard from '../components/ServiceCard';
import TestimonialCard, { StarRow } from '../components/TestimonialCard';
import { services, testimonials, bookingSteps, bookingRules, clinic } from '../data/content';
import { fadeUp, fadeScale } from '../lib/motion';
import { asset } from '../lib/utils';

export default function Home() {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative py-16 lg:py-24 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <motion.div {...fadeUp}>
              <Pill tone="brand" dot pulse className="mb-6">Now accepting new patients</Pill>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-ink-900 leading-[1.1] mb-6">
                Move better. <br />
                Live <span className="text-primary-700 italic">pain-free</span>.
              </h1>
              <p className="text-lg text-ink-500 mb-8 leading-relaxed max-w-lg">
                Personalized physiotherapy in Pandikkad, Kerala. Book a session with our
                certified physios in under a minute — no registration required.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 mb-10">
                <Button to="/book" size="lg" iconRight={ArrowRight}>Book an Appointment</Button>
                <Button href={clinic.phoneHref} variant="secondary" size="lg" icon={Phone}>Call the Clinic</Button>
              </div>

              {/* Trust row */}
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <StarRow count={5} />
                  <span className="font-bold text-ink-800">Loved by patients</span>
                </div>
                <div className="text-ink-500"><span className="font-bold text-ink-800">2,000+</span> sessions delivered</div>
                <div className="text-ink-500">Open <span className="font-bold text-ink-800">{clinic.hours}</span></div>
              </div>
            </motion.div>

            <motion.div {...fadeScale} className="relative">
              <div className="aspect-[4/3] lg:aspect-square rounded-4xl overflow-hidden shadow-2xl shadow-ink-200/60">
                <img
                  src={asset('hero-physio.jpg')}
                  alt="Physiotherapist guiding a patient through recovery exercises"
                  className="w-full h-full object-cover"
                />
              </div>
              <StatChip
                icon={CalendarCheck}
                value="Same-week slots"
                label={`Book up to ${bookingRules.bookableDays} days ahead`}
                className="absolute -bottom-5 -left-5 hidden sm:flex"
              />
              <StatChip
                icon={Users}
                value="Professional and Certified Physios"
                className="absolute -top-4 -right-4 hidden lg:flex"
              />
            </motion.div>
          </div>
        </div>
        {/* Background accents */}
        <div className="absolute top-0 right-0 -translate-y-1/3 translate-x-1/3 w-[32rem] h-[32rem] bg-primary-100/60 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-96 h-96 bg-primary-200/40 rounded-full blur-3xl pointer-events-none" />
      </section>

      {/* Services */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="What we treat"
            title="Care for every kind of recovery"
            subtitle="From sports injuries to chronic pain, our physios build a treatment plan around you."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((s) => <ServiceCard key={s.title} service={s} />)}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader eyebrow="How it works" title="Booked in three simple steps" />
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {bookingSteps.map((step) => (
              <li key={step.num}>
                <StepItem num={step.num} title={step.title} desc={step.desc} className="h-full" />
              </li>
            ))}
          </ol>
          <div className="text-center mt-10">
            <Button to="/book" variant="ghost" iconRight={ArrowRight} className="text-primary-800">
              Start your booking
            </Button>
          </div>
        </div>
      </section>

      {/* Why us — stats band */}
      <section className="py-20 bg-ink-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <SectionHeader
                tone="dark"
                align="left"
                eyebrow="Why Rewake"
                title="Trusted care, close to home"
                subtitle="Our certified team combines evidence-based treatment with genuine, personal attention — so every session moves you closer to full recovery."
                className="mb-8"
              />
              <ul className="space-y-4">
                {[
                  { icon: Users, text: 'Certified, experienced physiotherapists' },
                  { icon: Clock, text: 'Flexible 90-minute sessions, Mon–Sat' },
                  { icon: CalendarCheck, text: 'Instant online booking — no sign-up needed' },
                ].map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3 text-white">
                    <span className="bg-primary-700/40 border border-primary-600/40 p-2 rounded-xl">
                      <Icon className="h-4 w-4 text-primary-300" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-semibold">{text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-5">
              {[
                { label: 'Years of Experience', value: '4+' },
                { label: 'Happy Patients', value: '2k+' },
                { label: 'Expert Physios', value: '10+' },
                { label: 'Recovery Programs', value: '15+' },
              ].map((stat) => (
                <Card key={stat.label} variant="dark" className="bg-ink-800/70 border-ink-700 text-center">
                  <p className="font-display text-4xl lg:text-5xl font-semibold text-primary-300 mb-2">{stat.value}</p>
                  <p className="text-xs text-ink-300 font-semibold uppercase tracking-wider">{stat.label}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader eyebrow="Testimonials" title="What our patients say">
            <div className="flex items-center justify-center gap-2">
              <StarRow count={5} size="h-5 w-5" />
              <span className="text-sm font-bold text-ink-700">Rated 5.0 on Google Reviews</span>
            </div>
          </SectionHeader>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => <TestimonialCard key={t.name} testimonial={t} />)}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-primary-700 rounded-4xl px-8 py-14 md:p-16 text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/30 rounded-full blur-3xl pointer-events-none" />
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-white mb-4 relative">
              Ready to start feeling better?
            </h2>
            <p className="text-primary-50 mb-8 max-w-md mx-auto relative">
              Your first session is one minute away. Pick a slot that works for you.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center relative">
              <Button to="/book" variant="inverse" size="lg">Book Your Session</Button>
              <Button href={clinic.phoneHref} variant="frosted" size="lg" icon={Phone}>{clinic.phoneDisplay}</Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
