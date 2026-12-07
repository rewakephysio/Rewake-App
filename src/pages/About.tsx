import { Award, Heart, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import Logo from '../components/Logo';
import { Card, IconBadge } from '../components/ui';
import { fadeUp, fadeScale } from '../lib/motion';
import { asset } from '../lib/utils';

export default function About() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-center mb-24">
        <motion.div {...fadeUp}>
          <p className="text-xs font-bold text-primary-700 uppercase tracking-widest mb-3">About us</p>
          <h1 className="font-display text-4xl lg:text-5xl font-semibold text-ink-900 mb-6 leading-tight">
            Dedicated to your <span className="text-primary-700 italic">well-being</span>
          </h1>
          <p className="text-lg text-ink-500 mb-10 leading-relaxed">
            Founded in 2023, Rewake Physio &amp; Rehab has been at the forefront of providing
            exceptional physiotherapy services. Our mission is to empower individuals to achieve
            their physical potential through evidence-based practices and compassionate care.
          </p>
          <div className="space-y-5">
            {[
              { icon: Award, title: 'Certified Professionals', desc: 'Our team consists of highly trained and certified physios.' },
              { icon: Heart, title: 'Patient-Centered Care', desc: 'We tailor every treatment plan to meet your specific needs and goals.' },
              { icon: ShieldCheck, title: 'Safe Environment', desc: 'We maintain the highest standards of hygiene and safety in our clinic.' },
            ].map((item) => (
              <Card key={item.title} padding="sm" className="flex items-start gap-4">
                <IconBadge icon={item.icon} />
                <div>
                  <h3 className="font-extrabold text-ink-900 mb-1">{item.title}</h3>
                  <p className="text-ink-500 text-sm leading-relaxed">{item.desc}</p>
                </div>
              </Card>
            ))}
          </div>
        </motion.div>

        <motion.div {...fadeScale} className="relative">
          <div className="aspect-[4/3] rounded-4xl overflow-hidden shadow-2xl shadow-ink-200/60">
            <img
              src={asset('about-clinic.jpg')}
              alt="Physiotherapist helping a child balance during a pediatric therapy session"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:absolute lg:-bottom-10 lg:-right-6 mt-6 lg:mt-0 bg-white p-8 rounded-2xl shadow-xl border border-ink-50 lg:max-w-xs">
            <div className="flex items-center gap-3 mb-3">
              <div className="bg-primary-100 p-2.5 rounded-full">
                <Logo className="h-6 w-6" />
              </div>
              <h4 className="font-extrabold text-ink-900">Our Vision</h4>
            </div>
            <p className="text-sm text-ink-500 leading-relaxed italic">
              "To be the leading provider of innovative physiotherapy services, helping our
              community live pain-free and active lives."
            </p>
          </div>
        </motion.div>
      </div>

      {/* Stats */}
      <section className="bg-ink-900 text-white px-8 py-14 md:p-16 rounded-4xl shadow-2xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 text-center">
          {[
            { label: 'Years Experience', value: '4+' },
            { label: 'Happy Patients', value: '2k+' },
            { label: 'Expert Physios', value: '10+' },
            { label: 'Awards Won', value: '5+' },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="font-display text-4xl lg:text-5xl font-semibold text-primary-300 mb-2">{stat.value}</p>
              <p className="text-xs text-ink-300 font-semibold uppercase tracking-wider">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
